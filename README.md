# Cooperative Society Loan Repayment Register

SIH 2026 Internal Practical Assessment — Yuvashree J (Reg 411624243059), PDKVCET, AIDS III.
A small web app that keeps a running balance for every loan, flags overdue accounts, and
answers plain-language questions about the register.

## How to run it

The page loads its data with `fetch()`, so it needs to be served over `http://`, not opened
directly as a `file://` path (browsers block that fetch for local files).

**Option A — Python (already on most machines):**
```bash
cd loan-register
python3 -m http.server 8000
```
Then open `http://localhost:8000` in a browser.

**Option B — VS Code:** install the "Live Server" extension, right-click `index.html`,
choose "Open with Live Server".

No build step, no npm install — it's plain HTML, CSS and JavaScript.

## Project structure
```
loan-register/
├── index.html          the three screens (Register / Passbook / Assistant)
├── style.css            ledger-book visual style
├── app.js                all the logic: loading data, search/filter, passbook view, assistant
├── generate_data.py       script that produced the sample dataset (for reference)
└── data/
    ├── loan_data.json     the dataset the page actually loads
    └── loan_data.csv       same data, spreadsheet-friendly
```

## What each field means (Task 1)

| Field | Meaning | Values |
|---|---|---|
| `entry_id` | Unique ID for this ledger row | `ENT-001` … `ENT-101` |
| `member_id` | Unique ID for the borrowing member | `MEM-001` … `MEM-063` (one member can have more than one entry) |
| `member_name` | Member's name as recorded in the society register | free text |
| `loan_amount` | Amount originally lent, in ₹ | positive number |
| `repayment` | Amount repaid so far, in ₹ | positive number, or `null` if not yet recorded |
| `balance` | `loan_amount − repayment` | positive number, `0` once closed, or `null` if `repayment` is missing |
| `due_date` | Date the loan was due to be cleared | `YYYY-MM-DD`, or `null` for the one placeholder test row |
| `days_overdue` | Days past `due_date` as of today, `0` if not overdue | non-negative integer, or `null` if unknown |
| `status` | Current state of the loan | `Active` (not yet due), `Overdue` (past due, balance remains), `Closed` (balance is 0) |
| `risk_level` | The outcome the register is set up to predict — how likely the account is to keep slipping | `Low`, `Medium`, `High`, or `Unknown` when there isn't enough data |

**How `risk_level` is worked out:** it's a simple, transparent rule (not a black box) based on
`days_overdue` and how much of the loan has been repaid so far — heavier overdue and a low
repayment share push it toward `High`; on-time and mostly repaid stays `Low`. It's stored in the
sample data as the "answer key" so the assistant's risk lookups can be checked by hand, and so a
future version of this project could try to learn the same rule from the other columns.

**How `balance` is calculated:** `loan_amount − repayment`, computed once when the data is
prepared. Hand-checked example: entry `ENT-001` has `loan_amount = 30000`, `repayment = 13200`,
so `balance = 16800` — matches the stored value.

**How `days_overdue` is calculated:** difference in days between today and `due_date`, `0` if the
due date hasn't passed yet or the loan is closed.

### Deliberate awkward cases (on purpose, for testing)
- **`ENT-098`** — `repayment` and `balance` are missing. The Register shows "not recorded", the
  Passbook shows "cannot be calculated", and the assistant explains the balance is unavailable
  instead of guessing.
- **`ENT-099` / `ENT-100`** — two different members both named "Sunita Patil" (middle initial
  differs). Asking the assistant about "Sunita Patil" by name returns both and asks the user to
  repeat the question with a member ID, rather than silently picking one.
- **`ENT-101`** — a stray test row with no real data (`zzz test entry`), used to prove the search
  and filters degrade gracefully instead of crashing when they hit nonsense.

## Task 2 — Register screen
Search box filters as you type (name, member ID, or entry ID); the status dropdown filters
alongside it; the count above the table always shows "`N` of `101` records shown" so a filtered
list never looks like data went missing.

## Task 3 — Passbook / detail screen
Click any row to open it. The outstanding balance sits at the top in large type, with days
overdue and risk level next to it, before the rest of the loan's details.

## Task 4 — Assistant
Supported questions (matched by keyword after trimming, lower-casing and stripping punctuation):
1. Balance / outstanding amount for a named member
2. List of overdue accounts
3. Days overdue for a named member
4. Risk level for a named member
5. Total amount repaid across the register

Anything outside these five says plainly that it doesn't know, rather than guessing.

## Task 5 — Testing notes
Manually verified before submission:
- Full flow: load → search "patil" → filter to Overdue → open a row → passbook shows the same
  balance as the table.
- Asked the assistant about two different members ("Suresh Bhoir" and "MEM-098" i.e. Ganesh
  Kadam) and confirmed each answer only contained that member's own figures.
- Asked "what's the weather today" (outside scope) — assistant correctly replied it doesn't
  know, instead of guessing.
- Hand-checked total repaid: summing `repayment` across all 100 non-missing rows in a spreadsheet
  gives **₹10,10,090**, which matches the assistant's answer to "how much has been repaid in
  total".
- Confirmed loading, empty-result and fetch-error states all show a message rather than a blank
  screen (tested by renaming `data/loan_data.json` temporarily).

## What's unfinished / next improvement
- `risk_level` is a hand-written rule, not a trained model — a natural next step is fitting an
  actual classifier (e.g. logistic regression) on the historical rows and comparing its
  predictions against the stored `risk_level` column.
- The assistant only matches five fixed intents; a slightly larger set of trigger phrases per
  intent would make it more forgiving of phrasing.
- `presentation.pdf` and the demo video are separate submission deliverables, not part of this
  code folder.
