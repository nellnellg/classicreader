# 5. Texts and licensing

## Which books

All from the NLTK Gutenberg corpus, downloaded at build time with `nltk.download("gutenberg")`. https://www.nltk.org/book/ch02.html

| Book | Corpus file | Why |
|------|-------------|-----|
| Jane Austen, *Emma* (1815) | austen-emma.txt | Long sentences, big cast, formal names |
| Jane Austen, *Persuasion* (1817) | austen-persuasion.txt | Same author, later style |
| Jane Austen, *Sense and Sensibility* (1811) | austen-sense.txt | Sisters with similar names |
| Herman Melville, *Moby Dick* (1851) | melville-moby_dick.txt | Rare vocabulary, very long sentences |
| Lewis Carroll, *Alice's Adventures in Wonderland* (1865) | carroll-alice.txt | Easier control text |
| G. K. Chesterton, *The Man Who Was Thursday* (1908) | chesterton-thursday.txt | Later, punchier prose for comparison |

We show the first chapter of each, so pages stay short.

## Is that allowed

These works are in the public domain in the United States. Project Gutenberg's license says the texts may be used freely, and the trademark rules only restrict using the name "Project Gutenberg" on redistributed copies. We strip the Gutenberg header from what we show and credit Project Gutenberg as the source in the footer.
Source: https://www.gutenberg.org/policy/license.html
