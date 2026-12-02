# ClassicReader

Read hard classic novels the way an expert reader does.

Pick a book (Austen, Melville, Carroll, Chesterton) and ClassicReader does four things an expert reader does in their head:

| Move | Library | What you see |
|------|---------|--------------|
| Know what you're in for | NLTK | Flesch score, grade level, sentence length against a modern novel |
| Who's who | spaCy | Cast list of people and places, with other names for the same person |
| Find the core of long sentences | spaCy | Subject, main verb and object of the longest sentences, plus how many side clauses hang on them |
| Don't stop on every odd word | NLTK | Words that are rare in modern English, with a short meaning or an old spelling note |

A **Try your own page** box runs NLTK live in your browser through Pyodide.

## How it works

* `pipeline/build.py` runs NLTK and spaCy on chapter 1 of six public domain books during the Netlify build and writes `site/data/*.json`.
* `site/` is a plain static page that reads that JSON.
* `site/py/live_nltk.py` is shared: the build imports it, and the browser loads it into Pyodide. Same code, same numbers.

```bash
pip install -r requirements.txt
python pipeline/build.py
python -m pytest -q
python -m http.server -d site 8000
```

Netlify settings come from `netlify.toml` (build command `python pipeline/build.py && python -m pytest -q`, publish folder `site`).

## The agent team

Built by a team of Claude Code subagents. See `CLAUDE.md`, `.claude/agents/`, `.claude/skills/`, `knowledge/`, `docs/expert-roster.md`, `docs/agent-brains.md` and `docs/build-log.md`.

## Research

`docs/README.md` indexes the research: the reading problem, how expert readers read, what NLTK and spaCy each do best, licensing, architecture and prototype findings. Every claim links to its source.

## Credits

Texts are public domain, from Project Gutenberg through the NLTK Gutenberg corpus.
