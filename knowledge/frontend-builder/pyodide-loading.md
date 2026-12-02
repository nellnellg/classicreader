# Loading Pyodide

* Script tag: `https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js`, then `const py = await loadPyodide()`.
* `await py.loadPackage("nltk")` pulls nltk plus its dependencies from the same CDN.
* `py.FS.mkdirTree(path)` and `py.FS.writeFile(path, data)` put files in the virtual file system.
* `py.runPython(code)` runs code; `py.globals.get(name)` reads a Python object back.
  Source: https://pyodide.org/en/stable/usage/loading-packages.html and https://pyodide.org/en/stable/usage/api/js-api.html
* Load only on click: the first load is several MB.
