import { challenge, streak, today } from "./challenges.js";
import { Trophy } from "lucide";
import { enableDrag } from "./drag.js";
import { concert, composers } from "./concert.js";
import BotWorker from "./worker.js?worker&inline";
import avatarUrl from "./bot.svg?inline";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import { Chess } from "chess.js";
import { bots } from "./engine";
import { piece, landscape } from "./art";
import {
  createElement,
  Swords,
  Music,
  Volume2,
  VolumeX,
  Settings,
  Undo2,
  RefreshCw,
  Lightbulb,
  Repeat2,
  History,
  Sparkles,
  Plus,
  X,
  UserRound,
  Infinity as Infinite,
  ChevronLeft,
  GraduationCap,
  ChartNoAxesColumn,
  BookOpen,
  ArrowLeftRight,
  Flag,
} from "lucide";
const $ = (s) => document.querySelector(s),
  modal = $("dialog");
const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
const icon = (i) =>
  createElement(i, { width: 21, height: 21, "stroke-width": 1.8 }).outerHTML;
const btn = (action, i, title, cls = "", small = false) =>
  `<button data-a="${action}" title="${title}" class="${cls}">${i ? icon(i) : ""}${small ? "" : title}</button>`;
const state = { level: 0, side: "w", moves: [], done: [], results: [] };
try {
  Object.assign(state, JSON.parse(localStorage.rokh || "{}"));
} catch {
  console.warn("Local storage unavailable");
}
function save() {
  try {
    localStorage.rokh = JSON.stringify(state);
  } catch {
    console.warn("Could not save progress");
  }
}
state.days ??= [];
state.theme ??= state.blue ? "aurora" : "night";
let puzzleDay;
const themes = {
  night: "مهتاب",
  aurora: "شفق",
  sunset: "غروب",
  forest: "جنگل",
};
const music = new Audio();
music.volume = state.musicVolume ?? 0.35;
document.body.append(music);
let tracks = [],
  track = 0,
  request,
  message = "",
  failed = 0;
state.composer ??= 0;
function musicButton() {
  return btn(
    "music",
    Music,
    music.paused ? "پخش موسیقی" : "توقف موسیقی",
    "square " + (music.paused ? "" : "active"),
    true,
  );
}
function refreshMusic() {
  const control = $('[data-a="music"]');
  if (control) control.outerHTML = musicButton();
  const label = $("#trackTitle");
  if (!label) return;
  const item = tracks[track];
  label.textContent = message || item?.title || "پخش اینترنتی از ویکی‌مدیا";
  const link = $("#source");
  link.hidden = !item;
  if (item) {
    link.href = item.source;
    link.textContent = "مشخصات اجرا و مجوز " + item.license;
  }
}
function playMusic() {
  if (state.musicOff || !tracks.length || !music.paused) return;
  message = "";
  music.play().catch((e) => {
    if (e.name === "NotAllowedError") {
      message = "برای پخش، دکمهٔ نت را بزنید.";
      refreshMusic();
    }
  });
}
function selectTrack(index) {
  track = (index + tracks.length) % tracks.length;
  state.recording = tracks[track].url;
  save();
  music.src = state.recording;
  message = "";
  refreshMusic();
  playMusic();
}
async function loadMusic() {
  request?.abort();
  const controller = (request = new AbortController());
  const timer = setTimeout(() => controller.abort(), 15000);
  tracks = [];
  failed = 0;
  music.pause();
  music.removeAttribute("src");
  music.load();
  message = "در حال دریافت فهرست اجراها…";
  refreshMusic();
  try {
    const list = await concert(state.composer, controller.signal);
    if (controller !== request) return;
    tracks = list;
    selectTrack(
      Math.max(
        0,
        tracks.findIndex((t) => t.url === state.recording),
      ),
    );
  } catch {
    if (controller === request)
      message =
        "دریافت اجراها ممکن نشد. اینترنت را بررسی کنید یا آهنگساز دیگری انتخاب کنید.";
  } finally {
    clearTimeout(timer);
    if (controller === request) {
      request = null;
      refreshMusic();
    }
  }
}
music.onplaying = () => {
  failed = 0;
  message = "";
  refreshMusic();
};
music.onpause = refreshMusic;
music.onended = () => selectTrack(track + 1);
music.onerror = () => {
  if (!tracks.length) return;
  if (++failed < Math.min(3, tracks.length)) selectTrack(track + 1);
  else {
    message = "خطا در پخش. اجرای دیگری انتخاب کنید.";
    refreshMusic();
  }
};
if (!state.musicOff) loadMusic();
function unlockMusic(e) {
  if (!e.target.closest?.('[data-a="music"]') && !message.startsWith("خطا"))
    playMusic();
}
document.addEventListener("click", unlockMusic, true);
document.addEventListener("keydown", unlockMusic, true);
document.addEventListener("change", (e) => {
  if (e.target.id !== "composer") return;
  state.composer = Number(e.target.value);
  state.musicOff = false;
  save();
  loadMusic();
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "musicVolume") return;
  state.musicVolume = music.volume = Number(e.target.value);
  save();
});
let game = new Chess(),
  selected,
  flip = state.side === "b",
  tab = 0,
  worker,
  timer,
  hint,
  thinking = false,
  lesson = null;
state.moves.forEach((m) => game.move(m));
$("#sky").innerHTML = landscape();
const bot = () => bots[state.level];
const avatar = () =>
  `<img src="${avatarUrl}" style="filter:hue-rotate(${bot()[5]}deg)" alt="">`;
const names = { k: "شاه", q: "وزیر", n: "اسب", b: "فیل", p: "سرباز", r: "رخ" };
function dialog(title, content) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2>${btn("close", X, "بستن", "square", true)}</div>${content}`;
  modal.showModal();
}
function board(gamePosition = game, selection = selected, suggestion = hint) {
  const last = gamePosition.history({ verbose: true }).at(-1);
  const targets = selection
    ? gamePosition.moves({ square: selection, verbose: true }).map((m) => m.to)
    : [];
  return (
    '<div class="board" dir="ltr">' +
    Array.from({ length: 64 }, (_, i) => {
      const j = flip ? 63 - i : i,
        r = Math.floor(j / 8),
        c = j % 8,
        s = "abcdefgh"[c] + (8 - r),
        p = gamePosition.get(s);
      return `<button aria-label="${s}" data-a="sq-${s}" class="${(r + c) % 2 ? "dark" : ""} ${selection === s ? "select" : ""} ${!state.hide && targets.includes(s) ? "target" : ""} ${[last?.from, last?.to].includes(s) ? "last" : ""} ${suggestion && [suggestion.from, suggestion.to].includes(s) ? "hint" : ""} ${p?.type === "k" && p.color === gamePosition.turn() && gamePosition.inCheck() ? "check" : ""}">${i % 8 === 0 ? "<small>" + s[1] + "</small>" : ""}${i >= 56 ? "<sub>" + s[0] + "</sub>" : ""}${p ? piece(p) : ""}</button>`;
    }).join("") +
    "</div>"
  );
}
function player(color) {
  const me = color === state.side;
  return `<div class="player row"><span class="avatar">${me ? icon(UserRound) : avatar()}</span><strong>${me ? "شما" : bot()[0]}</strong><span class="tag">${me ? (color === "w" ? "سفید" : "سیاه") : fa(bot()[1])}</span><span class="captures">${game
    .history({ verbose: true })
    .filter((m) => m.color === color && m.captured)
    .map((m) => piece({ type: m.captured, color: me ? "w" : "b" }))
    .join(
      "",
    )}</span>${game.turn() === color && !over() ? "<i></i>" : ""}${icon(Infinite)}</div>`;
}
function over() {
  return state.resigned || game.isGameOver();
}
function status() {
  if (state.resigned) return "تسلیم شدید";
  if (game.isCheckmate())
    return game.turn() === state.side
      ? "کیش و مات! باختید"
      : "کیش و مات! بردید";
  if (game.isDraw())
    return game.isStalemate() ? "پات • مساوی" : "بازی مساوی شد";
  return (
    (game.inCheck() ? "کیش! " : "") +
    (game.turn() === state.side ? "نوبت شماست" : bot()[0] + " فکر می‌کند…")
  );
}
function advice() {
  if (over()) return "حرکت‌ها را مرور کنید یا بازی تازه‌ای شروع کنید.";
  if (hint)
    return `${names[hint.piece]} را از ${hint.from} به ${hint.to} ببرید. ${hint.san.includes("#") ? "این حرکت مات می‌کند!" : hint.captured ? "با این حرکت مهره می‌گیرید." : "بعد از حرکت، تهدیدهای حریف را بررسی کنید."}`;
  if (thinking) return "در حال بررسی حرکت‌ها…";
  if (game.inCheck())
    return "با جابه‌جایی شاه، گرفتن مهاجم یا بستن مسیر حمله، کیش را رفع کنید.";
  if (selected)
    return (
      names[game.get(selected).type] +
      " در " +
      selected +
      " • " +
      fa(game.moves({ square: selected, verbose: true }).length) +
      " حرکت ممکن. برای حرکت، خانهٔ مشخص‌شده را انتخاب کنید."
    );
  if (game.history().length < 2)
    return "بازی را با حرکت سرباز جلوی شاه یا وزیر شروع کنید تا مرکز صفحه را در اختیار بگیرید.";
  if (game.history().length < 10)
    return "اسب‌ها و فیل‌ها را زود وارد بازی کنید. سعی کنید با یک مهره چند بار پشت سر هم حرکت نکنید.";
  return "قبل از هر حرکت، کیش‌ها، گرفتن مهره‌ها و تهدیدهای هر دو طرف را بررسی کنید.";
}
function panel() {
  return `<aside><section class="hero"><div>${avatar()}</div><article><small>حریف شما</small><h2>${bot()[0]} <span class="tag">${fa(bot()[1])}</span></h2><em>${bot()[2]}</em></article>${btn("new", ArrowLeftRight, "تغییر حریف", "ghost")}</section>
<section class="coach"><div class="tabs">${btn("guide", Sparkles, "مربی هوشمند", tab ? "" : "active")}${btn("log", History, "تاریخچه حرکات", tab ? "active" : "")}</div>
<h3><i></i>${status()}</h3>
${
  tab
    ? `<div class="log" dir="ltr">${
        game
          .history()
          .map(
            (m, i) =>
              (i % 2 ? "" : "<b>" + fa(i / 2 + 1) + ".</b>") +
              btn("review-" + (i + 1), null, m),
          )
          .join("") || "هنوز حرکتی انجام نشده"
      }</div>${game.history().length ? btn("review-0", History, "مرور از ابتدا", "ghost") : ""}`
    : `<div class="tip"><strong>${icon(Lightbulb)} نکتهٔ مربی</strong><p>${advice()}</p></div>`
}
<div class="actions">${btn("hint", Lightbulb, "راهنمایی")}${btn("undo", Undo2, "برگشت")}${btn("flip", Repeat2, "چرخش")}${btn("flag", Flag, "تسلیم")}</div>
${btn("new", Plus, "بازی جدید", "primary")}</section></aside>`;
}
function render() {
  document.body.dataset.theme = state.theme;
  $("header").innerHTML =
    `<div class="row"><b class="brand">${piece({ type: "n", color: "w" })}رخ</b><nav>${btn("play", Swords, "بازی", lesson === null ? "active" : "")}${btn("learn", GraduationCap, "آموزش", Number.isInteger(lesson) ? "active" : "")}${btn("daily", Trophy, "چالش", lesson === "daily" ? "active" : "")}${btn("stats", ChartNoAxesColumn, "پیشرفت")}</nav><div class="row">${musicButton()}${btn("sound", state.mute ? VolumeX : Volume2, "صدای حرکت مهره‌ها", "square", true)}${btn("settings", Settings, "تنظیمات", "square", true)}</div></div>`;
  $("main").innerHTML =
    lesson === null
      ? `<div class="arena">${player(flip ? "w" : "b")}${board()}${player(flip ? "b" : "w")}</div>${panel()}`
      : lesson === "daily"
        ? dailyView()
        : lessonView();
  if ($(".log")) $(".log").scrollTop = 99999;
}
function cancel() {
  worker?.terminate();
  clearTimeout(timer);
  thinking = false;
  selected = hint = null;
}
function compute(help = false) {
  cancel();
  thinking = help;
  render();
  timer = setTimeout(
    () => {
      worker = new BotWorker();
      const history = game.history();
      const key = state.level + ":" + history.join(" ");
      worker.onmessage = ({ data }) => {
        cancel();
        if (help) {
          hint = game.moves({ verbose: true }).find((m) => m.san === data);
          render();
        } else {
          if (history.length < 2) {
            state.starts ??= {};
            state.starts[key] = data;
          }
          move(data);
        }
      };
      worker.postMessage([
        game.fen(),
        help ? 4 : state.level,
        history,
        help ? null : state.starts?.[key],
      ]);
    },
    help ? 0 : 550,
  );
}
function update() {
  state.moves = game.history();
  if (over()) {
    state.results.push(
      state.resigned
        ? "loss"
        : game.isDraw()
          ? "draw"
          : game.turn() === state.side
            ? "loss"
            : "win",
    );
  }
  save();
  render();
  if (!over() && game.turn() !== state.side) compute();
}
let audio;
function glide({ from, to, flags }) {
  if (dropping) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function slide(start, end) {
    const origin = $('[data-a="sq-' + start + '"]');
    const destination = $('[data-a="sq-' + end + '"]');
    const svg = destination.querySelector("svg");
    const x = origin.offsetLeft - destination.offsetLeft;
    const y = origin.offsetTop - destination.offsetTop;
    destination.style.zIndex = 3;
    const animation = svg.animate(
      [
        { transform: "translate(" + x + "px," + y + "px)" },
        {
          transform:
            "translate(" + x * 0.42 + "px," + y * 0.42 + "px) scale(1.09)",
          offset: 0.52,
        },
        { transform: "translate(0,0)" },
      ],
      { duration: 320, easing: "cubic-bezier(.22,.62,.28,1)" },
    );
    animation.onfinish = () => (destination.style.zIndex = "");
  }
  slide(from, to);
  if (flags.includes("k")) slide("h" + from[1], "f" + from[1]);
  if (flags.includes("q")) slide("a" + from[1], "d" + from[1]);
}
function move(m) {
  cancel();
  if (lesson !== null) return practice(m);
  const played = game.move(m);
  update();
  glide(played);
  if (!state.mute && audio) {
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.frequency.value = game.inCheck() ? 700 : 380;
    gain.gain.setValueAtTime(0.14, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    osc.start();
    osc.stop(audio.currentTime + 0.13);
  }
}
function square(s) {
  if (lesson === null && (over() || game.turn() !== state.side)) return;
  if (lesson !== null && (solved || replying)) return;
  if (selected) {
    const options = game
      .moves({ square: selected, verbose: true })
      .filter((m) => m.to === s);
    if (options.length > 1)
      return dialog(
        "ارتقای سرباز",
        options
          .map((m) =>
            btn("promote-" + m.promotion, null, names[m.promotion], "choice"),
          )
          .join("") + `<input type="hidden" value="${s}">`,
      );
    if (options.length) return move(options[0].san);
  }
  cancelSelection(s);
}
function cancelSelection(s) {
  selected = selected !== s && game.get(s)?.color === game.turn() ? s : null;
  render();
}
let level, side;
function picker() {
  dialog(
    "بازی جدید",
    `<p>سطح حریف را انتخاب کنید. امتیازها تقریبی‌اند.</p>` +
      bots
        .map(
          ([name, rating, label, , , h, style], i) =>
            `<button class="choice ${level === i ? "chosen" : ""}" data-a="bot-${i}"><img width="40" style="filter:hue-rotate(${h}deg)" src="${avatarUrl}">${name} • ${label} • ${style}<b>${fa(rating)}</b></button>`,
        )
        .join("") +
      `<div class="tabs">${btn("side-w", null, "سفید", side === "w" ? "active" : "")}${btn("side-b", null, "سیاه", side === "b" ? "active" : "")}</div>${state.moves.length && !over() ? "<p>بازی فعلی جایگزین می‌شود.</p>" : ""}${btn("start", Swords, "شروع بازی", "primary")}`,
  );
}
document.onclick = (e) => {
  const action = e.target.closest("button")?.dataset.a;
  if (!action) return;
  audio ??= new AudioContext();
  const [a, v] = action.split("-");
  switch (a) {
    case "review":
      replay = game.history();
      return review(+v);
    case "seek":
      return review(+v);
    case "pgn":
      return exportGame();
    case "close":
      return modal.close();
    case "sq":
      return square(v);
    case "promote":
      modal.close();
      return move({
        from: selected,
        to: $("dialog input").value,
        promotion: v,
      });
    case "new":
      level = state.level;
      side = state.side;
      return picker();
    case "bot":
      level = +v;
      return picker();
    case "side":
      side = v;
      return picker();
    case "start":
      cancel();
      modal.close();
      game = new Chess();
      Object.assign(state, { side, level, resigned: false });
      flip = side === "b";
      tab = 0;
      return update();
    case "flag":
      if (!over())
        dialog("تسلیم می‌شوید؟", btn("resign", Flag, "ثبت باخت", "primary"));
      return;
    case "resign":
      modal.close();
      if (over()) return;
      cancel();
      state.resigned = true;
      return update();
    case "undo":
      if (over() || !game.history().length) return;
      cancel();
      game.undo();
      if (game.turn() !== state.side) game.undo();
      return update();
    case "hint":
      if (over() || game.turn() !== state.side) return;
      tab = 0;
      return compute(true);
    case "flip":
      flip = !flip;
      break;
    case "log":
      tab = 1;
      break;
    case "guide":
      tab = 0;
      break;
    case "nextTrack":
    case "prevTrack":
      state.musicOff = false;
      save();
      failed = 0;
      if (!tracks.length) return loadMusic();
      return selectTrack(track + (a === "nextTrack" ? 1 : -1));
    case "music":
      state.musicOff = !music.paused || Boolean(request);
      if (state.musicOff) music.pause();
      else if (!tracks.length) loadMusic();
      else playMusic();
      save();
      refreshMusic();
      return;
    case "sound":
      state.mute = !state.mute;
      save();
      break;
    case "settings":
      dialog(
        "تنظیمات",
        `<h4>تالار سمفونی</h4><select id="composer" class="choice" aria-label="آهنگساز">${composers.map((name, i) => `<option value="${i}" ${i === state.composer ? "selected" : ""}>${name}</option>`).join("")}</select><div class="tip"><div id="trackTitle" dir="auto" aria-live="polite"></div><a id="source" target="_blank" rel="noopener" hidden></a><div class="row">${btn("prevTrack", null, "قبلی")}${btn("music", Music, "پخش / مکث")}${btn("nextTrack", null, "بعدی")}</div></div><label class="choice row" for="musicVolume">صدای موسیقی<input id="musicVolume" dir="ltr" type="range" min="0" max="1" step="0.01" value="${music.volume}"></label>` +
          `<h4>فضای بازی</h4><div class="palette">${Object.entries(themes)
            .map(([id, title]) =>
              btn(
                "theme-" + id,
                null,
                title,
                id + (state.theme === id ? " chosen" : ""),
              ),
            )
            .join("")}</div>` +
          btn(
            "dots",
            Lightbulb,
            state.hide ? "نمایش حرکت‌های مجاز" : "پنهان کردن حرکت‌های مجاز",
            "choice",
          ),
      );
      refreshMusic();
      return;
    case "theme":
      state.theme = v;
      save();
      modal.close();
      break;
    case "dots":
      state.hide = !state.hide;
      save();
      modal.close();
      break;
    default:
      return education(a, v);
  }
  render();
};
render();
if (!over() && game.turn() !== state.side) compute();

import { lessons, chapters, position } from "./lessons";
let line = [],
  step = 0,
  replying = false,
  solved = false,
  feedback = "";
function progress() {
  return `<p>${fa(state.done.length)} از ${fa(lessons.length)} تمرین کامل شده</p><progress value="${state.done.length}" max="${lessons.length}"></progress>`;
}
function education(action, v) {
  if (action === "learn") {
    dialog(
      "مسیر یادگیری",
      progress() +
        (state.done.length < lessons.length
          ? btn(
              "lesson-" + lessons.findIndex((_, i) => !state.done.includes(i)),
              GraduationCap,
              state.done.length ? "ادامهٔ یادگیری" : "شروع مسیر",
              "primary",
            )
          : "") +
        lessons
          .map(
            ([name], i) =>
              (chapters[i] ? `<h4>${chapters[i]}</h4>` : "") +
              btn(
                "lesson-" + i,
                null,
                fa(i + 1) +
                  " • " +
                  name +
                  (lessons[i][6]
                    ? "　" + fa(1 + lessons[i][6].length) + " گام"
                    : "") +
                  (state.done.includes(i) ? " ✓" : ""),
                "choice " + (state.done.includes(i) ? "chosen" : ""),
              ),
          )
          .join(""),
    );
    modal.scrollTop = 0;
    return;
  }
  if (action === "stats") {
    const counts = ["win", "draw", "loss"].map((key) =>
      fa(state.results.filter((x) => x === key).length),
    );
    const next = lessons.findIndex((_, i) => !state.done.includes(i));
    return dialog(
      "پیشرفت من",
      progress() +
        `<div class="metrics"><div><b>${fa(streak(state.days))}</b>روز پیاپی</div><div><b>${fa(state.days.length)}</b>چالش حل‌شده</div></div><h4>بازی‌های تمام‌شده • ${fa(state.results.length)}</h4><p>برد ${counts[0]}　 مساوی ${counts[1]}　 باخت ${counts[2]}</p><p>پیشرفت شما در همین مرورگر ذخیره می‌شود.</p>` +
        btn(
          next < 0 ? "learn" : "lesson-" + next,
          GraduationCap,
          next < 0 ? "مرور درس‌ها" : "ادامهٔ یادگیری",
          "primary",
        ),
    );
  }
  modal.close();
  if (action === "play") {
    if (lesson === null) return;
    cancel();
    lesson = null;
    game = new Chess();
    state.moves.forEach((m) => game.move(m));
    flip = state.side === "b";
    if (!over() && game.turn() !== state.side) compute();
  } else if (action === "daily") {
    cancel();
    puzzleDay = today();
    lesson = "daily";
    const [fen, answer] = challenge(puzzleDay);
    game = new Chess(fen);
    flip = game.turn() === "b";
    line = [answer];
    step = 0;
    replying = solved = false;
    feedback = "";
  } else if (action === "lesson") {
    cancel();
    lesson = +v;
    game = position(lessons[lesson][1]);
    flip = game.turn() === "b";
    step = 0;
    replying = false;
    line = lessons[lesson][2].split(" ");
    solved = false;
    feedback = "";
  } else if (action === "answer") {
    const answer = line[step];
    hint = { from: answer.slice(0, 2), to: answer.slice(2, 4) };
    feedback = "از " + hint.from + " به " + hint.to + " حرکت کنید.";
  }
  render();
  window.scrollTo(0, 0);
}
function practice(m) {
  const played = game.move(m);
  const answer = line[step];
  if (played.lan !== answer) {
    game.undo();
    feedback =
      played.from !== answer.slice(0, 2)
        ? "این حرکت مجاز است. این بار با " +
          names[game.get(answer.slice(0, 2)).type] +
          " خانهٔ " +
          answer.slice(0, 2) +
          " امتحان کنید."
        : played.to === answer.slice(2, 4)
          ? "خانه درست است. مهرهٔ دیگری برای ارتقا انتخاب کنید."
          : "مهره را درست انتخاب کردید. مقصد دیگری را امتحان کنید.";
  } else if (step + 1 < line.length) {
    replying = true;
    feedback = "";
    timer = setTimeout(() => {
      const reply = game.move(line[step + 1]);
      step += 2;
      replying = false;
      feedback =
        "پاسخ حریف • " +
        names[reply.piece] +
        " از " +
        reply.from +
        " به " +
        reply.to;
      render();
      glide(reply);
    }, 550);
  } else {
    solved = true;
    if (lesson === "daily") {
      if (!state.days.includes(puzzleDay)) state.days.push(puzzleDay);
      save();
      render();
      glide(played);
      return;
    }
    feedback = lessons[lesson][5];
    if (!state.done.includes(lesson)) state.done.push(lesson);
    save();
  }
  render();
  if (played.lan === answer) glide(played);
}
function lessonView() {
  const [title, , , text, first, , tasks] = lessons[lesson];
  const task = replying
    ? "آفرین! نوبت حریف است…"
    : step
      ? tasks[step / 2 - 1]
      : first;
  const count = (line.length + 1) / 2;
  const last = lesson === lessons.length - 1;
  return `<div class="arena"><div class="player row"><strong>${title}</strong>${btn("learn", BookOpen, "همهٔ درس‌ها", "ghost")}</div>${board()}<div class="player row"><em>${solved ? "آفرین! تمرین حل شد" : task}</em></div></div>
<aside><section class="coach"><div><em>درس ${fa(lesson + 1)} از ${fa(lessons.length)}</em>${count > 1 ? '<span class="tag">گام ' + fa(step / 2 + 1) + " از " + fa(count) + "</span>" : ""}<h2>${title}</h2>${count > 1 ? '<div class="steps">' + Array.from({ length: count }, (_, i) => '<span class="' + (solved || i < step / 2 ? "complete" : i === step / 2 ? "current" : "") + '"></span>').join("") + "</div>" : ""}<p>${text}</p></div>
<div class="tip ${solved ? "success" : ""}" aria-live="polite"><strong>${icon(solved ? Sparkles : Lightbulb)}${solved ? "نتیجهٔ حرکت" : "تمرین روی صفحه"}</strong><p>${solved ? "" : task}${feedback ? " " + feedback : ""}</p></div>
${replying ? "" : solved ? btn(last ? "stats" : "lesson-" + (lesson + 1), ChevronLeft, last ? "دیدن پیشرفت" : "درس بعدی", "primary") : btn("answer", Lightbulb, "نمایش راه‌حل", "primary")}
${btn("lesson-" + lesson, RefreshCw, "تکرار تمرین", "ghost")}${btn("play", Swords, "بازگشت به بازی")}</section></aside>`;
}
let dropping = false;
enableDrag(
  (from) =>
    !modal.open &&
    (lesson === null
      ? !over() && game.turn() === state.side
      : !solved && !replying) &&
    game.get(from)?.color === game.turn(),
  (from) => {
    selected = from;
    render();
  },
  (to) => {
    dropping = true;
    try {
      square(to);
    } finally {
      dropping = false;
    }
  },
);
let replay;
function review(ply) {
  const snapshot = new Chess();
  for (const move of replay.slice(0, ply)) snapshot.move(move);
  const last = snapshot.history({ verbose: true }).at(-1);
  const caption = last
    ? (last.color === "w" ? "سفید" : "سیاه") +
      " • " +
      names[last.piece] +
      " از " +
      last.from +
      " به " +
      last.to +
      (last.captured ? " • گرفتن " + names[last.captured] : "") +
      (snapshot.isCheckmate() ? " • مات" : snapshot.inCheck() ? " • کیش" : "")
    : "چیدمان آغازین";
  dialog(
    "مرور بازی",
    `<div class="replay"><p>${caption}</p>${board(snapshot, null, null)}<div class="row" dir="ltr">${btn("seek-" + Math.max(0, ply - 1), null, "‹ قبلی", "ghost")}<b>${fa(ply)} / ${fa(replay.length)}</b>${btn("seek-" + Math.min(replay.length, ply + 1), null, "بعدی ›", "ghost")}</div><input dir="ltr" type="range" min="0" max="${replay.length}" value="${ply}" aria-label="مرور حرکت">${btn("pgn", null, "دانلود بازی (PGN)", "choice")}</div>`,
  );
  $(".replay .board").inert = true;
  $("dialog input").onchange = (e) => review(+e.target.value);
}
function exportGame() {
  const snapshot = new Chess();
  for (const move of replay) snapshot.move(move);
  snapshot.header(
    "White",
    state.side === "w" ? "Player" : bot()[0],
    "Black",
    state.side === "b" ? "Player" : bot()[0],
  );
  const winner = state.resigned
    ? state.side === "w"
      ? "b"
      : "w"
    : snapshot.turn() === "w"
      ? "b"
      : "w";
  const result =
    state.resigned || snapshot.isCheckmate()
      ? winner === "w"
        ? "1-0"
        : "0-1"
      : snapshot.isDraw()
        ? "1/2-1/2"
        : "*";
  snapshot.header("Result", result);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([snapshot.pgn()], { type: "application/x-chess-pgn" }),
  );
  a.download = "rokh.pgn";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function dailyView() {
  const side = flip ? "سیاه" : "سفید";
  const complete = state.days.includes(puzzleDay);
  return `<div class="arena"><div class="player row"><strong>چالش روز • مات در یک حرکت</strong><span class="tag">${side}</span></div>${board()}<div class="player row"><em>${solved ? "کیش و مات!" : feedback || "نوبت " + side + " است. بهترین حرکت را پیدا کنید."}</em></div></div>
 <aside><section class="coach daily">
 <div class="prize">${icon(Trophy)}<div><em>${new Date(puzzleDay * 86400000).toLocaleDateString("fa-IR", { day: "numeric", month: "long", timeZone: "UTC" })}</em><h2>${complete ? "چالش امروز حل شد" : "شکار شاه"}</h2></div></div>
 <div class="metrics"><div><b>${fa(streak(state.days))}</b>روز پیاپی</div><div><b>${fa(state.days.length)}</b>چالش حل‌شده</div></div>
 <div class="tip ${solved ? "success" : ""}"><strong>${icon(solved ? Sparkles : Lightbulb)}${solved ? "آفرین!" : "راهنمای حل"}</strong><p>${solved ? "شاه در کیش است و راه فرار ندارد. فردا یک موقعیت تازه منتظر شماست." : "اول همهٔ کیش‌ها را پیدا کنید. اگر حریف بتواند مهاجم را بگیرد، راه کیش را ببندد یا فرار کند، هنوز مات نشده است."}</p></div>
 ${solved ? btn("daily", RefreshCw, "تمرین دوباره", "ghost") : btn("answer", Lightbulb, "نمایش راه‌حل", "ghost")}
 ${btn("play", Swords, "بازگشت به بازی", "primary")}</section></aside>`;
}
