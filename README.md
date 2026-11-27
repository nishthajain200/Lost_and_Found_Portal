# Lost & Found Portal — Final Year B.Tech Project

A web portal where users report lost or found items, search/filter listings, get
**automatic match suggestions**, and claim items through an owner-approved workflow.

**Stack:** React (Vite) · Node.js + Express · SQLite · Python (standard library only, no Flask)

## Architecture

```
React (5173)  --/api-->  Express API (5000)  --POST /match-->  Python matcher (8000)
                              |                                  (TF-IDF + rules)
                          SQLite file
```

| Layer | Tech | Responsibility |
|---|---|---|
| Frontend | React 18, React Router, Vite | UI, forms, auth state (JWT in localStorage) |
| Backend | Express, better-sqlite3, JWT, bcryptjs, multer | REST API, auth, validation, image upload, claim workflow |
| Matcher | Python 3 stdlib (`http.server`, `math`, `re`) | Hand-written TF-IDF + cosine similarity ranking |
| Database | SQLite | users, items, claims |

## Setup (3 terminals)

Requires Node 18+ and Python 3.8+. Nothing else.

```bash
# 1. Python matcher  (no pip install needed)
cd matcher
python app.py                  # http://127.0.0.1:8000

# 2. Backend
cd backend
npm install
npm run seed                   # optional: demo users + sample items
npm start                      # http://localhost:5000

# 3. Frontend
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

Logins: admin `admin@portal.com` / `admin123`; after `npm run seed` also `demo@portal.com` / `demo123` and `priya@portal.com` / `demo123`.
Admin password should be changed before any real deployment.
If the Python service is not running, the API automatically falls back to a simple keyword matcher.

## Features
- Register / login (bcrypt-hashed passwords, JWT, 7-day expiry)
- Report lost or found items with photo, category, location, date
- Search (title/description/location) + filter by type and category
- Smart matches on every item page (percentage score)
- Claim workflow: claimant submits proof → owner approves/rejects → item auto-resolved, other pending claims auto-rejected
- Dashboard (my posts, claims received, claims sent) and admin stats page

## REST API

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/register, /login | – | Create account / get JWT |
| GET | /api/items?q=&type=&category= | – | List/search |
| GET | /api/items/:id | – | Item detail |
| POST | /api/items | user | Create report (multipart) |
| GET | /api/items/:id/matches | – | Ranked matches from Python service |
| PATCH | /api/items/:id/resolve | owner/admin | Mark resolved |
| DELETE | /api/items/:id | owner/admin | Delete |
| POST | /api/claims/item/:id | user | Submit claim |
| GET | /api/claims/received, /mine | user | Claims lists |
| PATCH | /api/claims/:id | item owner | Approve / reject |
| GET | /api/claims/admin/stats | admin | Dashboard numbers |

## Database schema
- **users**(id, name, email UNIQUE, password, role, created_at)
- **items**(id, user_id→users, type lost|found, title, description, category, location, date, image, status open|resolved)
- **claims**(id, item_id→items, claimant_id→users, message, status pending|approved|rejected)

## Matching algorithm (viva favourite)
`score = 0.60·TF-IDF cosine(title+description) + 0.20·same category + 0.15·location token overlap + 0.05·date proximity`
- Only compares a *lost* item against *found* items (and vice versa), only `open` ones.
- Matches below 15% are dropped; top 5 returned.
- Title is repeated in the text so it weighs more than the description.
- TF-IDF: idf = ln((1+N)/(1+df)) + 1, tf = count/length, cosine = dot/(|a||b|). Rare words ("Samsung", "scratch") count more than common ones ("black", "the").

## Viva — likely questions
- **Why a separate Python service?** Text-similarity logic is easiest to write and extend in Python; it keeps the API stateless and lets the matcher be swapped or scaled independently.
- **Why no Flask/scikit-learn?** TF-IDF and cosine similarity are implemented by hand with the standard library, so there is zero setup and the algorithm is fully explainable.
- **How is security handled?** Passwords hashed with bcrypt; JWT on protected routes; ownership checks on delete/resolve/claim decisions; parameterised SQL (no injection); upload limited to 3 MB images.
- **What if the matcher is down?** Express catches the failure and uses a keyword fallback.
- **Why SQLite?** Zero setup for demo; swapping to MySQL only needs changes in `db.js` and query calls.
- **Future work:** email/SMS notifications, image similarity (CNN embeddings), map-based location, QR-tagged belongings, Docker deployment.
