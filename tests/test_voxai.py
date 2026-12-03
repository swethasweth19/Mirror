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
        home = self.client.get("/")
        self.assertEqual(home.status_code, 200)
        html = home.get_data(as_text=True)
        self.assertIn('id="video"', html)
        self.assertIn('id="persona-jarvis-btn"', html)
        self.assertIn('id="persona-lisa-btn"', html)
        self.assertIn('id="garment-upload-input"', html)
        self.assertIn('id="news-items"', html)
        self.assertIn('id="weather"', html)
        self.assertIn('id="arCanvas"', html)
        self.assertIn('id="sentiment-pill"', html)
        self.assertIn('id="btn-ar-toggle"', html)
        self.assertIn('id="btn-mute"', html)
        self.assertEqual(self.client.get("/portal").status_code, 200)
        self.assertEqual(self.client.get("/api/news").status_code, 200)
        self.assertEqual(self.client.get("/api/weather").status_code, 200)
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

    def test_uploaded_garment_tryon_and_lisa_english(self):
        person_b64 = _make_dummy_jpeg_b64()
        garm_img = Image.new("RGB", (200, 300), (160, 20, 60))
        buf = io.BytesIO()
        garm_img.save(buf, format="JPEG")
        garment_b64 = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

        for category in ("Saree", "Dress"):
            mask_img = Image.new("L", (240, 320), 0)
            for y in range(120, 310):
                for x in range(50, 190):
                    mask_img.putpixel((x, y), 255)
            mbuf = io.BytesIO()
            mask_img.save(mbuf, format="PNG")
            mask_b64 = "data:image/png;base64," + base64.b64encode(mbuf.getvalue()).decode("ascii")

            res = self.client.post(
                "/api/orchestrate",
                json={
                    "session_id": "test-upload-sess",
                    "query": f"I love this uploaded {category}! Try it on",
                    "language": "en-IN",
                    "strict_language": True,
                    "persona": "Lisa",
                    "catalogue_id": "CUSTOM-UPLOAD",
                    "has_consent": True,
                    "image_base64": person_b64,
                    "garment_image_base64": garment_b64,
                    "garment_category": category,
                    "garment_name": f"Royal Silk {category}",
                    "clothes_mask_base64": mask_b64,
                },
            )
            self.assertEqual(res.status_code, 200)
            data = res.get_json()
            self.assertEqual(data["intent"], "VIRTUAL_TRYON")
            self.assertEqual(data["language"], "en-IN")
            self.assertEqual(data["sentiment"]["label"], "POSITIVE")
            self.assertTrue(data["image_erased"])
            self.assertTrue((data.get("preview_image_base64") or "").startswith("data:image/jpeg;base64,"))

    def test_weaver_knowledge_and_sentiment(self):
        res = self.client.post(
            "/api/orchestrate",
            json={
                "query": "Where are silk weavers famous in Karnataka and how is silk made?",
                "language": "en-IN",
                "strict_language": True,
                "persona": "Jarvis",
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["sentiment"]["label"], "CURIOUS")
        reply_lower = data["reply"].lower()
        self.assertTrue("mys" in reply_lower or "silk" in reply_lower or "cocoon" in reply_lower)

        neg = self.client.post(
            "/api/orchestrate",
            json={"query": "This looks bad and is too expensive", "language": "en-IN", "strict_language": True},
        )
        self.assertEqual(neg.status_code, 200)
        self.assertEqual(neg.get_json()["sentiment"]["label"], "HESITANT_OR_NEGATIVE")


if __name__ == "__main__":
    unittest.main()
