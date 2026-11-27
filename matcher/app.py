"""
Matching microservice for the Lost & Found portal.
Pure Python standard library: no Flask, no scikit-learn, nothing to pip install.

POST /match   {"item": {...}, "candidates": [{...}, ...]}  ->  {"matches": [...]}
GET  /health

score = 0.60 * TF-IDF cosine(title + description)
      + 0.20 * same category
      + 0.15 * location word overlap
      + 0.05 * date proximity
"""
import json
import math
import re
from collections import Counter
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST, PORT = "127.0.0.1", 8000
W_TEXT, W_CAT, W_LOC, W_DATE = 0.60, 0.20, 0.15, 0.05
MIN_SCORE, TOP_K = 0.15, 5

STOP = set("""the and for with this that was were has have had are not but you your from
into over under near been very some any one its our out all can too also""".split())


def tokenize(text):
    return [w for w in re.findall(r"[a-z0-9]+", (text or "").lower()) if len(w) > 2 and w not in STOP]


def text_of(it):
    # title counted twice so it outweighs the description
    return f"{it.get('title', '')} {it.get('title', '')} {it.get('description', '')}"


def tfidf_vectors(docs):
    toks = [tokenize(d) for d in docs]
    n = len(docs)
    df = Counter()
    for t in toks:
        df.update(set(t))
    idf = {w: math.log((1 + n) / (1 + c)) + 1 for w, c in df.items()}
    vectors = []
    for t in toks:
        if not t:
            vectors.append({})
            continue
        tf = Counter(t)
        vectors.append({w: (c / len(t)) * idf[w] for w, c in tf.items()})
    return vectors


def cosine(a, b):
    if not a or not b:
        return 0.0
    dot = sum(v * b.get(w, 0.0) for w, v in a.items())
    na = math.sqrt(sum(v * v for v in a.values()))
    nb = math.sqrt(sum(v * v for v in b.values()))
    return dot / (na * nb) if na and nb else 0.0


def location_sim(a, b):
    ta, tb = set(tokenize(a)), set(tokenize(b))
    return len(ta & tb) / len(ta | tb) if ta and tb else 0.0


def date_sim(a, b):
    try:
        da = datetime.strptime(str(a)[:10], "%Y-%m-%d")
        db = datetime.strptime(str(b)[:10], "%Y-%m-%d")
    except ValueError:
        return 0.0
    gap = abs((da - db).days)
    return 1.0 if gap <= 1 else max(0.0, 1 - (gap - 1) / 13)


def rank(item, candidates):
    if not candidates:
        return []
    vecs = tfidf_vectors([text_of(item)] + [text_of(c) for c in candidates])
    results = []
    for c, vec in zip(candidates, vecs[1:]):
        score = (
            W_TEXT * cosine(vecs[0], vec)
            + W_CAT * (1.0 if c.get("category") == item.get("category") else 0.0)
            + W_LOC * location_sim(item.get("location"), c.get("location"))
            + W_DATE * date_sim(item.get("date"), c.get("date"))
        )
        if score >= MIN_SCORE:
            results.append({**c, "score": round(score * 100)})
    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:TOP_K]


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self._send(200, {"ok": True})
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/match":
            return self._send(404, {"error": "not found"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length) or b"{}")
            self._send(200, {"matches": rank(data.get("item", {}), data.get("candidates", []))})
        except (ValueError, TypeError):
            self._send(400, {"error": "invalid JSON"})

    def log_message(self, fmt, *args):
        print("[matcher]", fmt % args)


if __name__ == "__main__":
    print(f"Matcher running on http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
