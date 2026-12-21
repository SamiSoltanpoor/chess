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
  await p.goto("http://localhost:5173", { waitUntil: "networkidle" });
  const click = (a) =>
    p
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  await p.screenshot({ path: "/tmp/game.png" });
  await click("sq-e2");
  await click("sq-e4");
  await p.waitForFunction(
    () => JSON.parse(localStorage.rokh).moves.length === 2,
  );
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
  await click("learn");
  await click("lesson-0");
  for (const [i, [, , answer]] of lessons.entries()) {
    if (i) await click("lesson-" + i);
    await click("answer");
    await click("sq-" + answer.slice(0, 2));
    await click("sq-" + answer.slice(2, 4));
    if (answer[4]) await click("promote-" + answer[4]);
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.rokh).done.length),
      i + 1,
    );
  }
  await click("play");
  await p.reload();
  await click("stats");
  assert.equal(await p.locator("progress").evaluate((e) => e.value), 24);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
