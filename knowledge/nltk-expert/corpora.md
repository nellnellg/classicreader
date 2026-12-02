# Corpora we use

* `nltk.corpus.gutenberg` holds a small selection of Project Gutenberg texts, file ids like `austen-emma.txt`, `melville-moby_dick.txt`, `carroll-alice.txt`, `chesterton-thursday.txt`. `gutenberg.raw(fileid)` gives the full text.
  Source: https://www.nltk.org/book/ch02.html
* `nltk.corpus.brown` is the first million word electronic corpus of English, from 500 sources in 15 categories (1961). We use its word counts as "how common is this word today."
  Source: https://www.nltk.org/book/ch02.html
* `FreqDist` counts items; `most_common(n)` returns the top n.
  Source: https://www.nltk.org/book/ch01.html
* Download at build time with `nltk.download("gutenberg")`, `"brown"`, `"wordnet"`, `"punkt_tab"`.
