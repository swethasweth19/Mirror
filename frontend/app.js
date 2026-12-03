/* ============================================================================
   VOX AI — Layer 1 Smart Mirror Client (Kannada-First, 8 Languages, Privacy-First)
   ============================================================================ */

const SESSION_ID = "vox-" + Math.random().toString(36).slice(2, 10);

const LANGUAGES = {
  "kn-IN": { name: "Kannada", tts: "kn", wakePrompt: '🎤 "ವೋಕ್ಸ್" ಎಂದು ಹೇಳಿ • SAY "VOX"' },
  "te-IN": { name: "Telugu", tts: "te", wakePrompt: '🎤 "వోక్స్" అని చెప్పండి • SAY "VOX"' },
  "hi-IN": { name: "Hindi", tts: "hi", wakePrompt: '🎤 "वॉक्स" बोलें • SAY "VOX"' },
  "ta-IN": { name: "Tamil", tts: "ta", wakePrompt: '🎤 "வோக்ஸ்" என்று சொல்லுங்கள் • SAY "VOX"' },
  "ml-IN": { name: "Malayalam", tts: "ml", wakePrompt: '🎤 "വോക്സ്" എന്ന് പറയൂ • SAY "VOX"' },
  "mr-IN": { name: "Marathi", tts: "mr", wakePrompt: '🎤 "व्हॉक्स" बोला • SAY "VOX"' },
  "bn-IN": { name: "Bengali", tts: "bn", wakePrompt: '🎤 "ভক্স" বলুন • SAY "VOX"' },
  "en-IN": { name: "English", tts: "en", wakePrompt: '🎤 SAY "VOX" TO BEGIN' },
};

let currentLang = "kn-IN"; // Kannada-first default (Objective O2)
let catalogueItems = [];
let selectedItemId = null;
let hasCameraConsent = false;
let pendingConsentAction = null;
let conversationActive = false;
let recognition = null;
let recognitionRunning = false;
let isSpeaking = false;
let currentTTSAudio = null;
let mediaRecorder = null;
let audioChunks = [];
let isRecordingClip = false;
let poseLandmarker = null;
let shopperDetected = false;

// ==================== CLOCK ====================
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("clock").innerText = `${hh}:${mm}`;
  document.getElementById("date").innerText = now
    .toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
    .toUpperCase();
}
updateClock();
setInterval(updateClock, 1000);

// ==================== CAMERA & MEDIAPIPE POSE DETECTION ====================
async function initCameraAndPose() {
  const video = document.getElementById("video");
  const poseEl = document.getElementById("pose-status");

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    poseEl.innerText = "📷 Camera API unavailable";
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = stream;
    window.stream = stream;
    poseEl.innerText = "📷 Camera ready • Loading MediaPipe...";
    await setupMediaPipeOrFallback(video, poseEl);
  } catch (err) {
    console.warn("Camera unavailable:", err);
    poseEl.innerText = "📷 Camera disabled (text/demo mode ready)";
  }
}

async function setupMediaPipeOrFallback(video, poseEl) {
  try {
    const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
    const filesetResolver = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    poseLandmarker = await vision.PoseLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
      },
      runningMode: "VIDEO",
      numPoses: 1,
    });
    poseEl.innerText = "🟢 MediaPipe Pose Active";
    runPoseLoop(video, poseEl);
  } catch (err) {
    console.warn("MediaPipe CDN unavailable, using lightweight presence monitor:", err);
    poseEl.innerText = "🟢 Presence Monitor Ready (Offline Fallback)";
    setInterval(() => {
      if (video.readyState >= 2) {
        shopperDetected = true;
      }
    }, 1500);
  }
}

function runPoseLoop(video, poseEl) {
  let lastRun = 0;
  function step(ts) {
    if (poseLandmarker && video.readyState >= 2 && ts - lastRun > 450) {
      lastRun = ts;
      try {
        const result = poseLandmarker.detectForVideo(video, ts);
        const found = Boolean(result && result.landmarks && result.landmarks.length > 0);
        shopperDetected = found;
        poseEl.innerText = found
          ? "🟢 Shopper Aligned (Ready for Try-On)"
          : "👁 Step in front of mirror for Try-On";
      } catch (_) {}
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ==================== CATALOGUE LOADING (SQLite via Flask) ====================
async function loadCatalogue() {
  try {
    const res = await fetch("/api/catalogue");
    const data = await res.json();
    catalogueItems = data.items || [];
    if (catalogueItems.length > 0 && !selectedItemId) {
      selectedItemId = catalogueItems[0].id;
    }
    renderCatalogueStrip();
    updateActiveSareeCard();
  } catch (err) {
    console.error("Catalogue fetch error:", err);
  }
}

function renderCatalogueStrip() {
  const container = document.getElementById("catalogue-strip");
  container.innerHTML = "";
  catalogueItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.className = "cat-chip" + (item.id === selectedItemId ? " selected" : "");
    btn.onclick = () => selectCatalogueItem(item.id);

    const displayName = currentLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
    btn.innerHTML = `
      <div class="cat-name">
        <span class="swatch-dot" style="background:${item.primary_hex || "#9B1B30"}"></span>
        ${escapeHtml(displayName)}
      </div>
      <div class="cat-price">₹${Number(item.price_inr || 0).toLocaleString("en-IN")} · ${escapeHtml(item.weave_type)}</div>
    `;
    container.appendChild(btn);
  });
}

function selectCatalogueItem(itemId) {
  selectedItemId = itemId;
  renderCatalogueStrip();
  updateActiveSareeCard();
}

function updateActiveSareeCard() {
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  const nameEl = document.getElementById("active-saree-name");
  const subEl = document.getElementById("active-saree-sub");
  if (!item) {
    nameEl.innerText = "No items in catalogue";
    subEl.innerText = "Add items via /portal";
    return;
  }
  nameEl.innerText = currentLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
  subEl.innerText = `${item.weave_type} • ₹${item.price_inr} • ${item.cluster_origin}`;
}

// ==================== LANGUAGE SWITCHING (8 LANGUAGES) ====================
function setLanguage(langCode, speakConfirmation = true) {
  if (!LANGUAGES[langCode]) return;
  currentLang = langCode;

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === langCode);
  });

  document.getElementById("wake-status").innerText = LANGUAGES[langCode].wakePrompt;
  renderCatalogueStrip();
  updateActiveSareeCard();

  if (recognition) {
    recognition.lang = currentLang;
    try {
      recognition.stop();
    } catch (_) {}
  }

  if (speakConfirmation) {
    const confirmMap = {
      "kn-IN": "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
      "te-IN": "భాషను తెలుగులోకి మార్చబడింది.",
      "hi-IN": "भाषा हिन्दी में बदल दी गई है।",
      "ta-IN": "மொழி தமிழுக்கு மாற்றப்பட்டது.",
      "ml-IN": "ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി.",
      "mr-IN": "भाषा मराठीत बदलली आहे.",
      "bn-IN": "ভাষা বাংলায় পরিবর্তন করা হয়েছে।",
      "en-IN": "Language switched to English.",
    };
    const msg = confirmMap[langCode] || "Language updated.";
    setAIResponse(msg);
    speakText(msg, LANGUAGES[langCode].tts);
  }
}

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => setLanguage(btn.dataset.lang, true));
});

// ==================== PRIVACY & CONSENT ====================
function ensureConsent(onApprovedCallback) {
  if (hasCameraConsent) {
    onApprovedCallback();
    return;
  }
  pendingConsentAction = onApprovedCallback;
  document.getElementById("consent-modal").classList.remove("hidden");
}

window.grantConsentAndContinue = function () {
  hasCameraConsent = true;
  document.getElementById("consent-modal").classList.add("hidden");
  const cb = pendingConsentAction;
  pendingConsentAction = null;
  if (typeof cb === "function") cb();
};

window.denyConsent = function () {
  hasCameraConsent = false;
  pendingConsentAction = null;
  document.getElementById("consent-modal").classList.add("hidden");
  setAIResponse("Camera capture cancelled. You can still ask about sarees, prices, and weaving clusters.");
};

function captureInMemoryFrameBase64() {
  const video = document.getElementById("video");
  const canvas = document.getElementById("captureCanvas");

  // If no webcam attached (e.g., headless demo), synthesize a clean silhouette frame in RAM
  if (!video || video.readyState < 2 || !video.videoWidth) {
    canvas.width = 480;
    canvas.height = 640;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#161c26";
    ctx.fillRect(0, 0, 480, 640);
    ctx.fillStyle = "#2b3547";
    ctx.beginPath();
    ctx.arc(240, 150, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(145, 220, 190, 340);
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
  ctx.restore();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  return dataUrl;
}

window.clearTryOnPreview = function () {
  document.getElementById("tryon-stage").classList.add("hidden");
  document.getElementById("tryon-result-img").src = "";
  document.getElementById("tryon-meta").innerText = "";
};

window.endSessionAndErase = async function () {
  clearTryOnPreview();
  hasCameraConsent = false;
  pendingConsentAction = null;
  const canvas = document.getElementById("captureCanvas");
  canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  try {
    await fetch("/api/session/erase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: SESSION_ID }),
    });
  } catch (_) {}
  const msg =
    currentLang === "kn-IN"
      ? "ಸೆಷನ್ ಮುಕ್ತಾಯವಾಗಿದೆ. ಎಲ್ಲಾ ತಾತ್ಕಾಲಿಕ ಫೋಟೋಗಳನ್ನು ತಕ್ಷಣ ಅಳಿಸಲಾಗಿದೆ."
      : "Session ended. All temporary frames erased from memory.";
  setAIResponse(msg);
  speakText(msg, LANGUAGES[currentLang].tts);
};

// ==================== ORCHESTRATION CALLS ====================
async function sendToVoxBackend(queryText, options = {}) {
  const loadingEl = document.getElementById("loading");
  loadingEl.classList.remove("hidden");
  document.getElementById("ai-status").innerText = "⏳ VOX AI THINKING...";

  try {
    const payload = {
      session_id: SESSION_ID,
      query: queryText,
      language: currentLang,
      catalogue_id: selectedItemId,
      intent_hint: options.intentHint || null,
      has_consent: hasCameraConsent,
      image_base64: options.imageBase64 || null,
    };

    const res = await fetch("/api/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    loadingEl.classList.add("hidden");

    if (data.needs_consent) {
      ensureConsent(() => {
        const frame = captureInMemoryFrameBase64();
        sendToVoxBackend(queryText, { intentHint: data.intent, imageBase64: frame });
      });
      return;
    }

    if (data.language && LANGUAGES[data.language] && data.language !== currentLang) {
      setLanguage(data.language, false);
    }

    if (data.catalogue_item && data.catalogue_item.id) {
      selectCatalogueItem(data.catalogue_item.id);
    }

    if (data.preview_image_base64) {
      const stage = document.getElementById("tryon-stage");
      document.getElementById("tryon-result-img").src = data.preview_image_base64;
      const item = data.catalogue_item || {};
      document.getElementById("tryon-meta").innerText =
        `${item.name || "Garment"} • ${item.weave_type || ""} • ₹${item.price_inr || ""} ` +
        `(${data.vton_provider || "vton"}, ${data.latency_ms || 0} ms • Photo erased on server)`;
      stage.classList.remove("hidden");
    }

    const intentLabel = data.intent || "ASSISTANT";
    document.getElementById("ai-status").innerText = `🤖 VOX AI • ${intentLabel} (${data.pipeline_source || "flask"})`;
    setAIResponse(data.reply || "Done.");
    speakText(data.reply || "", data.tts_lang || LANGUAGES[currentLang].tts);
  } catch (err) {
    loadingEl.classList.add("hidden");
    console.error("Orchestration error:", err);
    setAIResponse("Unable to reach VOX AI backend.");
  }
}

window.triggerTryOnFlow = function () {
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    const item = catalogueItems.find((i) => i.id === selectedItemId);
    const q = item ? `Try on ${item.name}` : "Try this saree on me";
    sendToVoxBackend(q, { intentHint: "VIRTUAL_TRYON", imageBase64: frame });
  });
};

window.triggerCatalogueScan = function () {
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  const q = item ? `What is this saree? Tell me about ${item.name}` : "What is this saree?";
  sendToVoxBackend(q, { intentHint: "CATALOGUE_SCAN" });
};

window.triggerStylingAdvice = function () {
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    const item = catalogueItems.find((i) => i.id === selectedItemId);
    const q = item
      ? `Suggest blouse, jewelry, and draping styling for ${item.name}`
      : "Suggest styling and blouse pairing";
    sendToVoxBackend(q, { intentHint: "STYLING_ADVISOR", imageBase64: frame });
  });
};

window.handleTextQuery = function (event) {
  event.preventDefault();
  const input = document.getElementById("text-query-input");
  const text = (input.value || "").trim();
  if (!text) return;
  input.value = "";
  document.getElementById("transcript").innerText = `"${text}"`;
  routeTranscript(text);
};

// ==================== VOICE RECOGNITION & WAKE WORD ("VOX" / "ವೋಕ್ಸ್") ====================
function isWakeWord(text) {
  const q = (text || "").toLowerCase();
  return (
    /\b(vox|walks|box|fox|vocks)\b/i.test(q) ||
    q.includes("ವೋಕ್ಸ್") ||
    q.includes("ವಾಕ್ಸ್") ||
    q.includes("வோக்ஸ்") ||
    q.includes("వోక్స్") ||
    q.includes("वॉक्स") ||
    q.includes("വോക്സ്") ||
    q.includes("ভক্স")
  );
}

function stripWakeWord(text) {
  return (text || "")
    .replace(/^(hey|hi|namaskara|ನಮಸ್ಕಾರ)?\s*(vox|ವೋಕ್ಸ್|ವಾಕ್ಸ್|வோக்ஸ்|వోక్స్|वॉक्स|വോക്സ്|ভক্স)\s*,?\s*/i, "")
    .trim();
}

function checkVoiceLanguageSwitch(text) {
  const q = (text || "").toLowerCase();
  if (q.includes("kannada") || q.includes("ಕನ್ನಡ")) return setLanguage("kn-IN", true), true;
  if (q.includes("telugu") || q.includes("తెలుగు")) return setLanguage("te-IN", true), true;
  if (q.includes("hindi") || q.includes("हिन्दी") || q.includes("हिंदी")) return setLanguage("hi-IN", true), true;
  if (q.includes("tamil") || q.includes("தமிழ்")) return setLanguage("ta-IN", true), true;
  if (q.includes("malayalam") || q.includes("മലയാളം")) return setLanguage("ml-IN", true), true;
  if (q.includes("marathi") || q.includes("मराठी")) return setLanguage("mr-IN", true), true;
  if (q.includes("bengali") || q.includes("bangla") || q.includes("বাংলা")) return setLanguage("bn-IN", true), true;
  if (q.includes("english")) return setLanguage("en-IN", true), true;
  return false;
}

function routeTranscript(rawText) {
  const q = rawText.trim();
  if (!q) return;

  if (/^(erase|clear|done|bye|ಮುಗಿಸಿ|ಅಳಿಸಿ)/i.test(q.toLowerCase())) {
    endSessionAndErase();
    return;
  }

  if (checkVoiceLanguageSwitch(q)) return;

  const lower = q.toLowerCase();
  if (
    lower.includes("try on") ||
    lower.includes("try this") ||
    lower.includes("ಟ್ರೈ") ||
    lower.includes("ಹಾಕಿ ತೋರಿಸಿ")
  ) {
    ensureConsent(() => {
      const frame = captureInMemoryFrameBase64();
      sendToVoxBackend(q, { intentHint: "VIRTUAL_TRYON", imageBase64: frame });
    });
    return;
  }

  sendToVoxBackend(q);
}

function setupSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    document.getElementById("wake-status").innerText = "⌨ Use text bar or Shop-Floor Clip ASR";
    return;
  }

  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = currentLang;

  recognition.onstart = () => {
    recognitionRunning = true;
  };

  recognition.onresult = (event) => {
    if (isSpeaking) return;
    let finalChunk = "";
    let interimChunk = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalChunk += t + " ";
      else interimChunk += t;
    }

    if (interimChunk) {
      document.getElementById("transcript").innerText = interimChunk;
    }
    if (!finalChunk.trim()) return;

    const spoken = finalChunk.trim();
    document.getElementById("transcript").innerText = `"${spoken}"`;

    if (!conversationActive && isWakeWord(spoken)) {
      conversationActive = true;
      document.getElementById("pulseRing").style.display = "block";
      const remainder = stripWakeWord(spoken);
      if (remainder) routeTranscript(remainder);
      else {
        const greet =
          currentLang === "kn-IN"
            ? "ನಮಸ್ಕಾರ! ಹೇಳಿ, ಯಾವ ಸೀರೆ ನೋಡಬೇಕು?"
            : "Namaskara! How can I help you today?";
        setAIResponse(greet);
        speakText(greet, LANGUAGES[currentLang].tts);
      }
      return;
    }

    if (conversationActive) {
      routeTranscript(stripWakeWord(spoken) || spoken);
    }
  };

  recognition.onerror = () => {
    recognitionRunning = false;
  };

  recognition.onend = () => {
    recognitionRunning = false;
    setTimeout(() => {
      if (!isSpeaking) startSpeechLoop();
    }, 300);
  };
}

function startSpeechLoop() {
  if (!recognition) setupSpeechRecognition();
  if (!recognition || recognitionRunning) return;
  try {
    recognition.lang = currentLang;
    recognition.start();
  } catch (_) {}
}

window.toggleManualMic = function () {
  conversationActive = !conversationActive;
  document.getElementById("pulseRing").style.display = conversationActive ? "block" : "none";
  if (conversationActive) {
    document.getElementById("wake-status").innerText = "🟢 VOX LISTENING (" + LANGUAGES[currentLang].name.toUpperCase() + ")";
    startSpeechLoop();
  } else {
    document.getElementById("wake-status").innerText = LANGUAGES[currentLang].wakePrompt;
  }
};

// ==================== SHOP-FLOOR WHISPER / INDICWHISPER CLIP ASR ====================
window.toggleWhisperClip = async function () {
  const btn = document.getElementById("whisper-rec-btn");
  if (isRecordingClip && mediaRecorder) {
    mediaRecorder.stop();
    isRecordingClip = false;
    btn.classList.remove("recording");
    btn.innerText = "🎙 Shop-Floor Clip";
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
      const blob = new Blob(audioChunks, { type: "audio/webm" });
      const form = new FormData();
      form.append("audio", blob, "clip.webm");
      form.append("language", currentLang);
      document.getElementById("loading").classList.remove("hidden");
      try {
        const res = await fetch("/api/asr", { method: "POST", body: form });
        const data = await res.json();
        document.getElementById("loading").classList.add("hidden");
        if (data.text) {
          document.getElementById("transcript").innerText = `"${data.text}"`;
          routeTranscript(data.text);
        } else {
          setAIResponse(data.error || "ASR did not detect speech.");
        }
      } catch (err) {
        document.getElementById("loading").classList.add("hidden");
        setAIResponse("ASR request failed.");
      }
    };
    mediaRecorder.start();
    isRecordingClip = true;
    btn.classList.add("recording");
    btn.innerText = "⏹ Stop & Transcribe";
  } catch (err) {
    setAIResponse("Microphone permission is needed for Shop-Floor ASR clip.");
  }
};

// ==================== TTS (8 LANGUAGES) ====================
function speakText(text, ttsLang = "kn") {
  if (!text) return;
  if (currentTTSAudio) {
    currentTTSAudio.pause();
    currentTTSAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  const snippet = text.slice(0, 220);
  const audioUrl = `/api/tts?lang=${encodeURIComponent(ttsLang)}&text=${encodeURIComponent(snippet)}`;
  isSpeaking = true;

  const audio = new Audio(audioUrl);
  currentTTSAudio = audio;
  audio.onended = () => {
    isSpeaking = false;
    startSpeechLoop();
  };
  audio.onerror = () => {
    fallbackBrowserTTS(snippet, currentLang);
  };
  audio.play().catch(() => {
    fallbackBrowserTTS(snippet, currentLang);
  });
}

function fallbackBrowserTTS(text, langCode) {
  if (!("speechSynthesis" in window)) {
    isSpeaking = false;
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = langCode;
  utter.onend = () => {
    isSpeaking = false;
    startSpeechLoop();
  };
  utter.onerror = () => {
    isSpeaking = false;
  };
  window.speechSynthesis.speak(utter);
}

function setAIResponse(msg) {
  document.getElementById("ai-response").innerText = msg;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==================== BOOTSTRAP ====================
window.addEventListener("DOMContentLoaded", () => {
  loadCatalogue();
  initCameraAndPose();
  setupSpeechRecognition();
  startSpeechLoop();
});
