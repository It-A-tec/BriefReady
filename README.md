# MULEX AI — Cross-Bank Mule Network Detection (FIN06 · HACKDAY 2.0)

Detects suspected money-mule networks that move funds across several banks, using only **synthetic, offline** data.
It generates a fictional banking world, builds a transaction graph, runs seven explainable detectors, scores every
account 0–100 with reason codes, groups accounts into suspicious clusters, replays a live simulation, and evaluates
itself honestly against hidden ground-truth labels.

**Author:** Aritra Pramanik · **Team:** ar0it436r · Built for **HACKDAY 2.0** (problem statement FIN06)

> **Decision-support prototype on synthetic data.** A flagged account is a risk indicator that needs human review.
> It is never evidence that anyone is guilty.

![stack](https://img.shields.io/badge/Python-3-blue) NetworkX · Pandas · NumPy · SQLite · FastAPI (localhost only) · Dashdark X UI (Hummingbird + Tailwind + ECharts)

---

## Quick start

Requires **Python 3.10+**. Node is only needed if you want to rebuild or edit the UI (a built UI is included in `frontend/dist`).

```bash
cd mulex-ai

# 1. install the backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# 2. run everything (API + UI) on localhost
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000** (interactive API docs at `/docs`). On first start the app generates a dataset with seed 42,
stores it in `data/mulex.db`, and runs detection.

```bash
# run the automated tests (44 tests, ~6 s)
python -m pytest tests -q

# robustness over 20 random seeds
python scripts/benchmark.py

# regenerate the sample dataset files in data/generated/sample_seed42/
python scripts/make_sample.py
```

Optional UI development (hot reload on port 3000, proxies `/api` to the backend):

```bash
cd frontend
npm install
npm run dev        # http://127.0.0.1:3000   (start the backend first)
npm run build      # rebuilds frontend/dist, which the backend serves
```

Nothing in the runtime touches the internet: no external APIs, no cloud AI, no CDN. Fonts and charts are bundled.

---

## What you can do in the UI

**Entrance and Judge guide.** The first time you open the Overview in a browser tab, a short entrance animation plays: a canvas of money flowing between fictional banks, a detection sweep that lights up a planted mule ring, and a stepped read-out of the **real** numbers from the engine (accounts, transfers, cross-bank share, clusters, flagged accounts). Skip it with the button, Esc or Enter; "Replay the intro" in the sidebar plays it again. Every page also opens with a **Judge guide** card (what you are looking at, how it works inside, things to try, what to be careful about). It is open on every page load on purpose. There is no login: the app runs only on localhost with synthetic data.

| Page | Purpose |
|---|---|
| **Overview** | Totals, daily activity, accounts by risk category, flagged accounts by reason code, score histogram, highest-risk accounts, CSV / graph JSON export. |
| **Network graph** | Force graph of accounts and transfers. Colour = risk, shape = bank, white ring = flagged, dashed = cross-bank. View flagged accounts, everything, one cluster, or any account's neighbourhood. Click a node for its full explanation; highlight a whole cluster. |
| **Accounts** | Searchable, filterable list. Each row opens an evidence drawer: score, every pattern with its explanation and supporting transaction IDs, behaviour features, counterparties. |
| **Clusters** | One card per suspicious cluster: size, banks, amount, typology, patterns, connected transaction paths, members, mini graph. |
| **Live simulation** | Replays the final days of the ledger step by step (manual or auto-play). After each step the real detectors rerun; new alerts, live precision/recall, and the flagged network update. |
| **Model evaluation** | Confusion matrix, precision / recall / F1 / FPR, threshold sweep with a live threshold control, recall per planted scheme, and every misclassified account with its true category. |

---

## How detection works

Everything lives in `backend/`:

| File | Role |
|---|---|
| `data_generator.py` | Seeded synthetic world. Public accounts + ledger are kept apart from private ground truth. |
| `graph_engine.py` | `MultiDiGraph` (one edge per transaction), aggregated view, neighbours, multi-hop paths (and cycles), components, sub-graphs, React-ready `{nodes, edges, clusters}`. |
| `fraud_detector.py` | Feature engineering + the seven pattern detectors + orchestration. Refuses any input containing label columns. |
| `risk_scoring.py` | Transparent, configurable scoring and reason codes. |
| `cluster_detection.py` | Seeds → neighbourhood expansion → connected components (Louvain splits very large ones) → per-cluster statistics and paths. |
| `simulation_engine.py` | Deterministic live replay that recomputes everything each step. |
| `performance_metrics.py` | **The only module that reads ground truth.** |
| `database.py`, `service.py`, `main.py`, `schemas.py` | SQLite persistence, the integration layer, FastAPI routes, request models. |

### The detectors

| # | Pattern | Reason code | How it is found |
|---|---|---|---|
| 1 | Fan-in | `FAN_IN_PATTERN` | ≥5 distinct senders inside 48 h **and** ≥60 % of that money forwarded within 24 h. |
| 2 | Fan-out | `FAN_OUT_PATTERN` | ≥5 distinct recipients inside 48 h, funded ≥60 % by money received just before, and mostly one-off recipients (recurring payroll/suppliers don't count). |
| 3 | Rapid in→out | `RAPID_IN_OUT_MOVEMENT` | FIFO matching of each outgoing transfer to the oldest unspent inflow; short holding time on most of the money. |
| 4 | Multi-hop layering | `MULTI_HOP_LAYERING` | Time-ordered search for chains of ≥3 hops where each hop forwards ~80–102 % of the previous amount within 24 h, and the hop dominates the intermediate account's flow. |
| 5 | Circular flow | `CIRCULAR_FLOW` | Same search, closing back on the origin with most of the amount preserved. |
| 6 | Cross-bank relay | `CROSS_BANK_ACTIVITY` | Fast pass-through where money enters from one bank and leaves to a different bank. |
| 7 | Suspicious connectivity | `SUSPICIOUS_CONNECTIVITY` | Direct links to strongly suspicious accounts — either an account with its own anomaly, or a receiver whose money mostly came from such accounts (cash-out drops). |
| + | Velocity | `HIGH_VELOCITY` | Many transactions in a 6 h window and most activity packed in one 48 h burst. |

Features computed per account: incoming/outgoing counts and amounts, unique counterparties, velocity, average holding
time, out/in ratio, pass-through share, banks involved, connectivity, burstiness, account age.

### Scoring (0–100)

```
score = noisy-OR( weight(pattern) × strength × (1 − merchant_discount) )  +  small cluster bonus
```

* Categories: 0–29 **Low** · 30–59 **Medium** · 60–79 **High** · 80–100 **Critical**. Flagged for review at ≥ 40 (configurable).
* The heaviest single pattern weight is 35, so **no single pattern can reach "High" on its own**; independent patterns corroborate each other.
* Network signals (connectivity, cluster membership) only count when the account has *some* behaviour of its own, or (connectivity) received most of its money from strongly suspicious accounts.
* Every flagged account returns: score, category, reason codes, human-readable explanations, and supporting transaction IDs.

### Not confusing busy merchants with mules

High volume is never treated as fraud. A merchant profile (sustained activity over many days, many distinct payers, stable
recurring payees, established account, varied amounts) *discounts* the behavioural scores (up to 90 %). The discount is shown on the account as a
mitigating factor. The raw pattern can still appear (explainability) but the score stays low. The test data includes 8 high-volume merchants, including a
flash-sale burst, to prove this.

### No label leakage

* Public tables (`accounts`, `transactions`) have no labels; labels live in separate tables (`ground_truth`, `txn_truth`).
* `FraudDetector.run()` raises if given any label column, and a test shows the output is unchanged when labels are shuffled.
* Only `performance_metrics.py` (and the clearly labelled "Synthetic ground truth" box in the UI) reads labels.

---

## Integration API (localhost only)

All 15 requested functions exist on `backend/service.py::MulexService` and as HTTP endpoints:

| Function | Endpoint |
|---|---|
| `get_dashboard_statistics()` | `GET /api/dashboard` |
| `get_all_accounts()` | `GET /api/accounts?bank_id=&category=&flagged_only=&sort=&limit=&offset=` |
| `get_account_details(id)` | `GET /api/accounts/{id}` |
| `get_transactions()` | `GET /api/transactions?account_id=&flagged_only=&cross_bank_only=&min_amount=` |
| `get_transaction_graph()` | `GET /api/graph?cluster_id=&account_id=&hops=&flagged_only=` → `{nodes, edges, clusters}` |
| `get_risk_distribution()` | `GET /api/risk-distribution` |
| `get_suspicious_accounts()` | `GET /api/suspicious-accounts?min_score=` |
| `get_suspicious_clusters()` | `GET /api/clusters` |
| `run_fraud_detection()` | `POST /api/detect` (optional `{"detection": {...}, "scoring": {...}}` overrides) |
| `start_simulation()` | `POST /api/simulation/start` `{"steps": 24}` |
| `advance_simulation()` | `POST /api/simulation/advance` `{"steps": 1}` → events, new alerts, clusters, live metrics |
| `reset_simulation()` | `POST /api/simulation/reset` (and `/stop`, `GET /state`) |
| `get_model_metrics()` | `GET /api/metrics` |
| `search_accounts(query)` | `GET /api/accounts/search?q=` |
| `export_graph_data()` | `GET /api/export/graph.json` |

Also: `POST /api/dataset/generate {seed}`, `GET /api/datasets`, `POST /api/dataset/{id}/load`, `GET /api/export/transactions.csv`,
`POST /api/reset-demo`, `GET /api/config`, `GET /api/graph/paths?source=&target=`. Full schema at `/docs`.

CORS allows only `localhost` / `127.0.0.1` on ports 3000 and 8000.

## Synthetic data

~250 accounts across 4 fictional banks (3–5 configurable), ~1,500 transactions over 30 days with realistic lognormal amounts and daytime-weighted timestamps.

* **Legitimate:** 185 customers (peer-to-peer, purchases, bills, occasional refunds), 8 high-volume merchants (Zipf popularity, flash-sale burst, supplier payments, payroll), suppliers/utilities.
* **Planted schemes (all cross-bank):** fan-in collector + cash-out · fan-out distributor + recipients · layering chains · a circular ring (two rounds) · a mixed fan-in → layering scheme · a slow, split-up "stealth" chain that is deliberately hard to catch.
* Mule realism: some mules are old (taken-over) accounts, some make camouflage purchases first.

Seeded: the same seed always reproduces identical data, alerts and metrics.

## Simulation

The last 3 days of the ledger are held back as the "live" window. `start` loads the history and runs detection; each `advance`
releases the next slice of transactions, rebuilds the graph, recomputes features, scores and clusters with the real detectors, and returns
the released transactions (for flow animation), accounts that newly crossed the threshold (with reasons and evidence), escalations, clusters, and metrics over the accounts seen so far.
No red node is ever chosen at random. While a simulation is running, every page shows the simulation's state; press **Stop and show full dataset** to leave it.

## Results

Default config, 251 accounts / 1,489 transactions (seed 42), computed live:

| TP | FP | TN | FN | Precision | Recall | F1 | FPR |
|---|---|---|---|---|---|---|---|
| 40 | 0 | 204 | 7 | 1.000 | 0.851 | 0.920 | 0.000 |

`python scripts/benchmark.py` over seeds 1–20: precision 1.000 throughout, recall 0.851–0.915 (mean 0.861), F1 mean 0.925, 0 false positives in total.

**Read these honestly.**

* The generator plants the same *scheme templates* with seeded randomness in amounts, banks and timing, so results are very similar across seeds. They show the engine works on this synthetic world, not on real banking data.
* The 7 missed accounts are by design: the 4-account "stealth" chain (slow, amounts decay 7–18 % per hop) and 3 cash-out accounts that only receive money and show no behaviour of their own.
* Raising the threshold trades recall for precision (see the sweep chart on the evaluation page); at ≥ 20, recall is 91 % with 0 false positives on seed 42, but borderline scores get less trustworthy. The default of 40 was chosen from a sweep over several seeds. That is tuning against the same synthetic world, so treat it as indicative only.
* Thresholds and weights live in `backend/config.py` and can be overridden per request.

## Persistence

SQLite at `data/mulex.db` (tables: `datasets`, `accounts`, `transactions`, `ground_truth`, `txn_truth`, `runs`, `alerts`).
Save / load datasets, store detection and simulation runs (with their alerts), export transactions as CSV and the graph as JSON,
and reset demo data from the sidebar or `POST /api/reset-demo`.
`data/generated/sample_seed42/` contains a ready-made sample (accounts, transactions, risk scores, clusters, graph JSON, metrics, and the private ground truth file clearly labelled).

## Tuning

`GET /api/config` shows everything. Example: stricter flagging and a lighter fan-in weight:

```bash
curl -X POST localhost:8000/api/detect -H 'content-type: application/json' \
  -d '{"scoring": {"flag_threshold": 55, "weights": {"FAN_IN_PATTERN": 20}}}'
```

## Tests

`python -m pytest tests -q` — 44 tests covering: data generation and determinism, graph construction (parallel edges preserved), label-leakage guard,
fan-in, fan-out, rapid movement, layering, circular flow, cross-bank, **merchant protection** (including a hand-built merchant vs collector with equal payer counts),
score bounds/categories/configurability, cluster identification and Louvain splitting, precision/recall maths with division-by-zero cases,
simulation determinism / completeness / reset, persistence and exports, every API endpoint including error paths, and the optional access gate.
The tests run the detectors on actually generated data.

## Deploying (demo / shared use)

The app is one process: FastAPI serves the API and the built UI on one port, and needs no internet at runtime.

**Docker (one command)**

```bash
docker compose up --build            # http://localhost:8000
# or:  docker build -t mulex-ai . && docker run --rm -p 8000:8000 -v mulex-data:/app/data mulex-ai
```

The image builds the frontend in a Node stage (npm registry needed at *build* time only) and runs as a non-root user with a health check on `/api/health`. The `mulex-data` volume keeps the SQLite file across restarts; without it the default dataset is simply regenerated on start.

**Password gate (do this for anything reachable by other people).** There is no login page. Instead, set `MULEX_ACCESS_PASSWORD` and the browser asks for HTTP Basic credentials (user `MULEX_ACCESS_USER`, default `mulex`) before serving the UI or any API route. `/api/health` stays open for platform health checks. Without it, anyone who can reach the URL can use every endpoint, including `POST /api/reset-demo`.

```bash
docker run --rm -p 8000:8000 -e MULEX_ACCESS_PASSWORD='choose-a-long-one' mulex-ai
```

Basic auth sends the password with every request, so always put **HTTPS** in front (Caddy, nginx, or the platform's TLS).

**Plain VM or PaaS (Render, Railway, Fly, a VPS)**: `pip install -r requirements.txt`, run `python -m uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1`, and build the UI once with `cd frontend && npm ci && npx vite build` (or deploy the included `frontend/dist`). Environment variables are listed in `.env.example`.

**Constraints to know**
* **Exactly one worker.** The dataset, detection results and simulation state live in memory behind a lock; several workers would each hold different copies.
* Ephemeral disks (free PaaS tiers) lose `data/mulex.db` on restart. That is harmless here: the seed-42 dataset regenerates automatically.
* `MULEX_CORS_ORIGINS` is only needed if the UI is served from a different origin than the API; the bundled UI is same-origin.
* Still a prototype on synthetic data: no real banking data, no multi-user scaling, and the access gate is a shared password, not per-user accounts.

## Assumptions and limitations

* All names, banks, accounts and amounts are fictional. Currency is shown as `$` for readability only.
* One transaction = one transfer between two accounts; no card, cash or chargeback modelling.
* Detection is rule/graph based and explainable on purpose: no trained model, so nothing is hidden. scikit-learn is not used because it did not add value.
* Evaluation is account level. Transaction-level labels are generated and stored (`txn_truth`) but not yet scored.
* Single-process app with a lock around state; not meant for concurrent multi-user use.

## Credits

Built by Aritra Pramanik (Team ar0it436r) for HACKDAY 2.0, with AI coding assistance, which the HACKDAY rules allow.

UI built on **Dashdark X** (design by BRIX Templates, made by ThemeWagon, MIT) with Hummingbird UI, Tailwind CSS v4, ECharts and the Mona Sans variable font (bundled via Fontsource, OFL).
