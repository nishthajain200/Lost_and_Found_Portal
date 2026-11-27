import json, threading, urllib.request
from http.server import ThreadingHTTPServer
from app import rank, Handler

lost = {"title": "Black leather wallet", "description": "Contains college ID and some cash",
        "category": "Wallet", "location": "Library ground floor", "date": "2026-11-10"}
found = [
    {"id": 1, "title": "Wallet found", "description": "black leather wallet with ID card",
     "category": "Wallet", "location": "Central library", "date": "2026-11-11"},
    {"id": 2, "title": "Blue water bottle", "description": "steel bottle",
     "category": "Other", "location": "Canteen", "date": "2026-11-01"},
]
res = rank(lost, found)
print(res)
assert res and res[0]["id"] == 1 and all(r["id"] != 2 for r in res)

# end-to-end HTTP test
srv = ThreadingHTTPServer(("127.0.0.1", 8123), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
req = urllib.request.Request("http://127.0.0.1:8123/match", method="POST",
                             data=json.dumps({"item": lost, "candidates": found}).encode(),
                             headers={"Content-Type": "application/json"})
out = json.load(urllib.request.urlopen(req))
assert out["matches"][0]["id"] == 1
srv.shutdown()
print("matcher tests passed")
