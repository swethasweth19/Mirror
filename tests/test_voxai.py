"""Automated verification tests for VOX AI Flask backend, SQLite, VTON, and privacy flow."""

import base64
import io
import os
import sys
import unittest
from PIL import Image

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

os.environ["VOX_EPHEMERAL_DB"] = "1"
os.environ["USE_N8N_BACKEND"] = "false"

from app import app  # noqa: E402


def _make_dummy_jpeg_b64() -> str:
    img = Image.new("RGB", (240, 320), (40, 50, 70))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


class VoxAITests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_pages_and_health(self):
        self.assertEqual(self.client.get("/").status_code, 200)
        self.assertEqual(self.client.get("/portal").status_code, 200)
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data["languages"]), 8)

    def test_catalogue_crud(self):
        res = self.client.get("/api/catalogue")
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(res.get_json()["count"], 6)

        created = self.client.post(
            "/api/catalogue",
            json={
                "id": "SAREE-TEST-99",
                "name": "Test Kasuti Silk",
                "weave_type": "Ilkal Handloom",
                "price_inr": 5400,
                "cluster_origin": "Bagalkot",
            },
        )
        self.assertEqual(created.status_code, 201)
        deleted = self.client.delete("/api/catalogue/SAREE-TEST-99")
        self.assertEqual(deleted.status_code, 200)

    def test_consent_required_before_tryon(self):
        img_b64 = _make_dummy_jpeg_b64()
        res = self.client.post(
            "/api/orchestrate",
            json={
                "query": "ಈ ಸೀರೆ ಟ್ರೈ ಮಾಡಿ ತೋರಿಸಿ",
                "language": "kn-IN",
                "catalogue_id": "SAREE-MYS-001",
                "has_consent": False,
                "image_base64": img_b64,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["needs_consent"])
        self.assertIsNone(data.get("preview_image_base64"))

    def test_consented_tryon_and_session_erase(self):
        img_b64 = _make_dummy_jpeg_b64()
        res = self.client.post(
            "/api/orchestrate",
            json={
                "session_id": "test-sess-1",
                "query": "ಈ ಮೈಸೂರು ರೇಷ್ಮೆ ಸೀರೆ ಟ್ರೈ ಮಾಡಿ",
                "language": "kn-IN",
                "catalogue_id": "SAREE-MYS-001",
                "has_consent": True,
                "image_base64": img_b64,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["intent"], "VIRTUAL_TRYON")
        self.assertEqual(data["language"], "kn-IN")
        self.assertTrue(data["image_erased"])
        self.assertTrue((data.get("preview_image_base64") or "").startswith("data:image/jpeg;base64,"))

        erase = self.client.post("/api/session/erase", json={"session_id": "test-sess-1"})
        self.assertEqual(erase.status_code, 200)

        analytics = self.client.get("/api/analytics").get_json()
        self.assertGreaterEqual(analytics["total_tryons"], 1)


if __name__ == "__main__":
    unittest.main()
