# The model

* `en_core_web_sm` 3.8.0, installed from the release wheel so the build never downloads at run time:
  https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
* Entity labels include PERSON, NORP, FAC, ORG, GPE, LOC, among others. We keep those six.
  Source: https://spacy.io/models/en
* Trained on modern text (OntoNotes). Expect weaker results on 1800s novels.
