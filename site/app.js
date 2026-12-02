// ClassicReader front end. Reads the JSON that pipeline/build.py wrote.
// Owner: frontend-builder. Data shape: .claude/skills/nlp-pipeline/SKILL.md
"use strict";

const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js";
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function getJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}

// ---------- book picker ----------
async function init() {
  const books = await getJSON("data/books.json");
  const nav = $("#books");
  nav.innerHTML = books.map((b) =>
    `<button class="book-btn" type="button" data-id="${esc(b.id)}" aria-pressed="false">${esc(b.title)}<small>${esc(b.author)}, ${b.year} · Flesch ${b.flesch}</small></button>`
  ).join("");
  nav.addEventListener("click", (e) => {
    const btn = e.target.closest(".book-btn");
    if (btn) showBook(btn.dataset.id);
  });
  const fromHash = location.hash.slice(1);
  showBook(books.some((b) => b.id === fromHash) ? fromHash : books[0].id);
}

async function showBook(id) {
  document.querySelectorAll(".book-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
  const d = await getJSON(`data/${id}.json`);
  history.replaceState(null, "", "#" + id);
  $("#meta").textContent = `${d.author} · ${d.year}`;
  $("#title").textContent = d.title;
  $("#excerpt").innerHTML = markExcerpt(d);
  fillPanel("#p-difficulty", d.difficulty, difficultyHTML(d.difficulty));
  fillPanel("#p-cast", d.cast, castHTML(d.cast));
  fillPanel("#p-cores", d.cores, coresHTML(d.cores));
  fillPanel("#p-glossary", d.glossary, glossaryHTML(d.glossary));
  $("#reader").hidden = false;
}

function fillPanel(sel, part, html) {
  const p = $(sel);
  const badge = p.querySelector("[data-lib]");
  badge.textContent = part.library; // label-the-library: read from the data, never hard-coded
  badge.className = "badge " + part.library;
  p.querySelector(".body").innerHTML = html;
}

// ---------- excerpt with names and glossary words marked ----------
function markExcerpt(d) {
  const names = new Set();
  d.cast.items.forEach((c) => { names.add(c.name); c.aliases.forEach((a) => names.add(a)); });
  const gloss = new Map(d.glossary.items.map((g) => [g.word, g]));
  const parts = [...names].sort((a, b) => b.length - a.length).map(reEsc);
  const nameRe = parts.length ? new RegExp(`\\b(${parts.join("|")})\\b`, "g") : null;
  const markWords = (seg) => esc(seg).replace(/_([^_]+)_/g, "<em>$1</em>").replace(/\b[a-z]+\b/g, (w) => {
    const g = gloss.get(w);
    if (!g) return w;
    const meaning = g.gloss ? g.gloss : "not in the dictionary";
    return `<button type="button" class="gl" data-tip="${esc(meaning)}">${w}</button>`;
  });
  return d.excerpt.split("\n\n").map((para) => {
    // split() with a capture group puts the names at the odd positions.
    const pieces = nameRe ? para.split(nameRe) : [para];
    const html = pieces.map((seg, i) => (i % 2 ? `<span class="nm">${esc(seg)}</span>` : markWords(seg))).join("");
    return `<p>${html}</p>`;
  }).join("");
}

document.addEventListener("click", (e) => {
  const w = e.target.closest("button.gl");
  if (!w) return;
  const next = w.nextElementSibling;
  if (next && next.classList.contains("tip")) { next.remove(); return; }
  const tip = document.createElement("span");
  tip.className = "tip";
  tip.textContent = `${w.textContent}: ${w.dataset.tip}`;
  w.after(tip);
});

// ---------- panels ----------
function difficultyHTML(x, label = "This chapter", tip = " (panel 3)") {
  const max = Math.max(x.avg_sentence_len, x.modern_avg, 1);
  const verdict = x.times_modern >= 1.3
    ? `Sentences here run about ${x.times_modern} times as long as in a modern novel. That is the era, not you. Read for the main clause first${tip}.`
    : `Sentence length is close to a modern novel. The challenge here is more about words and names.`;
  return `
  <div class="stats">
    <div class="stat"><b>${x.flesch}</b><span>Flesch ease (0 hard, 100 easy): ${esc(x.band)}</span></div>
    <div class="stat"><b>${x.grade}</b><span>US school grade level</span></div>
    <div class="stat"><b>${x.longest_sentence}</b><span>words in the longest sentence</span></div>
  </div>
  <div class="bars">
    <div class="bar"><span>${label}</span><i style="width:${(100 * x.avg_sentence_len / max).toFixed(0)}%"></i><span>${x.avg_sentence_len}</span></div>
    <div class="bar modern"><span>Modern novel</span><i style="width:${(100 * x.modern_avg / max).toFixed(0)}%"></i><span>${x.modern_avg}</span></div>
  </div>
  <p class="verdict">${verdict}</p>
  <p class="hint">${x.words.toLocaleString()} words, ${x.sentences} sentences. Average words per sentence shown above.</p>`;
}

function castHTML(c) {
  if (!c.items.length) return "<p>No names found.</p>";
  return `<ul class="cast">${c.items.map((i) => `
    <li><span class="kind">${esc(i.kind)}</span><b>${esc(i.name)}</b>
      ${i.aliases.length ? `<span class="alias">also ${i.aliases.map(esc).join(", ")}</span>` : ""}
      <span class="count">${i.count}×</span></li>`).join("")}</ul>`;
}

function coresHTML(c) {
  if (!c.items.length) return "<p>No sentences over 30 words. Nice.</p>";
  return c.items.map((s) => {
    const who = s.subject ? `<b>${esc(s.subject)}</b>` : "<b>(you, or implied)</b>";
    const what = s.object ? ` <b>${esc(s.object)}</b>` : "";
    return `<div class="core">
      <div class="line">${who} → <b>${esc(s.verb)}</b>${what ? " →" + what : ""}</div>
      <div class="meta">${s.length} words · ${s.side_clauses} side clause${s.side_clauses === 1 ? "" : "s"} hung on the core</div>
      <details><summary>Show the full sentence</summary><p>${esc(s.sentence)}</p></details>
    </div>`;
  }).join("");
}

function glossaryHTML(g) {
  if (!g.items.length) return "<p>No rare words found.</p>";
  return `<ul class="gloss">${g.items.map((i) => `
    <li><b>${esc(i.word)}</b><em>${esc(i.kind)}</em><br>${i.gloss ? esc(i.gloss) : "Not in the dictionary. Probably an old or rare form."}</li>`).join("")}</ul>`;
}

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
  say("Loading Python in your browser (first time takes a few seconds)…");
  await loadScript(PYODIDE_URL);
  const py = await loadPyodide();
  say("Loading NLTK…");
  await py.loadPackage("nltk");
  say("Loading the sentence model and word list…");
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
  if (text.split(/\s+/).length < 15) { say("Paste at least a couple of sentences."); return; }
  const btn = $("#run");
  btn.disabled = true;
  try {
    pyReady = pyReady || bootPython(say);
    const py = await pyReady;
    say("NLTK is reading…");
    py.globals.set("TEXT", text);
    const out = JSON.parse(py.runPython("json.dumps(live_nltk.analyze(TEXT, STEMS))"));
    const d = out.difficulty;
    $("#live-out").innerHTML = `
      <section class="panel"><header><h3>Know what you're in for</h3><span class="badge NLTK">NLTK · live in your browser</span></header>
      <div class="body">${difficultyHTML(d, "Your text", "")}</div></section>
      <section class="panel"><header><h3>Words a modern reader may stop on</h3><span class="badge NLTK">NLTK · live in your browser</span></header>
      <div class="body">${out.rare_words.length ? `<ul class="gloss">${out.rare_words.map((w) => `<li><b>${esc(w.word)}</b> <em>${w.count}×</em></li>`).join("")}</ul>` : "<p>None. Every word is common in modern English.</p>"}
      <p class="hint">Not among the 15,000 most common words in the Brown corpus (matched by Porter stem).</p></div></section>`;
    say("Done. Python ran this in your browser.");
  } catch (err) {
    pyReady = null;
    say("Something went wrong: " + err.message);
  } finally {
    btn.disabled = false;
  }
}

$("#run").addEventListener("click", runLive);
init().catch((e) => { $("#books").textContent = "Could not load the books: " + e.message; });
