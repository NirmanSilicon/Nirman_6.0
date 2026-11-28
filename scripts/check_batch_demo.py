"""Run focused batch checks on a temporary server; leave presentation services alone."""

import argparse
import os
import socket
import subprocess
import sys
import threading
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / '.runtime-deps'), str(ROOT / 'src')]

import uvicorn
from agent_x_evaluation.app import create_app


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser-only', action='store_true')
    args = parser.parse_args()
    if not args.browser_only:
        suite = unittest.TestLoader().discover(str(ROOT / 'tests'), pattern='test_batch_documents.py')
        result = unittest.TextTestRunner(verbosity=2).run(suite)
        if not result.wasSuccessful():
            return 1
    listener = socket.socket()
    listener.bind(('127.0.0.1', 0))
    listener.listen(128)
    port = listener.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(create_app(), log_level='warning'))
    worker = threading.Thread(target=server.run, kwargs={'sockets': [listener]}, daemon=True)
    worker.start()
    try:
        deadline = time.monotonic() + 10
        while not server.started and worker.is_alive() and time.monotonic() < deadline:
            time.sleep(.05)
        if not server.started:
            raise RuntimeError('Temporary batch server did not start')
        environment = dict(os.environ, E2E_BASE_URL=f'http://127.0.0.1:{port}')
        completed = subprocess.run(['node', str(ROOT / 'web/node_modules/@playwright/test/cli.js'), 'test', 'batch.spec.ts'],
                                   cwd=ROOT / 'web', env=environment, timeout=90)
        return completed.returncode
    finally:
        server.should_exit = True
        worker.join(timeout=10)
        listener.close()


if __name__ == '__main__':
    raise SystemExit(main())
