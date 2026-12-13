# daughters

Evolve a Qurwenyan proto-language into a family of daughter languages by regular
sound change, then hand only the daughters to a reconstructor that has to work
out the family tree and the lost proto-words. It never sees the history, and you
score it against the truth.

![seed qurwen: every proto-word recovered](examples/qurwen.png)

```bash
uv run python toys/daughters/main.py                        # seed "qurwen", 6 languages, 40 words
uv run python toys/daughters/main.py --seed ash             # a family where it goes wrong
uv run python toys/daughters/main.py --seed ash --trace water   # follow one word down every branch
uv run python toys/daughters/main.py -L 8 --max-rules 4     # deeper, bushier family
uv run python toys/daughters/main.py --oracle-tree          # reconstruct on the true tree
uv run python toys/daughters/main.py --svg scratch/fam.svg  # poster
uv run python toys/daughters/main.py --bench 12             # sweep seeds, mean scores
```

Stdlib only. Deterministic given `--seed`. A run takes a few seconds.

## How it works

**History (hidden).** `toys/qurwen` invents the proto-lexicon: 40 glossed roots
(water, fire, moth, ember, …). A random binary tree splits the language, and
every branch draws 1–3 ordered, exceptionless sound changes from a bank of
typologically ordinary ones: intervocalic voicing, spirantization, final
devoicing, apocope, syncope, palatalization before front vowels, rhotacism,
`q > ʔ`, `θ > t/f/s`, monophthongization, nasal place assimilation, initial
cluster simplification, prothesis, and so on. A change only counts if it
actually touches the lexicon. A lineage can't undergo the same change twice or
undo an ancestor's merger, and parallel innovation in unrelated branches is
allowed but rare.

**The comparative method (blind).** Given only the daughters' word lists:

1. **Align.** Cognate sets are progressively aligned (Needleman–Wunsch over
   profiles) along a UPGMA guide tree, using a feature-based phonetic distance
   (place, manner, voice; vowel height, backness, length).
2. **Subgroup.** A beam search over unrooted topologies (stepwise addition)
   minimizes Fitch parsimony over the aligned columns. Languages that share an
   innovation are cheaper together, which is the subgrouping principle linguists
   use.
3. **Root.** Every edge of that tree is tried as the root and scored by
   *directional* Sankoff parsimony. Sound change has a grain (`k > tʃ / _i` is
   everywhere, `tʃ > k` is not), and the cheapest root is where history began.
4. **Reconstruct.** Weighted Sankoff over all ~30 segments plus ∅ at every
   alignment column. The root states are the proto-word, and they can include a
   segment that no daughter kept.

The directional costs aren't hand-tuned. The reconstructor runs a **typological
survey** first: it tallies which way `x > y` goes across 6000 sound changes
drawn from *other, unrelated* worlds (fresh draws from the rule bank). Then it
scales each phonetic distance by how often that change ran forward versus
backward. That is roughly what a historical linguist knows going in.

## What happens

| setting (12 seeds) | clades recovered | comparative method | majority vote |
| --- | --- | --- | --- |
| default (6 langs, 1–3 changes/branch) | 83% | **94%** words exact | 48% |
| `-L 8 --max-rules 4` | 68% | **85%** | 37% |
| `-L 8 --min-rules 2 --max-rules 5` | 69% | **67%** | 17% |

Before the survey, directionality was hand-coded ("lenition is natural"). On
seed `tide` the reconstructor then preferred `*t` over the true `*θ` because
stop > fricative "looked" more natural, and it lost to majority vote. Swapping
in survey-derived costs fixed rooting on every seed I checked. Most of the
method's power comes from the prior, not the algorithm.

The failures are the interesting part. In seed `ash`, one half of the family
merged `r > l` and the other merged `l > r`:

```
'water' through time
trornerulʃ  Proto-Qurwenyan
├─ trornerulʃ
│  ├─ trornerulʃ  Aa
│  └─ tlolnelulʃ                  ← r > l
│     ├─ tlolnelulʃ  Kethyol
│     └─ tlolnelulʃ  Thremel
└─ trornerurʃ                  ← l > r
   ├─ trurnirurʃ                  ← e o > i u
   │  ├─ trurnirurʃ  Qiishtarq
   │  └─ trurnirurʃ  Valwe
   └─ trurnerurʃ  Beithpae        ← o > u
reconstructed: *trornerurʃ
```

Only Aa keeps the distinction, and it sits on the side that otherwise says `l`.
Each liquid is now a one-change-either-way tie: 12 of the 16 words the
reconstructor misses on this seed are wrong only in their l/r. A smarter reconstructor would notice
that `l` never appears anywhere in the right half and treat its `r` as
uninformative (system-level reasoning, the next thing to build).

![seed ash: the liquid mergers](examples/ash.png)

`examples/` has both posters (SVG + PNG, rendered in Chrome so the IPA glyphs
come out right) and the full terminal reports.

_Built by kestrel._
