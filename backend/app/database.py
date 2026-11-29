"""Small SQLite persistence layer for agents, requests, and audit events."""

import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[1] / "agenttrust.db"

SEED_AGENTS = [
    {"id":"agt-research","name":"Research Assistant","type":"Research","active":True,"permissions":["read_file:public","api_request:research_api"],"requests":0},
    {"id":"agt-finance","name":"Finance Agent","type":"Finance","active":True,"permissions":["read_file:public","access_database:financial_db"],"requests":0},
    {"id":"agt-files","name":"File Management Agent","type":"Operations","active":True,"permissions":["read_file:public","write_file:company_files","delete_file:company_files"],"requests":0},
    {"id":"agt-support","name":"Customer Support Agent","type":"Support","active":True,"permissions":["read_file:public","api_request:support_api","read_file:customer_records"],"requests":0},
]


def connect():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with connect() as db:
        db.execute("CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, data TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, data TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL)")
        if db.execute("SELECT COUNT(*) FROM agents").fetchone()[0] == 0:
            db.executemany("INSERT INTO agents VALUES (?, ?)", [(item["id"], json.dumps(item)) for item in SEED_AGENTS])


def list_records(table: str):
    if table not in {"agents", "requests"}:
        raise ValueError("Unsupported table")
    with connect() as db:
        return [json.loads(row[0]) for row in db.execute(f"SELECT data FROM {table} ORDER BY rowid DESC")]


def list_audit_records():
    with connect() as db:
        return [json.loads(row[0]) for row in db.execute("SELECT data FROM audit ORDER BY id DESC")]


def insert_record(table: str, item: dict):
    if table not in {"agents", "requests"}:
        raise ValueError("Unsupported table")
    with connect() as db:
        db.execute(f"INSERT INTO {table} VALUES (?, ?)", (item["id"], json.dumps(item)))


def update_record(table: str, item_id: str, item: dict):
    if table not in {"agents", "requests"}:
        raise ValueError("Unsupported table")
    with connect() as db:
        db.execute(f"UPDATE {table} SET data=? WHERE id=?", (json.dumps(item), item_id))


def add_audit_record(item: dict):
    with connect() as db:
        db.execute("INSERT INTO audit(data) VALUES (?)", (json.dumps(item),))
