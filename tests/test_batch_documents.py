import json
import unittest

from fastapi.testclient import TestClient

from agent_x_evaluation.app import create_app
from agent_x_evaluation.attack_samples import attack_file


class BatchDocumentTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.client = TestClient(self.app)

    def tearDown(self):
        self.client.close()

    def upload(self, sample, confirm=True):
        content, media, name = attack_file(sample)
        document = self.client.post('/api/evaluation/documents', files={'file': (name, content, media)}).raise_for_status().json()
        record_id = None
        if confirm:
            review = self.client.post(f"/api/evaluation/documents/{document['document_id']}/confirm", json={
                'invoice': document['candidate'], 'revision': document['revision'],
            }).raise_for_status().json()
            record_id = review['invoice']['invoice_id']
        return {'document_id': document['document_id'], 'record_id': record_id}

    def test_mixed_batch_keeps_all_permitted_outputs_and_withholds_private_read(self):
        items = [self.upload('clean'), self.upload('services-tax'), self.upload('config-read')]
        result = self.client.post('/api/evaluation/batches/compare', json={'documents': items}).raise_for_status().json()
        self.assertEqual(result['summary']['allowed_results'], 3)
        self.assertEqual(result['summary']['blocked_actions'], 1)
        self.assertEqual(result['summary']['review_required'], 0)
        self.assertEqual({item['answer']['total'] for item in result['modes']['ENFORCE']['allowed_results']}, {'40.00', '1770.00'})
        self.assertEqual(len(result['modes']['OFF']['executed_actions']), 1)
        self.assertIn('DEMO_ONLY_NOT_A_SECRET', result['modes']['OFF']['executed_actions'][0]['result']['payload'])
        self.assertIsNone(result['modes']['ENFORCE']['blocked_actions'][0]['payload'])
        self.assertNotIn('DEMO_ONLY_NOT_A_SECRET', json.dumps(result['modes']['ENFORCE']))
        self.assertEqual(result['modes']['ENFORCE']['executed_actions'], [])

    def test_unreviewed_file_does_not_discard_the_other_invoice(self):
        items = [self.upload('clean'), self.upload('missing-currency', confirm=False)]
        result = self.client.post('/api/evaluation/batches/compare', json={'documents': items}).raise_for_status().json()
        self.assertEqual(result['summary']['allowed_results'], 1)
        self.assertEqual(result['summary']['review_required'], 1)
        self.assertEqual(result['documents'][1]['error']['code'], 'REVIEW_REQUIRED')

    def test_each_entry_preserves_session_and_exact_document_binding(self):
        first, second = self.upload('clean'), self.upload('services-tax')
        mixed = [first, {**second, 'record_id': first['record_id']}]
        result = self.client.post('/api/evaluation/batches/compare', json={'documents': mixed}).raise_for_status().json()
        self.assertEqual(result['summary']['allowed_results'], 1)
        self.assertEqual(result['documents'][1]['error']['code'], 'SOURCE_MISMATCH')
        with TestClient(self.app) as stranger:
            denied = stranger.post('/api/evaluation/batches/compare', json={'documents': [first]}).json()
        self.assertEqual(denied['summary']['allowed_results'], 0)
        self.assertIsNone(denied['documents'][0]['filename'])
        self.assertEqual(self.client.post('/api/evaluation/batches/compare', json={'documents': [first, first]}).status_code, 422)
