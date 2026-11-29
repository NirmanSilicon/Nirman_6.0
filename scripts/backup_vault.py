"""Keep the backup key outside the vault and outside any deployment archive."""

import argparse
from pathlib import Path
from uqual.backup import create, read_key, restore

parser = argparse.ArgumentParser()
parser.add_argument("action", choices=["create", "restore"])
parser.add_argument("--key-file", type=Path, required=True)
parser.add_argument("--source", type=Path, required=True)
parser.add_argument("--destination", type=Path, required=True)
args = parser.parse_args()
key = read_key(args.key_file)
result = (create if args.action == "create" else restore)(args.source, args.destination, key)
print(f"{args.action} completed: {result}. Protect the backup key separately; no secrets were printed.")
