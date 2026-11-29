"""Local operator command; never exposes an HTTP self-promotion endpoint."""

import argparse
from pathlib import Path
from uqual.accounts import Accounts
from uqual.receivables import Applications

parser = argparse.ArgumentParser(
    description="Grant/revoke reviewer access to an existing account. Run only on the trusted backend host."
)
parser.add_argument("--accounts-dir", type=Path, required=True)
parser.add_argument("--email", required=True)
parser.add_argument("--action", choices=["grant", "revoke"], required=True)
args = parser.parse_args()
if (
    not (args.accounts_dir / "personal.sqlite3").is_file()
    or not (args.accounts_dir / "encryption.key").is_file()
):
    parser.error("Choose an existing vault with its original encryption key")
accounts = Accounts(args.accounts_dir)
Applications(accounts)
with accounts.db() as db:
    db.execute("BEGIN IMMEDIATE")
    row = db.execute(
        "SELECT id FROM users WHERE email_digest=?", (accounts.email_digest(args.email),)
    ).fetchone()
    if not row:
        parser.error(
            "Account not found: create a separate reviewer account through normal registration first"
        )
    if args.action == "grant":
        db.execute("INSERT OR IGNORE INTO finance_roles VALUES(?,'reviewer')", (row["id"],))
    else:
        db.execute("DELETE FROM finance_roles WHERE owner=?", (row["id"],))
print("Reviewer permission updated. This does not verify identity, authorise financing or enable real money.")
