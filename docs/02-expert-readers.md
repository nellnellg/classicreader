# 2. How expert readers read hard texts

## The research

Levine and Horton compared expert literary readers with high school novices. Experts leaned on the details a text signals as important (what literary scholars call "rules of notice") in about 64% of their responses. Novices did so in about 15%, and mostly stayed with what literally happened. With a month of coaching, novices started noticing more of the details experts noticed.
Source: Levine and Horton, "Helping High School Students Read Like Experts: Affective Evaluation, Salience, and Literary Interpretation," *Cognition and Instruction* 33(2), 125 to 153, 2015. https://srlevine.people.stanford.edu/sites/g/files/sbiybj25166/files/media/file/cognition_and_instruction_2015_levine.pdf

Text complexity work says the fix for hard text is not easier text. It is support with the specific thing that is hard: the words, the sentence structure, or the background.
Source: Fisher, Frey and Shanahan, ASCD 2012. https://ascd.org/el/articles/the-challenge-of-challenging-text

## The four moves ClassicReader gives the reader

| Move | What an expert does | What the app does | Tool |
|------|---------------------|-------------------|------|
| Track who's who | Keeps a mental cast list | Cast list of people and places, with counts | spaCy NER plus an EntityRuler |
| Find the core of a long sentence | Finds subject and main verb first, then hangs the rest on it | Shows the main clause of every long sentence and counts the side clauses | spaCy dependency parse |
| Don't stop on every odd word | Skips most, looks up the ones that matter | Glossary of words that are rare today, with a short definition | NLTK Brown corpus frequencies, PorterStemmer, WordNet |
| Know what you're in for | Sizes up a page before starting | Difficulty score and sentence length compared with modern novels | NLTK SyllableTokenizer, Flesch formula |

## Honest limits

These moves help with the surface (words and sentences). They do not do the interpreting for you. That part stays with the reader, which is the point of reading.
