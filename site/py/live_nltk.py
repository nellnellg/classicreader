"""Reading-difficulty tools that run in two places.

1. At build time in CPython (pipeline/build.py imports this file).
2. Live in the visitor's browser through Pyodide (site/app.js loads this file).

Keeping one file means the build numbers and the live numbers always match.
Only NLTK pieces that ship with Pyodide are used here: sent_tokenize,
word_tokenize, SyllableTokenizer and PorterStemmer. No WordNet (too big to load).

Owner: nltk-expert. Sources are in knowledge/nltk-expert/.
"""
import re

from nltk.stem import PorterStemmer
from nltk.tokenize import SyllableTokenizer, sent_tokenize, word_tokenize

MODERN_AVG_SENTENCE = 12  # Rudnicka 2018, novels around 2000

_SSP = SyllableTokenizer()
_STEM = PorterStemmer()
_WORD = re.compile(r"^[A-Za-z]+$")


def clean(text):
    """Join wrapped lines and turn Austen-style double hyphens into a spaced dash."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"--+", " — ", text)
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
    return "\n\n".join(p for p in paras if p)


def syllables(word):
    """Syllable count from NLTK's sonority sequencing tokenizer (at least 1)."""
    return max(1, len(_SSP.tokenize(word.lower())))


def band(flesch):
    if flesch >= 90:
        return "very easy"
    if flesch >= 70:
        return "easy"
    if flesch >= 60:
        return "plain English"
    if flesch >= 50:
        return "fairly difficult"
    if flesch >= 30:
        return "difficult (college level)"
    return "very difficult"


def difficulty(text):
    """Flesch Reading Ease and grade level, plus sentence length stats."""
    sents = sent_tokenize(text)
    lengths, n_words, n_syll = [], 0, 0
    for s in sents:
        words = [w for w in word_tokenize(s) if _WORD.match(w)]
        if not words:
            continue
        lengths.append(len(words))
        n_words += len(words)
        n_syll += sum(syllables(w) for w in words)
    n_sents = len(lengths)
    if n_words == 0:
        return None
    wps = n_words / n_sents
    spw = n_syll / n_words
    flesch = 206.835 - 1.015 * wps - 84.6 * spw
    grade = 0.39 * wps + 11.8 * spw - 15.59
    return {
        "library": "NLTK",
        "words": n_words,
        "sentences": n_sents,
        "syllables": n_syll,
        "avg_sentence_len": round(wps, 1),
        "longest_sentence": max(lengths),
        "modern_avg": MODERN_AVG_SENTENCE,
        "times_modern": round(wps / MODERN_AVG_SENTENCE, 1),
        "flesch": round(flesch, 1),
        "grade": round(grade, 1),
        "band": band(flesch),
    }


def rare_words(text, common_stems, limit=25):
    """Lowercase words whose stem is not among the most common modern stems.

    Capitalized words are skipped so names do not show up as hard words.
    """
    counts = {}
    for w in word_tokenize(text):
        if not _WORD.match(w) or not w.islower() or len(w) < 4:
            continue
        if _STEM.stem(w) in common_stems:
            continue
        counts[w] = counts.get(w, 0) + 1
    ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return [{"word": w, "count": c} for w, c in ranked[:limit]]


def analyze(text, common_stems):
    """Everything the live box shows, as a plain dict."""
    text = clean(text)
    return {"difficulty": difficulty(text), "rare_words": rare_words(text, common_stems)}
