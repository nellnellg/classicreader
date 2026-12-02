"""spaCy jobs at build time: the cast list and the core of long sentences.

Owner: spacy-expert. Notes and sources: knowledge/spacy-expert/
"""
from collections import Counter, defaultdict

import spacy

KEEP = {"PERSON", "GPE", "LOC", "FAC", "ORG", "NORP"}
PLAIN = {"PERSON": "person", "GPE": "place", "LOC": "place", "FAC": "place",
         "ORG": "group", "NORP": "people"}
HONORIFICS = ["Mr.", "Mrs.", "Miss", "Mr", "Mrs", "Dr.", "Lady", "Sir", "Captain", "Colonel"]
PLACE_PREPS = {"at", "to", "from", "in", "near", "of", "into", "towards"}
PLACE_WORDS = {"Hall", "Park", "Street", "Square", "House", "Abbey", "Lodge", "Place",
               "Court", "Cottage", "Road", "Lane", "Manor", "Castle", "Beach"}
SIDE_DEPS = {"advcl", "relcl", "ccomp", "xcomp", "acl", "conj"}


def load():
    nlp = spacy.load("en_core_web_sm")
    ruler = nlp.add_pipe("entity_ruler", before="ner", config={"overwrite_ents": True})
    ruler.add_patterns([
        # Mr. Knightley, Mrs. Weston, Miss Taylor, Sir Walter Elliot
        {"label": "PERSON", "pattern": [{"TEXT": {"IN": HONORIFICS}}, {"IS_TITLE": True},
                                        {"IS_TITLE": True, "OP": "?"}]},
    ])
    nlp.max_length = 2_000_000
    return nlp


def _clean_ent(ent):
    """Trim leading words that are not part of a name, e.g. 'Whenever James' -> 'James'."""
    toks = list(ent)
    while toks and toks[0].pos_ not in ("PROPN",) and toks[0].text not in HONORIFICS:
        toks = toks[1:]
    while toks and (toks[-1].text in ("'s", "\u2019s", "Esq", "Esq.") or toks[-1].is_punct):
        toks = toks[:-1]
    if not toks or not toks[0].text[:1].isupper() or (toks[0].is_upper and len(toks[0]) > 1):
        return None  # drops "turkey" and shouted signs like "EAT ME"
    text = " ".join(t.text for t in toks).replace(" .", ".").strip(" '\u2019")
    text = (" " + text + " ").replace(" Mr ", " Mr. ").replace(" Mrs ", " Mrs. ").strip()
    if not any(c.isalpha() for c in text) or len(text) < 2:
        return None
    return text


def _core_tokens(name):
    return [w for w in name.split() if w not in HONORIFICS]


def _title(name):
    first = name.split()[0]
    return first if first in HONORIFICS else None


def _cluster_keys(names):
    """Group the many names of one character: Emma and Emma Woodhouse,
    Sir Walter and Sir Walter Elliot.

    Rules, chosen to avoid merging relatives who share a surname:
    * Names with two or more name words group by those words.
    * A bare one-word name joins the only longer name that contains it.
    * A titled one-word name (Sir Walter) joins only a longer name with the
      same title. So Mr. Weston and Mrs. Weston stay apart.
    """
    long_keys, titles = set(), defaultdict(set)
    for n in names:
        core = _core_tokens(n)
        if len(core) > 1:
            k = " ".join(core)
            long_keys.add(k)
            titles[k].add(_title(n))
    key = {}
    for n in names:
        core = _core_tokens(n)
        if len(core) > 1:
            k = " ".join(core)
            # Mr. John Dashwood and Mrs. John Dashwood are two people.
            distinct = {t for t in titles[k] if t}
            key[n] = f"{_title(n) or ''} {k}".strip() if len(distinct) > 1 else k
            continue
        t = _title(n)
        hits = [k for k in long_keys if core and core[0] in k.split() and (t is None or t in titles[k])]
        key[n] = hits[0] if len(hits) == 1 else n
    return key


def cast(doc, limit=14):
    counts, labels, before = Counter(), defaultdict(Counter), defaultdict(Counter)
    for ent in doc.ents:
        if ent.label_ not in KEEP:
            continue
        name = _clean_ent(ent)
        if not name:
            continue
        counts[name] += 1
        labels[name][ent.label_] += 1
        prev = doc[ent.start - 1].lower_ if ent.start > 0 else ""
        before[name][prev in PLACE_PREPS] += 1
    key = _cluster_keys(list(counts))
    groups = defaultdict(list)
    for name in counts:
        groups[key[name]].append(name)
    items = []
    for members in groups.values():
        members.sort(key=lambda m: -counts[m])
        lab = Counter()
        for m in members:
            lab.update(labels[m])
        # "Gregory" alone tagged ORG, but "Mr. Lucian Gregory" is a person.
        if len(name.split()) == 1 and any(
                name in other.split() and labels[other]["PERSON"] for other in counts if other != name):
            lab["PERSON"] += sum(lab.values())
        top = lab.most_common()
        label = "PERSON" if lab["PERSON"] and lab["PERSON"] >= top[0][1] else top[0][0]
        name = members[0]
        # Houses and villages ("at Hartfield", "to Randalls") get tagged ORG. Fix by context.
        if label == "ORG" and len(name.split()) == 1 and before[name][True] >= before[name][False]:
            label = "FAC"
        # "Kellynch Hall", "Norland Park", "Baker Street" are places whatever the model said.
        if any(m.split()[-1] in PLACE_WORDS for m in members):
            label = "FAC"
        items.append({"name": name, "aliases": members[1:], "label": label,
                      "kind": PLAIN[label], "count": sum(counts[m] for m in members)})
    items.sort(key=lambda i: -i["count"])
    return {"library": "spaCy", "items": items[:limit]}


def _phrase(token, max_words=10):
    words = [t.text for t in token.subtree]
    out = " ".join(words[:max_words]).replace(" ,", ",").replace(" .", ".").replace(" ;", ";")
    return out + (" …" if len(words) > max_words else "")


def core(sent):
    root = sent.root
    subj = next((c for c in root.children if c.dep_ in ("nsubj", "nsubjpass", "expl")), None)
    obj = next((c for c in root.children if c.dep_ in ("dobj", "attr", "acomp", "oprd")), None)
    aux = [c.text for c in root.children if c.dep_ in ("aux", "auxpass", "neg")]
    words = [t for t in sent if t.is_alpha]
    return {
        "sentence": sent.text.strip(),
        "length": len(words),
        "subject": _phrase(subj) if subj is not None else None,
        "verb": " ".join(aux + [root.text]),
        "object": _phrase(obj, 8) if obj is not None else None,
        "side_clauses": sum(1 for t in sent if t.dep_ in SIDE_DEPS and t.pos_ in ("VERB", "AUX")),
    }


def cores(doc, limit=5, min_len=30):
    longs = [s for s in doc.sents if sum(t.is_alpha for t in s) >= min_len]
    longs.sort(key=lambda s: -sum(t.is_alpha for t in s))
    return {"library": "spaCy", "items": [core(s) for s in longs[:limit]]}


def pages(nlp, text, min_core=25):
    """The whole chapter as paragraphs of sentences, for the pencil pacer.

    Sentences of min_core words or more carry their core (who, did, what)
    so the page can write it in the margin when the reader reaches them.
    """
    paras = [p for p in text.split("\n\n") if p.strip()]
    out = []
    for doc in nlp.pipe(paras):
        sents = []
        for s in doc.sents:
            entry = {"text": s.text_with_ws}
            if sum(t.is_alpha for t in s) >= min_core:
                c = core(s)
                c.pop("sentence")
                entry["core"] = c
            sents.append(entry)
        out.append(sents)
    return {"library": "spaCy", "paragraphs": out}
