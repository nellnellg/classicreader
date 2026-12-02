# Lessons log

| Date | What broke | What changed |
|------|-----------|--------------|
| 2026-12-01 | spaCy tagged "know--" as ORG in Emma | spacy-expert rule: replace `--` before parsing, drop entities with no letters |
| 2026-12-01 | "CHAPTER I" glued onto the first sentence | nlp-pipeline skill: texts.py strips headings |
| 2026-12-01 | NLTK 3.10 refused downloads behind a proxy | knowledge/netlify-engineer: Netlify has no proxy; local runs set NLTK_ALLOW_PROXIED_URLOPEN=1 |
| 2026-12-01 | Pyodide CDN blocked inside the build sandbox | definition of done: live box is checked on the deployed site |
| 2026-12-01 | Relatives with one surname merged in the cast list | spacy-expert: titled names only group with the same title; test added |
| 2026-12-01 | Places like Kellynch Hall tagged PERSON | spacy-expert: place-word suffix rule |
