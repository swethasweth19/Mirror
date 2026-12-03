/* ============================================================================
   VOX AI — Layer 1 Smart Mirror Client
   - Kannada-first + Full 8-Language UI & Voice Localization
   - Dual Persona Adaptation: Jarvis (Male) & Lisa (Female)
   - Live Mirror Camera + Uploaded Dress / Silk Saree Two-Image Face-Protected Try-On
   ============================================================================ */

const SESSION_ID = "vox-" + Math.random().toString(36).slice(2, 10);

const UI_STRINGS = {
  "kn-IN": {
    name: "Kannada",
    tts: "kn",
    dateLocale: "kn-IN",
    brandTag: "VOX AI • ಕರ್ನಾಟಕ ಕೈಮಗ್ಗ ಮತ್ತು ರೇಷ್ಮೆ",
    privacyPill: "🔒 ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ • ಸೆಷನ್ ನಂತರ ಫೋಟೋ ಅಳಿಸಲಾಗುತ್ತದೆ",
    wakePrompt: '🎤 "ಜಾರ್ವಿಸ್" / "ಲೀಸಾ" / "ವೋಕ್ಸ್" ಎಂದು ಹೇಳಿ',
    listeningPrompt: "🟢 ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ (ಕನ್ನಡ)",
    loadingText: "⏳ ಪ್ರಕ್ರಿಯೆ ನಡೆಯುತ್ತಿದೆ...",
    sareeCardLabel: "ಆಯ್ಕೆ ಮಾಡಿದ ಸೀರೆ / ಉಡುಪು",
    catalogueTitle: "🧵 ಅಂಗಡಿ ಕ್ಯಾಟಲಾಗ್ (ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ)",
    btnTryOn: "👗 ಟ್ರೈ-ಆನ್",
    btnScan: "🏷 ಸೀರೆ ಮಾಹಿತಿ",
    btnStyle: "✨ ಸ್ಟೈಲ್ ಸಲಹೆ",
    btnErase: "🗑 ಸೆಷನ್ ಅಳಿಸಿ",
    btnPortal: "📊 ಮಾರಾಟಗಾರರ ಪೋರ್ಟಲ್",
    btnFlip: "⇄ ಫ್ಲಿಪ್",
    btnRetryCam: "📷 ಕ್ಯಾಮೆರಾ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    uploadLabel: "📤 ಅಪ್ಲೋಡ್ ಡ್ರೆಸ್ / ಸೀರೆ",
    btnCloseTryOn: "✕ ಮುಚ್ಚಿ",
    btnRetakeTryOn: "↻ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    tryonBadge: "✨ ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ • ಮುಖ ಸುರಕ್ಷಿತ",
    inputPlaceholder: "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (ಉದಾ: ಮೈಸೂರು ರೇಷ್ಮೆ ಸೀರೆ ಬೆಲೆ ಎಷ್ಟು?)...",
    btnSend: "ಕೇಳಿ",
    btnClip: "🎙 ಧ್ವನಿ ಕ್ಲಿಪ್",
    btnClipStop: "⏹ ನಿಲ್ಲಿಸಿ",
    voiceHints:
      '<span>🗣 <b>"Jarvis / Lisa / ವೋಕ್ಸ್"</b></span> · <span>👗 <b>"ಟ್ರೈ ಮಾಡಿ"</b></span> · <span>🏷 <b>"ಇದು ಯಾವ ಸೀರೆ"</b></span> · <span>✨ <b>"ಸ್ಟೈಲ್ ಸಲಹೆ"</b></span> · <span>🗑 <b>"ಮುಗಿಸಿ"</b></span>',
    consentTitle: "ಕ್ಯಾಮೆರಾ ಅನುಮತಿ",
    consentText: "ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಗಾಗಿ ನಿಮ್ಮ ಫೋಟೋವನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಲೇ?",
    consentSub: "ನಿಮ್ಮ ಮುಖವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಲಾಗುತ್ತದೆ. ಚಿತ್ರವು ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ ಇದ್ದು ಸೆಷನ್ ಮುಗಿದ ತಕ್ಷಣ ಅಳಿಸಲಾಗುತ್ತದೆ.",
    consentAllow: "✓ ಹೌದು, ಅನುಮತಿ ಇದೆ",
    consentDeny: "✕ ಬೇಡ",
    poseStarting: "📷 ಕ್ಯಾಮೆರಾ ಪ್ರಾರಂಭಿಸಲಾಗುತ್ತಿದೆ...",
    poseReady: "🟢 ಕ್ಯಾಮೆರಾ ಸಿದ್ಧವಾಗಿದೆ",
    poseAligned: "🟢 ಗ್ರಾಹಕರು ಸಿದ್ಧರಾಗಿದ್ದಾರೆ (ಟ್ರೈ-ಆನ್ ಗಾಗಿ ಸಿದ್ಧ)",
    poseStepInFront: "👁 ಕನ್ನಡಿಯ ಮುಂದೆ ನಿಂತುಕೊಳ್ಳಿ",
    poseUnavailable: "📷 ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ (HTTPS / localhost ಬಳಸಿ)",
    poseDenied: "📷 ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ",
    switchConfirm: "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
    uploadReadyMsg: "ಉಡುಪಿನ ಚಿತ್ರ ಅಪ್ಲೋಡ್ ಆಗಿದೆ! ನಿಮ್ಮ ಮುಖ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುವಂತೆ ಪೂರ್ಣ ಟ್ರೈ-ಆನ್ ನೋಡಲು 'ಟ್ರೈ-ಆನ್' ಒತ್ತಿರಿ.",
    erasedMsg: "ಸೆಷನ್ ಮುಕ್ತಾಯವಾಗಿದೆ. ಎಲ್ಲಾ ತಾತ್ಕಾಲಿಕ ಫೋಟೋಗಳನ್ನು ತಕ್ಷಣ ಅಳಿಸಲಾಗಿದೆ.",
    greeting: (persona) =>
      `ನಮಸ್ಕಾರ! ನಾನು ${persona === "lisa" ? "ಲೀಸಾ" : "ಜಾರ್ವಿಸ್"}. ಸೀರೆ ಅಥವಾ ಡ್ರೆಸ್ ಫೋಟೋ ಅಪ್ಲೋಡ್ ಮಾಡಿ ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ನೋಡಿ!`,
  },
  "en-IN": {
    name: "English",
    tts: "en",
    dateLocale: "en-IN",
    brandTag: "VOX AI • KARNATAKA HANDLOOM & SILK MIRROR",
    privacyPill: "🔒 IN-MEMORY ONLY • PHOTO AUTO-ERASED AFTER SESSION",
    wakePrompt: '🎤 SAY "JARVIS", "LISA", OR "VOX"',
    listeningPrompt: "🟢 LISTENING (ENGLISH)",
    loadingText: "⏳ Processing your request...",
    sareeCardLabel: "SELECTED GARMENT / SAREE",
    catalogueTitle: "🧵 SHOP CATALOGUE (TAP OR SPEAK)",
    btnTryOn: "👗 Try On",
    btnScan: "🏷 Saree Story",
    btnStyle: "✨ Style Advice",
    btnErase: "🗑 Erase Session",
    btnPortal: "📊 Retailer Portal",
    btnFlip: "⇄ Flip Mirror",
    btnRetryCam: "📷 Retry Camera",
    uploadLabel: "📤 Upload Dress / Saree",
    btnCloseTryOn: "✕ Close",
    btnRetakeTryOn: "↻ Retake",
    tryonBadge: "✨ VIRTUAL TRY-ON • FACE PROTECTED",
    inputPlaceholder: "Ask in English (e.g., Show price of Mysore silk, or Try this saree on me)...",
    btnSend: "Ask",
    btnClip: "🎙 Voice Clip",
    btnClipStop: "⏹ Stop & Send",
    voiceHints:
      '<span>🗣 <b>"Jarvis / Lisa / Vox"</b> Wake</span> · <span>👗 <b>"Try this on"</b> Try-On</span> · <span>🏷 <b>"What is this"</b> Scan</span> · <span>✨ <b>"Style advice"</b> Advisor</span> · <span>🗑 <b>"Erase"</b> Clear</span>',
    consentTitle: "Camera Consent",
    consentText: "May I capture a temporary mirror photo to generate your full virtual try-on?",
    consentSub: "Your face is strictly preserved and protected. The image stays in RAM only and is erased immediately after the session.",
    consentAllow: "✓ Allow Camera",
    consentDeny: "✕ Cancel",
    poseStarting: "📷 Starting camera...",
    poseReady: "🟢 Live mirror camera active",
    poseAligned: "🟢 Person aligned (Ready for Try-On)",
    poseStepInFront: "👁 Step in front of the mirror",
    poseUnavailable: "📷 Camera API unavailable (use localhost or HTTPS)",
    poseDenied: "📷 Camera blocked or busy",
    switchConfirm: "Language switched to English.",
    uploadReadyMsg: "Dress / Saree image uploaded! Click 'Try On' to capture your mirror photo with face protection and preview the full outfit.",
    erasedMsg: "Session ended. All temporary customer and preview photos have been erased from memory.",
    greeting: (persona) =>
      `Hello! I am ${persona === "lisa" ? "Lisa" : "Jarvis"}, your Vox AI assistant. Upload a dress or silk saree photo or pick one from the catalogue to try it on!`,
  },
  "te-IN": {
    name: "Telugu",
    tts: "te",
    dateLocale: "te-IN",
    brandTag: "VOX AI • కర్ణాటక చేనేత & పట్టు మిర్రర్",
    privacyPill: "🔒 మెమరీలో మాత్రమే • సెషన్ తర్వాత ఫోటో తొలగించబడుతుంది",
    wakePrompt: '🎤 "జార్విస్" లేదా "లీసా" అని చెప్పండి',
    listeningPrompt: "🟢 వింటున్నాను (తెలుగు)",
    loadingText: "⏳ ప్రాసెస్ అవుతోంది...",
    sareeCardLabel: "ఎంచుకున్న చీర / దుస్తులు",
    catalogueTitle: "🧵 షాప్ కేటలాగ్ (ట్యాప్ చేయండి లేదా మాట్లాడండి)",
    btnTryOn: "👗 ట్రై-ఆన్",
    btnScan: "🏷 చీర వివరాలు",
    btnStyle: "✨ స్టైల్ సలహా",
    btnErase: "🗑 సెషన్ క్లియర్",
    btnPortal: "📊 రిటైలర్ పోర్టల్",
    btnFlip: "⇄ ఫ్లిప్",
    btnRetryCam: "📷 కెమెరా మళ్ళీ",
    uploadLabel: "📤 డ్రెస్ / చీర అప్‌లోడ్",
    btnCloseTryOn: "✕ మూసివేయి",
    btnRetakeTryOn: "↻ మళ్ళీ తీయి",
    tryonBadge: "✨ వర్చువల్ ట్రై-ఆన్ • ముఖం సురక్షితం",
    inputPlaceholder: "తెలుగులో అడగండి...",
    btnSend: "అడగండి",
    btnClip: "🎙 వాయిస్ క్లిప్",
    btnClipStop: "⏹ ఆపండి",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa"</b></span> · <span>👗 <b>"ట్రై చేయి"</b></span> · <span>🏷 <b>"ఏ చీర"</b></span> · <span>🗑 <b>"తొలగించు"</b></span>',
    consentTitle: "కెమెరా అనుమతి",
    consentText: "వర్చువల్ ట్రై-ఆన్ కోసం మీ ఫోటోను తాత్కాలికంగా స్కాన్ చేయవచ్చా?",
    consentSub: "మీ ముఖం సురక్షితంగా ఉంటుంది. సెషన్ తర్వాత ఫోటో వెంటనే తొలగించబడుతుంది.",
    consentAllow: "✓ అనుమతి ఇవ్వు",
    consentDeny: "✕ వద్దు",
    poseStarting: "📷 కెమెరా ప్రారంభమవుతోంది...",
    poseReady: "🟢 కెమెరా సిద్ధంగా ఉంది",
    poseAligned: "🟢 ట్రై-ఆన్‌కు సిద్ధంగా ఉన్నారు",
    poseStepInFront: "👁 అద్దం ముందు నిలబడండి",
    poseUnavailable: "📷 కెమెరా అందుబాటులో లేదు",
    poseDenied: "📷 కెమెరా అనుమతి నిరాకరించబడింది",
    switchConfirm: "భాష తెలుగులోకి మార్చబడింది.",
    uploadReadyMsg: "చీర / డ్రెస్ ఫోటో అప్‌లోడ్ అయింది! ట్రై-ఆన్ నొక్కి పూర్తి ప్రివ్యూ చూడండి.",
    erasedMsg: "సెషన్ ముగిసింది. అన్ని తాత్కాలిక ఫోటోలు తొలగించబడ్డాయి.",
    greeting: (persona) => `నమస్కారం! నేను ${persona === "lisa" ? "లీసా" : "జార్విస్"}. ఏ చీర లేదా డ్రెస్ ట్రై చేయమంటారు?`,
  },
  "hi-IN": {
    name: "Hindi",
    tts: "hi",
    dateLocale: "hi-IN",
    brandTag: "VOX AI • कर्नाटक हैंडलूम और सिल्क मिरर",
    privacyPill: "🔒 केवल मेमोरी में • सेशन के बाद फोटो मिटा दी जाएगी",
    wakePrompt: '🎤 "जार्विस" या "लीसा" बोलें',
    listeningPrompt: "🟢 सुन रहा हूँ (हिन्दी)",
    loadingText: "⏳ प्रोसेसिंग हो रही है...",
    sareeCardLabel: "चयनित साड़ी / पोशाक",
    catalogueTitle: "🧵 शॉप कैटलॉग (टैप करें या बोलें)",
    btnTryOn: "👗 ट्राई-ऑन",
    btnScan: "🏷 साड़ी जानकारी",
    btnStyle: "✨ स्टाइल सलाह",
    btnErase: "🗑 सेशन मिटाएं",
    btnPortal: "📊 रिटेलर पोर्टल",
    btnFlip: "⇄ फ्लिप",
    btnRetryCam: "📷 कैमरा पुनः प्रयास",
    uploadLabel: "📤 ड्रेस / साड़ी अपलोड करें",
    btnCloseTryOn: "✕ बंद करें",
    btnRetakeTryOn: "↻ फिर से लें",
    tryonBadge: "✨ वर्चुअल ट्राई-ऑन • चेहरा सुरक्षित",
    inputPlaceholder: "हिन्दी में पूछें...",
    btnSend: "पूछें",
    btnClip: "🎙 वॉइस क्लिप",
    btnClipStop: "⏹ रोकें",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa"</b></span> · <span>👗 <b>"ट्राई करो"</b></span> · <span>🏷 <b>"यह क्या है"</b></span> · <span>🗑 <b>"मिटाएं"</b></span>',
    consentTitle: "कैमरा अनुमति",
    consentText: "क्या मैं वर्चुअल ट्राई-ऑन के लिए आपकी अस्थायी फोटो ले सकता हूँ?",
    consentSub: "आपका चेहरा सुरक्षित रहेगा और सेशन के तुरंत बाद फोटो मिटा दी जाएगी।",
    consentAllow: "✓ अनुमति दें",
    consentDeny: "✕ रद्द करें",
    poseStarting: "📷 कैमरा शुरू हो रहा है...",
    poseReady: "🟢 लाइव कैमरा तैयार है",
    poseAligned: "🟢 ट्राई-ऑन के लिए तैयार",
    poseStepInFront: "👁 मिरर के सामने खड़े हों",
    poseUnavailable: "📷 कैमरा उपलब्ध नहीं है",
    poseDenied: "📷 कैमरा अनुमति अस्वीकृत",
    switchConfirm: "भाषा हिन्दी में बदल दी गई है।",
    uploadReadyMsg: "ड्रेस / साड़ी अपलोड हो गई है! पूरा ट्राई-ऑन देखने के लिए 'ट्राई-ऑन' दबाएं।",
    erasedMsg: "सेशन समाप्त। सभी अस्थायी फोटो मेमोरी से हटा दी गई हैं।",
    greeting: (persona) => `नमस्ते! मैं ${persona === "lisa" ? "लीसा" : "जार्विस"} हूँ। कौन सी साड़ी या ड्रेस ट्राई करना चाहेंगे?`,
  },
  "ta-IN": {
    name: "Tamil",
    tts: "ta",
    dateLocale: "ta-IN",
    brandTag: "VOX AI • கர்நாடக கைத்தறி & பட்டு கண்ணாடி",
    privacyPill: "🔒 நினைவகத்தில் மட்டும் • அமர்வுக்குப் பிறகு படம் அழிக்கப்படும்",
    wakePrompt: '🎤 "ஜார்விஸ்" அல்லது "லீசா" என்று சொல்லுங்கள்',
    listeningPrompt: "🟢 கேட்கிறது (தமிழ்)",
    loadingText: "⏳ செயலாக்கப்படுகிறது...",
    sareeCardLabel: "தேர்ந்தெடுக்கப்பட்ட சேலை / உடை",
    catalogueTitle: "🧵 கடை பட்டியல் (தட்டவும் அல்லது பேசவும்)",
    btnTryOn: "👗 ட்ரை-ஆன்",
    btnScan: "🏷 சேலை விவரம்",
    btnStyle: "✨ ஸ்டைல் ஆலோசனை",
    btnErase: "🗑 அமர்வை அழி",
    btnPortal: "📊 விற்பனையாளர் போர்டல்",
    btnFlip: "⇄ திருப்பு",
    btnRetryCam: "📷 கேமரா முயற்சி",
    uploadLabel: "📤 உடை / சேலை பதிவேற்று",
    btnCloseTryOn: "✕ மூடு",
    btnRetakeTryOn: "↻ மீண்டும் எடு",
    tryonBadge: "✨ விர்ச்சுவல் ட்ரை-ஆன் • முகம் பாதுகாப்பானது",
    inputPlaceholder: "தமிழில் கேளுங்கள்...",
    btnSend: "கேள்",
    btnClip: "🎙 குரல் கிளிப்",
    btnClipStop: "⏹ நிறுத்து",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa"</b></span> · <span>👗 <b>"ட்ரை செய்"</b></span> · <span>🏷 <b>"இது என்ன"</b></span>',
    consentTitle: "கேமரா அனுமதி",
    consentText: "விர்ச்சுவல் ட்ரை-ஆனுக்காக உங்கள் புகைப்படத்தை தற்காலிகமாக எடுக்கலாமா?",
    consentSub: "உங்கள் முகம் பாதுகாக்கப்படும்; அமர்வு முடிந்ததும் படம் உடனே அழிக்கப்படும்.",
    consentAllow: "✓ அனுமதி",
    consentDeny: "✕ வேண்டாம்",
    poseStarting: "📷 கேமரா தொடங்குகிறது...",
    poseReady: "🟢 கேமரா தயார்",
    poseAligned: "🟢 ட்ரை-ஆனுக்கு தயார்",
    poseStepInFront: "👁 கண்ணாடி முன் நிற்கவும்",
    poseUnavailable: "📷 கேமரா கிடைக்கவில்லை",
    poseDenied: "📷 கேமரா அனுமதி இல்லை",
    switchConfirm: "மொழி தமிழுக்கு மாற்றப்பட்டது.",
    uploadReadyMsg: "உடை / சேலை படம் பதிவேற்றப்பட்டது! முழு ட்ரை-ஆன் பார்க்க 'ட்ரை-ஆன்' அழுத்தவும்.",
    erasedMsg: "அமர்வு முடிந்தது. தற்காலிக படங்கள் அழிக்கப்பட்டன.",
    greeting: (persona) => `வணக்கம்! நான் ${persona === "lisa" ? "லீசா" : "ஜார்விஸ்"}. எந்த சேலை அல்லது உடையை முயற்சிக்க விரும்புகிறீர்கள்?`,
  },
  "ml-IN": {
    name: "Malayalam",
    tts: "ml",
    dateLocale: "ml-IN",
    brandTag: "VOX AI • കർണാടക കൈത്തറി & പട്ട് മിറർ",
    privacyPill: "🔒 മെമ്മറിയിൽ മാത്രം • സെഷനുശേഷം ഫോട്ടോ നീക്കം ചെയ്യും",
    wakePrompt: '🎤 "ജാർവിസ്" അല്ലെങ്കിൽ "ലിസ" എന്ന് പറയൂ',
    listeningPrompt: "🟢 കേൾക്കുന്നു (മലയാളം)",
    loadingText: "⏳ പ്രോസസ്സ് ചെയ്യുന്നു...",
    sareeCardLabel: "തിരഞ്ഞെടുത്ത സാരി / വസ്ത്രം",
    catalogueTitle: "🧵 ഷോപ്പ് കാറ്റലോഗ്",
    btnTryOn: "👗 ട്രൈ-ഓൺ",
    btnScan: "🏷 സാരി വിവരങ്ങൾ",
    btnStyle: "✨ സ്റ്റൈൽ ഉപദേശം",
    btnErase: "🗑 സെഷൻ മായ്ക്കുക",
    btnPortal: "📊 റീട്ടെയിലർ പോർട്ടൽ",
    btnFlip: "⇄ ഫ്ലിപ്പ്",
    btnRetryCam: "📷 ക്യാമറ വീണ്ടും",
    uploadLabel: "📤 ഡ്രസ് / സാരി അപ്‌ലോഡ്",
    btnCloseTryOn: "✕ അടയ്ക്കുക",
    btnRetakeTryOn: "↻ വീണ്ടും എടുക്കുക",
    tryonBadge: "✨ വെർച്വൽ ട്രൈ-ഓൺ • മുഖം സുരക്ഷിതം",
    inputPlaceholder: "മലയാളത്തിൽ ചോദിക്കൂ...",
    btnSend: "ചോദിക്കുക",
    btnClip: "🎙 വോയ്‌സ് ക്ലിപ്പ്",
    btnClipStop: "⏹ നിർത്തുക",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa"</b></span> · <span>👗 <b>"ട്രൈ ചെയ്യൂ"</b></span>',
    consentTitle: "ക്യാമറ അനുമതി",
    consentText: "വെർച്വൽ ട്രൈ-ഓണിനായി താൽക്കാലികമായി ഫോട്ടോ എടുക്കട്ടെ?",
    consentSub: "നിങ്ങളുടെ മുഖം സുരക്ഷിതമായിരിക്കും; സെഷനുശേഷം ഫോട്ടോ ഉടൻ മായ്ക്കും.",
    consentAllow: "✓ അനുവദിക്കുക",
    consentDeny: "✕ വേണ്ട",
    poseStarting: "📷 ക്യാമറ ആരംഭിക്കുന്നു...",
    poseReady: "🟢 ക്യാമറ തയ്യാറാണ്",
    poseAligned: "🟢 ട്രൈ-ഓണിനായി തയ്യാർ",
    poseStepInFront: "👁 കണ്ണാടിക്ക് മുന്നിൽ നിൽക്കൂ",
    poseUnavailable: "📷 ക്യാമറ ലഭ്യമല്ല",
    poseDenied: "📷 ക്യാമറ അനുമതി നിരസിച്ചു",
    switchConfirm: "ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി.",
    uploadReadyMsg: "വസ്ത്രത്തിന്റെ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്തു! ട്രൈ-ഓൺ ക്ലിക്ക് ചെയ്യൂ.",
    erasedMsg: "സെഷൻ അവസാനിച്ചു. എല്ലാ താൽക്കാലിക ഫോട്ടോകളും നീക്കം ചെയ്തു.",
    greeting: (persona) => `നമസ്കാരം! ഞാൻ ${persona === "lisa" ? "ലിസ" : "ജാർവിസ്"} ആണ്. ഏത് സാരിയാണ് ട്രൈ ചെയ്യേണ്ടത്?`,
  },
  "mr-IN": {
    name: "Marathi",
    tts: "mr",
    dateLocale: "mr-IN",
    brandTag: "VOX AI • कर्नाटक हातमाग आणि रेशीम मिरर",
    privacyPill: "🔒 फक्त मेमरीमध्ये • सेशननंतर फोटो काढून टाकला जाईल",
    wakePrompt: '🎤 "जार्विस" किंवा "लिसा" बोला',
    listeningPrompt: "🟢 ऐकत आहे (मराठी)",
    loadingText: "⏳ प्रक्रिया सुरू आहे...",
    sareeCardLabel: "निवडलेली साडी / ड्रेस",
    catalogueTitle: "🧵 शॉप कॅटलॉग",
    btnTryOn: "👗 ट्राय-ऑन",
    btnScan: "🏷 साडी माहिती",
    btnStyle: "✨ स्टाइल सल्ला",
    btnErase: "🗑 सेशन पुसा",
    btnPortal: "📊 रिटेलर पोर्टल",
    btnFlip: "⇄ फ्लिप",
    btnRetryCam: "📷 कॅमेरा पुन्हा",
    uploadLabel: "📤 ड्रेस / साडी अपलोड करा",
    btnCloseTryOn: "✕ बंद करा",
    btnRetakeTryOn: "↻ पुन्हा घ्या",
    tryonBadge: "✨ व्हर्च्युअल ट्राय-ऑन • चेहरा सुरक्षित",
    inputPlaceholder: "मराठीत विचारा...",
    btnSend: "विचारा",
    btnClip: "🎙 व्हॉइस क्लिप",
    btnClipStop: "⏹ थांबवा",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa"</b></span> · <span>👗 <b>"ट्राय करा"</b></span>',
    consentTitle: "कॅमेरा परवानगी",
    consentText: "व्हर्च्युअल ट्राय-ऑनसाठी तुमचा तात्पुरता फोटो घेऊ का?",
    consentSub: "तुमचा चेहरा सुरक्षित राहील आणि सेशननंतर फोटो लगेच पुसला जाईल.",
    consentAllow: "✓ परवानगी द्या",
    consentDeny: "✕ नको",
    poseStarting: "📷 कॅमेरा सुरू होत आहे...",
    poseReady: "🟢 कॅमेरा तयार आहे",
    poseAligned: "🟢 ट्राय-ऑनसाठी तयार",
    poseStepInFront: "👁 आरशासमोर उभे राहा",
    poseUnavailable: "📷 कॅमेरा उपलब्ध नाही",
    poseDenied: "📷 कॅमेरा नाकारला",
    switchConfirm: "भाषा मराठीत बदलली आहे.",
    uploadReadyMsg: "ड्रेस / साडीचा फोटो अपलोड झाला! पूर्ण ट्राय-ऑन पाहण्यासाठी 'ट्राय-ऑन' दाबा.",
    erasedMsg: "सेशन संपले. सर्व तात्पुरते फोटो मेमरीतून पुसले गेले.",
    greeting: (persona) => `नमस्कार! मी ${persona === "lisa" ? "लिसा" : "जार्विस"} आहे. कोणती साडी किंवा ड्रेस ट्राय करायचा आहे?`,
  },
  "bn-IN": {
    name: "Bengali",
    tts: "bn",
    dateLocale: "bn-IN",
    brandTag: "VOX AI • কর্ণাটক তাঁত ও সিল্ক মিরর",
    privacyPill: "🔒 শুধুমাত্র মেমরিতে • সেশনের পর ছবি মুছে ফেলা হবে",
    wakePrompt: '🎤 "জার্ভিস" বা "লিসা" বলুন',
    listeningPrompt: "🟢 শুনছি (বাংলা)",
    loadingText: "⏳ প্রসেস হচ্ছে...",
    sareeCardLabel: "নির্বাচিত শাড়ি / পোশাক",
    catalogueTitle: "🧵 শপ ক্যাটালগ",
    btnTryOn: "👗 ট্রাই-অন",
    btnScan: "🏷 শাড়ির তথ্য",
    btnStyle: "✨ স্টাইল পরামর্শ",
    btnErase: "🗑 সেশন মুছুন",
    btnPortal: "📊 রিটেইলার পোর্টাল",
    btnFlip: "⇄ ফ্লিপ",
    btnRetryCam: "📷 ক্যামেরা আবার",
    uploadLabel: "📤 ড্রেস / শাড়ি আপলোড",
    btnCloseTryOn: "✕ বন্ধ করুন",
    btnRetakeTryOn: "↻ আবার তুলুন",
    tryonBadge: "✨ ভার্চুয়াল ট্রাই-অন • মুখ সুরক্ষিত",
    inputPlaceholder: "বাংলায় জিজ্ঞাসা করুন...",
    btnSend: "জিজ্ঞাসা",
    btnClip: "🎙 ভয়েস ক্লিপ",
    btnClipStop: "⏹ থামান",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa"</b></span> · <span>👗 <b>"ট্রাই করুন"</b></span>',
    consentTitle: "ক্যামেরা অনুমতি",
    consentText: "ভার্চুয়াল ট্রাই-অনের জন্য আপনার অস্থায়ী ছবি তুলতে পারি কি?",
    consentSub: "আপনার মুখ সুরক্ষিত থাকবে এবং সেশন শেষেই ছবি মুছে ফেলা হবে।",
    consentAllow: "✓ অনুমতি দিন",
    consentDeny: "✕ বাতিল",
    poseStarting: "📷 ক্যামেরা চালু হচ্ছে...",
    poseReady: "🟢 লাইভ ক্যামেরা প্রস্তুত",
    poseAligned: "🟢 ট্রাই-অনের জন্য প্রস্তুত",
    poseStepInFront: "👁 আয়নার সামনে দাঁড়ান",
    poseUnavailable: "📷 ক্যামেরা উপলব্ধ নয়",
    poseDenied: "📷 ক্যামেরা ব্লক করা হয়েছে",
    switchConfirm: "ভাষা বাংলায় পরিবর্তন করা হয়েছে।",
    uploadReadyMsg: "পোশাক / শাড়ির ছবি আপলোড হয়েছে! 'ট্রাই-অন' বোতামে ক্লিক করুন।",
    erasedMsg: "সেশন শেষ হয়েছে। সমস্ত অস্থায়ী ছবি মুছে ফেলা হয়েছে।",
    greeting: (persona) => `নমস্কার! আমি ${persona === "lisa" ? "লিসা" : "জার্ভিস"}। কোন শাড়ি বা পোশাক ট্রাই করতে চান?`,
  },
};

let currentLang = "kn-IN";
let currentPersona = "jarvis"; // 'jarvis' (Male) | 'lisa' (Female)
let catalogueItems = [];
let selectedItemId = null;
let uploadedGarmentBase64 = null;
let uploadedGarmentName = "";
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
let cameraReady = false;
let mirrorFlipped = true;
let booted = false;

function ui(key) {
  const dict = UI_STRINGS[currentLang] || UI_STRINGS["en-IN"];
  return dict[key] !== undefined ? dict[key] : UI_STRINGS["en-IN"][key];
}

// ==================== CLOCK ====================
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("clock").innerText = `${hh}:${mm}`;
  const loc = ui("dateLocale") || "en-IN";
  try {
    document.getElementById("date").innerText = now
      .toLocaleDateString(loc, { weekday: "long", year: "numeric", month: "long", day: "numeric" })
      .toUpperCase();
  } catch (_) {
    document.getElementById("date").innerText = now.toDateString().toUpperCase();
  }
}

// ==================== CAMERA & MEDIAPIPE POSE ====================
async function initCameraAndPose() {
  const video = document.getElementById("video");
  const poseEl = document.getElementById("pose-status");
  const retryBtn = document.getElementById("retry-cam-btn");

  if (!video) return;
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    poseEl.innerText = ui("poseUnavailable");
    retryBtn.classList.remove("hidden");
    return;
  }

  // Stop any stale tracks first
  if (window.stream) {
    try {
      window.stream.getTracks().forEach((t) => t.stop());
    } catch (_) {}
  }

  const attempts = [
    { video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
    { video: { facingMode: "user" }, audio: false },
    { video: true, audio: false },
  ];

  let stream = null;
  let lastErr = null;
  for (const constraints of attempts) {
    try {
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (stream) break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!stream) {
    cameraReady = false;
    const errTag = lastErr && lastErr.name ? ` (${lastErr.name})` : "";
    poseEl.innerText = ui("poseDenied") + errTag;
    retryBtn.classList.remove("hidden");
    return;
  }

  video.srcObject = stream;
  window.stream = stream;
  cameraReady = true;
  retryBtn.classList.add("hidden");
  poseEl.innerText = ui("poseReady");

  const ensurePlay = () => {
    video.play().catch(() => {
      document.addEventListener("click", () => video.play().catch(() => {}), { once: true });
    });
  };
  video.onloadedmetadata = ensurePlay;
  ensurePlay();

  setupMediaPipeOrFallback(video, poseEl);
}

window.retryCamera = function () {
  document.getElementById("pose-status").innerText = ui("poseStarting");
  initCameraAndPose();
};

window.flipMirror = function () {
  mirrorFlipped = !mirrorFlipped;
  const video = document.getElementById("video");
  video.classList.toggle("mirrored", mirrorFlipped);
};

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
    runPoseLoop(video, poseEl);
  } catch (err) {
    console.warn("MediaPipe optional fallback:", err);
  }
}

function runPoseLoop(video, poseEl) {
  let lastRun = 0;
  function step(ts) {
    if (poseLandmarker && video.readyState >= 2 && ts - lastRun > 550) {
      lastRun = ts;
      try {
        const result = poseLandmarker.detectForVideo(video, ts);
        const found = Boolean(result && result.landmarks && result.landmarks.length > 0);
        poseEl.innerText = found ? ui("poseAligned") : ui("poseStepInFront");
      } catch (_) {}
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ==================== CATALOGUE & UPLOADED DRESS / SAREE ====================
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
  if (itemId !== "CUSTOM-UPLOAD") {
    clearUploadedGarment(false);
  }
  renderCatalogueStrip();
  updateActiveSareeCard();
}

function updateActiveSareeCard() {
  const nameEl = document.getElementById("active-saree-name");
  const subEl = document.getElementById("active-saree-sub");
  const storyEl = document.getElementById("active-saree-story");
  const thumbEl = document.getElementById("uploaded-garment-thumb");
  const clearBtn = document.getElementById("clear-upload-btn");

  if (uploadedGarmentBase64) {
    const cat = document.getElementById("garment-category-select").value || "Saree";
    nameEl.innerText = uploadedGarmentName || `Uploaded ${cat}`;
    subEl.innerText = `${cat} • Custom Upload Ready for Try-On`;
    storyEl.innerText = ui("uploadReadyMsg");
    thumbEl.src = uploadedGarmentBase64;
    thumbEl.classList.remove("hidden");
    clearBtn.classList.remove("hidden");
    return;
  }

  thumbEl.classList.add("hidden");
  clearBtn.classList.add("hidden");

  const item = catalogueItems.find((i) => i.id === selectedItemId);
  if (!item) {
    nameEl.innerText = "Catalogue empty";
    subEl.innerText = "Upload an outfit photo or add via /portal";
    storyEl.innerText = "";
    return;
  }

  if (item.image_url && item.image_url.startsWith("data:image/")) {
    thumbEl.src = item.image_url;
    thumbEl.classList.remove("hidden");
  }

  nameEl.innerText = currentLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
  subEl.innerText = `${item.weave_type} • ₹${Number(item.price_inr || 0).toLocaleString("en-IN")} • ${item.cluster_origin}`;
  storyEl.innerText = item.cluster_story || "";
}

window.handleGarmentUpload = function (event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  uploadedGarmentName = file.name.replace(/\.[^/.]+$/, "");
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // Resize uploaded dress/saree neatly to max 768px in memory
      const maxDim = 768;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
      uploadedGarmentBase64 = c.toDataURL(mime, 0.9);
      selectedItemId = "CUSTOM-UPLOAD";
      renderCatalogueStrip();
      updateActiveSareeCard();
      setAIResponse(ui("uploadReadyMsg"));
      speakText(ui("uploadReadyMsg"), ui("tts"));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

window.clearUploadedGarment = function (refreshCard = true) {
  uploadedGarmentBase64 = null;
  uploadedGarmentName = "";
  const input = document.getElementById("garment-upload-input");
  if (input) input.value = "";
  if (selectedItemId === "CUSTOM-UPLOAD" && catalogueItems.length > 0) {
    selectedItemId = catalogueItems[0].id;
  }
  if (refreshCard) {
    renderCatalogueStrip();
    updateActiveSareeCard();
  }
};

// ==================== PERSONA (JARVIS & LISA) ====================
window.setPersona = function (persona, announce = true) {
  currentPersona = persona === "lisa" ? "lisa" : "jarvis";
  document.getElementById("persona-jarvis-btn").classList.toggle("active", currentPersona === "jarvis");
  document.getElementById("persona-lisa-btn").classList.toggle("active", currentPersona === "lisa");
  updateAIHeader();

  if (announce) {
    const msg = ui("greeting")(currentPersona);
    setAIResponse(msg);
    speakText(msg, ui("tts"));
  }
};

function updateAIHeader() {
  const icon = currentPersona === "lisa" ? "👩 LISA" : "🤵 JARVIS";
  document.getElementById("ai-status").innerText = `${icon} • VOX AI`;
}

// ==================== FULL 8-LANGUAGE UI LOCALIZATION ====================
function applyLanguageUI() {
  document.documentElement.lang = ui("tts");
  document.getElementById("brand-tag").innerText = ui("brandTag");
  document.getElementById("privacy-pill").innerText = ui("privacyPill");
  document.getElementById("wake-status").innerText = conversationActive ? ui("listeningPrompt") : ui("wakePrompt");
  document.getElementById("loading").innerText = ui("loadingText");
  document.getElementById("saree-card-label").innerText = ui("sareeCardLabel");
  document.getElementById("catalogue-panel-title").innerText = ui("catalogueTitle");
  document.getElementById("btn-tryon").innerText = ui("btnTryOn");
  document.getElementById("btn-scan").innerText = ui("btnScan");
  document.getElementById("btn-style").innerText = ui("btnStyle");
  document.getElementById("btn-erase").innerText = ui("btnErase");
  document.getElementById("btn-portal").innerText = ui("btnPortal");
  document.getElementById("flip-cam-btn").innerText = ui("btnFlip");
  document.getElementById("retry-cam-btn").innerText = ui("btnRetryCam");
  document.getElementById("upload-garment-label").innerText = ui("uploadLabel");
  document.getElementById("close-tryon-btn").innerText = ui("btnCloseTryOn");
  document.getElementById("retry-tryon-btn").innerText = ui("btnRetakeTryOn");
  document.getElementById("tryon-badge").innerText = ui("tryonBadge");
  document.getElementById("text-query-input").placeholder = ui("inputPlaceholder");
  document.getElementById("send-btn").innerText = ui("btnSend");
  document.getElementById("whisper-rec-btn").innerText = isRecordingClip ? ui("btnClipStop") : ui("btnClip");
  document.getElementById("voice-hints").innerHTML = ui("voiceHints");
  document.getElementById("consent-title").innerText = ui("consentTitle");
  document.getElementById("consent-text").innerText = ui("consentText");
  document.getElementById("consent-sub").innerText = ui("consentSub");
  document.getElementById("consent-allow-btn").innerText = ui("consentAllow");
  document.getElementById("consent-deny-btn").innerText = ui("consentDeny");

  if (!cameraReady) {
    document.getElementById("pose-status").innerText = ui("poseStarting");
  } else {
    document.getElementById("pose-status").innerText = ui("poseReady");
  }

  updateAIHeader();
  updateClock();
  renderCatalogueStrip();
  updateActiveSareeCard();
}

function setLanguage(langCode, speakConfirmation = true) {
  if (!UI_STRINGS[langCode]) return;
  currentLang = langCode;

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === langCode);
  });

  applyLanguageUI();

  if (recognition) {
    recognition.lang = currentLang;
    try {
      recognition.stop();
    } catch (_) {}
  }

  if (speakConfirmation) {
    const msg = ui("switchConfirm") + " " + ui("greeting")(currentPersona);
    setAIResponse(msg);
    speakText(msg, ui("tts"));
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
  setAIResponse(ui("greeting")(currentPersona));
};

function captureInMemoryFrameBase64() {
  const video = document.getElementById("video");
  const canvas = document.getElementById("captureCanvas");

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
    return canvas.toDataURL("image/jpeg", 0.88);
  }

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  ctx.save();
  if (mirrorFlipped) {
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
  } else {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  }
  ctx.restore();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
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
  setAIResponse(ui("erasedMsg"));
  speakText(ui("erasedMsg"), ui("tts"));
};

// ==================== ORCHESTRATION CALLS ====================
async function sendToVoxBackend(queryText, options = {}) {
  const loadingEl = document.getElementById("loading");
  loadingEl.classList.remove("hidden");
  document.getElementById("ai-status").innerText = "⏳ " + (currentPersona === "lisa" ? "LISA" : "JARVIS") + " • PROCESSING...";

  const garmentCat = document.getElementById("garment-category-select").value || "Saree";

  try {
    const payload = {
      session_id: SESSION_ID,
      query: queryText,
      language: currentLang,
      strict_language: true,
      persona: currentPersona === "lisa" ? "Lisa" : "Jarvis",
      catalogue_id: selectedItemId,
      intent_hint: options.intentHint || null,
      has_consent: hasCameraConsent,
      image_base64: options.imageBase64 || null,
      garment_image_base64: uploadedGarmentBase64 || null,
      garment_category: garmentCat,
      garment_name: uploadedGarmentName || "",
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

    if (data.preview_image_base64) {
      const stage = document.getElementById("tryon-stage");
      document.getElementById("tryon-result-img").src = data.preview_image_base64;
      const item = data.catalogue_item || {};
      const priceText = item.price_inr ? ` • ₹${item.price_inr}` : "";
      document.getElementById("tryon-meta").innerText =
        `${item.name || garmentCat}${priceText} (${data.vton_provider || "vton"}, ${data.latency_ms || 0} ms • Face protected & RAM erased)`;
      stage.classList.remove("hidden");
    }

    const icon = currentPersona === "lisa" ? "👩 LISA" : "🤵 JARVIS";
    document.getElementById("ai-status").innerText = `${icon} • ${data.intent || "ASSISTANT"}`;
    setAIResponse(data.reply || "Done.");
    speakText(data.reply || "", data.tts_lang || ui("tts"));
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
    const label = uploadedGarmentName || (item ? item.name : "this saree");
    sendToVoxBackend(`Try on ${label}`, { intentHint: "VIRTUAL_TRYON", imageBase64: frame });
  });
};

window.triggerCatalogueScan = function () {
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  const q = item ? `Tell me about ${item.name}, weave and cluster story` : "Tell me about this garment";
  sendToVoxBackend(q, { intentHint: "CATALOGUE_SCAN" });
};

window.triggerStylingAdvice = function () {
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    const item = catalogueItems.find((i) => i.id === selectedItemId);
    const label = uploadedGarmentName || (item ? item.name : "this saree");
    sendToVoxBackend(`Suggest blouse, jewelry, and draping styling for ${label}`, {
      intentHint: "STYLING_ADVISOR",
      imageBase64: frame,
    });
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

// ==================== VOICE RECOGNITION & WAKE WORDS (JARVIS / LISA / VOX) ====================
function isWakeWord(text) {
  const q = (text || "").toLowerCase();
  return (
    /\b(jarvis|javis|lisa|vox|walks)\b/i.test(q) ||
    q.includes("ಜಾರ್ವಿಸ್") ||
    q.includes("ಲೀಸಾ") ||
    q.includes("ವೋಕ್ಸ್") ||
    q.includes("जार्विस") ||
    q.includes("लीसा") ||
    q.includes("జార్విస్") ||
    q.includes("లీసా") ||
    q.includes("ஜார்விஸ்") ||
    q.includes("லீசா")
  );
}

function stripWakeWord(text) {
  return (text || "")
    .replace(
      /^(hey|hi|namaskara|ನಮಸ್ಕಾರ)?\s*(jarvis|lisa|vox|ಜಾರ್ವಿಸ್|ಲೀಸಾ|ವೋಕ್ಸ್|जार्विस|लीसा|జార్విస్|లీసా|ஜார்விஸ்|லீசா)\s*,?\s*/i,
      ""
    )
    .trim();
}

function checkVoiceControls(text) {
  const q = (text || "").toLowerCase();
  // Persona switch
  if (q.includes("lisa") || q.includes("female voice") || q.includes("ಲೀಸಾ") || q.includes("लीसा")) {
    if (currentPersona !== "lisa" || q.includes("switch") || q.includes("change")) {
      setPersona("lisa", true);
      return true;
    }
  }
  if (q.includes("jarvis") || q.includes("male voice") || q.includes("ಜಾರ್ವಿಸ್") || q.includes("जार्विस")) {
    if (q.includes("switch") || q.includes("change") || q.includes("male voice")) {
      setPersona("jarvis", true);
      return true;
    }
  }
  // Language switch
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

  if (checkVoiceControls(q)) return;

  const lower = q.toLowerCase();
  if (lower.includes("try on") || lower.includes("try this") || lower.includes("ಟ್ರೈ") || lower.includes("ಹಾಕಿ ತೋರಿಸಿ")) {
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
  if (!SR) return;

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
    if (interimChunk) document.getElementById("transcript").innerText = interimChunk;
    if (!finalChunk.trim()) return;

    const spoken = finalChunk.trim();
    document.getElementById("transcript").innerText = `"${spoken}"`;

    if (!conversationActive && isWakeWord(spoken)) {
      conversationActive = true;
      document.getElementById("pulseRing").style.display = "block";
      document.getElementById("wake-status").innerText = ui("listeningPrompt");
      const remainder = stripWakeWord(spoken);
      if (remainder) routeTranscript(remainder);
      else {
        const g = ui("greeting")(currentPersona);
        setAIResponse(g);
        speakText(g, ui("tts"));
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
    }, 350);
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
  document.getElementById("wake-status").innerText = conversationActive ? ui("listeningPrompt") : ui("wakePrompt");
  if (conversationActive) startSpeechLoop();
};

// ==================== WHISPER ASR CLIP ====================
window.toggleWhisperClip = async function () {
  const btn = document.getElementById("whisper-rec-btn");
  if (isRecordingClip && mediaRecorder) {
    mediaRecorder.stop();
    isRecordingClip = false;
    btn.classList.remove("recording");
    btn.innerText = ui("btnClip");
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
          setAIResponse(data.error || "No speech detected.");
        }
      } catch (_) {
        document.getElementById("loading").classList.add("hidden");
        setAIResponse("ASR request failed.");
      }
    };
    mediaRecorder.start();
    isRecordingClip = true;
    btn.classList.add("recording");
    btn.innerText = ui("btnClipStop");
  } catch (_) {
    setAIResponse("Microphone permission is needed for Voice Clip.");
  }
};

// ==================== TTS WITH JARVIS (MALE) & LISA (FEMALE) VOICES ====================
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
  // For English, prefer SpeechSynthesis so Jarvis (Male) & Lisa (Female) voices sound distinct!
  if (ttsLang === "en" || currentLang === "en-IN") {
    playBrowserTTS(snippet, currentLang);
    return;
  }

  const audioUrl = `/api/tts?lang=${encodeURIComponent(ttsLang)}&text=${encodeURIComponent(snippet)}`;
  isSpeaking = true;

  const audio = new Audio(audioUrl);
  currentTTSAudio = audio;
  audio.onended = () => {
    isSpeaking = false;
    startSpeechLoop();
  };
  audio.onerror = () => playBrowserTTS(snippet, currentLang);
  audio.play().catch(() => playBrowserTTS(snippet, currentLang));
}

function playBrowserTTS(text, langCode) {
  if (!("speechSynthesis" in window)) {
    isSpeaking = false;
    return;
  }
  isSpeaking = true;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = langCode;
  utter.rate = 1.0;

  const voices = window.speechSynthesis.getVoices();
  let chosen = voices.find((v) => v.lang === langCode || v.lang.replace("_", "-") === langCode);

  if (langCode.startsWith("en")) {
    const enVoices = voices.filter((v) => v.lang.startsWith("en"));
    if (currentPersona === "lisa") {
      utter.pitch = 1.35;
      chosen =
        enVoices.find((v) => /lisa|zira|samantha|victoria|karen|aria|jenny|female/i.test(v.name)) || chosen;
    } else {
      utter.pitch = 0.85;
      chosen =
        enVoices.find((v) => /david|mark|james|daniel|guy|ryan|male/i.test(v.name)) || chosen;
    }
  }
  if (chosen) utter.voice = chosen;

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

// ==================== BOOTSTRAP (RACE-SAFE) ====================
function bootMirror() {
  if (booted) return;
  booted = true;
  applyLanguageUI();
  setInterval(updateClock, 1000);
  loadCatalogue();
  initCameraAndPose();
  setupSpeechRecognition();
  startSpeechLoop();
  setAIResponse(ui("greeting")(currentPersona));
}

if ("speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootMirror);
} else {
  bootMirror();
}
