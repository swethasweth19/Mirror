"""Automated verification tests for VOX AI Flask backend, SQLite, VTON, languages, scan & privacy flow."""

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
from backend.languages import detect_language, parse_language_switch_command  # noqa: E402


def _make_dummy_jpeg_b64(color=(40, 50, 70)) -> str:
    img = Image.new("RGB", (240, 320), color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


class VoxAITests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_pages_assets_and_health(self):
        with self.client.get("/") as home:
            self.assertEqual(home.status_code, 200)
            html = home.get_data(as_text=True)
        for required_id in (
            'id="video"',
            'id="persona-jarvis-btn"',
            'id="persona-lisa-btn"',
            'id="garment-upload-input"',
            'id="news-items"',
            'id="weather"',
            'id="arCanvas"',
            'id="sentiment-pill"',
            'id="btn-ar-toggle"',
            'id="btn-mute"',
            'id="catalogue-strip"',
            'id="active-saree-card"',
            'id="compare-slider"',
            'id="save-tryon-btn"',
            'id="btn-scan"',
        ):
            self.assertIn(required_id, html)

        with self.client.get("/portal") as portal_res:
            self.assertEqual(portal_res.status_code, 200)
        self.assertEqual(self.client.get("/api/news").status_code, 200)
        self.assertEqual(self.client.get("/api/weather").status_code, 200)

        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data["languages"]), 8)
        self.assertIn("vton", data)

        vton_status = self.client.get("/api/vton/status")
        self.assertEqual(vton_status.status_code, 200)
        self.assertTrue(vton_status.get_json()["cv_saree_drape"])

        # Seeded saree assets must load cleanly and missing assets must 404
        for asset in (
            "/assets/sarees/mysore_crimson.png",
            "/assets/sarees/ilkal_emerald.png",
            "/assets/sarees/molakalmuru_blue.png",
            "/assets/sarees/udupi_mustard.png",
            "/assets/sarees/doddaballapura_magenta.png",
            "/assets/sarees/guledgudda_khana.png",
        ):
            ares = self.client.get(asset)
            self.assertEqual(ares.status_code, 200, f"Missing asset {asset}")
            self.assertIn("image/", ares.content_type)
            ares.close()

        missing = self.client.get("/assets/sarees/does_not_exist.png")
        self.assertEqual(missing.status_code, 404)

    def test_catalogue_crud_and_filters(self):
        res = self.client.get("/api/catalogue")
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(res.get_json()["count"], 6)

        cotton = self.client.get("/api/catalogue?category=Cotton")
        self.assertEqual(cotton.status_code, 200)
        self.assertTrue(any("Udupi" in it["name"] for it in cotton.get_json()["items"]))

        created = self.client.post(
            "/api/catalogue",
            json={
                "id": "SAREE-TEST-99",
                "name": "Test Kasuti Silk",
                "weave_type": "Ilkal Handloom",
                "fabric": "Pure Silk",
                "occasion": "Wedding",
                "price_inr": 5400,
                "cluster_origin": "Bagalkot",
            },
        )
        self.assertEqual(created.status_code, 201)

        updated = self.client.put(
            "/api/catalogue/SAREE-TEST-99",
            json={
                "name": "Test Kasuti Silk Updated",
                "weave_type": "Ilkal Handloom",
                "price_inr": 5900,
                "in_stock": 0,
            },
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["item"]["price_inr"], 5900)
        self.assertEqual(updated.get_json()["item"]["in_stock"], 0)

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

    def test_consented_tryon_voice_selection_and_erase(self):
        img_b64 = _make_dummy_jpeg_b64()
        res = self.client.post(
            "/api/orchestrate",
            json={
                "session_id": "test-sess-1",
                "query": "Try the Udupi yellow cotton saree on me",
                "language": "en-IN",
                "catalogue_id": "SAREE-MYS-001",  # Should switch to Udupi spoken in query!
                "has_consent": True,
                "image_base64": img_b64,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["intent"], "VIRTUAL_TRYON")
        self.assertEqual(data["language"], "en-IN")
        self.assertEqual(data["catalogue_item"]["id"], "SAREE-UDP-004")
        self.assertTrue(data["image_erased"])
        self.assertTrue((data.get("preview_image_base64") or "").startswith("data:image/jpeg;base64,"))

        erase = self.client.post("/api/session/erase", json={"session_id": "test-sess-1"})
        self.assertEqual(erase.status_code, 200)

        analytics = self.client.get("/api/analytics").get_json()
        self.assertGreaterEqual(analytics["total_tryons"], 1)

    def test_catalogue_scan_visual_color_match(self):
        # Peacock-blue test image should match SAREE-MOL-003 (#184E77)
        blue_b64 = _make_dummy_jpeg_b64(color=(24, 78, 119))
        res = self.client.post(
            "/api/orchestrate",
            json={
                "query": "Scan this saree, what weave is it?",
                "language": "en-IN",
                "intent_hint": "CATALOGUE_SCAN",
                "has_consent": True,
                "image_base64": blue_b64,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["intent"], "CATALOGUE_SCAN")
        self.assertEqual(data["catalogue_item"]["id"], "SAREE-MOL-003")
        self.assertTrue(data["image_erased"])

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

    def test_language_detection_and_explicit_switch(self):
        # English saree question should NOT be misclassified as Hindi
        self.assertEqual(detect_language("What is the price of the Molakalmuru blue saree?", "en-IN"), "en-IN")
        # Romanized Kannada should be detected from English context
        self.assertEqual(detect_language("Nange ee Mysore silk saree beku", "en-IN"), "kn-IN")
        # Asking about Bengali sarees should NOT trigger language switch
        self.assertIsNone(parse_language_switch_command("Show me Bengali Tant sarees"))
        # Explicit switch command SHOULD return target language
        self.assertEqual(parse_language_switch_command("Switch language to Tamil"), "ta-IN")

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

    def test_invalid_tryon_image_handled_cleanly(self):
        res = self.client.post(
            "/api/tryon",
            json={
                "has_consent": True,
                "image_base64": "not-valid-base64!!!",
                "catalogue_id": "SAREE-MYS-001",
            },
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("error", res.get_json())


if __name__ == "__main__":
    unittest.main()
