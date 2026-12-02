# EntityRuler

* Add before the statistical NER: `nlp.add_pipe("entity_ruler", before="ner")`.
* Patterns are dicts with `label` and `pattern`. A string pattern matches exact text; a list is a token pattern, like `[{"LOWER": "new"}, {"LOWER": "york"}]`.
* `overwrite_ents=True` lets rule matches replace overlapping model entities. Default is False.
* Overlaps: longer matches win; equal length, the earlier one wins.
  Source: https://spacy.io/api/entityruler
* Our patterns: honorific plus capitalized word, e.g. `[{"TEXT": {"IN": ["Mr.", "Mrs.", "Miss", "Mr", "Mrs"]}}, {"IS_TITLE": True}]` labeled PERSON.
