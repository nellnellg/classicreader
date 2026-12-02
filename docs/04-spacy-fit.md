# 4. What spaCy does best here

spaCy is a production NLP library with trained statistical models. We use it for the two jobs that need a trained model: finding names and parsing sentence structure.

Model: `en_core_web_sm` 3.8.0. The model card reports about 84.6 F for named entities and 91.8 UAS for the dependency parse (figures from the 3.7 card) (on modern news and web text, not 1800s novels).
Source: https://spacy.io/models/en and https://huggingface.co/spacy/en_core_web_sm

## Job 1. Cast list (named entities)

* Labels we keep: PERSON, GPE, LOC, FAC, ORG, NORP. https://spacy.io/usage/linguistic-features#named-entities
* Known problem: classic novels are hard for NER. A study of 40 novels found general tools scored F1 around 51 to 68, worse than on news. Common failures were titles ("Mr."), names that are also words ("Grace," "Hope"), and the same person under several names.
  Source: Dekker, Kuhn and van Erp, "Evaluating named entity recognition tools for extracting social networks from novels," *PeerJ Computer Science* 5:e189, 2019. https://peerj.com/articles/cs-189
* Our fix: an `EntityRuler` placed before the statistical NER, with patterns for honorific names (Mr., Mrs., Miss plus a capitalized word) and known house and place names. Rule matches win, and longer matches win over shorter ones. https://spacy.io/api/entityruler

## Job 2. Core of a long sentence (dependency parse)

* Every sentence has one `root` (the main verb). Its children with `nsubj` or `nsubjpass` are the subject, and `dobj`, `attr`, `acomp` are what the verb lands on. https://spacy.io/usage/linguistic-features#dependency-parse
* `token.subtree` gives the whole phrase under a word, so we can print the subject as a phrase, not one word.
* Side clauses are tokens with `advcl`, `relcl`, `ccomp`, `xcomp`, `acl` or `conj` on a verb. Counting them tells the reader how many "and also" pieces hang off the main clause.

## Why not in the browser

spaCy depends on compiled code that is not in Pyodide's package list, so it cannot run in the visitor's browser. We run it at build time on Netlify instead. See [06-architecture.md](06-architecture.md).
