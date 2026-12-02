# Dependency parse

* Each sentence (`doc.sents`) has a `root`, usually the main verb.
* A token's `children` are its direct dependents; `dep_` is the relation (`nsubj`, `dobj`, `advcl`, `relcl`...).
* `token.subtree` yields the token and everything under it, in order. Use it to print a full subject phrase.
  Source: https://spacy.io/usage/linguistic-features#dependency-parse
