# Build log

What each agent did on the first build, in the order the orchestrator ran them. One Claude session played each role in turn, reading that agent's file and knowledge folder first.

| Step | Agent | Did | Files |
|------|-------|-----|-------|
| 1 | orchestrator | Plan: research, roster, team, then pipeline, page, deploy config, tests | docs/expert-roster.md |
| 2 | reading-coach | Turned the research into four reading moves and wrote all on-screen help text | docs/02-expert-readers.md, site/index.html copy |
| 3 | nltk-expert | Chapter loading, common-word stems from Brown, glossary with WordNet and an old spelling list, syllables and Flesch shared with the browser | pipeline/texts.py, pipeline/nltk_tools.py, site/py/live_nltk.py |
| 4 | spacy-expert | EntityRuler for titled names, cleanup rules, grouping of a character's names without merging relatives, sentence cores from the dependency parse | pipeline/spacy_tools.py |
| 5 | frontend-builder | Static page, four labeled panels, marked-up excerpt, Pyodide paste box | site/index.html, site/app.js, site/styles.css |
| 6 | netlify-engineer | Build config, Python 3.12, model pinned by wheel URL, tests run in the build | netlify.toml, runtime.txt, requirements.txt |
| 7 | qa-tester | 13 pytest tests, headless Chromium check at desktop and phone width | tests/test_pipeline.py |
| 8 | meta-agent | Logged lessons and fed fixes back into skills and knowledge | knowledge/meta-agent/lessons.md |

## Fixes found by QA and the spaCy expert

* Relatives merged: Mr. Weston and Mrs. Weston, Mr. John and Mrs. John Dashwood. Fixed: titled names only group with the same title.
* "Gregory" tagged as an organization in *The Man Who Was Thursday*. Fixed: a one-word name inside a person's full name counts as a person.
* "Kellynch Hall" tagged as a person. Fixed: names ending in Hall, Park, Street and similar are places.
* Signs like "EAT ME" and lowercase words counted as names. Fixed: dropped.
* Known left over: the dictionary sometimes picks a modern sense that does not fit (whale as "a very large person"). The page says meanings are modern.

## Redesign: paper and pencil (Dec 1)

Nelson asked for the feel of reading off paper with a pencil in hand. The reading-coach and frontend-builder changed:

* Graph paper background, IBM Plex Mono for labels and margin notes, IBM Plex Serif for the book text.
* Pencil pacer: the current sentence gets a yellow highlighter stroke and the rest fades. Space moves on, up arrow goes back.
* Margin notes: names (spaCy) boxed in blue, rare words (NLTK) circled in red with the meaning beside the paragraph, and who / did / what for every sentence of 25+ words (spaCy).
* Pencil tray: yellow highlighter, red, blue, green and graphite pencils, plus an eraser, to draw on the page.
* The spacy-expert added `pages` to the JSON: the whole chapter split into sentences, with a core for long ones.
