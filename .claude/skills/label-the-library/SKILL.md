---
name: label-the-library
description: Make every result on screen say which library produced it, NLTK or spaCy. Use when building or reviewing any panel.
---

# Label the library

* Each panel header carries a badge: `NLTK` (green) or `spaCy` (blue).
* Under each panel, one plain line says what the library did, e.g. "spaCy found these names with its trained model."
* The JSON carries a `library` field; the badge reads from it, never from hard-coded text.
* The live paste box says "NLTK running in your browser (Pyodide)".
