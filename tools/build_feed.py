"""Build docs/data/feed.json from content/feed/*.txt (cards + text-message stories) and story openings.
Words resolve through content/feed/feed.lex, then the shared lexicon, then the most common reading
across the story sidecars. `python3 tools/build_feed.py` prints anything missing; add it to feed.lex."""
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build as B

FEED = B.ROOT / "content" / "feed"
DROP = {("bien", "des"), ("plus", "que"), ("il", "fait", "chaud")}  # story phrases that misfire here
TYPES = {"fact", "idiom", "slang", "trap", "joke", "riddle", "twist", "dilemma"}


def feed_lexicon():
    forms, phrases, lemmas = B.base_lexicon("fr")
    fc, pc, lc = {}, {}, {}
    for p in sorted((B.LEX / "stories").glob("*.lex")):
        f, ph, lm = B.load_sidecar(p)
        for src, dst in ((f, fc), (ph, pc), (lm, lc)):
            for k, v in src.items():
                dst.setdefault(k, Counter())[json.dumps(v, ensure_ascii=False)] += 1
    top = lambda d: {k: json.loads(c.most_common(1)[0][0]) for k, c in d.items()}
    f, ph, lm = B.load_sidecar(FEED / "feed.lex")
    allp = {k: v for k, v in {**top(pc), **phrases}.items() if k not in DROP}
    return {**top(fc), **forms, **f}, {**allp, **ph}, {**top(lc), **lemmas, **lm}


class Feed:
    def __init__(self):
        self.forms, self.phrases, self.lemmas = feed_lexicon()
        self.used, self.missing, self.errors = {}, {}, []

    def sent(self, text, where):
        """'fr || en' -> {fr, en, tk}"""
        parts = [x.strip() for x in text.split("||")]
        if len(parts) != 2 or not all(parts):
            self.errors.append(f"{where}: expected 'fr || en' in: {text}")
            return None
        fr, en = parts
        toks = []
        for m in B.merge_phrases(B.tokenize(fr), self.phrases):
            e = m["entry"] or self.forms.get(m["key"])
            if not e:
                self.missing.setdefault("F " + m["key"], fr)
                continue
            info = self.lemmas.get(e["l"])
            if not info:
                self.missing.setdefault("L " + e["l"], fr)
                continue
            t = {"s": m["s"], "e": m["e"], "l": e["l"]}
            if e["m"]:
                t["m"] = e["m"]
            toks.append(t)
            self.add_lemma(e["l"], info)
        return {"fr": fr, "en": en, "tk": toks}

    def add_lemma(self, l, info):
        if l not in self.used:
            d = {"g": info["g"], "p": info["p"]}
            art = B.noun_article(l, info)
            if art:
                d["a"], d["x"] = art, info["gender"]
            self.used[l] = d

    def cards(self):
        out, cur, hidden = [], None, False
        for n, line in enumerate((FEED / "cards.txt").read_text(encoding="utf-8").splitlines(), 1):
            line, w = line.strip(), f"cards.txt:{n}"
            if not line or line.startswith("#"):
                continue
            if line.startswith("@"):
                typ, level, emoji = line[1:].split(None, 2)
                if typ not in TYPES:
                    self.errors.append(f"{w}: unknown type {typ}")
                cur, hidden = {"t": typ, "lv": level, "em": emoji, "front": []}, False
                out.append(cur)
            elif line == "---":
                hidden = True
                cur["back"] = []
            elif line.startswith(("o:", "o*:")):
                cur.setdefault("o", [])
                if line.startswith("o*"):
                    cur["a"] = len(cur["o"])
                cur["o"].append(line.split(":", 1)[1].strip())
            elif line.startswith("n:"):
                cur["n"] = line[2:].strip()
            elif line.startswith(">"):
                q, _, r = line[1:].partition("=>")
                cur.setdefault("pick", []).append({"q": self.sent(q, w), "r": self.sent(r, w)})
            else:
                cur["back" if hidden else "front"].append(self.sent(line, w))
        for c in out:
            key = " ".join(s["fr"] for s in c["front"] if s) + " ".join(p["q"]["fr"] for p in c.get("pick", []) if p["q"])
            c["id"] = c["t"][0] + hashlib.sha1(key.encode()).hexdigest()[:8]
            if c["t"] == "idiom" and "a" not in c:
                self.errors.append(f"idiom without a right answer: {key}")
        if len({c["id"] for c in out}) != len(out):
            self.errors.append("duplicate cards")
        return out

    def chats(self):
        out, ser, ep = [], None, None
        for n, line in enumerate((FEED / "chats.txt").read_text(encoding="utf-8").splitlines(), 1):
            line, w = line.strip(), f"chats.txt:{n}"
            if not line:
                continue
            if line.startswith("=="):
                f = [x.strip() for x in line.strip("= ").split("|")]
                ser = dict(zip(("id", "title", "title_en", "lv", "genre", "em", "hook"), f), who={}, eps=[])
                out.append(ser)
            elif line.startswith("# ") and ser and line[2].isdigit():
                _, title, en = [x.strip() for x in line[2:].split("|")]
                ep = {"title": title, "title_en": en, "m": []}
                ser["eps"].append(ep)
            elif line.startswith("#"):
                continue
            elif not ser["eps"]:
                k, name = [x.strip() for x in line.split("=", 1)]
                ser["who"][k] = name
            elif line.startswith(">"):
                q, _, r = line[1:].partition("=>")
                who, _, txt = r.strip().partition(":")
                self.speaker(ser, who, w)
                opt = {"q": self.sent(q, w), "r": {"w": who, **(self.sent(txt, w) or {})}}
                if ep["m"] and "pick" in ep["m"][-1]:
                    ep["m"][-1]["pick"].append(opt)
                else:
                    ep["m"].append({"pick": [opt]})
            else:
                who, _, txt = line.partition(":")
                self.speaker(ser, who, w)
                ep["m"].append({"w": who, **(self.sent(txt, w) or {})})
        return out

    def speaker(self, ser, who, w):
        if who not in ("me", "*") and who not in ser["who"]:
            self.errors.append(f"{w}: unknown speaker '{who}'")

    def openings(self, stories):
        """First lines of each illustrated story, as a teaser that opens the reader."""
        out = []
        for st in stories:
            if not st.get("cover") and st["level"] not in ("A1", "A2"):
                continue
            sents = []
            for s in st["chapters"][0]["paragraphs"][0][:3]:
                tk = []
                for t in s["tk"]:
                    info = st["lemmas"][t["l"]]
                    t = dict(t)
                    if t["l"] not in self.used:
                        self.used[t["l"]] = info
                    elif self.used[t["l"]]["g"] != info["g"]:
                        t.setdefault("g", info["g"])
                    tk.append(t)
                sents.append({"fr": s["fr"], "en": s["en"], "tk": tk})
            out.append({"t": "story", "id": "s-" + st["id"], "sid": st["id"], "lv": st["level"], "title": st["title"],
                        "img": st.get("cover"), "min": max(1, round(st["words"] / 120)), "front": sents})
        return out

    def listening(self, stories, limit=60):
        """Short A1/A2 sentences for 'what did you hear' cards."""
        out, seen = [], set()
        for st in stories:
            if st["level"] not in ("A1", "A2"):
                continue
            pool = [s for ch in st["chapters"] for p in ch["paragraphs"] for s in p
                    if 4 <= B.count_words(s["fr"]) <= 8 and "«" not in s["fr"] and s["fr"] not in seen]
            for s in pool[2::max(3, len(pool) // 5)][:4]:
                seen.add(s["fr"])
                out.append({"fr": s["fr"], "en": s["en"], "lv": st["level"]})
        return out[:limit]


def build(stories):
    f = Feed()
    cards, chats = f.cards(), f.chats()
    errors = f.errors + [f"feed: no lexicon entry for {k!r} in: {v}" for k, v in sorted(f.missing.items())]
    data = {"cards": cards + f.openings(stories), "chats": chats, "listen": f.listening(stories), "lemmas": f.used}
    return data, errors


if __name__ == "__main__":
    f = Feed()
    f.cards(); f.chats()
    if "--gloss" in sys.argv:
        for l, i in sorted(f.used.items()):
            print(f"{l}={i['p'][:4]}:{i['g']}")
    for e in f.errors:
        print("ERROR", e)
    for k, v in sorted(f.missing.items()):
        print(k, "|", v)
