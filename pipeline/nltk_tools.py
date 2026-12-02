"""NLTK jobs at build time: common-word list, glossary, difficulty.

Owner: nltk-expert. Notes and sources: knowledge/nltk-expert/
"""
import os
import sys

import nltk
from nltk.corpus import brown
from nltk.corpus import wordnet as wn
from nltk.stem import PorterStemmer

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "site", "py"))
import live_nltk  # noqa: E402  (shared with the browser)

COMMON_TOP_N = 15000

# Old spellings a modern dictionary will not know. Checked by hand against the texts.
OLD_SPELLINGS = {
    "shew": "show", "shewn": "shown", "shewed": "showed", "shewing": "showing",
    "chuse": "choose", "chusing": "choosing", "connexion": "connection",
    "connexions": "connections", "staid": "stayed", "ancle": "ankle",
    "teaze": "tease", "surprize": "surprise", "surprized": "surprised",
    "inclosed": "enclosed", "visitted": "visited", "chearful": "cheerful",
    "despatch": "dispatch", "gaol": "jail", "befal": "befall", "untill": "until",
}


def common_stems():
    """Stems of the most common words in the Brown corpus (modern everyday English)."""
    fd = nltk.FreqDist(w.lower() for w in brown.words() if w.isalpha())
    ps = PorterStemmer()
    return sorted({ps.stem(w) for w, _ in fd.most_common(COMMON_TOP_N)})


def gloss(word):
    """Old spelling hint first, otherwise WordNet's first (most common modern) sense."""
    if word in OLD_SPELLINGS:
        return {"gloss": f"old spelling of “{OLD_SPELLINGS[word]}”", "kind": "old spelling"}
    lemma = wn.morphy(word) or word
    synsets = wn.synsets(lemma)
    if not synsets:
        return {"gloss": None, "kind": "not in dictionary"}
    # Most used sense first: WordNet keeps a usage count on each lemma.
    def usage(ss):
        return sum(l.count() for l in ss.lemmas() if l.name().lower() == lemma)
    best = max(synsets, key=lambda ss: (usage(ss), -synsets.index(ss)))
    return {"gloss": best.definition(), "kind": "modern sense"}


def glossary(text, stems, limit=15):
    """Rare words with a short gloss. Skips words whose dictionary form is common."""
    stems = set(stems)
    ps = PorterStemmer()
    items = []
    for item in live_nltk.rare_words(text, stems, limit=limit * 4):
        lemma = wn.morphy(item["word"])
        if lemma and ps.stem(lemma) in stems and item["word"] not in OLD_SPELLINGS:
            continue  # e.g. "dearest" -> "dear", which is common
        items.append(dict(item, **gloss(item["word"])))
        if len(items) == limit:
            break
    return {"library": "NLTK", "items": items}


def difficulty(text):
    return live_nltk.difficulty(text)
