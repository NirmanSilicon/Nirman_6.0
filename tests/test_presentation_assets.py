"""The shared viewer must load in each standalone app without widening asset access."""

import unittest

from fastapi.testclient import TestClient

from agent_x_evaluation.app import create_app


class PresentationAssetsTests(unittest.TestCase):
    def test_viewer_assets_are_served_with_explicit_allowlist(self):
        with TestClient(create_app()) as browser:
            for name, media in (("json-viewer.js", "text/javascript"), ("json-viewer.css", "text/css")):
                response = browser.get("/api/evaluation/ui/" + name)
                self.assertEqual(response.status_code, 200)
                self.assertIn(media, response.headers["content-type"])
                self.assertEqual(response.headers["x-content-type-options"], "nosniff")
            for name in ("json-viewer.d.ts", "unknown.js", "__init__.py"):
                self.assertEqual(browser.get("/api/evaluation/ui/" + name).status_code, 404)
            self.assertFalse(any(path.startswith("/api/evaluation/ui/") for path in browser.get("/openapi.json").json()["paths"]))
