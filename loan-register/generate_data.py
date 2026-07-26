"""
Generates data/loan_data.json and data/loan_data.csv for the
Cooperative Society Loan Repayment Register.

Run: python3 generate_data.py
"""
import json
import csv
import random
from datetime import date, timedelta

random.seed(42)

FIRST_NAMES = [
    "Sunita", "Ramesh", "Priya", "Anil", "Kavita", "Suresh", "Meena", "Vijay",
    "Sangeeta", "Prakash", "Rekha", "Dilip", "Asha", "Ganesh", "Nirmala",
    "Ravindra", "Shobha", "Manoj", "Vandana", "Santosh", "Pooja", "Ashok",
    "Lata", "Bhausaheb", "Kalpana", "Vinod", "Mangala", "Sunil", "Sarika",
    "Rajendra", "Yashodha", "Milind", "Shubhangi", "Baban", "Chhaya",
    "Nitin", "Vaishali", "Pandurang", "Sushila", "Umesh",
]
LAST_NAMES = [
    "Patil", "Deshmukh", "Jadhav", "Kadam", "Shinde", "More", "Pawar",
    "Gaikwad", "Chavan", "Bhosale", "Kale", "Sawant", "Kulkarni", "Mane",
    "Salunkhe", "Wagh", "Nikam", "Thorat", "Bhoir", "Gawande",
]

STATUSES = ["Active", "Overdue", "Closed"]

def make_name(rng):
    return f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)}"

def risk_from(days_overdue, repayment_ratio):
    """Ground-truth outcome label — used later as the thing the assistant / a
    simple rule-based model tries to predict from the other columns."""
    if days_overdue is None:
        return "Unknown"
    if days_overdue <= 0:
        return "Low"
    if days_overdue <= 30 and repayment_ratio >= 0.5:
        return "Medium"
    if days_overdue > 60 or repayment_ratio < 0.3:
        return "High"
    return "Medium"

records = []
today = date(2026, 7, 24)

# ---- 97 regular generated records ---------------------------------------
member_pool = {}
for i in range(1, 61):
    mid = f"MEM-{i:03d}"
    member_pool[mid] = make_name(random)

n_records = 97
for idx in range(1, n_records + 1):
    entry_id = f"ENT-{idx:03d}"
    member_id = random.choice(list(member_pool.keys()))
    member_name = member_pool[member_id]

    loan_amount = random.choice([5000, 8000, 10000, 15000, 20000, 25000, 30000, 40000])
    repayment_ratio = round(random.uniform(0.1, 1.0), 2)
    repayment = round(loan_amount * repayment_ratio, -1)
    balance = round(loan_amount - repayment, 2)

    due_date = today - timedelta(days=random.randint(-30, 120))
    days_overdue = (today - due_date).days
    if balance <= 0:
        status = "Closed"
        days_overdue = 0
    elif days_overdue > 0:
        status = "Overdue"
    else:
        status = "Active"
        days_overdue = 0

    records.append({
        "entry_id": entry_id,
        "member_id": member_id,
        "member_name": member_name,
        "loan_amount": loan_amount,
        "repayment": repayment,
        "balance": balance,
        "due_date": due_date.isoformat(),
        "days_overdue": days_overdue,
        "status": status,
        "risk_level": risk_from(days_overdue if status != "Closed" else 0, repayment_ratio),
    })

# ---- Deliberate awkward cases (3 records, ids 098-100) -------------------

# 1) Missing value: repayment is unknown/not recorded for this member.
records.append({
    "entry_id": "ENT-098",
    "member_id": "MEM-061",
    "member_name": "Ganesh Kadam",
    "loan_amount": 20000,
    "repayment": None,          # <-- missing on purpose
    "balance": None,            # cannot be calculated without repayment
    "due_date": (today - timedelta(days=15)).isoformat(),
    "days_overdue": 15,
    "status": "Overdue",
    "risk_level": "Unknown",    # cannot be predicted without a balance
})

# 2) Two very similar names, different members, different loans.
records.append({
    "entry_id": "ENT-099",
    "member_id": "MEM-062",
    "member_name": "Sunita R. Patil",
    "loan_amount": 15000,
    "repayment": 9000,
    "balance": 6000,
    "due_date": (today - timedelta(days=5)).isoformat(),
    "days_overdue": 5,
    "status": "Overdue",
    "risk_level": risk_from(5, 0.6),
})
records.append({
    "entry_id": "ENT-100",
    "member_id": "MEM-063",
    "member_name": "Sunita B. Patil",
    "loan_amount": 15000,
    "repayment": 14000,
    "balance": 1000,
    "due_date": (today + timedelta(days=10)).isoformat(),
    "days_overdue": 0,
    "status": "Active",
    "risk_level": risk_from(0, 0.93),
})

# 3) A record with nothing meaningfully related to it — a stray/junk row
#    used to prove search/filter degrade gracefully instead of breaking.
records.append({
    "entry_id": "ENT-101",
    "member_id": "MEM-999",
    "member_name": "zzz test entry — do not use",
    "loan_amount": 0,
    "repayment": 0,
    "balance": 0,
    "due_date": None,
    "days_overdue": None,
    "status": "Closed",
    "risk_level": "Unknown",
})

with open("data/loan_data.json", "w") as f:
    json.dump(records, f, indent=2)

fields = ["entry_id", "member_id", "member_name", "loan_amount", "repayment",
          "balance", "due_date", "days_overdue", "status", "risk_level"]
with open("data/loan_data.csv", "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=fields)
    writer.writeheader()
    for r in records:
        writer.writerow(r)

print(f"Wrote {len(records)} records to data/loan_data.json and data/loan_data.csv")
