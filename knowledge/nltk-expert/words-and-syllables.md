# Words, stems, glosses, syllables

* `PorterStemmer().stem(w)` strips suffixes so word families match (humours, humour).
  Source: https://www.nltk.org/api/nltk.stem.porter.html
* `wordnet.synsets(w)[0].definition()` gives the most common modern sense. It will often miss Austen's meaning. Always label glosses as modern.
  Source: https://www.nltk.org/howto/wordnet.html
* `SyllableTokenizer` uses the Sonority Sequencing Principle: syllable breaks come before dips in sonority. Default hierarchy is the English alphabet. Input must already be tokenized. Example: `justification` gives `jus ti fi ca tion`.
  Source: https://www.nltk.org/api/nltk.tokenize.sonority_sequencing.html
* Our run: `handsome` gives `han dso me`. Close enough for counting, not for teaching pronunciation.
* `sent_tokenize` uses the Punkt model (`punkt_tab` data in NLTK 3.9+).
  Source: https://www.nltk.org/api/nltk.tokenize.punkt.html
