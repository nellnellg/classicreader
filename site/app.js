// ClassicReader front end: a printed book page you turn, a pencil pacer,
// margin notes for the page, and pencils to draw with.
// Owner: frontend-builder. Data shape: .claude/skills/nlp-pipeline/SKILL.md
"use strict";

const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js";
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lib = (name) => `<span class="lib ${esc(name)}">${esc(name)}</span>`;
const ROMAN = ["", "I", "II", "III"];

async function getJSON(path) {
  const r = await fetch(path, { cache: "no-cache" }); // revalidate, never use a stale copy
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}

const state = {
  book: null,
  sentHTML: [],   // marked-up html per sentence
  notesHTML: [],  // margin notes per sentence
  paraOf: [],     // paragraph index per sentence
  pages: [],      // [{ blocks: [{ para, cont, sents: [idx] }], first, last }]
  pageOf: [],     // page index per sentence
  page: 0,
  current: 0,
  focus: true,
};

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
  $("#run-l").textContent = d.author;
  $("#run-r").textContent = d.title;
  prepare(d);
  await document.fonts.ready;
  ink.reset();
  paginate();
  state.current = 0;
  showPage(0);
  setCurrent(0);
}

// ---------- the numbers, as labeled rows ----------
function factsHTML(d) {
  const x = d.difficulty;
  const verdict = x.times_modern >= 1.3
    ? `Sentences run about ${x.times_modern}× as long as a modern novel. That is the era, not you. The pencil pacer helps.`
    : `Sentence length is close to a modern novel. Watch the words and names instead.`;
  const names = d.cast.items.slice(0, 10).map((c) => `<span><span class="box">${esc(c.name)}</span> <span class="mute">${esc(c.kind)}</span></span>`).join("");
  return `
  <div class="row"><div class="row-label">BOOK</div><div class="row-body"><span class="big">${esc(d.title)}</span><br><span class="mute">${esc(d.author)}, ${d.year} · chapter 1 · ${x.words.toLocaleString()} words</span></div></div>
  <div class="row"><div class="row-label">HOW HARD ${lib(x.library)}</div><div class="row-body"><span class="big">${x.flesch}</span> <span class="mute">Flesch reading ease (0 hard, 100 easy): ${esc(x.band)} · US grade ${x.grade}</span></div></div>
  <div class="row"><div class="row-label">SENTENCES ${lib(x.library)}</div><div class="row-body"><span class="big">${x.avg_sentence_len}</span> <span class="mute">words on average vs ${x.modern_avg} in a modern novel · longest ${x.longest_sentence}</span><br>${verdict}</div></div>
  <div class="row"><div class="row-label">WHO'S WHO ${lib(d.cast.library)}</div><div class="row-body cast-inline">${names}<br><span class="mute">Boxed in blue on the page. Names of one person are grouped.</span></div></div>
  <div class="row"><div class="row-label">ODD WORDS ${lib(d.glossary.library)}</div><div class="row-body">${d.glossary.items.length} words rare in modern English, <span class="gl">circled</span> in red, meaning in the margin.</div></div>
  <div class="row"><div class="row-label">LONG ONES ${lib(d.pages.library)}</div><div class="row-body">For every sentence of 25+ words the margin shows its core: who / did / what.${d.cores.items.length ? ` The longest here is ${d.cores.items[0].length} words.` : ""}</div></div>`;
}

// ---------- mark up every sentence and write its notes ----------
function prepare(d) {
  const nameOf = new Map();
  d.cast.items.forEach((c) => [c.name, ...c.aliases].forEach((n) => nameOf.set(n, c)));
  const gloss = new Map(d.glossary.items.map((g) => [g.word, g]));
  const names = [...nameOf.keys()].sort((a, b) => b.length - a.length).map(reEsc);
  const nameRe = names.length ? new RegExp(`\\b(${names.join("|")})\\b`, "g") : null;
  const seenName = new Set();
  const seenWord = new Set();
  state.sentHTML = []; state.notesHTML = []; state.paraOf = [];
  d.pages.paragraphs.forEach((para, p) => para.forEach((s) => {
    const idx = state.sentHTML.length;
    const notes = [];
    const html = markSentence(s.text, nameRe, gloss, (name) => {
      const c = nameOf.get(name);
      if (c && !seenName.has(c.name)) {
        seenName.add(c.name);
        const also = c.aliases.length ? ` <span class="mute">(also ${c.aliases.map(esc).join(", ")})</span>` : "";
        notes.push(`<span class="w-blue"><b>${esc(c.name)}</b></span> ${esc(c.kind)}${also}${lib("spaCy")}`);
      }
    }, (word) => {
      const g = gloss.get(word);
      if (g && !seenWord.has(word)) {
        seenWord.add(word);
        const meaning = g.gloss ? esc(g.gloss) : "not in the dictionary, probably an old or rare form";
        const tag = g.kind === "modern sense" ? ' <span class="mute">(modern meaning)</span>' : "";
        notes.push(`<span class="w-red"><b>${esc(word)}</b></span> = ${meaning}${tag}${lib("NLTK")}`);
      }
    });
    if (s.core) {
      const c = s.core;
      notes.push(`<span class="mute">${c.length}-word sentence. The core:</span>${lib("spaCy")}<br>
        <span class="k">WHO</span> <b>${esc(c.subject || "(implied)")}</b><br>
        <span class="k">DID</span> <b>${esc(c.verb)}</b><br>
        ${c.object ? `<span class="k">WHAT</span> <b>${esc(c.object)}</b><br>` : ""}
        <span class="mute">+ ${c.side_clauses} side clause${c.side_clauses === 1 ? "" : "s"} hung on it</span>`);
    }
    state.sentHTML.push(html);
    state.notesHTML.push(notes);
    state.paraOf.push(p);
  }));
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

// ---------- pagination: pour sentences into fixed-size pages ----------
function pageHeight() {
  const w = $("#page").getBoundingClientRect().width;
  return Math.round(Math.min(Math.max(w * 1.42, 520), window.innerHeight * 0.86 + 120));
}

function blocksHTML(blocks, withHeading) {
  const head = withHeading ? `<h2>CHAPTER ${ROMAN[1]}</h2>` : "";
  return head + blocks.map((b) => `<p class="${b.cont ? "cont" : ""}">${b.sents.map((pc) => `<span class="s" data-s="${pc.i}">${pc.html}</span>`).join("")}</p>`).join("");
}

// Places where a sentence may break across pages: spaces outside any tag or name/word mark.
function breakPoints(html) {
  const out = [];
  let depth = 0;
  let inTag = false;
  for (let k = 0; k < html.length; k++) {
    const c = html[k];
    if (c === "<") { inTag = true; depth += html[k + 1] === "/" ? -1 : 1; continue; }
    if (c === ">") { inTag = false; continue; }
    if (!inTag && depth === 0 && c === " ") out.push(k);
  }
  return out;
}

function paginate() {
  const page = $("#page");
  page.style.setProperty("--page-h", pageHeight() + "px");
  const body = $("#page-body");
  const room = body.clientHeight - 6;
  const pages = [];
  let blocks = [];
  let first = true;
  const top = () => body.getBoundingClientRect().top;
  const fits = () => {
    body.innerHTML = blocksHTML(blocks, first);
    const last = body.lastElementChild;
    return !last || last.getBoundingClientRect().bottom - top() <= room;
  };
  const add = (p, piece, cont) => {
    const last = blocks[blocks.length - 1];
    if (!last || last.para !== p) blocks.push({ para: p, cont, sents: [piece] });
    else last.sents.push(piece);
  };
  const undo = () => {
    const last = blocks[blocks.length - 1];
    last.sents.pop();
    if (!last.sents.length) blocks.pop();
  };
  const newPage = () => { pages.push({ blocks, first }); first = false; blocks = []; };
  const n = state.sentHTML.length;
  for (let i = 0; i < n; i++) {
    const p = state.paraOf[i];
    let html = state.sentHTML[i];
    let cont = false;
    for (;;) {
      add(p, { i, html }, cont);
      if (fits()) break;
      undo();
      // Break the sentence at the last word that still fits, like a printed book.
      const pts = breakPoints(html);
      let lo = 0, hi = pts.length - 1, best = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        add(p, { i, html: html.slice(0, pts[mid]) }, cont);
        const ok = fits();
        undo();
        if (ok) { best = mid; lo = mid + 1; } else hi = mid - 1;
      }
      if (best >= 2) {
        add(p, { i, html: html.slice(0, pts[best]) }, cont);
        html = html.slice(pts[best] + 1);
      } else if (!blocks.length) {
        add(p, { i, html }, cont); // nothing fits on an empty page; place it anyway
        break;
      }
      newPage();
      cont = true;
    }
  }
  if (blocks.length) pages.push({ blocks, first });
  state.pages = pages;
  state.pageOf = [];
  pages.forEach((pg, k) => pg.blocks.forEach((b) => b.sents.forEach((pc) => {
    if (state.pageOf[pc.i] === undefined) state.pageOf[pc.i] = k;
  })));
}

function showPage(k, dir = 0) {
  k = Math.max(0, Math.min(state.pages.length - 1, k));
  state.page = k;
  const pg = state.pages[k];
  $("#page-body").innerHTML = blocksHTML(pg.blocks, pg.first);
  $("#folio").textContent = k + 1;
  $("#prev").disabled = k === 0;
  $("#next").disabled = k === state.pages.length - 1;
  const starts = pg.blocks.flatMap((b) => b.sents).map((pc) => pc.i).filter((i) => state.pageOf[i] === k);
  const notes = [...new Set(starts)].flatMap((i) => state.notesHTML[i].map((h) => `<p class="note" data-s="${i}">${h}</p>`));
  $("#notes").innerHTML = notes.join("") || '<p class="empty">Nothing tricky on this page. Keep reading.</p>';
  if (dir) {
    const el = $("#page");
    el.classList.remove("turning", "back");
    void el.offsetWidth;
    el.classList.add("turning");
    if (dir < 0) el.classList.add("back");
  }
  ink.show(k);
  highlight();
}

// ---------- pencil pacer ----------
function setCurrent(i) {
  const n = state.sentHTML.length;
  state.current = Math.max(0, Math.min(n - 1, i));
  const target = state.pageOf[state.current];
  if (target !== state.page) showPage(target, target > state.page ? 1 : -1);
  else highlight();
}

function highlight() {
  $$(".s.on, .note.on").forEach((el) => el.classList.remove("on"));
  $$(`#page-body .s[data-s="${state.current}"]`).forEach((el) => el.classList.add("on"));
  const on = $$(`.note[data-s="${state.current}"]`);
  on.forEach((nt) => nt.classList.add("on"));
  // Scroll only the notes column (never the whole window) so the note is in view.
  const col = $(".notes-col");
  if (on[0] && state.focus && col.scrollHeight > col.clientHeight) {
    const top = on[0].getBoundingClientRect().top - col.getBoundingClientRect().top + col.scrollTop;
    if (top < col.scrollTop || top + on[0].offsetHeight > col.scrollTop + col.clientHeight) {
      col.scrollTo({ top: Math.max(0, top - 40), behavior: "smooth" });
    }
  }
  $("#progress").innerHTML = `page ${state.page + 1} of ${state.pages.length}<br><span>sentence ${state.current + 1} of ${state.sentHTML.length}</span>`;
}

function turn(dir) {
  const k = state.page + dir;
  if (k < 0 || k >= state.pages.length) return;
  showPage(k, dir);
  const firstSent = state.pages[k].blocks.flatMap((b) => b.sents).map((pc) => pc.i).find((i) => state.pageOf[i] === k) ?? state.pages[k].blocks[0].sents[0].i;
  state.current = firstSent;
  highlight();
}

$("#page-body").addEventListener("click", (e) => {
  // With a pencil, a drag draws and a quick tap picks the sentence.
  if (ink.consumeDrag()) return;
  const s = e.target.closest(".s");
  if (s) setCurrent(+s.dataset.s);
});
$("#prev").addEventListener("click", () => turn(-1));
$("#next").addEventListener("click", () => turn(1));

document.addEventListener("keydown", (e) => {
  if (e.target.closest("textarea, input")) return;
  if (["ArrowLeft"].includes(e.key)) { e.preventDefault(); turn(-1); return; }
  if (["ArrowRight"].includes(e.key)) { e.preventDefault(); turn(1); return; }
  if (!state.focus || e.target.closest("button")) return;
  if ([" ", "ArrowDown", "j"].includes(e.key)) { e.preventDefault(); setCurrent(state.current + 1); }
  if (["ArrowUp", "k"].includes(e.key)) { e.preventDefault(); setCurrent(state.current - 1); }
});

$("#focus").addEventListener("click", () => {
  state.focus = !state.focus;
  $("#focus").setAttribute("aria-pressed", String(state.focus));
  $("#focus").textContent = `Pencil pacer: ${state.focus ? "on" : "off"}`;
  $("#page").classList.toggle("focus", state.focus);
});

let resizeTimer;
let lastWidth = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const w = $("#page").getBoundingClientRect().width;
    if (!state.book || Math.abs(w - lastWidth) < 2) return;
    lastWidth = w;
    paginate();
    showPage(state.pageOf[state.current]);
  }, 200);
});

// ---------- pencils: draw anywhere on the sheet ----------
// One canvas fixed over the window. Marks made on the book page belong to that
// page (they follow it and come back when you turn back to it). Marks made
// anywhere else stay where you drew them on the sheet.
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
  const INTERACTIVE = "button, a, textarea, input, select, summary, label";
  const byPage = new Map();   // page index -> strokes in page coordinates
  let sheet = [];             // strokes in document coordinates
  let page = 0;
  let live = null;
  const api = { tool: "read" };

  const pageBox = () => { const r = $("#page").getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const docPt = (e) => [e.clientX + scrollX, e.clientY + scrollY];
  const pageStrokes = () => { if (!byPage.has(page)) byPage.set(page, []); return byPage.get(page); };

  function size() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function drawStroke(s, ox, oy) {
    const p = PENS[s.pen];
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.globalCompositeOperation = p.mode || "source-over";
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.width;
    ctx.lineCap = s.pen === "yellow" ? "butt" : "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    s.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)));
    ctx.stroke();
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const pb = pageBox();
    sheet.forEach((s) => drawStroke(s, -scrollX, -scrollY));
    pageStrokes().forEach((s) => drawStroke(s, pb.x - scrollX, pb.y - scrollY));
    if (live && !live.erasing) {
      const o = live.onPage ? [pb.x - scrollX, pb.y - scrollY] : [-scrollX, -scrollY];
      drawStroke(live, ...o);
    }
  }
  let queued = false;
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };

  function erase([x, y]) {
    const pb = pageBox();
    const near = (ox, oy) => (s) => s.pts.some(([a, b]) => Math.hypot(a + ox - x, b + oy - y) < 14);
    const p0 = pageStrokes();
    const p1 = p0.filter((s) => !near(pb.x, pb.y)(s));
    const s1 = sheet.filter((s) => !near(0, 0)(s));
    if (p1.length !== p0.length || s1.length !== sheet.length) { byPage.set(page, p1); sheet = s1; draw(); }
  }

  document.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (api.tool === "read" || e.button !== 0 || e.target.closest(INTERACTIVE) || e.target.closest(".tray-bar")) return;
    e.preventDefault();
    const pt = docPt(e);
    if (api.tool === "eraser") { erase(pt); live = { erasing: true }; return; }
    const pb = pageBox();
    const onPage = pt[0] >= pb.x && pt[0] <= pb.x + pb.w && pt[1] >= pb.y && pt[1] <= pb.y + pb.h;
    live = { pen: api.tool, onPage, pts: [onPage ? [pt[0] - pb.x, pt[1] - pb.y] : pt] };
  });
  window.addEventListener("pointermove", (e) => {
    if (!live) return;
    const pt = docPt(e);
    if (live.erasing) { erase(pt); return; }
    const pb = pageBox();
    live.pts.push(live.onPage ? [pt[0] - pb.x, pt[1] - pb.y] : pt);
    redraw();
  });
  let dragged = false;
  api.consumeDrag = () => { const d = dragged; dragged = false; return d; };
  const end = () => {
    // A stroke that barely moved is a tap, not a mark: keep nothing, let the click pick the sentence.
    if (live && !live.erasing) {
      const [x0, y0] = live.pts[0];
      const moved = live.pts.some(([x, y]) => Math.hypot(x - x0, y - y0) > 5);
      dragged = moved;
      if (moved) (live.onPage ? pageStrokes() : sheet).push(live);
    } else if (live && live.erasing) dragged = true;
    live = null;
    draw();
  };
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  window.addEventListener("scroll", redraw, { passive: true });
  window.addEventListener("resize", size);
  new ResizeObserver(redraw).observe(document.body);

  // The cursor is a pencil whose body takes the colour of the chosen pencil.
  function pencilCursor(body, tip) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'><g transform='rotate(45 14 14)'><rect x='11' y='2' width='6' height='18' rx='1' fill='${body}' stroke='#3a3020' stroke-width='1'/><polygon points='11,20 17,20 14,26' fill='#e8d2a6' stroke='#3a3020' stroke-width='1'/><polygon points='13.2,24.2 14.8,24.2 14,26' fill='${tip}'/></g></svg>`;
    document.documentElement.style.setProperty("--pencil", `url("data:image/svg+xml,${encodeURIComponent(svg)}") 5 23, crosshair`);
  }
  const CURSOR = { read: ["#f2c335", "#222"], yellow: ["#f2c335", "#f2c335"], red: ["#d6453a", "#d6453a"], blue: ["#3b78d8", "#3b78d8"],
    green: ["#4caf6a", "#4caf6a"], graphite: ["#555", "#222"], eraser: ["#f3a6b5", "#f3a6b5"] };
  function pick(tool) {
    api.tool = tool;
    $$(".tool").forEach((t) => { const on = t.dataset.tool === tool; t.classList.toggle("on", on); t.setAttribute("aria-pressed", String(on)); });
    document.body.classList.toggle("drawing", tool !== "read");
    pencilCursor(...CURSOR[tool]);
  }
  // Start with the graphite pencil in hand. On touch screens start in reading
  // mode instead, because drawing mode would stop the finger from scrolling.
  pick(matchMedia("(pointer: coarse)").matches ? "read" : "graphite");

  $(".tray").addEventListener("click", (e) => {
    const b = e.target.closest(".tool");
    if (!b) return;
    if (b.dataset.tool === "clear") { byPage.clear(); sheet = []; draw(); return; }
    pick(b.dataset.tool);
  });

  api.reset = () => { byPage.clear(); sheet = []; size(); };
  api.show = (k) => { page = k; draw(); };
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
