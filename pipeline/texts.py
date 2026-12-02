"""Load the books from the NLTK Gutenberg corpus and cut out chapter 1.

Owners: nltk-expert (loading) with reading-coach (book choice).
Book list and licensing notes: docs/05-texts-and-licensing.md
"""
import re

from nltk.corpus import gutenberg

BOOKS = [
    {"id": "emma", "file": "austen-emma.txt", "title": "Emma", "author": "Jane Austen", "year": 1815},
    {"id": "persuasion", "file": "austen-persuasion.txt", "title": "Persuasion", "author": "Jane Austen", "year": 1817},
    {"id": "sense", "file": "austen-sense.txt", "title": "Sense and Sensibility", "author": "Jane Austen", "year": 1811},
    {"id": "moby-dick", "file": "melville-moby_dick.txt", "title": "Moby Dick", "author": "Herman Melville", "year": 1851},
    {"id": "alice", "file": "carroll-alice.txt", "title": "Alice's Adventures in Wonderland", "author": "Lewis Carroll", "year": 1865},
    {"id": "thursday", "file": "chesterton-thursday.txt", "title": "The Man Who Was Thursday", "author": "G. K. Chesterton", "year": 1908},
]

HEADING = re.compile(r"(?im)^[ \t]*chapter[ \t]+[0-9ivxlc]+\b[^\n]*$")


def chapter_one(raw):
    """Text between the first and second chapter headings, heading lines removed."""
    raw = raw.replace("\r\n", "\n").replace("\r", "\n")
    heads = list(HEADING.finditer(raw))
    if len(heads) < 2:
        raise ValueError("could not find two chapter headings")
    body = raw[heads[0].end():heads[1].start()]
    paras = [p.strip() for p in re.split(r"\n\s*\n", body) if p.strip()]
    # Drop chapter titles like "Loomings." or "THE TWO POETS OF SAFFRON PARK".
    while paras and len(paras[0].split()) < 8:
        paras.pop(0)
    return "\n\n".join(paras)


def load_books():
    for book in BOOKS:
        yield dict(book, text=chapter_one(gutenberg.raw(book["file"])))
