# 7. Prototype findings (Emma, chapter 1)

Run locally with NLTK 3.10 and spaCy 3.8 with `en_core_web_sm` 3.8.0.

## Numbers

* About 3,278 words in 150 sentences. Average 24.6 words per sentence, about double a modern novel's 12 (see [01-problem.md](01-problem.md)).
* Longest sentence: 124 words.

## What went wrong, and the fix

| Problem | Example | Fix in the pipeline |
|---------|---------|---------------------|
| Heading glued onto first sentence | "CHAPTER I Emma Woodhouse, handsome..." | Strip chapter headings before parsing |
| Houses tagged as countries or companies | Hartfield as GPE, Randalls and Highbury as ORG | EntityRuler patterns for places found in the text, label FAC or GPE |
| Sentence starts read as names | "Whenever James" as PERSON | Drop entities that start with a function word |
| Austen's double dash read as an organization | "know--" as ORG | Replace `--` with a spaced dash before spaCy, drop entities with no letters |
| Syllable splits are odd | handsome as han / dso / me | Accept. Counts stay close enough for Flesch. Note it in the UI |
| WordNet gives the modern sense | alloy gets the metal definition, Austen means a mixture in feeling | Label every gloss "modern dictionary sense, may differ" |

## Glossary words it found

governess, humours, valetudinarian, connexions, shew, chuse. The last three are old spellings or rare words a modern reader would stop on, which is exactly the target.
