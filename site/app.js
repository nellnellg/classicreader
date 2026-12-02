// ClassicReader front end: paper, a pencil pacer, margin notes and pencils to draw with.
// Owner: frontend-builder. Data shape: .claude/skills/nlp-pipeline/SKILL.md
"use strict";

const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js";
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lib = (name) => `<span class="lib ${esc(name)}">${esc(name)}</span>`;

async function getJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}

const state = { book: null, sentences: [], current: 0, focus: true };

// ---------- books ----------
async function init() {
  const books = await getJSON("data/books.json");
  $("#books").innerHTML = books.map((b) =>
    `<button class="book-btn" type="button" data-id="${esc(b.id)}" aria-pressed="false">${esc(b.title)}<small>${esc(b.author)} · ${b.year}</small></button>`
  ).join("");
  $("#books").addEventListener("click", (e) => {
    const btn = e.target.closest(".book-btn");
    if (btn) showBook(btn.dataset.id);
  });
  const fromHash = location.hash.slice(1);
  showBook(books.some((b) => b.id === fromHash) ? fromHash : books[0].id);
}

async function showBook(id) {
  $$(".book-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
  const d = await getJSON(`data/${id}.json`);
  state.book = d;
  history.replaceState(null, "", "#" + id);
  $("#facts").innerHTML = factsHTML(d);
  renderText(d);
  ink.reset();
  setCurrent(0, false);
}

// ---------- the numbers, as labeled rows ----------
function factsHTML(d) {
  const x = d.difficulty;
  const verdict = x.times_modern >= 1.3
    ? `Sentences run about ${x.times_modern}× as long as a modern novel. That is the era, not you. The pacer below helps.`
    : `Sentence length is close to a modern novel. Watch the words and names instead.`;
  const names = d.cast.items.slice(0, 10).map((c) => `<span><span class="box">${esc(c.name)}</span> <span class="mute">${esc(c.kind)}</span></span>`).join("");
  const longs = d.cores.items.length;
  return `
  <div class="row"><div class="row-label">BOOK</div><div class="row-body"><span class="big">${esc(d.title)}</span><br><span class="mute">${esc(d.author)}, ${d.year} · chapter 1 · ${x.words.toLocaleString()} words</span></div></div>
  <div class="row"><div class="row-label">HOW HARD ${lib(x.library)}</div><div class="row-body"><span class="big">${x.flesch}</span> <span class="mute">Flesch reading ease (0 hard, 100 easy): ${esc(x.band)} · US grade ${x.grade}</span></div></div>
  <div class="row"><div class="row-label">SENTENCES ${lib(x.library)}</div><div class="row-body"><span class="big">${x.avg_sentence_len}</span> <span class="mute">words on average vs ${x.modern_avg} in a modern novel · longest ${x.longest_sentence}</span><br>${verdict}</div></div>
  <div class="row"><div class="row-label">WHO'S WHO ${lib(d.cast.library)}</div><div class="row-body cast-inline">${names}<br><span class="mute">Boxed in blue on the page. Names of one person are grouped.</span></div></div>
  <div class="row"><div class="row-label">ODD WORDS ${lib(d.glossary.library)}</div><div class="row-body">${d.glossary.items.length} words rare in modern English, <span class="gl">circled</span> in red, meaning in the margin.</div></div>
  <div class="row"><div class="row-label">LONG ONES ${lib(d.pages.library)}</div><div class="row-body">The pacer writes who / did / what in the margin when it reaches a sentence of 25+ words. ${longs ? `The longest here is ${d.cores.items[0].length} words.` : ""}</div></div>`;
}

// ---------- the text with margin notes ----------
function renderText(d) {
  const nameOf = new Map();
  d.cast.items.forEach((c) => [c.name, ...c.aliases].forEach((n) => nameOf.set(n, c)));
  const gloss = new Map(d.glossary.items.map((g) => [g.word, g]));
  const names = [...nameOf.keys()].sort((a, b) => b.length - a.length).map(reEsc);
  const nameRe = names.length ? new RegExp(`\\b(${names.join("|")})\\b`, "g") : null;
  const seenName = new Set();
  const seenWord = new Set();
  state.sentences = [];
  let i = 0;
  const html = d.pages.paragraphs.map((para) => {
    const notes = [];
    const body = para.map((s) => {
      const idx = i++;
      state.sentences.push(s);
      const marked = markSentence(s.text, nameRe, gloss, (name) => {
        const c = nameOf.get(name);
        if (c && !seenName.has(c.name)) {
          seenName.add(c.name);
          const also = c.aliases.length ? ` <span class="mute">(also ${c.aliases.map(esc).join(", ")})</span>` : "";
          notes.push(`<p class="note" data-s="${idx}"><span class="w-blue"><b>${esc(c.name)}</b></span> ${esc(c.kind)}${also}${lib("spaCy")}</p>`);
        }
      }, (word) => {
        const g = gloss.get(word);
        if (g && !seenWord.has(word)) {
          seenWord.add(word);
          const meaning = g.gloss ? esc(g.gloss) : "not in the dictionary, probably an old or rare form";
          const tag = g.kind === "modern sense" ? ' <span class="mute">(modern meaning)</span>' : "";
          notes.push(`<p class="note" data-s="${idx}"><span class="w-red"><b>${esc(word)}</b></span> = ${meaning}${tag}${lib("NLTK")}</p>`);
        }
      });
      if (s.core) {
        const c = s.core;
        notes.push(`<p class="note core" data-s="${idx}"><span class="mute">${c.length} words, the core is:</span>${lib("spaCy")}<br>
          <span class="k">WHO</span> <b>${esc(c.subject || "(implied)")}</b><br>
          <span class="k">DID</span> <b>${esc(c.verb)}</b><br>
          ${c.object ? `<span class="k">WHAT</span> <b>${esc(c.object)}</b><br>` : ""}
          <span class="mute">+ ${c.side_clauses} side clause${c.side_clauses === 1 ? "" : "s"} hung on it</span></p>`);
      }
      return `<span class="s" data-s="${idx}">${marked}</span>`;
    }).join("");
    return `<div class="para"><p>${body}</p><aside class="margin">${notes.join("")}</aside></div>`;
  }).join("");
  $("#text").innerHTML = html;
}

function markSentence(text, nameRe, gloss, onName, onWord) {
  const words = (seg) => esc(seg).replace(/_([^_]+)_/g, "<em>$1</em>").replace(/\b[a-z]+\b/g, (w) => {
    if (!gloss.has(w)) return w;
    onWord(w);
    return `<span class="gl">${w}</span>`;
  });
  const pieces = nameRe ? text.split(nameRe) : [text];
  return pieces.map((seg, k) => {
    if (k % 2 === 0) return words(seg);
    onName(seg);
    return `<span class="nm">${esc(seg)}</span>`;
  }).join("");
}

// ---------- pencil pacer ----------
function setCurrent(i, scroll = true) {
  const n = state.sentences.length;
  state.current = Math.max(0, Math.min(n - 1, i));
  $$(".s.on, .note.on, .para.here").forEach((el) => el.classList.remove("on", "here"));
  const el = document.querySelector(`.s[data-s="${state.current}"]`);
  if (el) { el.classList.add("on"); el.closest(".para").classList.add("here"); }
  $$(`.note[data-s="${state.current}"]`).forEach((nt) => nt.classList.add("on"));
  $("#progress").textContent = `sentence ${state.current + 1} of ${n}`;
  if (scroll && el && state.focus) el.scrollIntoView({ behavior: "smooth", block: "center" });
}

$("#text").addEventListener("click", (e) => {
  if (ink.tool !== "read") return;
  const s = e.target.closest(".s");
  if (s) setCurrent(+s.dataset.s, false);
});

document.addEventListener("keydown", (e) => {
  if (!state.focus || e.target.closest("textarea, input, button")) return;
  if ([" ", "ArrowDown", "j"].includes(e.key)) { e.preventDefault(); setCurrent(state.current + 1); }
  if (["ArrowUp", "k"].includes(e.key)) { e.preventDefault(); setCurrent(state.current - 1); }
});

$("#focus").addEventListener("click", () => {
  state.focus = !state.focus;
  $("#focus").setAttribute("aria-pressed", String(state.focus));
  $("#focus").textContent = `Pencil pacer: ${state.focus ? "on" : "off"}`;
  $("#reading").classList.toggle("focus", state.focus);
});

// ---------- pencils: draw on the page ----------
const ink = (() => {
  const canvas = $("#ink");
  const ctx = canvas.getContext("2d");
  const PENS = {
    yellow: { color: "#f2c335", width: 16, alpha: 0.45, mode: "multiply" },
    red: { color: "#d6453a", width: 2.2, alpha: 0.9 },
    blue: { color: "#3b78d8", width: 2.2, alpha: 0.9 },
    green: { color: "#4caf6a", width: 2.2, alpha: 0.9 },
    graphite: { color: "#2a2a2a", width: 1.6, alpha: 0.75 },
  };
  let strokes = [];
  let live = null;
  const api = { tool: "read" };

  function size() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function drawStroke(s) {
    const p = PENS[s.pen];
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.globalCompositeOperation = p.mode || "source-over";
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.width;
    ctx.lineCap = s.pen === "yellow" ? "butt" : "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    s.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(drawStroke);
    if (live) drawStroke(live);
  }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function erase([x, y]) {
    const before = strokes.length;
    strokes = strokes.filter((s) => !s.pts.some(([a, b]) => Math.hypot(a - x, b - y) < 14));
    if (strokes.length !== before) draw();
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (api.tool === "read") return;
    canvas.setPointerCapture(e.pointerId);
    if (api.tool === "eraser") { erase(at(e)); live = { erasing: true }; return; }
    live = { pen: api.tool, pts: [at(e)] };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!live) return;
    if (live.erasing) { erase(at(e)); return; }
    live.pts.push(at(e));
    draw();
  });
  const end = () => {
    if (live && !live.erasing && live.pts.length > 1) strokes.push(live);
    live = null;
    draw();
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  new ResizeObserver(size).observe($("#reading"));

  // The cursor is a pencil whose body takes the colour of the chosen pencil.
  function pencilCursor(body, tip) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'><g transform='rotate(45 14 14)'><rect x='11' y='2' width='6' height='18' rx='1' fill='${body}' stroke='#3a3020' stroke-width='1'/><polygon points='11,20 17,20 14,26' fill='#e8d2a6' stroke='#3a3020' stroke-width='1'/><polygon points='13.2,24.2 14.8,24.2 14,26' fill='${tip}'/></g></svg>`;
    document.documentElement.style.setProperty("--pencil", `url("data:image/svg+xml,${encodeURIComponent(svg)}") 5 23, crosshair`);
  }
  const CURSOR = { read: ["#f2c335", "#222"], yellow: ["#f2c335", "#f2c335"], red: ["#d6453a", "#d6453a"], blue: ["#3b78d8", "#3b78d8"],
    green: ["#4caf6a", "#4caf6a"], graphite: ["#555", "#222"], eraser: ["#f3a6b5", "#f3a6b5"] };
  pencilCursor(...CURSOR.read);

  $(".tray").addEventListener("click", (e) => {
    const b = e.target.closest(".tool");
    if (!b) return;
    if (b.dataset.tool === "clear") { strokes = []; draw(); return; }
    api.tool = b.dataset.tool;
    $$(".tool").forEach((t) => { const on = t === b; t.classList.toggle("on", on); t.setAttribute("aria-pressed", String(on)); });
    $("#reading").classList.toggle("drawing", api.tool !== "read");
    pencilCursor(...CURSOR[api.tool]);
  });

  api.reset = () => { strokes = []; size(); };
  return api;
})();

// ---------- live box: NLTK in the browser through Pyodide ----------
let pyReady = null;

function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error("could not load " + src));
    document.head.appendChild(s);
  });
}

async function bootPython(say) {
  say("loading Python in your browser (first time takes a few seconds)…");
  await loadScript(PYODIDE_URL);
  const py = await loadPyodide();
  say("loading NLTK…");
  await py.loadPackage("nltk");
  say("loading the sentence model and word list…");
  const files = await getJSON("nltk_data/files.json");
  for (const f of files) {
    const buf = new Uint8Array(await (await fetch("nltk_data/" + f)).arrayBuffer());
    const full = "/home/pyodide/nltk_data/" + f;
    py.FS.mkdirTree(full.slice(0, full.lastIndexOf("/")));
    py.FS.writeFile(full, buf);
  }
  py.FS.writeFile("/home/pyodide/live_nltk.py", await (await fetch("py/live_nltk.py")).text());
  py.globals.set("STEMS_JSON", JSON.stringify(await getJSON("data/common_stems.json")));
  py.runPython(`
import sys, json, nltk
sys.path.insert(0, "/home/pyodide")
nltk.data.path.insert(0, "/home/pyodide/nltk_data")
import live_nltk
STEMS = set(json.loads(STEMS_JSON))
`);
  return py;
}

async function runLive() {
  const text = $("#paste").value.trim();
  const say = (m) => { $("#status").textContent = m; };
  if (text.split(/\s+/).length < 15) { say("paste at least a couple of sentences"); return; }
  const btn = $("#run");
  btn.disabled = true;
  try {
    pyReady = pyReady || bootPython(say);
    const py = await pyReady;
    say("NLTK is reading…");
    py.globals.set("TEXT", text);
    const out = JSON.parse(py.runPython("json.dumps(live_nltk.analyze(TEXT, STEMS))"));
    const x = out.difficulty;
    const words = out.rare_words.length
      ? out.rare_words.map((w) => `<span class="gl">${esc(w.word)}</span>`).join(" ")
      : "none, every word is common in modern English";
    $("#live-out").innerHTML = `
      <div class="row"><div class="row-label">HOW HARD ${lib("NLTK")}</div><div class="row-body"><span class="big">${x.flesch}</span> <span class="mute">Flesch reading ease: ${esc(x.band)} · US grade ${x.grade}</span></div></div>
      <div class="row"><div class="row-label">SENTENCES ${lib("NLTK")}</div><div class="row-body"><span class="big">${x.avg_sentence_len}</span> <span class="mute">words on average vs ${x.modern_avg} in a modern novel · ${x.sentences} sentences · longest ${x.longest_sentence}</span></div></div>
      <div class="row"><div class="row-label">ODD WORDS ${lib("NLTK")}</div><div class="row-body">${words}<br><span class="mute">Not among the 15,000 most common words in the Brown corpus.</span></div></div>`;
    say("done, Python ran this in your browser");
  } catch (err) {
    pyReady = null;
    say("something went wrong: " + err.message);
  } finally {
    btn.disabled = false;
  }
}

$("#run").addEventListener("click", runLive);
init().catch((e) => { $("#books").textContent = "Could not load the books: " + e.message; });
