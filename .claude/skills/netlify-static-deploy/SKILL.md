---
name: netlify-static-deploy
description: Deploy a Python-built static site to Netlify. Use when editing netlify.toml, runtime.txt, requirements.txt or debugging a Netlify build.
---

# Netlify static deploy

* Netlify installs `requirements.txt` with pip during the build. https://docs.netlify.com/build/configure-builds/manage-dependencies/
* Python version comes from `runtime.txt` (just `3.12`) or `PYTHON_VERSION`. https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
* `netlify.toml`:

```toml
[build]
  command = "python pipeline/build.py"
  publish = "site"
```

* Nothing in Python runs after the build. Netlify Functions do not support Python.
* Before pushing: run the same command locally and open `site/index.html` from a local server.
