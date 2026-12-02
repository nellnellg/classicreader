# Python on Netlify

* netlify.toml `[build]` keys: `base`, `publish`, `command`, `environment`. netlify.toml overrides UI settings.
  Source: https://docs.netlify.com/build/configure-builds/file-based-configuration/
* Python version from `PYTHON_VERSION` env var or `runtime.txt`; dependencies from `requirements.txt` installed with pip before the build command.
  Source: https://docs.netlify.com/build/configure-builds/manage-dependencies/ and https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
* Functions do not support Python, so everything Python happens at build time.
  Source: https://docs.netlify.com/build/functions/overview/
* NLTK 3.10 refuses to download through an HTTP proxy unless `NLTK_ALLOW_PROXIED_URLOPEN=1`. Netlify builds do not use a proxy; our sandbox does.
