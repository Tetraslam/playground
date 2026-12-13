"""daughters — evolve a Qurwenyan proto-language into a family, then reconstruct it blind.

Two halves, and the second never sees the first:

  1. HISTORY. qurwen invents a proto-lexicon. A random family tree splits it into
     daughter languages; every branch gets its own ordered sound changes drawn from
     a bank of typologically real ones (intervocalic voicing, palatalization before
     front vowels, apocope, rhotacism, q > ʔ, monophthongization, ...). Each rule is
     regular and exceptionless, like the Neogrammarians promised.

  2. THE COMPARATIVE METHOD. Given only the daughters' word lists, infer the family
     tree (UPGMA over feature-weighted edit distance), progressively align every
     cognate set along that tree, then reconstruct each proto-segment by weighted
     Sankoff parsimony with directional costs (lenition is cheap, un-lenition is
     not; things fall out of words more often than they fall in). Score it against
     the truth, and against a naive majority vote.

The fun part is where it fails: a merger that happened above every daughter is
gone forever, and the method confidently reconstructs the merged sound. That is
also what happens to real historical linguists.

    uv run python toys/daughters/main.py                       # seed "qurwen"
    uv run python toys/daughters/main.py --seed ember -L 7 -n 60
    uv run python toys/daughters/main.py --trace moth          # one word's history
    uv run python toys/daughters/main.py --svg out.svg         # poster

Stdlib only. Deterministic given --seed.
"""

from __future__ import annotations

import argparse
import importlib.util
import os
import sys
from dataclasses import dataclass, field
from pathlib import Path

# --- compose with the qurwen toy: it invents the proto-words ----------------
_QPATH = Path(__file__).resolve().parent.parent / "qurwen" / "main.py"
_spec = importlib.util.spec_from_file_location("qurwen_main", _QPATH)
qurwen = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(qurwen)  # type: ignore[union-attr]
Rng = qurwen.Rng

GLOSSES = (
    "water fire stone moth star river ash bone eye hand blood moon night salt wind "
    "tree root seed bird fish snow cloud ember tooth tongue name road dust milk "
    "thorn smoke wolf egg horn sleep song mother elder rain hollow shadow lake "
    "frost tide bloom grief vow loom rune veil spire hearth dawn"
).split()

# --- segments and features ---------------------------------------------------
PLACES = ["lab", "den", "alv", "post", "pal", "vel", "uvu", "glot"]
# seg: (place, manner, voiced)
CONS: dict[str, tuple[str, str, int]] = {
    "p": ("lab", "stop", 0), "b": ("lab", "stop", 1), "f": ("lab", "fric", 0),
    "v": ("lab", "fric", 1), "m": ("lab", "nas", 1), "w": ("lab", "glide", 1),
    "θ": ("den", "fric", 0), "ð": ("den", "fric", 1),
    "t": ("alv", "stop", 0), "d": ("alv", "stop", 1), "s": ("alv", "fric", 0),
    "z": ("alv", "fric", 1), "n": ("alv", "nas", 1), "l": ("alv", "liq", 1),
    "r": ("alv", "liq", 1),
    "ʃ": ("post", "fric", 0), "ʒ": ("post", "fric", 1), "tʃ": ("post", "affr", 0),
    "dʒ": ("post", "affr", 1), "j": ("pal", "glide", 1),
    "k": ("vel", "stop", 0), "g": ("vel", "stop", 1), "x": ("vel", "fric", 0),
    "ɣ": ("vel", "fric", 1), "ŋ": ("vel", "nas", 1),
    "q": ("uvu", "stop", 0), "χ": ("uvu", "fric", 0),
    "h": ("glot", "fric", 0), "ʔ": ("glot", "stop", 0),
}  # fmt: skip
# seg: (height 0..3, backness 0..2, weight 1 short / 2 long / 3 diphthong)
VOWS: dict[str, tuple[int, int, int]] = {
    "i": (0, 0, 1), "e": (1, 0, 1), "ɛ": (2, 0, 1), "a": (3, 1, 1), "ə": (2, 1, 1),
    "o": (1, 2, 1), "ɔ": (2, 2, 1), "u": (0, 2, 1),
    "iː": (0, 0, 2), "eː": (1, 0, 2), "aː": (3, 1, 2), "oː": (1, 2, 2), "uː": (0, 2, 2),
    "eɪ": (1, 0, 3), "aʊ": (3, 1, 3),
}  # fmt: skip
INVENTORY = list(CONS) + list(VOWS)
GAP = "∅"
INDEL = 0.6
STOPS_TO_FRIC = {"p": "f", "b": "v", "t": "θ", "d": "ð", "k": "x", "g": "ɣ", "q": "χ"}
VOICE = {"p": "b", "t": "d", "k": "g", "f": "v", "θ": "ð", "s": "z", "x": "ɣ", "ʃ": "ʒ", "tʃ": "dʒ"}
DEVOICE = {v: k for k, v in VOICE.items()}
FRONT = {"i", "e", "ɛ", "iː", "eː", "eɪ", "j"}


def is_v(s: str) -> bool:
    return s in VOWS


def is_c(s: str) -> bool:
    return s in CONS


def tokenize(ipa: str) -> list[str]:
    s = ipa.replace("ˈ", "").replace(".", "")
    out, i = [], 0
    while i < len(s):
        two = s[i : i + 2]
        if two in VOWS or two in CONS:
            out.append(two)
            i += 2
        else:
            out.append(s[i])
            i += 1
    return out


def dist(a: str, b: str) -> float:
    """Symmetric phonetic distance in [0, 1]; GAP vs anything = INDEL."""
    if a == b:
        return 0.0
    if a == GAP or b == GAP:
        return INDEL
    if is_c(a) and is_c(b):
        pa, ma, va = CONS[a]
        pb, mb, vb = CONS[b]
        d = min(0.36, 0.12 * abs(PLACES.index(pa) - PLACES.index(pb)))
        if ma != mb:
            near = {ma, mb} <= {"stop", "affr", "fric"} or {ma, mb} <= {"liq", "glide"}
            d += 0.18 if near else 0.34
        d += 0.14 * (va != vb)
        return min(d, 1.0) or 0.1  # l vs r share every feature here; keep them distinct
    if is_v(a) and is_v(b):
        ha, ba, wa = VOWS[a]
        hb, bb, wb = VOWS[b]
        return min(1.0, 0.12 * abs(ha - hb) + 0.12 * abs(ba - bb) + 0.14 * (wa != wb))
    return 1.0


# --- sound changes -----------------------------------------------------------
@dataclass
class Rule:
    notation: str
    mapping: dict[str, str]  # seg -> seg ("" deletes)
    env: str  # "", "V_V", "_#", "#_", "_C", "_F", "C_#", "_V", "#_C", "_N"
    insert: str = ""  # for prothesis: ∅ > insert / #_sC

    def applies_at(self, w: list[str], i: int) -> bool:
        prev = w[i - 1] if i > 0 else "#"
        nxt = w[i + 1] if i + 1 < len(w) else "#"
        return {
            "": True,
            "V_V": is_v(prev) and is_v(nxt),
            "_#": nxt == "#",
            "#_": prev == "#",
            "_C": is_c(nxt),
            "_F": nxt in FRONT,
            "C_#": nxt == "#" and is_c(prev),
            "_V": is_v(nxt),
            "#_C": prev == "#" and is_c(nxt),
            "_N": nxt in ("m", "n", "ŋ"),
        }[self.env]

    def apply(self, w: list[str]) -> list[str]:
        if self.insert:
            if len(w) > 1 and w[0] == "s" and is_c(w[1]):
                return [self.insert, *w]
            return w
        out: list[str] = []
        for i, s in enumerate(w):
            if s in self.mapping and self.applies_at(w, i):
                if self.mapping[s]:
                    out.append(self.mapping[s])
                if s in VOWS and not self.mapping[s] and sum(map(is_v, w)) < 2:
                    out.append(s)  # never delete a word's only vowel
            else:
                out.append(s)
        # degeminate, and refuse to leave a vowelless word
        out = [s for i, s in enumerate(out) if i == 0 or s != out[i - 1]]
        return out if any(map(is_v, out)) else w


def _note(mapping: dict[str, str], env: str) -> str:
    lhs = " ".join(mapping)
    rhs = " ".join(v or GAP for v in mapping.values())
    pretty = {"_F": "_[+front]", "_C": "_C", "_N": "_[+nasal]"}.get(env, env)
    return f"{lhs} > {rhs}" + (f" / {pretty}" if env else "")


def random_rule(rng: Rng) -> Rule:
    def pick(xs):
        return xs[int(rng.rand() * len(xs))]

    def sub(m, env="", note=""):
        return Rule(note or _note(m, env), m, env)

    kind = pick(
        "voice spirant devoice apocope palatal hloss qglot qvel xh theta mono short "
        "raise merge nasassim rhot lr initclus finn prothesis wv syncope debuc".split()
    )
    if kind == "voice":
        return sub({k: VOICE[k] for k in ("p", "t", "k", "s", "θ")}, "V_V")
    if kind == "spirant":
        return sub({"b": "v", "d": "ð", "g": "ɣ"}, "V_V")
    if kind == "devoice":
        m = {k: v for k, v in DEVOICE.items() if k in ("b", "d", "g", "v", "z", "ð")}
        return sub(m, "_#", "[+voi −son] > [−voi] / _#")
    if kind == "apocope":
        return sub({v: "" for v in ("a", "e", "i", "o", "u", "ə")}, "C_#", "V > ∅ / C_#")
    if kind == "palatal":
        return sub(pick([{"k": "tʃ", "g": "dʒ"}, {"t": "tʃ", "d": "dʒ", "s": "ʃ"}]), "_F")
    if kind == "hloss":
        return sub({"h": ""})
    if kind == "qglot":
        return sub({"q": "ʔ"})
    if kind == "qvel":
        return sub({"q": "k", "χ": "x"})
    if kind == "xh":
        return sub({"x": "h"}, pick(["", "#_", "V_V"]))
    if kind == "theta":
        return sub({"θ": pick(["t", "f", "s"]), "ð": pick(["d", "v", "z"])})
    if kind == "mono":
        return sub(pick([{"eɪ": "e", "aʊ": "o"}, {"eɪ": "iː", "aʊ": "oː"}]))
    if kind == "short":
        return sub({"iː": "i", "uː": "u", "eː": "e", "oː": "o", "aː": "a"}, "", "Vː > V")
    if kind == "raise":
        return sub(pick([{"e": "i", "o": "u"}, {"ɛ": "e", "ɔ": "o"}]), pick(["", "_N"]))
    if kind == "merge":
        return sub(pick([{"ɛ": "e"}, {"ɛ": "a"}, {"o": "u"}, {"a": "ɔ"}]))
    if kind == "nasassim":
        return Rule("n > m ŋ / _[lab vel]", {"n": "n"}, "")  # resolved below
    if kind == "rhot":
        return sub({"s": "r", "z": "r"}, "V_V")
    if kind == "lr":
        return sub(pick([{"l": "r"}, {"r": "l"}]))
    if kind == "initclus":
        m = {c: "" for c in CONS if CONS[c][1] in ("stop", "fric")}
        return sub(m, "#_C", "[−son] > ∅ / #_C")
    if kind == "finn":
        return sub({"n": "", "m": ""}, "_#")
    if kind == "prothesis":
        return Rule("∅ > e / #_sC", {}, "", insert="e")
    if kind == "wv":
        return sub(pick([{"w": "v"}, {"j": "ʒ"}, {"w": "v", "j": "ʒ"}]))
    if kind == "syncope":
        return Rule("V > ∅ / VC_CV", {"a": "", "e": "", "i": "", "o": "", "u": ""}, "syncope")
    return sub({"s": "h", "f": "h"}, pick(["_C", "_#"]))  # debuccalization


def apply_rule(rule: Rule, w: list[str]) -> list[str]:
    if rule.notation.startswith("n > m"):  # place assimilation needs the next segment
        out = list(w)
        for i in range(len(w) - 1):
            if w[i] == "n" and is_c(w[i + 1]):
                p = CONS[w[i + 1]][0]
                out[i] = {"lab": "m", "vel": "ŋ", "uvu": "ŋ"}.get(p, "n")
        return out
    if rule.env == "syncope":  # medial vowel between single consonants, not first syllable
        vi = [i for i, s in enumerate(w) if is_v(s)]
        for i in vi[1:-1]:
            if (
                1 < i < len(w) - 2
                and is_c(w[i - 1])
                and is_c(w[i + 1])
                and is_v(w[i - 2])
                and is_v(w[i + 2])
            ):
                return w[:i] + w[i + 1 :]
        return w
    return rule.apply(w)


# --- the true history --------------------------------------------------------
@dataclass
class Node:
    name: str
    lex: dict[str, list[str]]
    rules: list[Rule] = field(default_factory=list)
    kids: list[Node] = field(default_factory=list)
    trace: dict[str, list[tuple[str, str]]] = field(default_factory=dict)
    lineage: list[Rule] = field(default_factory=list)

    def leaves(self) -> list[Node]:
        return [self] if not self.kids else [x for k in self.kids for x in k.leaves()]


def descend(parent: Node, name: str, rng: Rng, nrules: tuple[int, int], seen: set[str]) -> Node:
    lo, hi = nrules
    want = lo + int(rng.rand() * (hi - lo + 1))
    lex = {g: list(w) for g, w in parent.lex.items()}
    node = Node(name, lex, lineage=parent.lineage + parent.rules)
    tries = 0
    while len(node.rules) < want and tries < 200:
        tries += 1
        r = random_rule(rng)
        past = node.lineage + node.rules
        if any(r.notation == q.notation for q in past):
            continue  # a change can only happen once per line of descent
        if any(r.mapping and {v: k for k, v in r.mapping.items()} == q.mapping for q in past):
            continue  # no undoing an ancestor's merger (r > l then l > r)
        if r.notation in seen and rng.rand() < 0.6:
            continue  # parallel innovation happens, but rarely
        seen.add(r.notation)
        new = {g: apply_rule(r, w) for g, w in lex.items()}
        changed = [g for g in lex if new[g] != lex[g]]
        if len(changed) < 2:  # only keep changes that actually touch the lexicon
            continue
        for g in changed:
            node.trace.setdefault(g, []).append((r.notation, fmt(new[g])))
        node.rules.append(r)
        lex = new
    node.lex = lex
    return node


def make_family(seed: str, nlang: int, nwords: int, nrules: tuple[int, int]) -> Node:
    rng = Rng(seed + "/history")
    glosses = GLOSSES[:nwords]
    proto = {g: tokenize(qurwen.generate(Rng(f"{seed}/{g}"), 2, 3)[1]) for g in glosses}
    proto = {g: [s for i, s in enumerate(w) if i == 0 or s != w[i - 1]] for g, w in proto.items()}
    root = Node("Proto-Qurwenyan", proto)
    used: set[str] = set()
    seen: set[str] = set()

    def lang_name() -> str:
        while True:
            w, _ = qurwen.generate(Rng(f"{seed}/lang/{len(used)}/{rng.rand()}"), 2, 2)
            if w not in used and len(w) <= 9:
                used.add(w)
                return w.capitalize()

    frontier = [root]
    while len(root.leaves()) < nlang:
        # split shallow nodes first-ish so the tree is not a caterpillar
        frontier.sort(key=lambda n: n.name.count("·"))
        i = int(rng.rand() * min(len(frontier), 2))
        p = frontier.pop(i)
        for k in range(2):
            kid = descend(p, p.name + "·" + "ab"[k], rng, nrules, seen)
            p.kids.append(kid)
            frontier.append(kid)
    for leaf in root.leaves():
        leaf.name = lang_name()
    for n in _walk(root):
        if n.kids and n is not root:
            n.name = "·"
    return root


def _walk(n: Node):
    yield n
    for k in n.kids:
        yield from _walk(k)


def fmt(w: list[str]) -> str:
    return "".join(w) if w else GAP


# --- the comparative method (blind) ------------------------------------------
def edit(a: list[str], b: list[str]) -> float:
    m, n = len(a), len(b)
    D = [[0.0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        D[i][0] = i * INDEL
    for j in range(1, n + 1):
        D[0][j] = j * INDEL
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            D[i][j] = min(
                D[i - 1][j] + INDEL, D[i][j - 1] + INDEL, D[i - 1][j - 1] + dist(a[i - 1], b[j - 1])
            )
    return D[m][n]


def ndist(a: list[str], b: list[str]) -> float:
    return edit(a, b) / max(len(a), len(b), 1)


@dataclass
class Tree:  # inferred tree over leaf indices
    leaves: list[int]
    kids: list[Tree] = field(default_factory=list)


def upgma(langs: list[dict[str, list[str]]]) -> Tree:
    n = len(langs)
    gl = list(langs[0])
    D = {
        (i, j): sum(ndist(langs[i][g], langs[j][g]) for g in gl) / len(gl)
        for i in range(n)
        for j in range(n)
        if i < j
    }
    clusters = {i: Tree([i]) for i in range(n)}

    def d(a: Tree, b: Tree) -> float:
        return sum(D[min(x, y), max(x, y)] for x in a.leaves for y in b.leaves) / (
            len(a.leaves) * len(b.leaves)
        )

    nxt = n
    while len(clusters) > 1:
        keys = list(clusters)
        a, b = min(
            ((x, y) for i, x in enumerate(keys) for y in keys[i + 1 :]),
            key=lambda p: d(clusters[p[0]], clusters[p[1]]),
        )
        A, B = clusters.pop(a), clusters.pop(b)
        clusters[nxt] = Tree(A.leaves + B.leaves, [A, B])
        nxt += 1
    return next(iter(clusters.values()))


def fitch(adj: dict[int, list[int]], cols: list[tuple[str, ...]], n: int) -> int:
    """Unweighted parsimony length of an unrooted tree: every change counts once.
    Groups that share an innovation are cheaper together; that is subgrouping."""

    def post(v: int, parent: int) -> tuple[list[set], int]:
        if v < n:
            return [{col[v]} for col in cols], 0
        kids = [post(u, v) for u in adj[v] if u != parent]
        (a, ca), (b, cb) = kids
        out, cost = [], ca + cb
        for x, y in zip(a, b, strict=True):
            if x & y:
                out.append(x & y)
            else:
                out.append(x | y)
                cost += 1
        return out, cost

    sets, cost = post(adj[0][0], 0)
    return cost + sum(cols[i][0] not in s for i, s in enumerate(sets))


def search_tree(cols: list[tuple[str, ...]], n: int, beam: int = 40) -> dict[int, list[int]]:
    """Stepwise addition with a beam: insert each language into every edge of the best
    partial trees so far, keep the most parsimonious."""
    cols = [c for c in cols if len(set(c)) > 1]
    trees = [{0: [n], 1: [n], 2: [n], n: [0, 1, 2]}]
    for k in range(3, n):
        cand = []
        for adj in trees:
            for u in adj:
                for v in adj[u]:
                    if u < v:
                        w = n + k  # fresh internal id
                        a = {x: list(ys) for x, ys in adj.items()}
                        a[u][a[u].index(v)] = w
                        a[v][a[v].index(u)] = w
                        a[w], a[k] = [u, v, k], [w]
                        cand.append(a)
        sub = [c[: k + 1] for c in cols]
        scored = sorted(cand, key=lambda a: fitch(a, sub, n))
        trees = scored[:beam]
    return trees[0]


def rootings(adj: dict[int, list[int]], n: int) -> list[Tree]:
    def build(v: int, parent: int) -> Tree:
        if v < n:
            return Tree([v])
        kids = [build(u, v) for u in adj[v] if u != parent]
        return Tree([x for k in kids for x in k.leaves], kids)

    out = []
    for u in adj:
        for v in adj[u]:
            if u < v:
                a, b = build(u, v), build(v, u)
                out.append(Tree(a.leaves + b.leaves, [a, b]))
    return out


def root_cost(t: Tree, cols: list[dict[int, str]]) -> float:
    """Directional Sankoff length. Sound change has a grain (lenition, loss,
    palatalization run one way), so the cheapest root is where history began."""
    total = 0.0
    for col in cols:
        segs = set(col.values()) | {GAP}
        states = [s for s in STATES if min(COST[s, y] for y in segs) < 0.45]

        def rec(x: Tree, col=col, states=states) -> dict[str, float]:
            if not x.kids:
                return {col.get(x.leaves[0], GAP): 0.0}
            kc = [rec(k) for k in x.kids]
            return {
                st: sum(min(COST[st, y] + cy for y, cy in c.items()) for c in kc) for st in states
            }

        total += min(rec(t).values())
    return total


def infer_tree(langs: list[dict[str, list[str]]]) -> Tree:
    n = len(langs)
    if n < 3:
        return upgma(langs)
    guide = upgma(langs)
    aligned = [align(guide, [lex[g] for lex in langs]) for g in langs[0]]
    flat = [tuple(c.get(i, GAP) for i in range(n)) for cols in aligned for c in cols]
    adj = search_tree(flat, n)
    cols = [c for cols in aligned for c in cols if len(set(c.values())) > 1]
    return min(rootings(adj, n), key=lambda t: root_cost(t, cols))


def clades(t, key) -> set[frozenset]:
    out = set()

    def rec(x):
        ls = frozenset(key(x))
        if 1 < len(ls):
            out.add(ls)
        for k in x.kids:
            rec(k)

    rec(t)
    return out


def align(t: Tree, words: list[list[str]]) -> list[dict[int, str]]:
    """Progressive alignment of a cognate set along the inferred tree. A column maps
    leaf index -> segment (GAP when that daughter has nothing there)."""
    if not t.kids:
        return [{t.leaves[0]: s} for s in words[t.leaves[0]]]
    A, B = align(t.kids[0], words), align(t.kids[1], words)
    la, lb = t.kids[0].leaves, t.kids[1].leaves

    def colcost(ca, cb):
        return sum(dist(ca.get(x, GAP), cb.get(y, GAP)) for x in la for y in lb) / (
            len(la) * len(lb)
        )

    def gapcost(c, side):
        return sum(INDEL for x in side if c.get(x, GAP) != GAP) / len(side)

    m, n = len(A), len(B)
    D = [[0.0] * (n + 1) for _ in range(m + 1)]
    P = [[""] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        D[i][0], P[i][0] = D[i - 1][0] + gapcost(A[i - 1], la), "u"
    for j in range(1, n + 1):
        D[0][j], P[0][j] = D[0][j - 1] + gapcost(B[j - 1], lb), "l"
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            D[i][j], P[i][j] = min(
                (D[i - 1][j - 1] + colcost(A[i - 1], B[j - 1]), "d"),
                (D[i - 1][j] + gapcost(A[i - 1], la), "u"),
                (D[i][j - 1] + gapcost(B[j - 1], lb), "l"),
            )
    cols, i, j = [], m, n
    while i or j:
        p = P[i][j]
        if p == "d":
            cols.append({**A[i - 1], **B[j - 1]})
            i, j = i - 1, j - 1
        elif p == "u":
            cols.append(dict(A[i - 1]))
            i -= 1
        else:
            cols.append(dict(B[j - 1]))
            j -= 1
    return cols[::-1]


def survey(n: int = 6000) -> dict[tuple[str, str], int]:
    """A typological survey: tally which way x > y runs across thousands of sound
    changes from *other*, unrelated worlds (fresh draws from the rule bank). This
    is the reconstructor's only prior, the way a linguist knows that k > tʃ before
    i is everywhere and tʃ > k is not."""
    rng, tally = Rng("typology/elsewhere"), {}
    for _ in range(n):
        r = random_rule(rng)
        pairs = list(r.mapping.items())
        if r.notation.startswith("n > m"):
            pairs = [("n", "m"), ("n", "ŋ")]
        if r.insert:
            pairs = [("", r.insert)]
        for x, y in pairs:
            key = (x or GAP, y or GAP)
            tally[key] = tally.get(key, 0) + 1
    return tally


TYPOLOGY = survey()


def directed(x: str, y: str) -> float:
    """Cost of parent segment x becoming child y: phonetic distance, scaled by how
    often the survey saw this change run this way versus the reverse."""
    if x == y:
        return 0.0
    fwd, back = TYPOLOGY.get((x, y), 0), TYPOLOGY.get((y, x), 0)
    p = (fwd + 0.5) / (fwd + back + 1)
    return dist(x, y) * (1.6 - 1.1 * p)


STATES = INVENTORY + [GAP]
COST = {(x, y): directed(x, y) for x in STATES for y in STATES}


def sankoff(t: Tree, col: dict[int, str]) -> str:
    INF = 1e9

    def rec(x: Tree) -> dict[str, float]:
        if not x.kids:
            s = col.get(x.leaves[0], GAP)
            return {st: (0.0 if st == s else INF) for st in STATES}
        kc = [rec(k) for k in x.kids]
        return {st: sum(min(COST[st, y] + c[y] for y in STATES) for c in kc) for st in STATES}

    root = rec(t)
    return min(STATES, key=lambda s: (root[s], s == GAP))


def reconstruct(t: Tree, words: list[list[str]]) -> list[str]:
    return [s for s in (sankoff(t, c) for c in align(t, words)) if s != GAP]


def majority(t: Tree, words: list[list[str]]) -> list[str]:
    out = []
    for c in align(t, words):
        vals = [c.get(i, GAP) for i in range(len(words))]
        best = max(sorted(set(vals)), key=vals.count)
        if best != GAP:
            out.append(best)
    return out


# --- output ------------------------------------------------------------------
COLOR = sys.stdout.isatty() and not os.environ.get("NO_COLOR")
ROSE, DUST, SMOKE, PAPER, SAGE = (
    (196, 139, 159),
    (216, 167, 177),
    (138, 133, 144),
    (233, 226, 220),
    (159, 184, 163),
)


def c(rgb, s: str) -> str:
    return f"\x1b[38;2;{rgb[0]};{rgb[1]};{rgb[2]}m{s}\x1b[0m" if COLOR else s


def show_tree(n: Node, prefix: str = "", last: bool = True, top: bool = True) -> list[str]:
    rules = "  ".join(c(SMOKE, f"[{r.notation}]") for r in n.rules)
    label = c(ROSE, "*" + n.name) if top else (c(DUST, n.name) if not n.kids else c(SMOKE, "┐"))
    lines = (
        [label]
        if top
        else [prefix + ("└─ " if last else "├─ ") + (rules + "  " if rules else "") + label]
    )
    sub = "" if top else prefix + ("   " if last else "│  ")
    for i, k in enumerate(n.kids):
        lines += show_tree(k, sub, i == len(n.kids) - 1, False)
    return lines


def run(args) -> dict:
    root = make_family(args.seed, args.languages, args.words, (args.min_rules, args.max_rules))
    leaves = root.leaves()
    langs = [lf.lex for lf in leaves]
    glosses = list(root.lex)
    inferred = infer_tree(langs)
    true_t = clades(root, lambda x: [leaves.index(lf) for lf in x.leaves()])
    true_t.discard(frozenset(range(len(leaves))))
    got_t = clades(inferred, lambda x: x.leaves)
    got_t.discard(frozenset(range(len(leaves))))
    tree_hits = len(true_t & got_t)

    def as_tree(n: Node) -> Tree:
        return Tree([leaves.index(lf) for lf in n.leaves()], [as_tree(k) for k in n.kids])

    used = as_tree(root) if args.oracle_tree else inferred
    rows = []
    for g in glosses:
        ws = [lex[g] for lex in langs]
        rec, maj = reconstruct(used, ws), majority(used, ws)
        rows.append((g, root.lex[g], ws, rec, maj))
    return dict(root=root, leaves=leaves, inferred=inferred, rows=rows,
                tree=(tree_hits, len(true_t)))  # fmt: skip


def score(rows, idx) -> tuple[float, float]:
    exact = sum(r[1] == r[idx] for r in rows) / len(rows)
    seg = 1 - sum(ndist(r[1], r[idx]) for r in rows) / len(rows)
    return exact, seg


def report(res, args) -> None:
    root, leaves, rows = res["root"], res["leaves"], res["rows"]
    print(c(PAPER, f"daughters · seed {args.seed!r} · {len(leaves)} languages · {len(rows)} words"))
    print()
    print(c(SMOKE, "the true history (hidden from the reconstruction)"))
    print("\n".join(show_tree(root)))
    print()
    w = [max(len(lf.name), *(len(fmt(lf.lex[g])) for g, *_ in rows[: args.show])) for lf in leaves]
    tw = max(len(fmt(r[1])) for r in rows[: args.show]) + 1
    head = f"{'':8} {'*truth':{tw}} " + " ".join(
        f"{lf.name:<{w[i]}}" for i, lf in enumerate(leaves)
    )
    print(c(SMOKE, head + "  *reconstructed"))
    for g, true, ws, rec, _ in rows[: args.show]:
        ok = rec == true
        cells = " ".join(f"{fmt(x):<{w[i]}}" for i, x in enumerate(ws))
        mark = c(SAGE, "*" + fmt(rec) + "  ✓") if ok else c(ROSE, "*" + fmt(rec) + "  ✗")
        print(f"{c(SMOKE, f'{g:8}')} {c(DUST, f'*{fmt(true):{tw - 1}}')} {cells}  {mark}")
    if len(rows) > args.show:
        print(c(SMOKE, f"… {len(rows) - args.show} more"))
    print()
    th, tn = res["tree"]
    e1, s1 = score(rows, 3)
    e0, s0 = score(rows, 4)
    tree_src = "true tree (oracle)" if args.oracle_tree else "inferred tree"
    print(
        f"family tree   {c(PAPER, f'{th}/{tn}')} clades recovered (parsimony + directional rooting)"
    )
    print(
        f"comparative   {c(SAGE, f'{e1:5.0%}')} words exact · {s1:5.1%} segments  ({tree_src} + Sankoff)"
    )
    print(f"majority vote {c(ROSE, f'{e0:5.0%}')} words exact · {s0:5.1%} segments  (baseline)")


def trace(res, gloss: str) -> None:
    root = res["root"]
    if gloss not in root.lex:
        sys.exit(f"no gloss {gloss!r}; try one of: {' '.join(root.lex)}")

    width = max(len(fmt(n.lex[gloss])) for n in _walk(root)) + 2

    def rec(n: Node, prefix: str, last: bool, top: bool):
        conn = "" if top else ("└─ " if last else "├─ ")
        who = n.name if n.name != "·" else ""
        steps = ", ".join(note for note, _ in n.trace.get(gloss, []))
        steps = f"← {steps}" if steps else ""
        word = fmt(n.lex[gloss])
        line = (
            f"{prefix}{conn}{c(PAPER, f'{word:<{width}}')}{c(DUST, f'{who:<16}')}{c(SMOKE, steps)}"
        )
        print(line.rstrip())
        sub = "" if top else prefix + ("   " if last else "│  ")
        for i, k in enumerate(n.kids):
            rec(k, sub, i == len(n.kids) - 1, False)

    print(c(SMOKE, f"'{gloss}' through time"))
    rec(root, "", True, True)
    row = next(r for r in res["rows"] if r[0] == gloss)
    print(c(SMOKE, "reconstructed: ") + c(SAGE if row[3] == row[1] else ROSE, "*" + fmt(row[3])))


# --- poster ------------------------------------------------------------------
def svg(res, args, path: str) -> None:
    root, leaves, rows = res["root"], res["leaves"], res["rows"]
    hx = "#{:02x}{:02x}{:02x}".format
    rose, dust, smoke, paper, sage = (hx(*x) for x in (ROSE, DUST, SMOKE, PAPER, SAGE))
    W, top, rowh = 1600, 150, 92
    tree_h = rowh * len(leaves)
    nshow = min(len(rows), 14)
    H = top + tree_h + 120 + nshow * 30 + 110
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
        '<defs><pattern id="g" width="4" height="4" patternUnits="userSpaceOnUse">'
        '<rect width="1" height="1" fill="#2a262b"/><rect x="2" y="2" width="1" height="1" fill="#252226"/>'
        "</pattern></defs>",
        f'<rect width="{W}" height="{H}" fill="#1b191c"/><rect width="{W}" height="{H}" fill="url(#g)"/>',
        '<style>text{font-family:"DejaVu Sans Mono",monospace}</style>',
        f'<text x="60" y="78" fill="{paper}" font-size="44" letter-spacing="2">daughters</text>',
        f'<text x="62" y="112" fill="{smoke}" font-size="16">one Qurwenyan proto-language, '
        f"{len(leaves)} descendants, {len(rows)} cognate sets · seed “{args.seed}”</text>",
    ]
    # dendrogram: x by depth, y by leaf order
    ypos: dict[int, float] = {}
    for i, lf in enumerate(leaves):
        ypos[id(lf)] = top + rowh * i + rowh / 2

    def dep(n: Node, d=0) -> dict[int, int]:
        m = {id(n): d}
        for k in n.kids:
            m.update(dep(k, d + 1))
        return m

    dmap = dep(root)
    maxd = max(dmap.values())
    x0, x1 = 150, 800
    X = {k: x0 + (x1 - x0) * v / maxd for k, v in dmap.items()}
    for lf in leaves:
        X[id(lf)] = x1

    def place(n: Node) -> float:
        if n.kids:
            ys = [place(k) for k in n.kids]
            ypos[id(n)] = sum(ys) / len(ys)
        return ypos[id(n)]

    place(root)
    for n in _walk(root):
        for k in n.kids:
            px, py, kx, ky = X[id(n)], ypos[id(n)], X[id(k)], ypos[id(k)]
            out.append(f'<path d="M{px:.0f},{py:.0f} V{ky:.0f} H{kx:.0f}" stroke="{rose}" '
                       f'stroke-opacity="0.75" stroke-width="2" fill="none"/>')  # fmt: skip
            for j, r in enumerate(k.rules):
                out.append(f'<text x="{px + 14:.0f}" y="{ky - 8 - 15 * (len(k.rules) - 1 - j):.0f}" '
                           f'fill="{smoke}" font-size="12">{esc(r.notation)}</text>')  # fmt: skip
        out.append(
            f'<circle cx="{X[id(n)]:.0f}" cy="{ypos[id(n)]:.0f}" r="{6 if n is root else 4}" fill="{rose}"/>'
        )
    out.append(
        f'<text x="{x0 - 12}" y="{ypos[id(root)] + 5:.0f}" fill="{rose}" font-size="15" text-anchor="end">*proto</text>'
    )
    sample = [r[0] for r in rows[:5]]
    colx, x = [], x1 + 170.0
    for g in sample:
        colx.append(x)
        x += 9.1 * max(len(g), *(len(fmt(lf.lex[g])) for lf in leaves)) + 22
        if x > W - 40:
            colx.pop()
            break
    sample = sample[: len(colx)]
    for g, cx in zip(sample, colx, strict=True):
        out.append(f'<text x="{cx:.0f}" y="{top - 4}" fill="{smoke}" font-size="12">{g}</text>')
    for lf in leaves:
        y = ypos[id(lf)]
        out.append(
            f'<text x="{x1 + 18}" y="{y + 7:.0f}" fill="{dust}" font-size="22">{lf.name}</text>'
        )
        for g, cx in zip(sample, colx, strict=True):
            out.append(
                f'<text x="{cx:.0f}" y="{y + 6:.0f}" fill="{paper}" font-size="15" '
                f'opacity="0.85">{esc(fmt(lf.lex[g]))}</text>'
            )
    # reconstruction table
    ty = top + tree_h + 70
    out.append(
        f'<line x1="60" x2="{W - 60}" y1="{ty - 40}" y2="{ty - 40}" stroke="{smoke}" stroke-opacity="0.4"/>'
    )
    out.append(f'<text x="60" y="{ty}" fill="{smoke}" font-size="14">gloss</text>'
               f'<text x="200" y="{ty}" fill="{smoke}" font-size="14">truth</text>'
               f'<text x="400" y="{ty}" fill="{smoke}" font-size="14">reconstructed blind</text>'
               f'<text x="700" y="{ty}" fill="{smoke}" font-size="14">reflexes</text>')  # fmt: skip
    for i, (g, true, ws, rec, _) in enumerate(rows[:nshow]):
        y = ty + 32 + 30 * i
        ok = rec == true
        out.append(f'<text x="60" y="{y}" fill="{smoke}" font-size="16">{g}</text>')
        out.append(f'<text x="200" y="{y}" fill="{dust}" font-size="18">*{esc(fmt(true))}</text>')
        out.append(f'<text x="400" y="{y}" fill="{sage if ok else rose}" font-size="18">'
                   f'*{esc(fmt(rec))} {"✓" if ok else "✗"}</text>')  # fmt: skip
        out.append(f'<text x="700" y="{y}" fill="{paper}" font-size="15" opacity="0.7">'
                   f'{esc("  ".join(fmt(w) for w in ws))}</text>')  # fmt: skip
    e1, _ = score(rows, 3)
    e0, _ = score(rows, 4)
    th, tn = res["tree"]
    fy = H - 50
    out.append(f'<text x="60" y="{fy}" fill="{paper}" font-size="17">comparative method '
               f'<tspan fill="{sage}">{e1:.0%}</tspan> exact · majority vote '
               f'<tspan fill="{rose}">{e0:.0%}</tspan> · tree {th}/{tn} clades recovered</text>')  # fmt: skip
    out.append("</svg>")
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("\n".join(out))


def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def bench(args) -> None:
    tot = [0.0, 0.0, 0.0, 0.0]
    for k in range(args.bench):
        args.seed = f"bench{k}"
        res = run(args)
        th, tn = res["tree"]
        e1, s1 = score(res["rows"], 3)
        e0, s0 = score(res["rows"], 4)
        for i, v in enumerate((th / max(tn, 1), e1, e0, s1 - s0)):
            tot[i] += v / args.bench
        print(f"bench{k:<3} tree {th}/{tn}  comparative {e1:4.0%}  majority {e0:4.0%}", flush=True)
    print(
        f"mean over {args.bench}: clades {tot[0]:.0%} · comparative {tot[1]:.0%} words exact"
        f" · majority {tot[2]:.0%}"
    )


def main() -> None:
    ap = argparse.ArgumentParser(description="Evolve a proto-language, then reconstruct it blind.")
    ap.add_argument("--seed", default="qurwen")
    ap.add_argument("-L", "--languages", type=int, default=6)
    ap.add_argument(
        "-n", "--words", type=int, default=40, help=f"cognate sets (max {len(GLOSSES)})"
    )
    ap.add_argument("--min-rules", type=int, default=1, help="sound changes per branch (min)")
    ap.add_argument("--max-rules", type=int, default=3, help="sound changes per branch (max)")
    ap.add_argument("--oracle-tree", action="store_true", help="reconstruct on the true tree")
    ap.add_argument("--show", type=int, default=16, help="cognate rows to print")
    ap.add_argument("--trace", metavar="GLOSS", help="follow one word down every branch")
    ap.add_argument("--svg", metavar="PATH", help="write a poster")
    ap.add_argument("--bench", type=int, metavar="N", help="sweep N seeds, report mean scores")
    args = ap.parse_args()
    args.words = max(2, min(args.words, len(GLOSSES)))
    args.languages = max(2, args.languages)
    if args.bench:
        bench(args)
        return
    res = run(args)
    if args.trace:
        trace(res, args.trace)
    else:
        report(res, args)
    if args.svg:
        svg(res, args, args.svg)
        print(c(SMOKE, f"poster → {args.svg}"))


if __name__ == "__main__":
    main()
