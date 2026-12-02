# NLTK in the browser

* Pyodide 0.29.5 ships nltk 3.9.1 (depends on regex and sqlite3). Checked in its `pyodide-lock.json`.
  Source: npm package pyodide@0.29.5, and https://pyodide.org/en/stable/usage/packages-in-pyodide.html
* Load with `await pyodide.loadPackage("nltk")`.
* NLTK data is not bundled. We fetch our shipped `punkt_tab/english` files and write them into Pyodide's virtual file system with `pyodide.FS.writeFile`, then add the folder to `nltk.data.path`.
* The live box skips WordNet (about 10 MB) and uses the common-stems list instead to flag rare words.
