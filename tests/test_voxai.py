"""Automated verification tests for VOX AI Flask backend, SQLite, Diffusion VTON, and privacy flow."""

import base64
import io
import os
import sys
import unittest
from unittest.mock import patch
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
            'id="customer-photo-input"',
            'id="webcam-video"',
            'id="btn-tryon"',
            'id="garment-upload-input"',
            'id="catalogue-grid"',
            'id="selected-saree-box"',
            'id="compare-slider"',
            'id="save-tryon-btn"',
            'id="btn-scan"',
            'id="btn-style"',
            'id="lang-select"',
        ):
            self.assertIn(required_id, html)
        # Ensure physical mirror simulation / news / weather widgets are gone
        self.assertNotIn('id="news-items"', html)
        self.assertNotIn('id="weather"', html)

        with self.client.get("/portal") as portal_res:
            self.assertEqual(portal_res.status_code, 200)

        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data["languages"]), 8)
        self.assertTrue(data["vton"]["diffusion_required"])

        vton_status = self.client.get("/api/vton/status")
        self.assertEqual(vton_status.status_code, 200)
        self.assertTrue(vton_status.get_json()["diffusion_required"])

        for asset in (
            "/assets/sarees/mysore_crimson.png",
            "/assets/sarees/ilkal_emerald.png",
            "/assets/sarees/molakalmuru_blue.png",
            "/assets/sarees/udupi_mustard.png",
            "/assets/sarees/doddaballapura_magenta.png",
            "/assets/sarees/guledgudda_khana.png",
        ):
            with self.client.get(asset) as ares:
                self.assertEqual(ares.status_code, 200, f"Missing asset {asset}")
                self.assertIn("image/", ares.content_type)

        with self.client.get("/assets/sarees/does_not_exist.png") as missing:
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

    @patch("backend.vton._try_hf_idm_vton_sync")
    def test_async_tryon_start_for_catalogue_and_uploaded_sarees(self, mock_sync_hf):
        mock_sync_hf.return_value = _make_dummy_jpeg_b64(color=(155, 27, 48))
        person_b64 = _make_dummy_jpeg_b64()

        # 1. Catalogue saree via unified /api/tryon/start (client handoff mode for Vercel)
        r1 = self.client.post(
            "/api/tryon/start",
            json={
                "session_id": "test-web-1",
                "has_consent": True,
                "image_base64": person_b64,
                "catalogue_id": "SAREE-MYS-001",
                "language": "en-IN",
                "client_hf_handoff": True,
            },
        )
        self.assertEqual(r1.status_code, 200)
        d1 = r1.get_json()
        self.assertEqual(d1["status"], "client_hf_submit")
        self.assertEqual(d1["provider"], "hf_idm_vton")
        self.assertEqual(d1["catalogue_item"]["id"], "SAREE-MYS-001")
        self.assertIn("person_b64", d1)
        self.assertIn("garment_b64", d1)
        self.assertTrue(d1["image_erased"])

        # 2. Uploaded saree via identical diffusion conditioning pipeline (server sync mode)
        garm_b64 = _make_dummy_jpeg_b64(color=(170, 30, 50))
        r2 = self.client.post(
            "/api/tryon/start",
            json={
                "session_id": "test-web-2",
                "has_consent": True,
                "image_base64": person_b64,
                "catalogue_id": "CUSTOM-UPLOAD",
                "garment_image_base64": garm_b64,
                "garment_category": "Saree",
                "garment_name": "Kanjivaram Gold",
                "client_hf_handoff": False,
            },
        )
        self.assertEqual(r2.status_code, 200)
        d2 = r2.get_json()
        self.assertEqual(d2["status"], "completed")
        self.assertEqual(d2["catalogue_item"]["id"], "CUSTOM-UPLOAD")
        self.assertTrue((d2.get("preview_image_base64") or "").startswith("data:image/jpeg;base64,"))
        self.assertEqual(mock_sync_hf.call_count, 1)

        analytics = self.client.get("/api/analytics").get_json()
        self.assertGreaterEqual(analytics["total_tryons"], 2)

    @patch("backend.vton._try_hf_idm_vton_sync", side_effect=RuntimeError("ZeroGPU queue busy"))
    def test_diffusion_failure_returns_503_no_fake_overlay(self, _mock_sync):
        person_b64 = _make_dummy_jpeg_b64()
        res = self.client.post(
            "/api/tryon/start",
            json={
                "has_consent": True,
                "image_base64": person_b64,
                "catalogue_id": "SAREE-MYS-001",
                "client_hf_handoff": False,
            },
        )
        self.assertEqual(res.status_code, 503)
        body = res.get_json()
        self.assertIn("error", body)
        self.assertNotIn("preview_image_base64", body)

    def test_catalogue_scan_visual_color_match(self):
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

    def test_language_detection_and_explicit_switch(self):
        self.assertEqual(detect_language("What is the price of the Molakalmuru blue saree?", "en-IN"), "en-IN")
        self.assertEqual(detect_language("Nange ee Mysore silk saree beku", "en-IN"), "kn-IN")
        self.assertIsNone(parse_language_switch_command("Show me Bengali Tant sarees"))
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

    def test_invalid_tryon_image_handled_cleanly(self):
        res = self.client.post(
            "/api/tryon/start",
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
