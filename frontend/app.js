/* ============================================================================
   VOX AI — Virtual Saree Try-On Website Client
   - Customer Photo Upload (Drag & Drop / File) + Optional Webcam Snapshot
   - MediaPipe Pose & Multi-Class Segmentation Preprocessing on Customer Photo
   - Unified Diffusion VTON Pipeline for Catalogue & Uploaded Sarees (/api/tryon/start + SSE)
   - Interactive Before / After Comparison Slider & Consented Download
   - Multilingual AI Stylist & Catalogue Scan (8 Indian Languages)
   ============================================================================ */

const SESSION_ID = "voxweb-" + Math.random().toString(36).slice(2, 10);

const UI_STRINGS = {
  "en-IN": {
    tts: "en",
    brandSub: "Virtual Saree Studio",
    navStudio: "Try-On Studio",
    navCatalogue: "Saree Catalogue",
    navStylist: "AI Stylist",
    privacyChip: "🔒 In-Memory Privacy",
    heroEyebrow: "AI-POWERED HANDLOOM & SILK DRAPING",
    heroTitle: "Try Traditional Indian Sarees Virtually Before You Buy",
    heroDesc:
      "Upload your full-body photo or take a quick webcam snapshot, choose a saree from our boutique catalogue or upload your own, and preview realistic AI draping in seconds.",
    leftTitle: "Your Photograph",
    centerTitle: "AI Virtual Saree Try-On",
    rightTitle: "Choose or Upload Saree",
    btnUploadPerson: "📁 Upload Photo",
    btnWebcam: "📸 Use Webcam",
    btnWebcamStop: "✕ Close Webcam",
    btnTryOn: "✨ Try On Saree",
    btnStyle: "✨ AI Styling Advice",
    btnScan: "🏷 Identify Saree",
    btnErase: "🗑 Clear Session",
    btnCompare: "⇄ Before / After",
    btnSaveLook: "💾 Save & Download",
    catalogueTitle: "Shop Saree Catalogue",
    stylistTitle: "Ask Our AI Saree Stylist & Sales Assistant",
    inputPlaceholder: "Ask about blouse pairing, wedding sarees, pure silk price, or say 'Try Mysore Silk'...",
    btnSend: "Ask Stylist",
    needPhotoMsg: "Please upload your full-body photo or capture one with your webcam first.",
    needSareeMsg: "Please select a saree from the catalogue or upload a saree photo.",
    poseIdle: "Upload full-body photo",
    poseChecking: "Detecting pose...",
    poseReady: "✓ Pose & body detected",
    poseFallback: "✓ Photo ready (server alignment)",
    saveConfirm: "Download this AI virtual saree try-on image to your device? Nothing is stored on the server.",
    erasedMsg: "Session cleared. Your uploaded photos and generated preview have been erased from memory.",
  },
  "kn-IN": {
    tts: "kn",
    brandSub: "ವರ್ಚುವಲ್ ಸೀರೆ ಸ್ಟುಡಿಯೋ",
    navStudio: "ಟ್ರೈ-ಆನ್ ಸ್ಟುಡಿಯೋ",
    navCatalogue: "ಸೀರೆ ಕ್ಯಾಟಲಾಗ್",
    navStylist: "AI ಸ್ಟೈಲಿಸ್ಟ್",
    privacyChip: "🔒 ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ",
    heroEyebrow: "AI-ಆಧಾರಿತ ರೇಷ್ಮೆ ಮತ್ತು ಕೈಮಗ್ಗದ ಸೀರೆ ಡ್ರೇಪಿಂಗ್",
    heroTitle: "ಖರೀದಿಸುವ ಮುನ್ನ ಸಾಂಪ್ರದಾಯಿಕ ಸೀರೆಗಳನ್ನು ವರ್ಚುವಲ್ ಆಗಿ ಪ್ರಯತ್ನಿಸಿ",
    heroDesc:
      "ನಿಮ್ಮ ಪೂರ್ಣ-ದೇಹದ ಫೋಟೋ ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ವೆಬ್‌ಕ್ಯಾಮ್ ಫೋಟೋ ತೆಗೆದುಕೊಳ್ಳಿ, ಕ್ಯಾಟಲಾಗ್‌ನಿಂದ ಸೀರೆ ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತು AI ಟ್ರೈ-ಆನ್ ನೋಡಿ.",
    leftTitle: "ನಿಮ್ಮ ಫೋಟೋ",
    centerTitle: "AI ವರ್ಚುವಲ್ ಸೀರೆ ಟ್ರೈ-ಆನ್",
    rightTitle: "ಸೀರೆ ಆಯ್ಕೆ / ಅಪ್ಲೋಡ್",
    btnUploadPerson: "📁 ಫೋಟೋ ಅಪ್ಲೋಡ್",
    btnWebcam: "📸 ವೆಬ್‌ಕ್ಯಾಮ್",
    btnWebcamStop: "✕ ಕ್ಯಾಮೆರಾ ಮುಚ್ಚಿ",
    btnTryOn: "✨ ಸೀರೆ ಟ್ರೈ ಮಾಡಿ",
    btnStyle: "✨ ಸ್ಟೈಲಿಂಗ್ ಸಲಹೆ",
    btnScan: "🏷 ಸೀರೆ ಗುರುತಿಸಿ",
    btnErase: "🗑 ಸೆಷನ್ ಅಳಿಸಿ",
    btnCompare: "⇄ ಮೊದಲು / ನಂತರ",
    btnSaveLook: "💾 ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ",
    catalogueTitle: "ಸೀರೆ ಕ್ಯಾಟಲಾಗ್",
    stylistTitle: "AI ಸೀರೆ ಸ್ಟೈಲಿಸ್ಟ್ ಮತ್ತು ಮಾರಾಟ ಸಹಾಯಕ",
    inputPlaceholder: "ಬ್ಲೌಸ್ ಹೊಂದಾಣಿಕೆ, ಬೆಲೆ, ಅಥವಾ ಮದುವೆ ಸೀರೆಗಳ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ...",
    btnSend: "ಕೇಳಿ",
    needPhotoMsg: "ದಯವಿಟ್ಟು ಮೊದಲು ನಿಮ್ಮ ಫೋಟೋವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ವೆಬ್‌ಕ್ಯಾಮ್ ಮೂಲಕ ಫೋಟೋ ತೆಗೆಯಿರಿ.",
    needSareeMsg: "ದಯವಿಟ್ಟು ಕ್ಯಾಟಲಾಗ್‌ನಿಂದ ಸೀರೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಸೀರೆ ಫೋಟೋ ಅಪ್ಲೋಡ್ ಮಾಡಿ.",
    poseIdle: "ಫೋಟೋ ಅಪ್ಲೋಡ್ ಮಾಡಿ",
    poseChecking: "ಭಂಗಿ ಗುರುತಿಸುತ್ತಿದೆ...",
    poseReady: "✓ ದೇಹದ ಭಂಗಿ ಸಿದ್ಧವಾಗಿದೆ",
    poseFallback: "✓ ಫೋಟೋ ಸಿದ್ಧವಾಗಿದೆ",
    saveConfirm: "ಈ AI ಸೀರೆ ಟ್ರೈ-ಆನ್ ಚಿತ್ರವನ್ನು ನಿಮ್ಮ ಸಾಧನಕ್ಕೆ ಡೌನ್‌ಲೋಡ್ ಮಾಡಲೇ?",
    erasedMsg: "ಸೆಷನ್ ಅಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಗ್ರಾಹಕರ ಫೋಟೋ ಉಳಿಸಲಾಗಿಲ್ಲ.",
  },
  "hi-IN": {
    tts: "hi",
    brandSub: "वर्चुअल साड़ी स्टूडियो",
    navStudio: "ट्राई-ऑन स्टूडियो",
    navCatalogue: "साड़ी कैटलॉग",
    navStylist: "AI स्टाइलिस्ट",
    privacyChip: "🔒 केवल मेमोरी में",
    heroEyebrow: "AI हैंडलूम और सिल्क साड़ी ड्रेपिंग",
    heroTitle: "खरीदने से पहले पारंपरिक भारतीय साड़ियाँ वर्चुअली ट्राई करें",
    heroDesc: "अपनी पूरी फोटो अपलोड करें या वेबकैम से फोटो लें, कैटलॉग से साड़ी चुनें और AI द्वारा तैयार वास्तविक ड्रेप देखें।",
    leftTitle: "आपकी फोटो",
    centerTitle: "AI वर्चुअल साड़ी ट्राई-ऑन",
    rightTitle: "साड़ी चुनें या अपलोड करें",
    btnUploadPerson: "📁 फोटो अपलोड",
    btnWebcam: "📸 वेबकैम",
    btnWebcamStop: "✕ कैमरा बंद",
    btnTryOn: "✨ साड़ी ट्राई करें",
    btnStyle: "✨ स्टाइलिंग सलाह",
    btnScan: "🏷 साड़ी पहचानें",
    btnErase: "🗑 सेशन साफ़ करें",
    btnCompare: "⇄ पहले / बाद में",
    btnSaveLook: "💾 सेव व डाउनलोड",
    catalogueTitle: "साड़ी कैटलॉग",
    stylistTitle: "AI साड़ी स्टाइलिस्ट और सेल्स असिस्टेंट",
    inputPlaceholder: "ब्लाउज़ मैचिंग, कीमत या शादी की साड़ियों के बारे में पूछें...",
    btnSend: "पूछें",
    needPhotoMsg: "कृपया पहले अपनी फोटो अपलोड करें या वेबकैम से फोटो लें।",
    needSareeMsg: "कृपया कैटलॉग से साड़ी चुनें या साड़ी की फोटो अपलोड करें।",
    poseIdle: "फोटो अपलोड करें",
    poseChecking: "पोज़ जांच रहा है...",
    poseReady: "✓ पोज़ और बॉडी तैयार",
    poseFallback: "✓ फोटो तैयार",
    saveConfirm: "क्या आप इस AI ट्राई-ऑन इमेज को अपने डिवाइस पर डाउनलोड करना चाहते हैं?",
    erasedMsg: "सेशन साफ़ हो गया। कोई भी फोटो सेव नहीं की गई।",
  },
  "te-IN": { tts: "te", btnTryOn: "✨ చీర ట్రై చేయండి", catalogueTitle: "చీరల కేటలాగ్", btnSend: "అడగండి" },
  "ta-IN": { tts: "ta", btnTryOn: "✨ சேலை ட்ரை செய்யவும்", catalogueTitle: "சேலை பட்டியல்", btnSend: "கேள்" },
  "ml-IN": { tts: "ml", btnTryOn: "✨ സാരി ട്രൈ ചെയ്യുക", catalogueTitle: "സാരി കാറ്റലോഗ്", btnSend: "ചോദിക്കുക" },
  "mr-IN": { tts: "mr", btnTryOn: "✨ साडी ट्राय करा", catalogueTitle: "साडी कॅटलॉग", btnSend: "विचारा" },
  "bn-IN": { tts: "bn", btnTryOn: "✨ শাড়ি ট্রাই করুন", catalogueTitle: "শাড়ি ক্যাটালগ", btnSend: "জিজ্ঞাসা" },
};

let currentLang = "en-IN";
let catalogueItems = [];
let selectedItemId = null;
let activeFilter = "all";

let customerPhotoBase64 = null;
let customerLandmarks = null;
let customerClothesMaskBase64 = null;
let customerSegMaskBase64 = null;

let uploadedGarmentBase64 = null;
let uploadedGarmentName = "";

let webcamStream = null;
let hasConsent = false;
let pendingAction = null;

let compareMode = false;
let activeEventSource = null;

let poseLandmarker = null;
let imageSegmenter = null;
let visionLoadingPromise = null;

let recognition = null;
let isListeningMic = false;
let isRecordingClip = false;
let mediaRecorder = null;
let audioChunks = [];
let currentTTSAudio = null;

function ui(key) {
  const dict = UI_STRINGS[currentLang] || UI_STRINGS["en-IN"];
  return dict[key] !== undefined ? dict[key] : UI_STRINGS["en-IN"][key];
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==================== LANGUAGE LOCALIZATION ====================
window.setLanguage = function (langCode) {
  if (!UI_STRINGS[langCode]) return;
  currentLang = langCode;
  const sel = document.getElementById("lang-select");
  if (sel && sel.value !== langCode) sel.value = langCode;

  document.documentElement.lang = ui("tts");
  const map = {
    "brand-sub": "brandSub",
    "nav-studio": "navStudio",
    "nav-catalogue": "navCatalogue",
    "nav-stylist": "navStylist",
    "privacy-chip": "privacyChip",
    "hero-eyebrow": "heroEyebrow",
    "hero-title": "heroTitle",
    "hero-desc": "heroDesc",
    "left-title": "leftTitle",
    "center-title": "centerTitle",
    "right-title": "rightTitle",
    "btn-upload-person": "btnUploadPerson",
    "btn-tryon": "btnTryOn",
    "btn-style": "btnStyle",
    "btn-scan": "btnScan",
    "btn-erase": "btnErase",
    "compare-toggle-btn": "btnCompare",
    "save-tryon-btn": "btnSaveLook",
    "catalogue-title": "catalogueTitle",
    "stylist-title": "stylistTitle",
    "send-btn": "btnSend",
  };
  for (const [elId, key] of Object.entries(map)) {
    const el = document.getElementById(elId);
    if (el) el.innerText = ui(key);
  }
  const input = document.getElementById("text-query-input");
  if (input) input.placeholder = ui("inputPlaceholder");
  const wb = document.getElementById("btn-webcam-toggle");
  if (wb) wb.innerText = webcamStream ? ui("btnWebcamStop") : ui("btnWebcam");

  renderCatalogueGrid();
  updateSelectedSareeCard();
};

// ==================== CATALOGUE LOADING & SELECTION ====================
async function loadCatalogue() {
  try {
    const res = await fetch("/api/catalogue");
    const data = await res.json();
    catalogueItems = data.items || [];
    if (catalogueItems.length && (!selectedItemId || !catalogueItems.some((i) => i.id === selectedItemId))) {
      selectedItemId = catalogueItems[0].id;
    }
    renderCatalogueGrid();
    updateSelectedSareeCard();
  } catch (err) {
    console.error("Failed to load catalogue:", err);
  }
}

window.setCatalogueFilter = function (filterKey) {
  activeFilter = filterKey || "all";
  document.querySelectorAll(".filter-chip").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === activeFilter);
  });
  renderCatalogueGrid();
};

function getFilteredCatalogue() {
  if (!activeFilter || activeFilter === "all") return catalogueItems;
  const f = activeFilter.toLowerCase();
  return catalogueItems.filter((it) =>
    [it.category, it.weave_type, it.fabric, it.occasion, it.name].join(" ").toLowerCase().includes(f)
  );
}

function renderCatalogueGrid() {
  const grid = document.getElementById("catalogue-grid");
  if (!grid) return;
  const items = getFilteredCatalogue();
  if (!items.length) {
    grid.innerHTML = `<div class="loading-cat">No sarees found in this category.</div>`;
    return;
  }

  grid.innerHTML = items
    .map((item) => {
      const isSelected = !uploadedGarmentBase64 && item.id === selectedItemId;
      const name = currentLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
      const imgUrl = item.image_url || "";
      return `
        <article class="product-card ${isSelected ? "selected" : ""}" onclick="selectCatalogueItem('${escapeHtml(item.id)}')">
          <div class="product-img-box">
            <span class="product-cat-tag">${escapeHtml(item.category || "Saree")}</span>
            ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(name)}" loading="lazy" />` : ""}
          </div>
          <div class="product-body">
            <div class="product-title">${escapeHtml(name)}</div>
            <div class="product-weave">${escapeHtml(item.weave_type)} · ${escapeHtml(item.cluster_origin || "")}</div>
            <div class="product-foot">
              <span class="product-price">₹${Number(item.price_inr || 0).toLocaleString("en-IN")}</span>
              <button type="button" class="btn btn-gold btn-xs" onclick="event.stopPropagation(); selectAndTryCatalogueItem('${escapeHtml(item.id)}')">
                Try On
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

window.selectCatalogueItem = function (itemId) {
  const found = catalogueItems.find((i) => i.id === itemId);
  if (!found) return;
  if (uploadedGarmentBase64) {
    clearUploadedGarment(true);
  }
  selectedItemId = found.id;
  renderCatalogueGrid();
  updateSelectedSareeCard();
};

window.selectAndTryCatalogueItem = function (itemId) {
  selectCatalogueItem(itemId);
  document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (customerPhotoBase64) {
    triggerTryOnFlow();
  }
};

function updateSelectedSareeCard() {
  const imgEl = document.getElementById("selected-saree-img");
  const weaveEl = document.getElementById("selected-weave");
  const nameEl = document.getElementById("selected-saree-name");
  const priceEl = document.getElementById("selected-saree-price");
  const originEl = document.getElementById("selected-saree-origin");
  const storyEl = document.getElementById("selected-saree-story");

  if (uploadedGarmentBase64) {
    const cat = document.getElementById("garment-category-select").value || "Saree";
    imgEl.src = uploadedGarmentBase64;
    weaveEl.innerText = `Uploaded ${cat}`;
    nameEl.innerText = uploadedGarmentName || `Custom ${cat}`;
    priceEl.innerText = "Customer Upload";
    originEl.innerText = "Conditioned via same AI diffusion pipeline";
    storyEl.innerText = "Your uploaded saree photo will be conditioned onto a studio canvas and draped via AI.";
    return;
  }

  const item = catalogueItems.find((i) => i.id === selectedItemId);
  if (!item) {
    nameEl.innerText = "No saree selected";
    priceEl.innerText = "";
    originEl.innerText = "";
    storyEl.innerText = "";
    return;
  }

  const displayName = currentLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
  imgEl.src = item.image_url || "";
  weaveEl.innerText = item.weave_type || item.category || "Handloom";
  nameEl.innerText = displayName;
  priceEl.innerText = `₹${Number(item.price_inr || 0).toLocaleString("en-IN")}`;
  originEl.innerText = `${item.fabric || item.weave_type} · ${item.cluster_origin || ""}`;
  storyEl.innerText = item.cluster_story || "";
}

// ==================== CUSTOMER PHOTO UPLOAD & WEBCAM CAPTURE ====================
function initDropzone() {
  const dz = document.getElementById("customer-dropzone");
  if (!dz) return;
  ["dragenter", "dragover"].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
    })
  );
  dz.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      loadCustomerImageFile(file);
    }
  });
}

window.handleCustomerPhotoUpload = function (event) {
  const file = event.target.files?.[0];
  if (!file) return;
  loadCustomerImageFile(file);
};

function loadCustomerImageFile(file) {
  stopWebcamStream();
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const c = document.getElementById("captureCanvas");
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const b64 = c.toDataURL("image/jpeg", 0.92);
      setCustomerPhoto(b64, img);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

async function setCustomerPhoto(dataUrl, imgElementForPose = null) {
  customerPhotoBase64 = dataUrl;
  customerLandmarks = null;
  customerClothesMaskBase64 = null;
  customerSegMaskBase64 = null;

  const preview = document.getElementById("customer-preview-img");
  preview.src = dataUrl;
  preview.classList.remove("hidden");
  document.getElementById("customer-placeholder").classList.add("hidden");
  document.getElementById("btn-clear-person").classList.remove("hidden");

  const poseEl = document.getElementById("pose-status");
  poseEl.innerText = ui("poseChecking");
  poseEl.classList.remove("ready");

  if (!imgElementForPose) {
    imgElementForPose = new Image();
    imgElementForPose.src = dataUrl;
    await new Promise((res) => (imgElementForPose.onload = res));
  }
  await preprocessCustomerPoseAndMasks(imgElementForPose);
}

window.clearCustomerPhoto = function () {
  stopWebcamStream();
  customerPhotoBase64 = null;
  customerLandmarks = null;
  customerClothesMaskBase64 = null;
  customerSegMaskBase64 = null;
  const input = document.getElementById("customer-photo-input");
  if (input) input.value = "";
  const preview = document.getElementById("customer-preview-img");
  preview.src = "";
  preview.classList.add("hidden");
  document.getElementById("customer-placeholder").classList.remove("hidden");
  document.getElementById("btn-clear-person").classList.add("hidden");
  const poseEl = document.getElementById("pose-status");
  poseEl.innerText = ui("poseIdle");
  poseEl.classList.remove("ready");
};

window.toggleWebcamCapture = async function () {
  if (webcamStream) {
    stopWebcamStream();
    if (!customerPhotoBase64) {
      document.getElementById("customer-placeholder").classList.remove("hidden");
    } else {
      document.getElementById("customer-preview-img").classList.remove("hidden");
    }
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    alert("Webcam is not supported in this browser. Please upload a photo instead.");
    return;
  }

  try {
    webcamStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } },
      audio: false,
    });
    const vid = document.getElementById("webcam-video");
    vid.srcObject = webcamStream;
    await vid.play().catch(() => {});
    vid.classList.remove("hidden");
    document.getElementById("customer-preview-img").classList.add("hidden");
    document.getElementById("customer-placeholder").classList.add("hidden");
    document.getElementById("btn-webcam-snap").classList.remove("hidden");
    document.getElementById("btn-webcam-toggle").innerText = ui("btnWebcamStop");
  } catch (err) {
    alert("Unable to access webcam (" + (err.name || "permission denied") + "). You can upload a photo instead.");
  }
};

window.snapWebcamPhoto = function () {
  const vid = document.getElementById("webcam-video");
  if (!vid || !vid.videoWidth) return;
  const c = document.getElementById("captureCanvas");
  c.width = vid.videoWidth;
  c.height = vid.videoHeight;
  const ctx = c.getContext("2d");
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(vid, -c.width, 0, c.width, c.height);
  ctx.restore();
  const dataUrl = c.toDataURL("image/jpeg", 0.92);
  stopWebcamStream();
  setCustomerPhoto(dataUrl);
};

function stopWebcamStream() {
  if (webcamStream) {
    try {
      webcamStream.getTracks().forEach((t) => t.stop());
    } catch (_) {}
    webcamStream = null;
  }
  const vid = document.getElementById("webcam-video");
  if (vid) {
    vid.srcObject = null;
    vid.classList.add("hidden");
  }
  const snapBtn = document.getElementById("btn-webcam-snap");
  if (snapBtn) snapBtn.classList.add("hidden");
  const tog = document.getElementById("btn-webcam-toggle");
  if (tog) tog.innerText = ui("btnWebcam");
}

// ==================== CLIENT-SIDE POSE & SEGMENTATION PREPROCESSING ====================
async function ensureMediaPipeImageModels() {
  if (poseLandmarker && imageSegmenter) return;
  if (visionLoadingPromise) return visionLoadingPromise;

  visionLoadingPromise = (async () => {
    try {
      const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      const [pInst, sInst] = await Promise.all([
        vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          },
          runningMode: "IMAGE",
          numPoses: 1,
        }).catch(() => null),
        vision.ImageSegmenter.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite",
          },
          runningMode: "IMAGE",
          outputCategoryMask: true,
          outputConfidenceMasks: false,
        }).catch(() => null),
      ]);
      poseLandmarker = pInst;
      imageSegmenter = sInst;
    } catch (err) {
      console.warn("MediaPipe browser preprocessing unavailable, using server Haar fallback:", err);
    }
  })();
  return visionLoadingPromise;
}

async function preprocessCustomerPoseAndMasks(imgEl) {
  const poseEl = document.getElementById("pose-status");
  try {
    await ensureMediaPipeImageModels();
    if (poseLandmarker) {
      const pRes = poseLandmarker.detect(imgEl);
      if (pRes?.landmarks?.[0]) {
        const lm = pRes.landmarks[0];
        const nose = lm[0];
        const ls = lm[11];
        const rs = lm[12];
        const le = lm[13];
        const re = lm[14];
        const lw = lm[15];
        const rw = lm[16];
        const lh = lm[23];
        const rh = lm[24];
        const la = lm[27];
        const ra = lm[28];

        if (nose && ls && rs) {
          const leftX = Math.min(ls.x, rs.x);
          const rightX = Math.max(ls.x, rs.x);
          const shoulderW = Math.max(0.14, rightX - leftX);
          const faceW = Math.min(0.40, shoulderW * 0.56);
          const faceH = faceW * 1.15;
          const shoulderY = (ls.y + rs.y) / 2;
          const waistY = lh && rh ? (lh.y + rh.y) / 2 : shoulderY + shoulderW * 1.18;
          const hasAnkles = la && ra && (la.visibility || 0) > 0.45 && (ra.visibility || 0) > 0.45;

          customerLandmarks = {
            face_box: {
              x: Math.max(0, nose.x - faceW / 2),
              y: Math.max(0, nose.y - faceH * 0.55),
              w: faceW,
              h: faceH,
            },
            shoulders: { left_x: leftX, right_x: rightX, y: shoulderY },
            waist_y: waistY,
            hips: lh && rh ? { left_x: Math.min(lh.x, rh.x), right_x: Math.max(lh.x, rh.x) } : null,
            ankles: hasAnkles ? { y: (la.y + ra.y) / 2 } : null,
            left_elbow: le ? { x: le.x, y: le.y } : null,
            right_elbow: re ? { x: re.x, y: re.y } : null,
            left_wrist: lw ? { x: lw.x, y: lw.y } : null,
            right_wrist: rw ? { x: rw.x, y: rw.y } : null,
          };
        }
      }
    }

    if (imageSegmenter) {
      const seg = imageSegmenter.segment(imgEl);
      if (seg?.categoryMask) {
        const mw = seg.categoryMask.width;
        const mh = seg.categoryMask.height;
        const data = seg.categoryMask.getAsUint8Array();

        const cCan = document.createElement("canvas");
        const sCan = document.createElement("canvas");
        cCan.width = sCan.width = mw;
        cCan.height = sCan.height = mh;
        const cCtx = cCan.getContext("2d");
        const sCtx = sCan.getContext("2d");
        const cImg = cCtx.createImageData(mw, mh);
        const sImg = sCtx.createImageData(mw, mh);

        for (let i = 0; i < data.length; i++) {
          const cls = data[i];
          const p = i * 4;
          sImg.data[p] = sImg.data[p + 1] = sImg.data[p + 2] = cls;
          sImg.data[p + 3] = 255;
          if (cls === 4) {
            cImg.data[p] = cImg.data[p + 1] = cImg.data[p + 2] = 255;
            cImg.data[p + 3] = 255;
          }
        }
        cCtx.putImageData(cImg, 0, 0);
        sCtx.putImageData(sImg, 0, 0);
        customerClothesMaskBase64 = cCan.toDataURL("image/png");
        customerSegMaskBase64 = sCan.toDataURL("image/png");
        seg.categoryMask.close();
      }
    }

    poseEl.innerText = customerLandmarks ? ui("poseReady") : ui("poseFallback");
    poseEl.classList.add("ready");
  } catch (_) {
    poseEl.innerText = ui("poseFallback");
    poseEl.classList.add("ready");
  }
}

// ==================== CUSTOM SAREE UPLOAD ====================
window.handleGarmentUpload = function (event) {
  const file = event.target.files?.[0];
  if (!file) return;
  uploadedGarmentName = file.name.replace(/\.[^/.]+$/, "");
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      uploadedGarmentBase64 = c.toDataURL("image/jpeg", 0.92);

      const nameEl = document.getElementById("uploaded-file-name");
      nameEl.innerText = `✓ Uploaded: ${uploadedGarmentName}`;
      nameEl.classList.remove("hidden");
      document.getElementById("clear-upload-btn").classList.remove("hidden");

      renderCatalogueGrid();
      updateSelectedSareeCard();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

window.clearUploadedGarment = function (silent = false) {
  uploadedGarmentBase64 = null;
  uploadedGarmentName = "";
  const input = document.getElementById("garment-upload-input");
  if (input) input.value = "";
  document.getElementById("uploaded-file-name").classList.add("hidden");
  document.getElementById("clear-upload-btn").classList.add("hidden");
  if (!silent) {
    renderCatalogueGrid();
    updateSelectedSareeCard();
  }
};

// ==================== CONSENT ====================
function ensureConsent(callback) {
  if (hasConsent) {
    callback();
    return;
  }
  pendingAction = callback;
  document.getElementById("consent-modal").classList.remove("hidden");
}

window.grantConsentAndContinue = function () {
  hasConsent = true;
  document.getElementById("consent-modal").classList.add("hidden");
  const cb = pendingAction;
  pendingAction = null;
  if (typeof cb === "function") cb();
};

window.denyConsent = function () {
  pendingAction = null;
  document.getElementById("consent-modal").classList.add("hidden");
};

// ==================== STAGE UI HELPERS ====================
function setStageState(state, errorText = "") {
  const emptyEl = document.getElementById("stage-empty");
  const loadEl = document.getElementById("stage-loading");
  const errEl = document.getElementById("stage-error");
  const cmpWrap = document.getElementById("compare-wrap");
  const cmpSlider = document.getElementById("compare-slider-wrap");
  const metaEl = document.getElementById("tryon-meta");
  const cmpBtn = document.getElementById("compare-toggle-btn");
  const saveBtn = document.getElementById("save-tryon-btn");

  emptyEl.classList.add("hidden");
  loadEl.classList.add("hidden");
  errEl.classList.add("hidden");
  cmpWrap.classList.add("hidden");
  cmpSlider.classList.add("hidden");
  metaEl.classList.add("hidden");
  cmpBtn.classList.add("hidden");
  saveBtn.classList.add("hidden");

  if (state === "empty") {
    emptyEl.classList.remove("hidden");
  } else if (state === "loading") {
    loadEl.classList.remove("hidden");
    setLoadingStep(1);
  } else if (state === "error") {
    document.getElementById("error-message").innerText = errorText || "Diffusion service unavailable.";
    errEl.classList.remove("hidden");
  } else if (state === "result") {
    cmpWrap.classList.remove("hidden");
    metaEl.classList.remove("hidden");
    cmpBtn.classList.remove("hidden");
    saveBtn.classList.remove("hidden");
  }
}

function setLoadingStep(stepNum) {
  [1, 2, 3].forEach((n) => {
    const el = document.getElementById(`p-step-${n}`);
    if (el) el.classList.toggle("active", n <= stepNum);
  });
}

// ==================== DIFFUSION VIRTUAL TRY-ON FLOW ====================
window.triggerTryOnFlow = function () {
  if (!customerPhotoBase64) {
    setStageState("error", ui("needPhotoMsg"));
    return;
  }
  const activeItem = catalogueItems.find((i) => i.id === selectedItemId);
  if (!uploadedGarmentBase64 && !activeItem) {
    setStageState("error", ui("needSareeMsg"));
    return;
  }

  ensureConsent(() => runDiffusionTryOn(activeItem));
};

async function runDiffusionTryOn(activeItem) {
  if (activeEventSource) {
    try {
      activeEventSource.close();
    } catch (_) {}
    activeEventSource = null;
  }

  const tryBtn = document.getElementById("btn-tryon");
  tryBtn.disabled = true;
  setStageState("loading");

  const useCustom = Boolean(uploadedGarmentBase64);
  const garmentCat = document.getElementById("garment-category-select").value || "Saree";
  const tStart = performance.now();

  try {
    setLoadingStep(2);
    const res = await fetch("/api/tryon/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: SESSION_ID,
        language: currentLang,
        has_consent: true,
        image_base64: customerPhotoBase64,
        catalogue_id: useCustom ? "CUSTOM-UPLOAD" : activeItem.id,
        garment_image_base64: useCustom ? uploadedGarmentBase64 : null,
        garment_category: garmentCat,
        garment_name: useCustom ? uploadedGarmentName : activeItem?.name || "",
        body_landmarks: customerLandmarks,
        clothes_mask_base64: customerClothesMaskBase64,
        segmentation_mask_base64: customerSegMaskBase64,
        client_hf_handoff: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Try-on failed (${res.status})`);
    }

    if (data.status === "completed" && data.preview_image_base64) {
      displayTryOnResult(data.preview_image_base64, data.provider, Math.round(performance.now() - tStart), data.catalogue_item);
      tryBtn.disabled = false;
      return;
    }

    if (data.status === "client_hf_submit") {
      setLoadingStep(3);
      const outUrl = await runBrowserHFDiffusion(data);
      const fetchRes = await fetch("/api/tryon/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: outUrl }),
      });
      const fetched = await fetchRes.json();
      if (!fetchRes.ok || !fetched.preview_image_base64) {
        throw new Error(fetched.error || "Failed to retrieve generated image.");
      }
      displayTryOnResult(
        fetched.preview_image_base64,
        data.provider || "hf_idm_vton",
        Math.round(performance.now() - tStart),
        data.catalogue_item
      );
      tryBtn.disabled = false;
      return;
    }

    if (data.status === "queued" && data.sse_url) {
      setLoadingStep(3);
      const resultUrl = await awaitGradioSSE(data.sse_url, data.file_base);
      const fetchRes = await fetch("/api/tryon/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: resultUrl }),
      });
      const fetched = await fetchRes.json();
      if (!fetchRes.ok || !fetched.preview_image_base64) {
        throw new Error(fetched.error || "Failed to retrieve generated image.");
      }
      displayTryOnResult(
        fetched.preview_image_base64,
        data.provider || "hf_idm_vton",
        Math.round(performance.now() - tStart),
        data.catalogue_item
      );
      tryBtn.disabled = false;
      return;
    }

    throw new Error("Unexpected response from virtual try-on service.");
  } catch (err) {
    tryBtn.disabled = false;
    setStageState("error", err.message || "Diffusion virtual try-on failed.");
  }
}

function b64ToBlob(b64Str, mimeType) {
  const bin = atob(b64Str);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mimeType });
}

async function uploadToHF(hfBase, blob, filename) {
  const form = new FormData();
  form.append("files", blob, filename);
  const res = await fetch(`${hfBase}/upload`, { method: "POST", body: form, credentials: "include" });
  if (!res.ok) throw new Error(`HF upload failed (${res.status})`);
  const arr = await res.json();
  return arr[0];
}

async function runBrowserHFDiffusion(job) {
  const hfBase = job.hf_base;
  const [pPath, gPath, lPath, cPath] = await Promise.all([
    uploadToHF(hfBase, b64ToBlob(job.person_b64, "image/jpeg"), "person.jpg"),
    uploadToHF(hfBase, b64ToBlob(job.garment_b64, "image/jpeg"), "garment.jpg"),
    uploadToHF(hfBase, b64ToBlob(job.layer_b64, "image/png"), "mask.png"),
    uploadToHF(hfBase, b64ToBlob(job.composite_b64, "image/jpeg"), "comp.jpg"),
  ]);

  const callRes = await fetch(`${hfBase}/call/tryon`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      data: [
        { background: { path: pPath }, layers: [{ path: lPath }], composite: { path: cPath } },
        { path: gPath },
        (job.prompt_used || "").slice(0, 260),
        false,
        false,
        28,
        42,
      ],
    }),
  });
  if (!callRes.ok) throw new Error(`HF queue submission failed (${callRes.status})`);
  const callData = await callRes.json();
  if (!callData.event_id) throw new Error("HF Space did not return an event_id.");
  return awaitGradioSSE(`${hfBase}/call/tryon/${callData.event_id}`, `${hfBase}/file=`);
}

function awaitGradioSSE(sseUrl, fileBase) {
  return new Promise((resolve, reject) => {
    const es = new EventSource(sseUrl, { withCredentials: true });
    activeEventSource = es;
    const timeout = setTimeout(() => {
      es.close();
      activeEventSource = null;
      reject(new Error("AI diffusion queue timed out. Please try again in a moment."));
    }, 90000);

    es.addEventListener("complete", (ev) => {
      clearTimeout(timeout);
      es.close();
      activeEventSource = null;
      try {
        const payload = JSON.parse(ev.data);
        const first = Array.isArray(payload) ? payload[0] : null;
        const imgUrl = first?.url || (first?.path && fileBase ? `${fileBase}${first.path}` : null);
        if (imgUrl) resolve(imgUrl);
        else reject(new Error("Diffusion model completed without an output image."));
      } catch (e) {
        reject(new Error("Could not parse diffusion output payload."));
      }
    });

    es.addEventListener("error", () => {
      clearTimeout(timeout);
      es.close();
      activeEventSource = null;
      reject(new Error("AI diffusion model encountered an error or GPU queue limit. Please retry."));
    });
  });
}

function displayTryOnResult(resultB64, provider, totalMs, item) {
  document.getElementById("tryon-result-img").src = resultB64;
  document.getElementById("tryon-before-img").src = customerPhotoBase64 || "";
  const label = uploadedGarmentBase64
    ? uploadedGarmentName || "Uploaded Saree"
    : item?.name || "Handloom Saree";
  const priceStr = item?.price_inr ? ` · ₹${Number(item.price_inr).toLocaleString("en-IN")}` : "";
  document.getElementById("tryon-meta").innerText =
    `${label}${priceStr} · Generated by ${provider} (${(totalMs / 1000).toFixed(1)}s) · Customer photo processed in RAM only`;

  compareMode = true;
  setStageState("result");
  applyCompareUI();
}

// ==================== BEFORE / AFTER COMPARISON & SAVE ====================
window.toggleCompareMode = function () {
  if (!customerPhotoBase64) return;
  compareMode = !compareMode;
  applyCompareUI();
};

function applyCompareUI() {
  const beforeImg = document.getElementById("tryon-before-img");
  const divider = document.getElementById("compare-divider");
  const sliderWrap = document.getElementById("compare-slider-wrap");
  const btn = document.getElementById("compare-toggle-btn");

  if (compareMode && customerPhotoBase64) {
    beforeImg.classList.remove("hidden");
    divider.classList.remove("hidden");
    sliderWrap.classList.remove("hidden");
    btn.classList.add("btn-gold");
    updateCompareSplit(document.getElementById("compare-slider")?.value || 50);
  } else {
    beforeImg.classList.add("hidden");
    divider.classList.add("hidden");
    sliderWrap.classList.add("hidden");
    btn.classList.remove("btn-gold");
  }
}

window.updateCompareSplit = function (pctVal) {
  const pct = Math.max(0, Math.min(100, Number(pctVal) || 50));
  const beforeImg = document.getElementById("tryon-before-img");
  const divider = document.getElementById("compare-divider");
  if (beforeImg) beforeImg.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
  if (divider) divider.style.left = `${pct}%`;
};

window.saveTryOnWithConsent = function () {
  const img = document.getElementById("tryon-result-img");
  if (!img?.src?.startsWith("data:image/")) return;
  if (!confirm(ui("saveConfirm"))) return;
  const a = document.createElement("a");
  a.href = img.src;
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  const slug = (uploadedGarmentName || item?.id || "saree").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  a.download = `voxai-saree-tryon-${slug}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

window.endSessionAndErase = async function () {
  stopAllTTS();
  if (activeEventSource) {
    try {
      activeEventSource.close();
    } catch (_) {}
    activeEventSource = null;
  }
  clearCustomerPhoto();
  clearUploadedGarment();
  hasConsent = false;
  document.getElementById("tryon-result-img").src = "";
  document.getElementById("tryon-before-img").src = "";
  setStageState("empty");
  try {
    await fetch("/api/session/erase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: SESSION_ID }),
    });
  } catch (_) {}
  setAIResponse(ui("erasedMsg"));
};

// ==================== AI STYLIST, CATALOGUE SCAN & VOICE ASSISTANT ====================
function setAIResponse(msg) {
  const el = document.getElementById("ai-response");
  if (el) el.innerText = msg;
}

async function askStylistBackend(queryText, intentHint = null, includeImage = false) {
  const aiEl = document.getElementById("ai-response");
  aiEl.innerText = "Thinking...";
  try {
    const res = await fetch("/api/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: SESSION_ID,
        query: queryText,
        language: currentLang,
        strict_language: false,
        catalogue_id: uploadedGarmentBase64 ? "CUSTOM-UPLOAD" : selectedItemId,
        intent_hint: intentHint,
        has_consent: Boolean(includeImage && hasConsent),
        image_base64: includeImage && hasConsent ? customerPhotoBase64 : null,
      }),
    });
    const data = await res.json();
    if (data.language && UI_STRINGS[data.language] && data.language !== currentLang) {
      setLanguage(data.language);
    }
    if (data.catalogue_item?.id && data.catalogue_item.id !== "CUSTOM-UPLOAD") {
      selectCatalogueItem(data.catalogue_item.id);
    }
    setAIResponse(data.reply || "Done.");
    speakOnce(data.reply || "");
  } catch (_) {
    setAIResponse("Unable to reach VOX AI Stylist right now.");
  }
}

window.triggerStylingAdvice = function () {
  document.getElementById("stylist")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  const includePhoto = Boolean(customerPhotoBase64 && hasConsent);
  askStylistBackend(
    "Suggest blouse colors, jewellery, and occasion styling for this saree.",
    "STYLING_ADVISOR",
    includePhoto
  );
};

window.triggerCatalogueScan = function () {
  document.getElementById("stylist")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  const scanTarget = uploadedGarmentBase64 || customerPhotoBase64;
  if (!scanTarget) {
    askStylistBackend("Explain the weave, fabric, origin, and price of this saree.", "CATALOGUE_SCAN", false);
    return;
  }
  ensureConsent(async () => {
    const res = await fetch("/api/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: SESSION_ID,
        query: "Identify this saree weave, fabric, cluster origin, and price from the catalogue.",
        language: currentLang,
        intent_hint: "CATALOGUE_SCAN",
        has_consent: true,
        image_base64: scanTarget,
        catalogue_id: selectedItemId,
      }),
    });
    const data = await res.json();
    if (data.catalogue_item?.id && data.catalogue_item.id !== "CUSTOM-UPLOAD") {
      selectCatalogueItem(data.catalogue_item.id);
    }
    setAIResponse(data.reply || "Saree identified.");
    speakOnce(data.reply || "");
  });
};

window.handleTextQuery = function (event) {
  event.preventDefault();
  const input = document.getElementById("text-query-input");
  const text = (input.value || "").trim();
  if (!text) return;
  input.value = "";
  document.getElementById("transcript").innerText = `You: ${text}`;
  if (/\b(try on|try this|drape|wear)\b/i.test(text) && customerPhotoBase64) {
    triggerTryOnFlow();
    return;
  }
  askStylistBackend(text);
};

window.toggleSpeechInput = function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert("Browser speech recognition unavailable. Use Voice Clip or type your question.");
    return;
  }
  const btn = document.getElementById("btn-mic");
  if (isListeningMic && recognition) {
    recognition.stop();
    isListeningMic = false;
    btn.classList.remove("recording");
    btn.innerText = "🎤 Speak";
    return;
  }

  recognition = new SR();
  recognition.lang = currentLang;
  recognition.interimResults = false;
  recognition.onresult = (ev) => {
    const heard = ev.results?.[0]?.[0]?.transcript?.trim();
    if (heard) {
      document.getElementById("transcript").innerText = `You: ${heard}`;
      askStylistBackend(heard);
    }
  };
  recognition.onend = () => {
    isListeningMic = false;
    btn.classList.remove("recording");
    btn.innerText = "🎤 Speak";
  };
  recognition.onerror = () => {
    isListeningMic = false;
    btn.classList.remove("recording");
    btn.innerText = "🎤 Speak";
  };
  isListeningMic = true;
  btn.classList.add("recording");
  btn.innerText = "⏹ Listening...";
  recognition.start();
};

window.toggleWhisperClip = async function () {
  const btn = document.getElementById("whisper-rec-btn");
  if (isRecordingClip && mediaRecorder) {
    mediaRecorder.stop();
    isRecordingClip = false;
    btn.classList.remove("recording");
    btn.innerText = "🎙 Voice Clip";
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };
    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const form = new FormData();
      form.append("audio", new Blob(audioChunks, { type: "audio/webm" }), "clip.webm");
      form.append("language", "auto");
      try {
        const res = await fetch("/api/asr", { method: "POST", body: form });
        const data = await res.json();
        if (data.text) {
          if (data.detected_language && UI_STRINGS[data.detected_language]) setLanguage(data.detected_language);
          document.getElementById("transcript").innerText = `You: ${data.text}`;
          askStylistBackend(data.text);
        }
      } catch (_) {}
    };
    mediaRecorder.start();
    isRecordingClip = true;
    btn.classList.add("recording");
    btn.innerText = "⏹ Stop Clip";
  } catch (_) {
    alert("Microphone permission is needed to record a voice clip.");
  }
};

function stopAllTTS() {
  if (currentTTSAudio) {
    try {
      currentTTSAudio.onended = null;
      currentTTSAudio.onerror = null;
      currentTTSAudio.pause();
      currentTTSAudio.src = "";
    } catch (_) {}
    currentTTSAudio = null;
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
}

window.silenceVoice = function () {
  stopAllTTS();
};

function speakOnce(text) {
  stopAllTTS();
  const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 260);
  if (!clean) return;
  const ttsLang = ui("tts");
  if (ttsLang === "en" || currentLang === "en-IN") {
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = currentLang;
      window.speechSynthesis.speak(u);
    }
    return;
  }
  const audio = new Audio(`/api/tts?lang=${encodeURIComponent(ttsLang)}&text=${encodeURIComponent(clean)}`);
  currentTTSAudio = audio;
  audio.play().catch(() => {});
}

// ==================== BOOTSTRAP ====================
document.addEventListener("DOMContentLoaded", () => {
  initDropzone();
  setLanguage("en-IN");
  loadCatalogue();
});
