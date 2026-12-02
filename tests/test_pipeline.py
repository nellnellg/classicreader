"""Tests for the ClassicReader pipeline. Owner: qa-tester.

Run with:  python -m pytest -q
The spaCy tests need en_core_web_sm; the build tests need site/data from
python pipeline/build.py (Netlify runs the build first).
"""
import json
import os
import sys

import pytest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "pipeline"))
sys.path.insert(0, os.path.join(ROOT, "site", "py"))
import nltk  # noqa: E402

nltk.data.path.insert(0, os.path.join(ROOT, ".nltk_data"))
import live_nltk  # noqa: E402

DATA = os.path.join(ROOT, "site", "data")


# ---------- NLTK ----------

def test_syllables_reasonable():
    assert live_nltk.syllables("cat") == 1
    assert live_nltk.syllables("justification") == 5  # example from the NLTK docs
    assert live_nltk.syllables("comfortable") >= 3


def test_flesch_matches_formula():
    text = "The cat sat on the mat. The dog ran to the park and back."
    d = live_nltk.difficulty(text)
    wps = d["words"] / d["sentences"]
    spw = d["syllables"] / d["words"]
    assert d["flesch"] == round(206.835 - 1.015 * wps - 84.6 * spw, 1)
    assert d["grade"] == round(0.39 * wps + 11.8 * spw - 15.59, 1)
    assert d["library"] == "NLTK"


def test_long_sentences_score_harder():
    easy = "I ran. She sat. We ate. They left. It was fun."
    hard = ("Notwithstanding the considerable inconvenience occasioned by the unexpected "
            "intelligence, the family determined, after protracted deliberation, to "
            "accommodate themselves to circumstances with characteristic equanimity.")
    assert live_nltk.difficulty(easy)["flesch"] > live_nltk.difficulty(hard)["flesch"]


def test_rare_words_skip_names_and_common_words():
    stems = {"the", "walk", "to", "town"}
    out = live_nltk.rare_words("Emma would walk to the town with valetudinarian Harriet.", stems)
    words = [w["word"] for w in out]
    assert "valetudinarian" in words
    assert "Emma" not in words and "Harriet" not in words
    assert "walk" not in words


def test_clean_handles_austen_dashes():
    assert "—" in live_nltk.clean("I know--but")


def test_chapter_one_strips_heading():
    import texts
    raw = "Title\n\nCHAPTER I\n\n\nEmma Woodhouse, handsome, clever, and rich, with a home.\n\n\nCHAPTER II\n\nMore."
    ch = texts.chapter_one(raw)
    assert ch.startswith("Emma Woodhouse")
    assert "CHAPTER" not in ch


def test_old_spelling_gloss():
    import nltk_tools
    assert nltk_tools.gloss("shew")["kind"] == "old spelling"


# ---------- spaCy ----------

spacy = pytest.importorskip("spacy")


@pytest.fixture(scope="module")
def nlp():
    import spacy_tools
    return spacy_tools.load()


def test_honorific_names_are_people(nlp):
    import spacy_tools
    doc = nlp("Mr. Knightley walked to Hartfield. Mr. Knightley spoke to Emma at Hartfield.")
    names = {i["name"]: i["kind"] for i in spacy_tools.cast(doc)["items"]}
    assert names.get("Mr. Knightley") == "person"


def test_relatives_are_not_merged(nlp):
    import spacy_tools
    keys = spacy_tools._cluster_keys(["Mr. Weston", "Mrs. Weston", "Emma", "Emma Woodhouse", "Mr. Woodhouse"])
    assert keys["Mr. Weston"] != keys["Mrs. Weston"]
    assert keys["Emma"] == keys["Emma Woodhouse"]
    assert keys["Mr. Woodhouse"] != keys["Emma Woodhouse"]


def test_sentence_core(nlp):
    import spacy_tools
    doc = nlp("The old gentleman, who had never liked change of any kind, read the letter slowly.")
    c = spacy_tools.core(list(doc.sents)[0])
    assert c["verb"].endswith("read")
    assert "gentleman" in c["subject"]
    assert "letter" in c["object"]
    assert c["side_clauses"] >= 1


# ---------- build output ----------

built = pytest.mark.skipif(not os.path.exists(os.path.join(DATA, "books.json")),
                           reason="run python pipeline/build.py first")


@built
def test_every_book_has_four_labeled_panels():
    books = json.load(open(os.path.join(DATA, "books.json")))
    assert len(books) == 6
    for b in books:
        d = json.load(open(os.path.join(DATA, f"{b['id']}.json")))
        assert d["difficulty"]["library"] == "NLTK"
        assert d["glossary"]["library"] == "NLTK"
        assert d["cast"]["library"] == "spaCy"
        assert d["cores"]["library"] == "spaCy"
        assert d["pages"]["paragraphs"] and d["glossary"]["items"] and d["cast"]["items"]


@built
def test_emma_finds_main_characters():
    d = json.load(open(os.path.join(DATA, "emma.json")))
    names = {i["name"] for i in d["cast"]["items"]}
    assert {"Emma", "Mr. Knightley", "Mr. Woodhouse"} <= names


@built
def test_live_box_files_shipped():
    files = json.load(open(os.path.join(ROOT, "site", "nltk_data", "files.json")))
    for f in files:
        assert os.path.exists(os.path.join(ROOT, "site", "nltk_data", f))
    stems = json.load(open(os.path.join(DATA, "common_stems.json")))
    assert len(stems) > 5000


@built
def test_pages_keep_the_whole_chapter():
    d = json.load(open(os.path.join(DATA, "emma.json")))
    sents = [s for p in d["pages"]["paragraphs"] for s in p]
    assert len(sents) > 100
    assert sents[0]["text"].startswith("Emma Woodhouse")
    assert any("core" in s for s in sents)
