"""Exercise the deployed personal API using only a generated fixture and disposable accounts."""
import argparse
import hashlib
import secrets
import time
from pathlib import Path

import httpx


def verify(origin):
    suffix = secrets.token_hex(6)
    password = secrets.token_urlsafe(28)
    sessions = []
    with httpx.Client(base_url=origin, timeout=60) as client:
        assert client.get('/health/ready').json()['ready']
        try:
            for label in ['owner', 'other']:
                email = f'cloud-check-{label}-{suffix}@example.test'
                response = client.post('/v1/auth/register', json={
                    'name': 'Disposable integration check', 'email': email,
                    'password': password, 'accept_storage_policy': True})
                response.raise_for_status()
                sessions.append({'Authorization': 'Bearer ' + response.json()['token']})
            owner, other = sessions
            fixture = Path('mobile/demo/sample-statement.csv').read_bytes()
            response = client.post('/v1/statement-jobs', headers=owner,
                                   files={'file': ('generated-sample.csv', fixture, 'text/csv')},
                                   data={'consent': 'true', 'statement_end': '2022-03-31'})
            response.raise_for_status()
            job_id = response.json()['id']
            assert client.get('/v1/statement-jobs/' + job_id, headers=other).status_code == 404
            deadline = time.monotonic() + 120
            while time.monotonic() < deadline:
                job = client.get('/v1/statement-jobs/' + job_id, headers=owner).json()
                if job['status'] in ['completed', 'failed', 'cancelled']:
                    break
                time.sleep(2)
            assert job['status'] == 'completed', job
            result = job['result']
            assert result['analysis']['approved_for_lending'] is False
            assert result['analysis']['synthetic_risk_index'] == 45.49
            document = '/v1/statements/' + result['id']
            source = client.get(document + '/document', headers=owner)
            source.raise_for_status()
            assert hashlib.sha256(source.content).digest() == hashlib.sha256(fixture).digest()
            assert client.get(document + '/document', headers=other).status_code == 404
            assert client.get(document + '/transactions?limit=2', headers=owner).json()['total'] == 271
            assert client.post('/v1/auth/logout', headers=owner).status_code == 200
            assert client.get('/v1/me', headers=owner).status_code == 401
            login = client.post('/v1/auth/login', json={
                'email': f'cloud-check-owner-{suffix}@example.test', 'password': password})
            login.raise_for_status()
            owner = {'Authorization': 'Bearer ' + login.json()['token']}
            sessions[0] = owner
            assert len(client.get('/v1/statements', headers=owner).json()['statements']) == 1
            print('PASS: public HTTPS, signup, login/logout, queued ML scoring (45.49 demo), private history, source download, 271 parsed transactions and account isolation.')
        finally:
            for session in sessions:
                response = client.request('DELETE', '/v1/me', headers=session, json={'password': password})
                response.raise_for_status()
            print('Disposable test accounts and generated uploads erased.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('origin')
    verify(parser.parse_args().origin.rstrip('/'))
