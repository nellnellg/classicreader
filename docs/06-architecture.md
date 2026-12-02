# 6. Architecture on Netlify

## The constraint

* Netlify serves static files. Its serverless functions run JavaScript, TypeScript or Go, not Python. https://docs.netlify.com/build/functions/overview/
* Netlify's build image does have Python. It installs `requirements.txt` with pip, and the version comes from `PYTHON_VERSION` or a `runtime.txt`. https://docs.netlify.com/build/configure-builds/available-software-at-build-time/ and https://docs.netlify.com/build/configure-builds/manage-dependencies/
* spaCy cannot run in the browser. NLTK can, through Pyodide. https://pyodide.org/en/stable/usage/packages-in-pyodide.html

## The design

```
 Netlify build (Python 3.12)                       Visitor's browser
 ---------------------------                       -----------------
 pip install -r requirements.txt                   index.html + app.js
 python pipeline/build.py                            reads site/data/*.json
   NLTK: download corpora, frequencies,              shows 4 panels per book
         syllables, glossary                       "Paste your own page" box
   spaCy: cast list, sentence cores                  loads Pyodide + nltk
   writes site/data/*.json  ───── publish site/ ──>  runs NLTK live (no spaCy)
```

* Build time: both libraries do the heavy work once and save JSON. No server needed afterward.
* Live: the paste box runs NLTK in Pyodide. It needs two small data files we ship with the site: the Punkt English sentence model and a list of common word stems built from Brown.
* Every panel says which library made it, so the grader and the reader can see NLTK vs spaCy.

## Config files

* `netlify.toml` sets `command = "python pipeline/build.py"` and `publish = "site"`. https://docs.netlify.com/build/configure-builds/file-based-configuration/
* `runtime.txt` holds `3.12`.
* `requirements.txt` lists nltk, spacy, and the en_core_web_sm wheel URL.
