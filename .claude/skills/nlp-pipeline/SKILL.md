---
name: nlp-pipeline
description: How pipeline/build.py is laid out and the exact JSON it writes to site/data. Use before touching the pipeline or reading its output.
---

# NLP pipeline

## Files
* `pipeline/build.py` runs everything. Netlify calls it.
* `pipeline/texts.py` loads books from the NLTK Gutenberg corpus and cuts out chapter 1.
* `pipeline/nltk_tools.py` glossary, syllables, Flesch, sentence stats.
* `pipeline/spacy_tools.py` cast list and sentence cores.

## Output
`site/data/books.json` is a list of `{id, title, author, year}`.
`site/data/<id>.json` per book:

```json
{
  "id": "emma", "title": "Emma", "author": "Jane Austen", "year": 1815,
  "pages":     {"library": "spaCy", "paragraphs": [[{"text": "sentence", "core": {"length": 0, "subject": "", "verb": "", "object": "", "side_clauses": 0}}]]},
  "difficulty": {"library": "NLTK", "words": 0, "sentences": 0, "avg_sentence_len": 0.0,
                 "modern_avg": 12, "flesch": 0.0, "grade": 0.0, "band": "college"},
  "glossary":  {"library": "NLTK", "items": [{"word": "", "count": 0, "gloss": ""}]},
  "cast":      {"library": "spaCy", "items": [{"name": "", "label": "PERSON", "count": 0}]},
  "cores":     {"library": "spaCy", "items": [{"sentence": "", "length": 0, "subject": "", "verb": "", "object": "", "side_clauses": 0}]}
}
```

`site/data/common_stems.json` is the Brown top-15000 stem list for the live box.

## Rule
Change the shape here first, then the code, then the frontend.
