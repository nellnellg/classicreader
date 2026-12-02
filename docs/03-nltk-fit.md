# 3. What NLTK does best here

NLTK is a teaching toolkit with a big shelf of corpora and classic algorithms. We use it for the jobs where its corpora and simple rules shine.

| Job | NLTK piece | Why NLTK |
|-----|-----------|----------|
| Get the books | `nltk.corpus.gutenberg` | Ships cleaned Project Gutenberg texts, including austen-emma, melville-moby_dick, carroll-alice, chesterton-thursday. https://www.nltk.org/book/ch02.html |
| Know which words are common today | `nltk.corpus.brown` plus `FreqDist` | Brown is a 1 million word sample of 1961 American English across 15 genres, a fair stand-in for "modern everyday English." https://www.nltk.org/book/ch02.html |
| Match word families | `PorterStemmer` | So "humours" and "humour" count as one word. https://www.nltk.org/api/nltk.stem.porter.html |
| Short definitions | `nltk.corpus.wordnet` | Free dictionary with glosses. Warning: glosses are modern senses. https://www.nltk.org/howto/wordnet.html |
| Split sentences | `sent_tokenize` (Punkt) | Handles "Mr." without splitting. https://www.nltk.org/api/nltk.tokenize.punkt.html |
| Count syllables | `SyllableTokenizer` | Sonority sequencing, no dictionary needed, so it runs on any word. https://www.nltk.org/api/nltk.tokenize.sonority_sequencing.html |

## The difficulty formula

Flesch Reading Ease = 206.835 − 1.015 × (words ÷ sentences) − 84.6 × (syllables ÷ words). Grade level = 0.39 × (words ÷ sentences) + 11.8 × (syllables ÷ words) − 15.59. Scores of 50 to 30 read as "college," below 30 as "very hard."
Source: https://en.wikipedia.org/wiki/Flesch%E2%80%93Kincaid_readability_tests

## NLTK in the browser

NLTK is pure Python, so Pyodide can load it in the browser. It is in Pyodide's built-in package list.
Source: https://pyodide.org/en/stable/usage/packages-in-pyodide.html

This is why the "paste your own page" box uses NLTK only.
