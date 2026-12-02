# Definition of done

1. `python pipeline/build.py` exits 0 and writes `site/data/books.json` plus one JSON per book.
2. `python -m pytest -q` passes.
3. QA's headless browser check passes: four panels per book, every panel has an NLTK or spaCy badge.
4. Live box returns a score in the browser (checked on the deployed site, since Pyodide loads from the jsDelivr CDN).
5. Netlify deploy is green. Netlify reads `netlify.toml` and it overrides UI settings.
   Source: https://docs.netlify.com/build/configure-builds/file-based-configuration/
