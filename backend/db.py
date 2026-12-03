"""
SQLite Database Layer for VOX AI (Layer 2).

Stores:
  1. `catalogue`: Handloom sarees and garments (SKU, Kannada/English names, weave,
     price, cluster origin/story, saree-specific drape prompt, image URL).
  2. `analytics`: Strictly anonymous design-interest & language usage events
     (catalogue_id, intent, language, latency_ms, created_at). Zero customer
     images, zero audio, and zero PII are ever written to disk.
"""

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED_PATH = os.path.join(BASE_DIR, "data", "seed_catalogue.json")


def get_db_path() -> str:
    """Use persistent data/voxai.db locally, or /tmp/voxai.db on read-only serverless hosts."""
    if os.environ.get("VERCEL") or os.environ.get("VOX_EPHEMERAL_DB"):
        return "/tmp/voxai.db"
    data_dir = os.path.join(BASE_DIR, "data")
    os.makedirs(data_dir, exist_ok=True)
    return os.path.join(data_dir, "voxai.db")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(get_db_path(), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create tables if missing and seed sample Karnataka handloom sarees once."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS catalogue (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                name_kn TEXT DEFAULT '',
                category TEXT DEFAULT 'Saree',
                weave_type TEXT NOT NULL,
                color TEXT DEFAULT '',
                primary_hex TEXT DEFAULT '#9B1B30',
                accent_hex TEXT DEFAULT '#D4AF37',
                price_inr INTEGER NOT NULL DEFAULT 0,
                cluster_origin TEXT DEFAULT '',
                cluster_story TEXT DEFAULT '',
                drape_prompt TEXT DEFAULT '',
                image_url TEXT DEFAULT '',
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS analytics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                catalogue_id TEXT,
                intent TEXT NOT NULL,
                language TEXT NOT NULL,
                sentiment TEXT DEFAULT 'NEUTRAL',
                latency_ms INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        # Safe migration for existing SQLite databases created before sentiment column
        cols = [r[1] for r in cur.execute("PRAGMA table_info(analytics)").fetchall()]
        if "sentiment" not in cols:
            cur.execute("ALTER TABLE analytics ADD COLUMN sentiment TEXT DEFAULT 'NEUTRAL'")
        conn.commit()

        count = cur.execute("SELECT COUNT(*) FROM catalogue").fetchone()[0]
        if count == 0 and os.path.exists(SEED_PATH):
            with open(SEED_PATH, "r", encoding="utf-8") as f:
                items = json.load(f)
            now = datetime.now(timezone.utc).isoformat()
            for item in items:
                cur.execute(
                    """
                    INSERT OR IGNORE INTO catalogue (
                        id, name, name_kn, category, weave_type, color,
                        primary_hex, accent_hex, price_inr, cluster_origin,
                        cluster_story, drape_prompt, image_url, active, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
                    """,
                    (
                        item["id"],
                        item["name"],
                        item.get("name_kn", ""),
                        item.get("category", "Saree"),
                        item["weave_type"],
                        item.get("color", ""),
                        item.get("primary_hex", "#9B1B30"),
                        item.get("accent_hex", "#D4AF37"),
                        int(item.get("price_inr", 0)),
                        item.get("cluster_origin", ""),
                        item.get("cluster_story", ""),
                        item.get("drape_prompt", ""),
                        item.get("image_url", ""),
                        now,
                    ),
                )
            conn.commit()
    finally:
        conn.close()


def list_catalogue(active_only: bool = True) -> list[dict]:
    init_db()
    conn = get_connection()
    try:
        sql = "SELECT * FROM catalogue"
        if active_only:
            sql += " WHERE active = 1"
        sql += " ORDER BY created_at ASC, id ASC"
        rows = conn.execute(sql).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_catalogue_item(item_id: str) -> dict | None:
    if not item_id:
        return None
    init_db()
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM catalogue WHERE id = ?", (item_id,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def search_catalogue(query: str) -> list[dict]:
    """Match spoken/typed weave, color, cluster, or ID against active catalogue."""
    items = list_catalogue(active_only=True)
    if not query:
        return items[:3]
    q = query.lower().strip()
    scored = []
    for item in items:
        haystack = " ".join(
            [
                item.get("id", ""),
                item.get("name", ""),
                item.get("name_kn", ""),
                item.get("weave_type", ""),
                item.get("color", ""),
                item.get("cluster_origin", ""),
                item.get("category", ""),
            ]
        ).lower()
        score = 0
        for token in q.replace(",", " ").split():
            if len(token) >= 2 and token in haystack:
                score += 1
        # Helpful Kannada/English keyword aliases for common weaves
        aliases = {
            "mysore": ["ಮೈಸೂರು", "mysuru", "crimson", "ಕೆಂಪು", "red"],
            "ilkal": ["ಇಳಕಲ್", "kasuti", "ಕಸೂತಿ", "green", "ಹಸಿರು"],
            "molakalmuru": ["ಮೊಳಕಾಲ್ಮೂರು", "temple", "blue", "ನೀಲಿ"],
            "udupi": ["ಉಡುಪಿ", "cotton", "ಹತ್ತಿ", "yellow", "mustard", "ಹಳದಿ"],
            "doddaballapura": ["ದೊಡ್ಡಬಳ್ಳಾಪುರ", "pink", "magenta", "ಗುಲಾಬಿ"],
            "guledgudda": ["ಗುಳೇದಗುಡ್ಡ", "khana", "ಖಣ", "jacket", "kurta"],
        }
        for key, words in aliases.items():
            if key in haystack and any(w in q for w in words):
                score += 2
        if score > 0:
            scored.append((score, item))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [pair[1] for pair in scored]


def upsert_catalogue_item(payload: dict) -> dict:
    init_db()
    item_id = (payload.get("id") or "").strip() or f"SAREE-{uuid.uuid4().hex[:6].upper()}"
    name = (payload.get("name") or "").strip()
    weave_type = (payload.get("weave_type") or "").strip()
    if not name or not weave_type:
        raise ValueError("Both 'name' and 'weave_type' are required.")

    now = datetime.now(timezone.utc).isoformat()
    drape_prompt = (payload.get("drape_prompt") or "").strip()
    if not drape_prompt:
        color = (payload.get("color") or "traditional handloom").strip()
        drape_prompt = (
            f"Authentic {weave_type} {payload.get('category', 'Saree').lower()} in {color}, "
            "crisp pleats, detailed woven border and pleated pallu over shoulder, "
            "natural drape and fabric sheen."
        )

    conn = get_connection()
    try:
        existing = conn.execute("SELECT id FROM catalogue WHERE id = ?", (item_id,)).fetchone()
        if existing:
            conn.execute(
                """
                UPDATE catalogue
                SET name=?, name_kn=?, category=?, weave_type=?, color=?,
                    primary_hex=?, accent_hex=?, price_inr=?, cluster_origin=?,
                    cluster_story=?, drape_prompt=?, image_url=?, active=1
                WHERE id=?
                """,
                (
                    name,
                    payload.get("name_kn", ""),
                    payload.get("category", "Saree"),
                    weave_type,
                    payload.get("color", ""),
                    payload.get("primary_hex", "#9B1B30"),
                    payload.get("accent_hex", "#D4AF37"),
                    int(payload.get("price_inr") or 0),
                    payload.get("cluster_origin", ""),
                    payload.get("cluster_story", ""),
                    drape_prompt,
                    payload.get("image_url", ""),
                    item_id,
                ),
            )
        else:
            conn.execute(
                """
                INSERT INTO catalogue (
                    id, name, name_kn, category, weave_type, color,
                    primary_hex, accent_hex, price_inr, cluster_origin,
                    cluster_story, drape_prompt, image_url, active, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
                """,
                (
                    item_id,
                    name,
                    payload.get("name_kn", ""),
                    payload.get("category", "Saree"),
                    weave_type,
                    payload.get("color", ""),
                    payload.get("primary_hex", "#9B1B30"),
                    payload.get("accent_hex", "#D4AF37"),
                    int(payload.get("price_inr") or 0),
                    payload.get("cluster_origin", ""),
                    payload.get("cluster_story", ""),
                    drape_prompt,
                    payload.get("image_url", ""),
                    now,
                ),
            )
        conn.commit()
        return get_catalogue_item(item_id)
    finally:
        conn.close()


def delete_catalogue_item(item_id: str) -> bool:
    init_db()
    conn = get_connection()
    try:
        cur = conn.execute("UPDATE catalogue SET active = 0 WHERE id = ?", (item_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def log_anonymous_event(
    catalogue_id: str | None,
    intent: str,
    language: str,
    latency_ms: int = 0,
    sentiment: str = "NEUTRAL",
) -> None:
    """Record ONLY anonymous design-interest, language & sentiment telemetry (never images or PII)."""
    init_db()
    conn = get_connection()
    try:
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO analytics (catalogue_id, intent, language, sentiment, latency_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (catalogue_id or None, intent, language, sentiment or "NEUTRAL", int(latency_ms or 0), now),
        )
        conn.commit()
    finally:
        conn.close()


def get_analytics_summary() -> dict:
    init_db()
    conn = get_connection()
    try:
        total_events = conn.execute("SELECT COUNT(*) FROM analytics").fetchone()[0]
        tryon_count = conn.execute(
            "SELECT COUNT(*) FROM analytics WHERE intent = 'VIRTUAL_TRYON'"
        ).fetchone()[0]
        avg_latency = conn.execute(
            "SELECT COALESCE(AVG(NULLIF(latency_ms, 0)), 0) FROM analytics"
        ).fetchone()[0]
        active_items = conn.execute(
            "SELECT COUNT(*) FROM catalogue WHERE active = 1"
        ).fetchone()[0]

        top_designs = [
            dict(r)
            for r in conn.execute(
                """
                SELECT a.catalogue_id,
                       COALESCE(c.name, a.catalogue_id) AS name,
                       COALESCE(c.weave_type, '') AS weave_type,
                       COALESCE(c.cluster_origin, '') AS cluster_origin,
                       COUNT(*) AS interactions,
                       SUM(CASE WHEN a.intent = 'VIRTUAL_TRYON' THEN 1 ELSE 0 END) AS tryons
                FROM analytics a
                LEFT JOIN catalogue c ON a.catalogue_id = c.id
                WHERE a.catalogue_id IS NOT NULL AND a.catalogue_id != ''
                GROUP BY a.catalogue_id
                ORDER BY interactions DESC
                LIMIT 10
                """
            ).fetchall()
        ]

        languages = [
            dict(r)
            for r in conn.execute(
                """
                SELECT language, COUNT(*) AS count
                FROM analytics
                GROUP BY language
                ORDER BY count DESC
                """
            ).fetchall()
        ]

        intents = [
            dict(r)
            for r in conn.execute(
                """
                SELECT intent, COUNT(*) AS count,
                       ROUND(AVG(NULLIF(latency_ms, 0)), 1) AS avg_latency_ms
                FROM analytics
                GROUP BY intent
                ORDER BY count DESC
                """
            ).fetchall()
        ]

        sentiments = [
            dict(r)
            for r in conn.execute(
                """
                SELECT COALESCE(sentiment, 'NEUTRAL') AS sentiment, COUNT(*) AS count
                FROM analytics
                GROUP BY sentiment
                ORDER BY count DESC
                """
            ).fetchall()
        ]

        recent = [
            dict(r)
            for r in conn.execute(
                """
                SELECT a.id, a.catalogue_id, COALESCE(c.name, '-') AS item_name,
                       a.intent, a.language, a.latency_ms, a.created_at
                FROM analytics a
                LEFT JOIN catalogue c ON a.catalogue_id = c.id
                ORDER BY a.id DESC
                LIMIT 20
                """
            ).fetchall()
        ]

        return {
            "total_interactions": total_events,
            "total_tryons": tryon_count,
            "active_catalogue_items": active_items,
            "avg_latency_ms": round(float(avg_latency or 0), 1),
            "top_designs": top_designs,
            "language_breakdown": languages,
            "intent_breakdown": intents,
            "sentiment_breakdown": sentiments,
            "recent_events": recent,
        }
    finally:
        conn.close()
