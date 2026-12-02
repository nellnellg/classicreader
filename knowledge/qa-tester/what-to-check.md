# What to check

* Build: `python pipeline/build.py` exits 0.
* Unit tests: `python -m pytest -q`. Tests cover Flesch math, syllable counting, glossary filter, cast cleanup, sentence cores, and JSON shape.
* Browser: Playwright with headless Chromium, serve `site/` with `python -m http.server`, check four panels per book and the badges.
* Live box: Pyodide loads from cdn.jsdelivr.net, which the sandbox blocks. Check it on the deployed Netlify URL instead.
* Python logic of the live box (`site/py/live_nltk.py`) is tested in CPython with the same nltk major version.
