import { challenge, today } from "./challenges.js";
import { lessons } from "./lessons.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 820 } });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  const url = "http://localhost:5173/";
  const requests = [];
  if (!process.env.DEV) {
    await p.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({
          path: "index.html",
          contentType: "text/html; charset=utf-8",
        });
      requests.push(route.request().url());
      return route.abort();
    });
  }
  // Simulated Commons responses and silent PCM keep the test independent of external hosts.
  await p.route("https://commons.wikimedia.org/**", (route) =>
    route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        query: {
          pages: [1, 2].map((n) => ({
            title: "File:Beethoven Symphony No. " + n + ".ogg",
            imageinfo: [
              {
                url: "https://upload.wikimedia.org/" + n + ".ogg",
                extmetadata: { Artist: { value: "Test Orchestra" } },
              },
            ],
          })),
        },
      },
    }),
  );
  const wav = Buffer.alloc(80044);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(80000, 40);
  wav.fill(128, 44);
  await p.route("https://upload.wikimedia.org/**", (route) =>
    route.fulfill({ contentType: "audio/wav", body: wav }),
  );
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForSelector(".board");
  assert(await p.locator(".hero img").evaluate((img) => img.naturalWidth > 0));
  const click = (a) =>
    p
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  await p.screenshot({ path: "/tmp/game.png" });
  await click("settings");
  await p.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.1,
  );
  await click("nextTrack");
  assert.match(await p.locator("#trackTitle").innerText(), /No. 2/);
  await p.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.1,
  );
  assert.match(await p.locator("dialog").innerText(), /بتهوون/);
  await p.locator("#musicVolume").fill("0.24");
  await click("close");
  await click("music");
  await p.reload();
  await p.waitForSelector(".board");
  assert(
    await p.locator("audio").evaluate((a) => a.paused && a.volume === 0.24),
  );
  await click("music");
  await p.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.1,
  );
  await p
    .locator("main [aria-label=e2]")
    .dragTo(p.locator("main [aria-label=e4]"));
  await p.waitForFunction(
    () => JSON.parse(localStorage.rokh).moves.length === 2,
  );
  await click("log");
  await click("review-0");
  await click("seek-1");
  assert(await p.locator("dialog [aria-label=e4] svg").count());
  await click("close");
  await click("undo");
  await click("hint");
  await p.waitForSelector(".hint");
  await p.setViewportSize({ width: 375, height: 810 });
  await p.screenshot({ path: "/tmp/mobile.png" });
  await click("new");
  await click("side-b");
  await click("start");
  await p.waitForFunction(
    () => JSON.parse(localStorage.rokh).moves.length === 1,
  );
  const firstMove = await p.evaluate(
    () => JSON.parse(localStorage.rokh).moves[0],
  );
  await p.reload();
  await click("new");
  await click("start");
  await p.waitForFunction(
    () => JSON.parse(localStorage.rokh).moves.length === 1,
  );
  assert.notEqual(
    await p.evaluate(() => JSON.parse(localStorage.rokh).moves[0]),
    firstMove,
  );
  await click("settings");
  await click("theme-aurora");
  assert.equal(await p.locator("body").getAttribute("data-theme"), "aurora");
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const [, answerToday] = challenge(today());
  for (let n = 0; n < 2; n++) {
    await click("daily");
    await click("sq-" + answerToday.slice(0, 2));
    await click("sq-" + answerToday.slice(2, 4));
    if (answerToday[4]) await click("promote-" + answerToday[4]);
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.rokh).days.length),
      1,
    );
  }
  await p.screenshot({ path: "/tmp/challenge.png", fullPage: true });
  await click("play");
  await click("learn");
  await click("lesson-0");
  for (const [i, [, , line]] of lessons.entries()) {
    if (i) await click("lesson-" + i);
    for (const answer of line.split(" ").filter((_, n) => n % 2 === 0)) {
      await click("answer");
      await click("sq-" + answer.slice(0, 2));
      await click("sq-" + answer.slice(2, 4));
      if (answer[4]) await click("promote-" + answer[4]);
    }
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.rokh).done.length),
      i + 1,
    );
  }
  await click("play");
  await p.reload();
  await click("stats");
  assert.equal(
    await p.locator("progress").evaluate((e) => e.value),
    lessons.length,
  );
  assert.deepEqual(requests, []);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
