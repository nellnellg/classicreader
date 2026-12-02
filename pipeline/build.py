"""Build step that Netlify runs: NLTK + spaCy over each book, saved as static JSON.

    python pipeline/build.py

Writes:
  site/data/books.json          list of books
  site/data/<id>.json           four panels for one book
  site/data/common_stems.json   modern common-word stems for the live box
  site/nltk_data/...            Punkt sentence model for the live box

Shape of the JSON: .claude/skills/nlp-pipeline/SKILL.md
"""
import json
import os
import shutil
import sys
import time

import nltk

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SITE = os.path.join(ROOT, "site")
DATA = os.path.join(SITE, "data")
NLTK_DIR = os.path.join(ROOT, ".nltk_data")
CORPORA = ["gutenberg", "brown", "wordnet", "omw-1.4", "punkt_tab"]
EXCERPT_WORDS = 320


def get_nltk_data():
    os.makedirs(NLTK_DIR, exist_ok=True)
    nltk.data.path.insert(0, NLTK_DIR)
    for name in CORPORA:
        if not nltk.download(name, download_dir=NLTK_DIR, quiet=True, raise_on_error=True):
            sys.exit(f"could not download NLTK data: {name}")


def ship_punkt():
    """Copy the English Punkt model so Pyodide can split sentences in the browser."""
    src = nltk.data.find("tokenizers/punkt_tab/english")
    dst = os.path.join(SITE, "nltk_data", "tokenizers", "punkt_tab", "english")
    shutil.rmtree(dst, ignore_errors=True)
    shutil.copytree(str(src), dst)
    files = sorted(os.listdir(dst))
    with open(os.path.join(SITE, "nltk_data", "files.json"), "w") as f:
        json.dump(["tokenizers/punkt_tab/english/" + n for n in files], f)


def excerpt(text, n=EXCERPT_WORDS):
    out, count = [], 0
    for para in text.split("\n\n"):
        out.append(para)
        count += len(para.split())
        if count >= n:
            break
    return "\n\n".join(out)


def write(name, obj):
    with open(os.path.join(DATA, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)


def main():
    t0 = time.time()
    get_nltk_data()
    # Imported after the data path is set.
    sys.path.insert(0, os.path.dirname(__file__))
    import nltk_tools
    import spacy_tools
    import texts
    from live_nltk import clean

    os.makedirs(DATA, exist_ok=True)
    ship_punkt()
    stems = nltk_tools.common_stems()
    write("common_stems.json", stems)
    nlp = spacy_tools.load()

    index = []
    for book in texts.load_books():
        text = clean(book.pop("text"))
        book.pop("file")
        doc = nlp(text)
        out = dict(
            book,
            pages=spacy_tools.pages(nlp, text),
            difficulty=nltk_tools.difficulty(text),
            glossary=nltk_tools.glossary(text, stems, limit=25),
            cast=spacy_tools.cast(doc),
            cores=spacy_tools.cores(doc),
        )
        write(f"{book['id']}.json", out)
        index.append(dict(book, flesch=out["difficulty"]["flesch"],
                          avg_sentence_len=out["difficulty"]["avg_sentence_len"]))
        print(f"  {book['title']:<34} {out['difficulty']['words']:>5} words  "
              f"Flesch {out['difficulty']['flesch']:>5}  cast {len(out['cast']['items'])}")
    write("books.json", index)
    print(f"built {len(index)} books in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
