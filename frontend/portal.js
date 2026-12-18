let allPortalItems = [];
let editingItemId = null;
let portalUploadedImage = "";

async function refreshAll() {
  await Promise.all([loadAnalytics(), loadCatalogueTable()]);
}

async function loadAnalytics() {
  try {
    const res = await fetch("/api/analytics");
    const data = await res.json();

    document.getElementById("kpi-interactions").innerText = data.total_interactions || 0;
    document.getElementById("kpi-tryons").innerText = data.total_tryons || 0;
    document.getElementById("kpi-items").innerText = data.active_catalogue_items || 0;
    document.getElementById("kpi-latency").innerText = `${data.avg_latency_ms || 0} ms`;

    renderBars(
      "top-designs-chart",
      (data.top_designs || []).map((d) => ({
        label: `${d.name} (${d.weave_type || d.catalogue_id})`,
        value: d.interactions,
        extra: `${d.tryons} try-ons`,
      })),
      "No design interactions recorded yet. Try selecting and draping a saree on the Mirror UI."
    );

    renderBars(
      "language-chart",
      (data.language_breakdown || []).map((l) => ({
        label: `Language: ${l.language}`,
        value: l.count,
        extra: `${l.count} queries`,
      })),
      "No language interactions yet."
    );

    renderBars(
      "intent-chart",
      (data.intent_breakdown || []).map((i) => ({
        label: `Intent: ${i.intent}`,
        value: i.count,
        extra: `${i.count} (${i.avg_latency_ms || 0} ms avg)`,
      })),
      ""
    );

    renderBars(
      "sentiment-chart",
      (data.sentiment_breakdown || []).map((s) => ({
        label: `Sentiment: ${s.sentiment}`,
        value: s.count,
        extra: `${s.count}`,
      })),
      ""
    );

    const recentBody = document.getElementById("recent-events-body");
    if (recentBody) {
      const events = data.recent_events || [];
      recentBody.innerHTML = events.length
        ? events
            .map(
              (ev) => `
            <tr>
              <td>#${ev.id}</td>
              <td>${escapeHtml(ev.item_name || ev.catalogue_id || "-")}</td>
              <td>${escapeHtml(ev.intent)}</td>
              <td>${escapeHtml(ev.language)}</td>
              <td>${ev.latency_ms || 0} ms</td>
              <td style="color:#9aa5b5;font-size:12px;">${escapeHtml((ev.created_at || "").slice(0, 19).replace("T", " "))}</td>
            </tr>
          `
            )
            .join("")
        : `<tr><td colspan="6" style="color:#9aa5b5;">No events recorded yet.</td></tr>`;
    }
  } catch (err) {
    console.error("Failed to load analytics:", err);
  }
}

function renderBars(containerId, rows, emptyText) {
  const el = document.getElementById(containerId);
  if (!rows || rows.length === 0) {
    el.innerHTML = `<div style="color:#9aa5b5;font-size:13px;">${emptyText}</div>`;
    return;
  }
  const maxVal = Math.max(...rows.map((r) => r.value), 1);
  el.innerHTML = rows
    .map((r) => {
      const pct = Math.round((r.value / maxVal) * 100);
      return `
        <div class="bar-row">
          <div class="bar-label">
            <span>${escapeHtml(r.label)}</span>
            <span>${escapeHtml(r.extra)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join("");
}

async function loadCatalogueTable() {
  const res = await fetch("/api/catalogue");
  const data = await res.json();
  allPortalItems = data.items || [];
  renderCatalogueTable();
}

window.renderCatalogueTable = function () {
  const tbody = document.getElementById("catalogue-table-body");
  const q = (document.getElementById("portal-search")?.value || "").toLowerCase().trim();
  const catFilter = document.getElementById("portal-cat-filter")?.value || "all";

  const filtered = allPortalItems.filter((it) => {
    if (catFilter !== "all" && it.category !== catFilter) return false;
    if (!q) return true;
    const hay = [it.id, it.name, it.name_kn, it.weave_type, it.fabric, it.color, it.occasion, it.cluster_origin]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  tbody.innerHTML = filtered
    .map((item) => {
      const inStock = Number(item.in_stock) !== 0;
      const thumb = item.image_url
        ? `<img class="prod-thumb" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" />`
        : `<div class="prod-thumb" style="background:${escapeHtml(item.primary_hex || "#9B1B30")}"></div>`;
      return `
      <tr>
        <td>${thumb}</td>
        <td>${escapeHtml(item.id)}</td>
        <td>
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="color:#9aa5b5;font-size:12px;">${escapeHtml(item.name_kn || "")}</span>
        </td>
        <td>
          ${escapeHtml(item.weave_type)}<br/>
          <span style="color:#9aa5b5;font-size:12px;">${escapeHtml(item.fabric || item.category)}</span>
        </td>
        <td>${escapeHtml(item.occasion || "Festive")}</td>
        <td>₹${Number(item.price_inr || 0).toLocaleString("en-IN")}</td>
        <td>
          <span class="stock-pill ${inStock ? "in" : "out"}">
            ${inStock ? `In Stock (${item.stock_qty ?? 5})` : "Out of Stock"}
          </span>
        </td>
        <td style="white-space:nowrap;">
          <button class="btn sm" onclick="editItem('${escapeHtml(item.id)}')">Edit</button>
          <button class="btn sm danger" onclick="removeItem('${escapeHtml(item.id)}')">Remove</button>
        </td>
      </tr>
    `;
    })
    .join("");
};

window.editItem = function (id) {
  const item = allPortalItems.find((i) => i.id === id);
  if (!item) return;
  editingItemId = item.id;
  document.getElementById("f-id").value = item.id;
  document.getElementById("f-id").readOnly = true;
  document.getElementById("f-name").value = item.name || "";
  document.getElementById("f-name-kn").value = item.name_kn || "";
  document.getElementById("f-weave").value = item.weave_type || "";
  document.getElementById("f-fabric").value = item.fabric || "";
  document.getElementById("f-category").value = item.category || "Saree";
  document.getElementById("f-occasion").value = item.occasion || "";
  document.getElementById("f-color").value = item.color || "";
  document.getElementById("f-primary-hex").value = item.primary_hex || "#9B1B30";
  document.getElementById("f-accent-hex").value = item.accent_hex || "#D4AF37";
  document.getElementById("f-price").value = item.price_inr || 0;
  document.getElementById("f-stock-qty").value = item.stock_qty ?? 5;
  document.getElementById("f-in-stock").value = String(Number(item.in_stock) === 0 ? 0 : 1);
  document.getElementById("f-origin").value = item.cluster_origin || "";
  document.getElementById("f-story").value = item.cluster_story || "";
  document.getElementById("f-drape").value = item.drape_prompt || "";

  portalUploadedImage = item.image_url || "";
  const previewBox = document.getElementById("f-photo-preview-box");
  const previewImg = document.getElementById("f-photo-preview");
  if (portalUploadedImage) {
    previewImg.src = portalUploadedImage;
    previewBox.style.display = "flex";
  } else {
    previewBox.style.display = "none";
  }

  document.getElementById("form-heading").innerText = `Editing: ${item.name} (${item.id})`;
  document.getElementById("save-item-btn").innerText = "✓ Update Catalogue Item";
  document.getElementById("cancel-edit-btn").style.display = "inline-block";
  window.scrollTo({ top: 320, behavior: "smooth" });
};

window.cancelEdit = function () {
  editingItemId = null;
  document.getElementById("catalogue-form").reset();
  document.getElementById("f-id").readOnly = false;
  portalUploadedImage = "";
  document.getElementById("f-photo-preview-box").style.display = "none";
  document.getElementById("form-heading").innerText = "Add / Update Catalogue Saree or Garment (ಕ್ಯಾಟಲಾಗ್ ಸೇರಿಸಿ)";
  document.getElementById("save-item-btn").innerText = "＋ Save to Shop Catalogue";
  document.getElementById("cancel-edit-btn").style.display = "none";
};

document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "f-photo" && e.target.files && e.target.files[0]) {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        portalUploadedImage = c.toDataURL("image/jpeg", 0.88);
        document.getElementById("f-photo-preview").src = portalUploadedImage;
        document.getElementById("f-photo-preview-box").style.display = "flex";
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
});

window.saveCatalogueItem = async function (event) {
  event.preventDefault();
  const payload = {
    id: document.getElementById("f-id").value.trim(),
    name: document.getElementById("f-name").value.trim(),
    name_kn: document.getElementById("f-name-kn").value.trim(),
    weave_type: document.getElementById("f-weave").value.trim(),
    fabric: document.getElementById("f-fabric").value.trim(),
    category: document.getElementById("f-category").value,
    occasion: document.getElementById("f-occasion").value.trim(),
    color: document.getElementById("f-color").value.trim(),
    primary_hex: document.getElementById("f-primary-hex").value,
    accent_hex: document.getElementById("f-accent-hex").value,
    price_inr: Number(document.getElementById("f-price").value || 0),
    stock_qty: Number(document.getElementById("f-stock-qty").value || 0),
    in_stock: Number(document.getElementById("f-in-stock").value),
    cluster_origin: document.getElementById("f-origin").value.trim(),
    cluster_story: document.getElementById("f-story").value.trim(),
    drape_prompt: document.getElementById("f-drape").value.trim(),
    image_url: portalUploadedImage,
  };

  const url = editingItemId ? `/api/catalogue/${encodeURIComponent(editingItemId)}` : "/api/catalogue";
  const method = editingItemId ? "PUT" : "POST";

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    cancelEdit();
    await refreshAll();
  } else {
    const err = await res.json();
    alert("Error saving item: " + (err.error || "Unknown error"));
  }
};

window.removeItem = async function (id) {
  if (!confirm(`Remove ${id} from active shop catalogue?`)) return;
  await fetch(`/api/catalogue/${encodeURIComponent(id)}`, { method: "DELETE" });
  await refreshAll();
};

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

window.addEventListener("DOMContentLoaded", refreshAll);
