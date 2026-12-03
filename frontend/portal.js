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
  const tbody = document.getElementById("catalogue-table-body");
  const items = data.items || [];
  tbody.innerHTML = items
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.id)}</td>
        <td>
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="color:#9aa5b5;font-size:12px;">${escapeHtml(item.name_kn || "")}</span>
        </td>
        <td>${escapeHtml(item.weave_type)}</td>
        <td>${escapeHtml(item.cluster_origin)}</td>
        <td>₹${Number(item.price_inr || 0).toLocaleString("en-IN")}</td>
        <td>
          <button class="btn danger" onclick="removeItem('${escapeHtml(item.id)}')">Remove</button>
        </td>
      </tr>
    `
    )
    .join("");
}

let portalUploadedImage = "";

document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "f-photo" && e.target.files && e.target.files[0]) {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        portalUploadedImage = c.toDataURL("image/jpeg", 0.85);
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
    category: document.getElementById("f-category").value,
    color: document.getElementById("f-color").value.trim(),
    primary_hex: document.getElementById("f-primary-hex").value,
    accent_hex: document.getElementById("f-accent-hex").value,
    price_inr: Number(document.getElementById("f-price").value || 0),
    cluster_origin: document.getElementById("f-origin").value.trim(),
    cluster_story: document.getElementById("f-story").value.trim(),
    drape_prompt: document.getElementById("f-drape").value.trim(),
    image_url: portalUploadedImage,
  };

  const res = await fetch("/api/catalogue", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    document.getElementById("catalogue-form").reset();
    portalUploadedImage = "";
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
