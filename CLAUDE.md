# ClassicReader

ClassicReader helps adults read hard classic novels the way an expert reader does. It runs NLTK and spaCy over public domain books at build time on Netlify, saves the results as JSON, and shows them as four reading helps. A paste box runs NLTK live in the browser with Pyodide.

## The team

This project is built by a team of subagents in `.claude/agents/`. Start with the **orchestrator** for any new feature or bug. It hands work to the experts.

| Agent | Owns |
|-------|------|
| orchestrator | Plan, hand-offs, definition of done |
| meta-agent | Improving agents, skills and knowledge after mistakes |
| nltk-expert | `pipeline/nltk_tools.py`, `site/py/live_nltk.py` |
| spacy-expert | `pipeline/spacy_tools.py` |
| reading-coach | The four reading moves and all on-screen wording |
| frontend-builder | `site/index.html`, `site/app.js`, `site/styles.css` |
| netlify-engineer | `netlify.toml`, `runtime.txt`, `requirements.txt` |
| qa-tester | `tests/`, build and browser checks |

Full roster and shared skills: `docs/expert-roster.md`. Models and personalities: `docs/agent-brains.md`.

## Rules for every agent

1. Read your folder in `knowledge/` before doing anything (skill: read-knowledge-first).
2. Every claim gets a source link (skill: cite-sources).
3. Every result on screen says NLTK or spaCy (skill: label-the-library).
4. Python only runs at build time. The site in `site/` is static.

## Commands

```bash
pip install -r requirements.txt
python pipeline/build.py        # writes site/data/*.json
python -m pytest -q             # tests
python -m http.server -d site   # look at it on localhost:8000
```

## Research

Start at `docs/README.md`.
