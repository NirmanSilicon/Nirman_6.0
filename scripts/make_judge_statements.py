"""Create reconciled fictional bank statements and score the exact upload files."""
from __future__ import annotations

import csv
from datetime import date
from pathlib import Path

from uqual.processing import process_statement
from uqual.scoring import load_bundle

OUT = Path("artifacts/judge-demo-statements")
MODEL = Path("artifacts/synthetic-india-v2/model.joblib")
CASES = {
    "01-strong": (72000, 8500, 4500, 5200, 2300, 3500, 2800, 120000),
    "02-middle": (52000, 17000, 10000, 9000, 3500, 7500, 5000, 0),
    "03-strained": (39000, 14000, 8500, 7000, 3000, 5000, 3500, 0),
}
HEADERS = ["Date", "Description", "Debit", "Credit", "Balance", "TransactionID", "Category"]


def rows(name: str, values: tuple[int, ...]):
    income, rent, groceries, bills, transport, shopping, emi, opening = values
    events = []
    balance = opening
    for month in range(1, 7):
        transactions = [
            (1, "OPENING BALANCE REFERENCE", 0, 0, "other"),
            (3, "MONTHLY SALARY CREDIT / DEMO EMPLOYER", 0, income, "salary"),
            (5, "HOUSE RENT PAYMENT / DEMO LANDLORD", rent, 0, "rent"),
            (8, "SUPERMARKET GROCERIES / DEMO STORE", groceries, 0, "groceries"),
            (11, "ELECTRICITY WATER BROADBAND / DEMO BILLS", bills, 0, "utility"),
            (16, "METRO CARD FUEL STATION / DEMO TRANSIT", transport, 0, "transport"),
            (21, "SHOPPING / DEMO MERCHANT", shopping, 0, "shopping"),
            (26, "LOAN EMI DEBIT / DEMO BANK", emi, 0, "loan_payment"),
        ]
        for day, description, debit, credit, category in transactions:
            if month > 1 and day == 1:
                continue
            balance += credit - debit
            events.append([date(2026, month, day).isoformat(), description, f"{debit:.2f}" if debit else "", f"{credit:.2f}" if credit else "", f"{balance:.2f}", f"UQDEMO-{name}-{month:02d}{day:02d}", category])
    return events


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    bundle = load_bundle(MODEL)
    summary = ["# UQUAL judge demo statements", "", "Fictional examples. No real bank, customer, account or lending decision is represented.", "The scores below are measured by the local app upload pipeline and synthetic model.", ""]
    scores = []
    for name, values in CASES.items():
        path = OUT / f"{name}-fictional-bank-statement.csv"
        with path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(HEADERS)
            writer.writerows(rows(name, values))
        result, _ = process_statement(bundle, path.name, path.read_bytes(), "%Y-%m-%d", "2026-06-30")
        if result["status"] != "synthetic_demo_only" or result["synthetic_risk_index"] is None:
            raise RuntimeError(f"{name} did not produce a model index: {result['status']}")
        scores.append((result["synthetic_risk_index"], result["financial_behaviour"]["index"]))
        summary.append(f"- `{path.name}`: model index {result['synthetic_risk_index']}/100; behaviour index {result['financial_behaviour']['index']}/100; status {result['status']}.")
        print(name, result['synthetic_risk_index'], result['financial_behaviour']['index'])
    if not (scores[0][0] > scores[1][0] > scores[2][0] and scores[0][1] > scores[1][1] > scores[2][1]):
        raise RuntimeError(f"Demo scores are not ordered strong > middle > strained: {scores}")
    (OUT / "README.md").write_text("\n".join(summary) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
