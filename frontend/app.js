/* ============================================================================
   VOX AI — Smart Mirror Client
   - Live Camera + MediaPipe Pose & Multi-Class Segmentation (Person Detection)
   - SQLite Handloom Catalogue Strip + Category/Occasion Filters + Seamless Switch
   - Pose-Aligned Live AR Saree Preview + Server Mesh-Warped Try-On
   - Before/After Split Comparison + Consented Download + Zero-Disk RAM Privacy
   - 8-Language Voice Assistant (Web Speech + Groq Whisper ASR + Chunked TTS)
   ============================================================================ */

const SESSION_ID = "vox-" + Math.random().toString(36).slice(2, 10);

const UI_STRINGS = {
  "kn-IN": {
    name: "Kannada",
    tts: "kn",
    dateLocale: "kn-IN",
    brandTag: "VOX AI • ಸ್ಮಾರ್ಟ್ ಮಿರರ್",
    privacyPill: "🔒 ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ • ಸುರಕ್ಷಿತ",
    wakePrompt: '🎤 "ಜಾರ್ವಿಸ್" / "ಲೀಸಾ" / "ವೋಕ್ಸ್" ಎಂದು ಹೇಳಿ',
    listeningPrompt: "🟢 ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ (ಕನ್ನಡ)",
    loadingText: "⏳ ಪ್ರಕ್ರಿಯೆ ನಡೆಯುತ್ತಿದೆ...",
    tryonLoading: "✨ ಸೀರೆ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗುತ್ತಿದೆ • ಮುಖ ಸುರಕ್ಷಿತ...",
    uploadBoxTitle: "👗 ಸ್ವಂತ ಸೀರೆ / ಉಡುಪು ಅಪ್ಲೋಡ್",
    uploadLabel: "📤 ಸ್ವಂತ ಅಪ್ಲೋಡ್",
    catalogueTitle: "🧵 ಅಂಗಡಿ ಕ್ಯಾಟಲಾಗ್ (ಮಾತನಾಡಿ ಅಥವಾ ಆಯ್ಕೆ ಮಾಡಿ)",
    selectedLabel: "ಆಯ್ಕೆ ಮಾಡಿದ ಸೀರೆ",
    btnTryOn: "👗 ಟ್ರೈ ಆನ್",
    btnScan: "🏷 ಸ್ಕ್ಯಾನ್ ಸೀರೆ",
    btnStyle: "✨ ಸ್ಟೈಲಿಂಗ್ ಸಲಹೆ",
    btnMute: "🔇 ನಿಲ್ಲಿಸು",
    btnErase: "🗑 ಅಳಿಸಿ",
    btnFlip: "⇄ ಫ್ಲಿಪ್",
    btnRetryCam: "📷 ಕ್ಯಾಮೆರಾ ಮತ್ತೆ",
    btnCloseTryOn: "✕ ಮುಚ್ಚಿ",
    btnRetakeTryOn: "↻ ಮತ್ತೆ",
    btnCompare: "⇄ ಮೊದಲು / ನಂತರ",
    btnSaveLook: "💾 ಸೇವ್ ಮಾಡಿ",
    tryonBadge: "✨ ವರ್ಚುವಲ್ ಸೀರೆ ಟ್ರೈ-ಆನ್ • ಮುಖ ಸುರಕ್ಷಿತ",
    newsTitle: "📰 ಪ್ರಮುಖ ಸುದ್ದಿಗಳು",
    weatherDescFallback: "ಹವಾಮಾನ",
    inputPlaceholder: "ಕನ್ನಡ / English ನಲ್ಲಿ ಕೇಳಿ (ಉದಾ: ಮೈಸೂರು ಸೀರೆ ಬೆಲೆ ಎಷ್ಟು?)...",
    btnSend: "ಕೇಳಿ",
    btnClip: "🎙 ಧ್ವನಿ ಕ್ಲಿಪ್",
    btnClipStop: "⏹ ನಿಲ್ಲಿಸಿ",
    voiceHints:
      '<span>🗣 <b>"Vox / Jarvis / Lisa"</b></span> · <span>👗 <b>"ಮೈಸೂರು ಸೀರೆ ಟ್ರೈ ಮಾಡಿ"</b></span> · <span>🏷 <b>"ಸ್ಕ್ಯಾನ್"</b></span> · <span>✨ <b>"ಮದುವೆ ಸ್ಟೈಲಿಂಗ್"</b></span>',
    consentTitle: "ಕ್ಯಾಮೆರಾ ಅನುಮತಿ",
    consentText: "ನಿಮ್ಮ ಮುಖವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇಟ್ಟು ವರ್ಚುವಲ್ ಸೀರೆ ಟ್ರೈ-ಆನ್ ಮಾಡಲು ಕ್ಯಾಮೆರಾ ಫೋಟೋ ತೆಗೆದುಕೊಳ್ಳಲೇ?",
    consentSub: "ಫೋಟೋ ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತದೆ ಮತ್ತು ಸೆಷನ್ ನಂತರ ತಕ್ಷಣ ಅಳಿಸಲಾಗುತ್ತದೆ.",
    consentAllow: "✓ ಅನುಮತಿ ಇದೆ",
    consentDeny: "✕ ಬೇಡ",
    saveConfirmMsg: "ಈ ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಚಿತ್ರವನ್ನು ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಸೇವ್ ಮಾಡಲೇ? (ಸರ್ವರ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುವುದಿಲ್ಲ)",
    poseDetected: "🟢 ಗ್ರಾಹಕರು ಕಾಣಿಸುತ್ತಿದ್ದಾರೆ • ಸಿದ್ಧ",
    poseMissing: "👁 ಕನ್ನಡಿಯ ಮುಂದೆ ನಿಲ್ಲಿರಿ",
    poseTooClose: "📏 ಪೂರ್ಣ ನೋಟಕ್ಕಾಗಿ ಸ್ವಲ್ಪ ಹಿಂದೆ ನಿಲ್ಲಿರಿ",
    poseReady: "🟢 ಕ್ಯಾಮೆರಾ ಸಿದ್ಧ",
    poseDenied: "📷 ಕ್ಯಾಮೆರಾ ಬ್ಲಾಕ್ ಆಗಿದೆ",
    poseUnavailable: "📷 ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ",
    needUploadMsg: "ದಯವಿಟ್ಟು ಕ್ಯಾಟಲಾಗ್‌ನಿಂದ ಸೀರೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಸ್ವಂತ ಫೋಟೋ ಅಪ್ಲೋಡ್ ಮಾಡಿ.",
    uploadReadyMsg: "ಉಡುಪು ಸಿದ್ಧವಾಗಿದೆ! ಲೈವ್ AR ಫಿಟ್ ಕಾಣುತ್ತಿದೆ — ಪೂರ್ಣ ನೋಟಕ್ಕಾಗಿ 'ಟ್ರೈ ಆನ್' ಒತ್ತಿರಿ.",
    switchConfirm: "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
    erasedMsg: "ಸೆಷನ್ ಅಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಫೋಟೋ ಉಳಿಸಿಲ್ಲ.",
    greeting: (persona) =>
      `ನಮಸ್ಕಾರ! ನಾನು ${persona === "lisa" ? "ಲೀಸಾ" : "ಜಾರ್ವಿಸ್"}. ಕ್ಯಾಟಲಾಗ್‌ನಿಂದ ಯಾವುದೇ ಸೀರೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ!`,
  },
  "en-IN": {
    name: "English",
    tts: "en",
    dateLocale: "en-IN",
    brandTag: "VOX AI • SMART MIRROR",
    privacyPill: "🔒 IN-MEMORY ONLY • FACE PROTECTED",
    wakePrompt: '🎤 SAY "JARVIS", "LISA", OR "VOX"',
    listeningPrompt: "🟢 LISTENING (ENGLISH)",
    loadingText: "⏳ Processing...",
    tryonLoading: "✨ Draping Saree & Preserving Face...",
    uploadBoxTitle: "👗 CUSTOM GARMENT UPLOAD",
    uploadLabel: "📤 Upload Custom",
    catalogueTitle: "🧵 SHOP CATALOGUE (SPEAK OR TAP)",
    selectedLabel: "SELECTED GARMENT",
    btnTryOn: "👗 Try On",
    btnScan: "🏷 Scan Saree",
    btnStyle: "✨ Style Advice",
    btnMute: "🔇 Mute",
    btnErase: "🗑 Erase",
    btnFlip: "⇄ Flip",
    btnRetryCam: "📷 Retry",
    btnCloseTryOn: "✕ Close",
    btnRetakeTryOn: "↻ Retake",
    btnCompare: "⇄ Before / After",
    btnSaveLook: "💾 Save Look",
    tryonBadge: "✨ VIRTUAL SAREE TRY-ON • FACE PROTECTED",
    newsTitle: "📰 TOP HEADLINES",
    weatherDescFallback: "WEATHER",
    inputPlaceholder: "Ask about sarees, prices, silk weaving, wedding styling, or say 'Try Mysore Silk'...",
    btnSend: "Ask",
    btnClip: "🎙 Voice Clip",
    btnClipStop: "⏹ Stop",
    voiceHints:
      '<span>🗣 <b>"Vox / Jarvis / Lisa"</b></span> · <span>👗 <b>"Try Mysore Silk"</b></span> · <span>🏷 <b>"Scan this saree"</b></span> · <span>✨ <b>"Wedding styling"</b></span> · <span>🗑 <b>"Erase"</b></span>',
    consentTitle: "Camera Consent",
    consentText: "Capture a temporary mirror frame with face protection for your saree virtual try-on?",
    consentSub: "Your face stays untouched and temporary images stay in RAM only — erased right after the session.",
    consentAllow: "✓ Allow Camera",
    consentDeny: "✕ Cancel",
    saveConfirmMsg: "Download this virtual saree try-on preview to your device? Nothing is stored on the server.",
    poseDetected: "🟢 Shopper Detected • Ready",
    poseMissing: "👁 Step in front of mirror",
    poseTooClose: "📏 Step back slightly for full drape",
    poseReady: "🟢 Camera & AR Ready",
    poseDenied: "📷 Camera blocked or busy",
    poseUnavailable: "📷 Camera API unavailable",
    needUploadMsg: "Select a saree from the shop catalogue or upload your own garment photo.",
    uploadReadyMsg: "Custom garment ready! Live AR fit is active — click 'Try On' for a full draped snapshot.",
    switchConfirm: "Language switched to English.",
    erasedMsg: "Session cleared and all temporary photos erased.",
    greeting: (persona) =>
      `Hello! I am ${persona === "lisa" ? "Lisa" : "Jarvis"}. Pick any saree from our shop catalogue or ask me to try one on, check prices, or suggest styling!`,
  },
  "te-IN": {
    name: "Telugu",
    tts: "te",
    dateLocale: "te-IN",
    brandTag: "VOX AI • స్మార్ట్ మిర్రర్",
    privacyPill: "🔒 మెమరీలో మాత్రమే • సురక్షితం",
    wakePrompt: '🎤 "జార్విస్" / "లీసా" / "వోక్స్" అనండి',
    listeningPrompt: "🟢 వింటున్నాను (తెలుగు)",
    loadingText: "⏳ ప్రాసెస్ అవుతోంది...",
    tryonLoading: "✨ చీరను అమర్చుతోంది...",
    uploadBoxTitle: "👗 స్వంత చీర / డ్రెస్ అప్‌లోడ్",
    uploadLabel: "📤 అప్‌లోడ్",
    catalogueTitle: "🧵 షాప్ కేటలాగ్ (మాట్లాడండి లేదా ఎంచుకోండి)",
    selectedLabel: "ఎంచుకున్న చీర",
    btnTryOn: "👗 ట్రై-ಆన్".replace("ಆ", "ఆ"),
    btnScan: "🏷 స్కాన్ చీర",
    btnStyle: "✨ స్టైలింగ్ సలహా",
    btnMute: "🔇 మ్యూట్",
    btnErase: "🗑 తొలగించు",
    btnFlip: "⇄ ఫ్లిప్",
    btnRetryCam: "📷 కెమెరా మళ్ళీ",
    btnCloseTryOn: "✕ మూసివేయి",
    btnRetakeTryOn: "↻ మళ్ళీ తీయి",
    btnCompare: "⇄ ముందు / తర్వాత",
    btnSaveLook: "💾 సేవ్ చేయి",
    tryonBadge: "✨ వర్చువల్ ట్రై-ఆన్ • ముఖం సురక్షితం",
    newsTitle: "📰 ముఖ్య వార్తలు",
    weatherDescFallback: "వాతావరణం",
    inputPlaceholder: "చీర ధర, పట్టు నేతలు, స్టైలింగ్ అడగండి...",
    btnSend: "అడగండి",
    btnClip: "🎙 వాయిస్ క్లిప్",
    btnClipStop: "⏹ ఆపండి",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>👗 <b>"ట్రై ఆన్"</b></span> · <span>🏷 <b>"స్కాన్"</b></span>',
    consentTitle: "కెమెరా అనుమతి",
    consentText: "మీ ముఖాన్ని సురక్షితంగా ఉంచి వర్చువల్ ట్రై-ఆన్ ఫోటో తీయవచ్చా?",
    consentSub: "ఫోటో మెమరీలో మాత్రమే ఉంటుంది మరియు సెషన్ తర్వాత తొలగించబడుతుంది.",
    consentAllow: "✓ అనుమతి ఇవ్వు",
    consentDeny: "✕ వద్దు",
    saveConfirmMsg: "ఈ ట్రై-ఆన్ చిత్రాన్ని మీ పరికరంలో సేవ్ చేయాలా?",
    poseDetected: "🟢 కస్టమర్ సిద్ధంగా ఉన్నారు",
    poseMissing: "👁 అద్దం ముందు నిలబడండి",
    poseTooClose: "📏 కొంచెం వెనుకకు నిలబడండి",
    poseReady: "🟢 కెమెరా సిద్ధం",
    poseDenied: "📷 కెమెరా అనుమతి లేదు",
    poseUnavailable: "📷 కెమెరా అందుబాటులో లేదు",
    needUploadMsg: "దయచేసి కేటలాగ్ నుండి చీరను ఎంచుకోండి లేదా ఫోటో అప్‌లోడ్ చేయండి.",
    uploadReadyMsg: "లైవ్ AR సిద్ధంగా ఉంది! ఫోటో కోసం 'ట్రై-ఆన్' నొక్కండి.",
    switchConfirm: "భాష తెలుగులోకి మార్చబడింది.",
    erasedMsg: "సెషన్ క్లియర్ చేయబడింది.",
    greeting: (persona) => `నమస్కారం! నేను ${persona === "lisa" ? "లీసా" : "జార్విస్"}. ఏ చీరను ట్రై చేయాలనుకుంటున్నారు?`,
  },
  "hi-IN": {
    name: "Hindi",
    tts: "hi",
    dateLocale: "hi-IN",
    brandTag: "VOX AI • स्मार्ट मिरर",
    privacyPill: "🔒 केवल मेमोरी में • चेहरा सुरक्षित",
    wakePrompt: '🎤 "जार्विस" / "लीसा" / "वॉक्स" बोलें',
    listeningPrompt: "🟢 सुन रहा हूँ (हिन्दी)",
    loadingText: "⏳ प्रोसेसिंग हो रही है...",
    tryonLoading: "✨ साड़ी ड्रेप हो रही है...",
    uploadBoxTitle: "👗 अपनी साड़ी / ड्रेस अपलोड करें",
    uploadLabel: "📤 कस्टम अपलोड",
    catalogueTitle: "🧵 शॉप कैटलॉग (बोलें या चुनें)",
    selectedLabel: "चुनी गई साड़ी",
    btnTryOn: "👗 ट्राई-ऑन",
    btnScan: "🏷 साड़ी स्कैन",
    btnStyle: "✨ स्टाइलिंग सलाह",
    btnMute: "🔇 मूक",
    btnErase: "🗑 मिटाएं",
    btnFlip: "⇄ फ्लिप",
    btnRetryCam: "📷 पुनः प्रयास",
    btnCloseTryOn: "✕ बंद करें",
    btnRetakeTryOn: "↻ फिर लें",
    btnCompare: "⇄ पहले / बाद में",
    btnSaveLook: "💾 सेव करें",
    tryonBadge: "✨ वर्चुअल साड़ी ट्राई-ऑन • चेहरा सुरक्षित",
    newsTitle: "📰 मुख्य खबरें",
    weatherDescFallback: "मौसम",
    inputPlaceholder: "साड़ी की कीमत, कपड़ा, या स्टाइलिंग पूछें...",
    btnSend: "पूछें",
    btnClip: "🎙 वॉइस क्लिप",
    btnClipStop: "⏹ रोकें",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>👗 <b>"ट्राई ऑन"</b></span> · <span>🏷 <b>"स्कैन"</b></span>',
    consentTitle: "कैमरा अनुमति",
    consentText: "चेहरे की सुरक्षा के साथ वर्चुअल साड़ी ट्राई-ऑन के लिए क्या मैं आपका फोटो लूँ?",
    consentSub: "फोटो केवल मेमोरी में रहता है और सेशन के तुरंत बाद मिटा दिया जाता है।",
    consentAllow: "✓ अनुमति दें",
    consentDeny: "✕ रद्द करें",
    saveConfirmMsg: "क्या आप इस वर्चुअल ट्राई-ऑन फोटो को अपने डिवाइस पर सेव करना चाहेंगे?",
    poseDetected: "🟢 ग्राहक तैयार हैं",
    poseMissing: "👁 मिरर के सामने खड़े हों",
    poseTooClose: "📏 पूरे लुक के लिए थोड़ा पीछे हटें",
    poseReady: "🟢 कैमरा तैयार",
    poseDenied: "📷 कैमरा ब्लॉक है",
    poseUnavailable: "📷 कैमरा उपलब्ध नहीं",
    needUploadMsg: "कृपया कैटलॉग से साड़ी चुनें या फोटो अपलोड करें।",
    uploadReadyMsg: "लाइव AR ट्राई-ऑन चालू है! फोटो लेने के लिए 'ट्राई-ऑन' दबाएं।",
    switchConfirm: "भाषा हिन्दी में बदल दी गई है।",
    erasedMsg: "सेशन साफ़ कर दिया गया।",
    greeting: (persona) => `नमस्ते! मैं ${persona === "lisa" ? "लीसा" : "जार्विस"} हूँ। कैटलॉग से कोई साड़ी चुनें या कीमत और स्टाइलिंग पूछें!`,
  },
  "ta-IN": {
    name: "Tamil",
    tts: "ta",
    dateLocale: "ta-IN",
    brandTag: "VOX AI • ஸ்மார்ட் கண்ணாடி",
    privacyPill: "🔒 நினைவகத்தில் மட்டும்",
    wakePrompt: '🎤 "ஜார்விஸ்" / "லீசா" / "வோக்ஸ்" சொல்லுங்கள்',
    listeningPrompt: "🟢 கேட்கிறது (தமிழ்)",
    loadingText: "⏳ செயலாக்கப்படுகிறது...",
    tryonLoading: "✨ சேலை பொருத்தப்படுகிறது...",
    uploadBoxTitle: "👗 சொந்த உடை பதிவேற்று",
    uploadLabel: "📤 பதிவேற்று",
    catalogueTitle: "🧵 கடை பட்டியல் (பேசவும் அல்லது தட்டவும்)",
    selectedLabel: "தேர்ந்தெடுத்த சேலை",
    btnTryOn: "👗 ட்ரை-ஆன்",
    btnScan: "🏷 சேலை ஸ்கேன்",
    btnStyle: "✨ ஸ்டைலிங்",
    btnMute: "🔇 நிறுத்து",
    btnErase: "🗑 அழி",
    btnFlip: "⇄ திருப்பு",
    btnRetryCam: "📷 மீண்டும்",
    btnCloseTryOn: "✕ மூடு",
    btnRetakeTryOn: "↻ மீண்டும்",
    btnCompare: "⇄ முன் / பின்",
    btnSaveLook: "💾 சேமி",
    tryonBadge: "✨ விர்ச்சுவல் ட்ரை-ஆன் • முகம் பாதுகாப்பானது",
    newsTitle: "📰 முக்கிய செய்திகள்",
    weatherDescFallback: "வானிலை",
    inputPlaceholder: "சேலை விலை, நெசவு, ஸ்டைலிங் கேளுங்கள்...",
    btnSend: "கேள்",
    btnClip: "🎙 குரல் கிளிப்",
    btnClipStop: "⏹ நிறுத்து",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>👗 <b>"ட்ரை ஆன்"</b></span>',
    consentTitle: "கேமரா அனுமதி",
    consentText: "உங்கள் முகத்தை பாதுகாத்து விர்ச்சுவல் ட்ரை-ஆன் படம் எடுக்கலாமா?",
    consentSub: "படம் நினைவகத்தில் மட்டுமே இருக்கும்; அமர்வுக்குப் பிறகு உடனே அழிக்கப்படும்.",
    consentAllow: "✓ அனுமதி",
    consentDeny: "✕ வேண்டாம்",
    saveConfirmMsg: "இந்த விர்ச்சுவல் ட்ரை-ஆன் படத்தை சேமிக்கலாமா?",
    poseDetected: "🟢 வாடிக்கையாளர் தயார்",
    poseMissing: "👁 கண்ணாடி முன் நிற்கவும்",
    poseTooClose: "📏 சிறிது பின்னால் நிற்கவும்",
    poseReady: "🟢 கேமரா தயார்",
    poseDenied: "📷 கேமரா அனுமதி இல்லை",
    poseUnavailable: "📷 கேமரா கிடைக்கவில்லை",
    needUploadMsg: "முதலில் பட்டியலில் இருந்து சேலையைத் தேர்ந்தெடுக்கவும்.",
    uploadReadyMsg: "படம் தயார்! நேரடி AR பொருத்தத்தைக் காண்க.",
    switchConfirm: "மொழி தமிழுக்கு மாற்றப்பட்டது.",
    erasedMsg: "அமர்வு அழிக்கப்பட்டது.",
    greeting: (persona) => `வணக்கம்! நான் ${persona === "lisa" ? "லீசா" : "ஜார்விஸ்"}. சேலை தேர்வு செய்யவும் அல்லது விலை கேட்கவும்!`,
  },
  "ml-IN": {
    name: "Malayalam",
    tts: "ml",
    dateLocale: "ml-IN",
    brandTag: "VOX AI • സ്മാർട്ട് മിറർ",
    privacyPill: "🔒 മെമ്മറിയിൽ മാത്രം",
    wakePrompt: '🎤 "ജാർവിസ്" / "ലിസ" / "വോക്സ്" പറയൂ',
    listeningPrompt: "🟢 കേൾക്കുന്നു (മലയാളം)",
    loadingText: "⏳ പ്രോസസ്സ് ചെയ്യുന്നു...",
    tryonLoading: "✨ സാരി ഡ്രേപ്പ് ചെയ്യുന്നു...",
    uploadBoxTitle: "👗 കസ്റ്റം അപ്‌ലോഡ്",
    uploadLabel: "📤 അപ്‌ലോഡ്",
    catalogueTitle: "🧵 ഷോപ്പ് കാറ്റലോഗ്",
    selectedLabel: "തിരഞ്ഞെടുത്ത സാരി",
    btnTryOn: "👗 ട്രൈ-ഓൺ",
    btnScan: "🏷 സ്കാൻ",
    btnStyle: "✨ സ്റ്റൈലിംഗ്",
    btnMute: "🔇 മ്യൂട്ട്",
    btnErase: "🗑 മായ്ക്കുക",
    btnFlip: "⇄ ഫ്ലിപ്പ്",
    btnRetryCam: "📷 വീണ്ടും",
    btnCloseTryOn: "✕ അടയ്ക്കുക",
    btnRetakeTryOn: "↻ വീണ്ടും",
    btnCompare: "⇄ മുമ്പ് / ശേഷം",
    btnSaveLook: "💾 സേവ്",
    tryonBadge: "✨ വെർച്വൽ ട്രൈ-ഓൺ • മുഖം സുരക്ഷിതം",
    newsTitle: "📰 പ്രധാന വാർത്തകൾ",
    weatherDescFallback: "കാലാവസ്ഥ",
    inputPlaceholder: "മലയാളത്തിൽ ചോദിക്കൂ...",
    btnSend: "ചോദിക്കുക",
    btnClip: "🎙 വോയ്‌സ് ക്ലിപ്പ്",
    btnClipStop: "⏹ നിർത്തുക",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>👗 <b>"ട്രൈ ഓൺ"</b></span>',
    consentTitle: "ക്യാമറ അനുമതി",
    consentText: "മുഖം സുരക്ഷിതമാക്കി വെർച്വൽ ട്രൈ-ഓണിനായി ഫോട്ടോ എടുക്കട്ടെ?",
    consentSub: "ഫോട്ടോ മെമ്മറിയിൽ മാത്രം സൂക്ഷിച്ച് ഉടൻ നീക്കം ചെയ്യും.",
    consentAllow: "✓ അനുവദിക്കുക",
    consentDeny: "✕ വേണ്ട",
    saveConfirmMsg: "ഈ ട്രൈ-ഓൺ ചിത്രം ഡൗൺലോഡ് ചെയ്യട്ടെ?",
    poseDetected: "🟢 തയ്യാർ",
    poseMissing: "👁 കണ്ണാടിയുടെ മുന്നിൽ നിൽക്കൂ",
    poseTooClose: "📏 അല്പം പിന്നിലേക്ക് മാറൂ",
    poseReady: "🟢 ക്യാമറ തയ്യാർ",
    poseDenied: "📷 ക്യാമറ അനുമതി ഇല്ല",
    poseUnavailable: "📷 ക്യാമറ ലഭ്യമല്ല",
    needUploadMsg: "ദയവായി ഒരു സാരി തിരഞ്ഞെടുക്കൂ.",
    uploadReadyMsg: "ലൈവ് AR തയ്യാർ! ഫോട്ടോ എടുക്കാൻ 'ട്രൈ-ഓൺ' അമർത്തൂ.",
    switchConfirm: "ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി.",
    erasedMsg: "സെഷൻ മായ്ച്ചു.",
    greeting: (persona) => `നമസ്കാരം! ഞാൻ ${persona === "lisa" ? "ലിസ" : "ജാർവിസ്"} ആണ്.`,
  },
  "mr-IN": {
    name: "Marathi",
    tts: "mr",
    dateLocale: "mr-IN",
    brandTag: "VOX AI • स्मार्ट मिरर",
    privacyPill: "🔒 फक्त मेमरीमध्ये",
    wakePrompt: '🎤 "जार्विस" / "लिसा" / "व्हॉक्स" बोला',
    listeningPrompt: "🟢 ऐकत आहे (मराठी)",
    loadingText: "⏳ प्रक्रिया सुरू आहे...",
    tryonLoading: "✨ साडी ड्रॅप होत आहे...",
    uploadBoxTitle: "👗 कस्टम अपलोड",
    uploadLabel: "📤 अपलोड",
    catalogueTitle: "🧵 शॉप कॅटलॉग",
    selectedLabel: "निवडलेली साडी",
    btnTryOn: "👗 ट्राय-ऑन",
    btnScan: "🏷 स्कॅन",
    btnStyle: "✨ स्टाइलिंग",
    btnMute: "🔇 मूक",
    btnErase: "🗑 पुसा",
    btnFlip: "⇄ फ्लिप",
    btnRetryCam: "📷 पुन्हा",
    btnCloseTryOn: "✕ बंद",
    btnRetakeTryOn: "↻ पुन्हा घ्या",
    btnCompare: "⇄ आधी / नंतर",
    btnSaveLook: "💾 सेव्ह",
    tryonBadge: "✨ व्हर्च्युअल ट्राय-ऑन • चेहरा सुरक्षित",
    newsTitle: "📰 मुख्य बातम्या",
    weatherDescFallback: "हवामान",
    inputPlaceholder: "मराठीत विचारा...",
    btnSend: "विचारा",
    btnClip: "🎙 व्हॉइस क्लिप",
    btnClipStop: "⏹ थांबवा",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>👗 <b>"ट्राय ऑन"</b></span>',
    consentTitle: "कॅमेरा परवानगी",
    consentText: "चेहरा सुरक्षित ठेवून व्हर्च्युअल ट्राय-ऑनसाठी फोटो घेऊ का?",
    consentSub: "फोटो फक्त मेमरीमध्ये राहील आणि सेशननंतर लगेच पुसला जाईल.",
    consentAllow: "✓ परवानगी द्या",
    consentDeny: "✕ नको",
    saveConfirmMsg: "हा ट्राय-ऑन फोटो सेव्ह करायचा का?",
    poseDetected: "🟢 ग्राहक तयार",
    poseMissing: "👁 आरशासमोर उभे राहा",
    poseTooClose: "📏 थोडे मागे उभे राहा",
    poseReady: "🟢 कॅमेरा तयार",
    poseDenied: "📷 कॅमेरा नाकारला",
    poseUnavailable: "📷 कॅमेरा उपलब्ध नाही",
    needUploadMsg: "कृपया कॅटलॉग मधून साडी निवडा.",
    uploadReadyMsg: "लाइव्ह AR तयार आहे! फोटोसाठी 'ट्राय-ऑन' दाबा.",
    switchConfirm: "भाषा मराठीत बदलली आहे.",
    erasedMsg: "सेशन पुसले गेले.",
    greeting: (persona) => `नमस्कार! मी ${persona === "lisa" ? "लिसा" : "जार्विस"} आहे.`,
  },
  "bn-IN": {
    name: "Bengali",
    tts: "bn",
    dateLocale: "bn-IN",
    brandTag: "VOX AI • স্মার্ট মিরর",
    privacyPill: "🔒 শুধুমাত্র মেমরিতে",
    wakePrompt: '🎤 "জার্ভিস" / "লিসা" / "ভক্স" বলুন',
    listeningPrompt: "🟢 শুনছি (বাংলা)",
    loadingText: "⏳ প্রসেস হচ্ছে...",
    tryonLoading: "✨ শাড়ি ড্রেপ হচ্ছে...",
    uploadBoxTitle: "👗 কাস্টম আপলোড",
    uploadLabel: "📤 আপলোড",
    catalogueTitle: "🧵 শপ ক্যাটালগ",
    selectedLabel: "নির্বাচিত শাড়ি",
    btnTryOn: "👗 ট্রাই-অন",
    btnScan: "🏷 স্ক্যান",
    btnStyle: "✨ স্টাইলিং",
    btnMute: "🔇 মিউট",
    btnErase: "🗑 মুছুন",
    btnFlip: "⇄ ফ্লিপ",
    btnRetryCam: "📷 আবার",
    btnCloseTryOn: "✕ বন্ধ",
    btnRetakeTryOn: "↻ আবার তুলুন",
    btnCompare: "⇄ আগে / পরে",
    btnSaveLook: "💾 সেভ",
    tryonBadge: "✨ ভার্চুয়াল ট্রাই-অন • মুখ সুরক্ষিত",
    newsTitle: "📰 প্রধান খবর",
    weatherDescFallback: "আবহাওয়া",
    inputPlaceholder: "বাংলায় জিজ্ঞাসা করুন...",
    btnSend: "জিজ্ঞাসা",
    btnClip: "🎙 ভয়েস ক্লিপ",
    btnClipStop: "⏹ থামান",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>👗 <b>"ট্রাই অন"</b></span>',
    consentTitle: "ক্যামেরা অনুমতি",
    consentText: "মুখ সুরক্ষিত রেখে ভার্চুয়াল ট্রাই-অনের জন্য আপনার ছবি তুলতে পারি?",
    consentSub: "ছবি শুধুমাত্র মেমরিতে থাকবে এবং সেশন শেষেই মুছে ফেলা হবে।",
    consentAllow: "✓ অনুমতি দিন",
    consentDeny: "✕ বাতিল",
    saveConfirmMsg: "এই ভার্চুয়াল ট্রাই-অন ছবিটি সেভ করবেন?",
    poseDetected: "🟢 ক্রেতা প্রস্তুত",
    poseMissing: "👁 আয়নার সামনে দাঁড়ান",
    poseTooClose: "📏 একটু পিছিয়ে দাঁড়ান",
    poseReady: "🟢 ক্যামেরা প্রস্তুত",
    poseDenied: "📷 ক্যামেরা ব্লক",
    poseUnavailable: "📷 ক্যামেরা নেই",
    needUploadMsg: "দয়া করে ক্যাটালগ থেকে একটি শাড়ি নির্বাচন করুন।",
    uploadReadyMsg: "লাইভ AR প্রস্তুত! ছবির জন্য 'ট্রাই-অন' বোতামে ক্লিক করুন।",
    switchConfirm: "ভাষা বাংলায় পরিবর্তন করা হয়েছে।",
    erasedMsg: "সেশন মুছে ফেলা হয়েছে।",
    greeting: (persona) => `নমস্কার! আমি ${persona === "lisa" ? "লিসা" : "জার্ভিস"}।`,
  },
};

const VOICE_STATES = {
  SLEEPING: "SLEEPING",
  WAKE_LISTEN: "WAKE_LISTEN",
  ACTIVE_TURN: "ACTIVE_TURN",
};
const VOICE_COOLDOWN_MS = 1500;
const SUPPORTED_LANG_CODES = ["kn-IN", "te-IN", "hi-IN", "ta-IN", "ml-IN", "mr-IN", "bn-IN", "en-IN"];

let activeLang = "kn-IN";
let currentPersona = "jarvis";

// Catalogue state
let catalogueItems = [];
let selectedItemId = null;
let activeFilter = "all";
let activeCatalogueCutoutCanvas = null;

// Custom upload state
let uploadedGarmentBase64 = null;
let uploadedGarmentName = "";
let uploadedGarmentCutoutCanvas = null;
let arEnabled = true;

// Consent & Before/After RAM-only comparison state
let hasCameraConsent = false;
let pendingConsentAction = null;
let lastBeforeFrameBase64 = null;
let compareMode = false;

// Voice & speech stability state
let voiceState = VOICE_STATES.WAKE_LISTEN;
let recognition = null;
let recognitionRunning = false;
let isProcessing = false;
let isSpeaking = false;
let ignoreInput = false;
let speechCooldownUntil = 0;
let speakCount = 0;
let currentTTSAudio = null;
let restartTimer = null;
let sleepRearmTimer = null;
let silenceDebounceTimer = null;
let activeChatAbortController = null;
let activeAsrAbortController = null;
let lastProcessedText = "";
let lastProcessedTime = 0;

let mediaRecorder = null;
let audioChunks = [];
let isRecordingClip = false;

let poseLandmarker = null;
let imageSegmenter = null;
let latestBodyLandmarks = null;
let latestClothesMaskCanvas = null;
let latestSegMaskCanvas = null;
let latestHairFaceMaskCanvas = null;
let shopperDetected = false;
let cameraReady = false;
let mirrorFlipped = true;
let booted = false;

let currentHeadlinesText = "";
let currentWeatherText = "";

function ui(key) {
  const dict = UI_STRINGS[activeLang] || UI_STRINGS["en-IN"];
  return dict[key] !== undefined ? dict[key] : UI_STRINGS["en-IN"][key];
}

function normalizeTranscript(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatWakeStatusLabel() {
  const base =
    voiceState === VOICE_STATES.ACTIVE_TURN
      ? ui("listeningPrompt")
      : voiceState === VOICE_STATES.SLEEPING
        ? "💤 SLEEPING • Re-arming..."
        : ui("wakePrompt");
  return `${base} [${voiceState} · ${activeLang}]`;
}

function updateVoiceStatusUI() {
  const ws = document.getElementById("wake-status");
  if (ws) ws.innerText = formatWakeStatusLabel();
  const pulse = document.getElementById("pulseRing");
  if (pulse) pulse.style.display = voiceState === VOICE_STATES.ACTIVE_TURN ? "block" : "none";
}

function transitionVoiceState(nextState, reason = "") {
  if (!VOICE_STATES[nextState]) return;
  const prev = voiceState;
  voiceState = nextState;
  console.info(
    `[VOX Voice] State: ${prev} -> ${nextState}`,
    `| reason=${reason || "none"}`,
    `| activeLang=${activeLang}`,
    `| persona=${currentPersona}`
  );
  updateVoiceStatusUI();
}

function resetTurnTranscriptBuffers(clearUI = true) {
  if (silenceDebounceTimer) {
    clearTimeout(silenceDebounceTimer);
    silenceDebounceTimer = null;
  }
  lastProcessedText = "";
  lastProcessedTime = 0;
  if (clearUI) {
    const tr = document.getElementById("transcript");
    if (tr) tr.innerText = "";
  }
}

function abortPendingVoiceRequests(reason = "barge_in") {
  if (activeChatAbortController) {
    try {
      activeChatAbortController.abort();
    } catch (_) {}
    activeChatAbortController = null;
    console.info("[VOX Barge-In] Aborted pending chat request:", reason);
  }
  if (activeAsrAbortController) {
    try {
      activeAsrAbortController.abort();
    } catch (_) {}
    activeAsrAbortController = null;
    console.info("[VOX Barge-In] Aborted pending ASR request:", reason);
  }
  isProcessing = false;
  document.getElementById("loading")?.classList.add("hidden");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==================== CLOCK, WEATHER & COLLAPSIBLE HEADLINES ====================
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

async function fetchWeather() {
  try {
    const res = await fetch("/api/weather?city=Bangalore");
    const data = await res.json();
    const temp = data.temp_c || "--";
    const desc = (data.desc || ui("weatherDescFallback")).toUpperCase();
    const city = data.city || "BANGALORE";
    document.getElementById("weather").innerText = `🌤 ${temp}°C`;
    document.getElementById("weather-desc").innerText = desc;
    document.getElementById("weather-city").innerText = `${city}, IN`;
    currentWeatherText = `${temp}°C, ${data.desc || "Clear"} in ${city}`;
  } catch (_) {
    currentWeatherText = "26°C, Pleasant in Bangalore";
  }
}

window.fetchNews = async function () {
  const box = document.getElementById("news-items");
  try {
    const res = await fetch(`/api/news?lang=${encodeURIComponent(activeLang)}`);
    const data = await res.json();
    const list = data.headlines || [];
    box.innerText = list.join("\n") || "No headlines available.";
    currentHeadlinesText = list.join(". ");
  } catch (_) {
    box.innerText = "1. Smart Mirror news feed ready";
  }
};

window.toggleNewsCard = function () {
  const card = document.getElementById("news-card");
  if (card) card.classList.toggle("collapsed");
};

// ==================== CATALOGUE LOADING, FILTERS & SEAMLESS SELECTION ====================
async function loadCatalogue() {
  try {
    const res = await fetch("/api/catalogue");
    const data = await res.json();
    catalogueItems = data.items || [];
    if (catalogueItems.length > 0 && (!selectedItemId || !catalogueItems.some((i) => i.id === selectedItemId))) {
      selectedItemId = catalogueItems[0].id;
    }
    renderCatalogueStrip();
    updateActiveSareeCard();
    loadActiveCatalogueCutout();
  } catch (err) {
    console.error("Catalogue fetch error:", err);
  }
}

window.setCatalogueFilter = function (filterKey) {
  activeFilter = filterKey || "all";
  document.querySelectorAll(".filter-chip").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === activeFilter);
  });
  renderCatalogueStrip();
};

function getFilteredCatalogue() {
  if (!activeFilter || activeFilter === "all") return catalogueItems;
  const f = activeFilter.toLowerCase();
  return catalogueItems.filter((it) => {
    const hay = [it.category, it.weave_type, it.fabric, it.occasion, it.name].join(" ").toLowerCase();
    return hay.includes(f);
  });
}

function renderCatalogueStrip() {
  const container = document.getElementById("catalogue-strip");
  if (!container) return;
  const list = getFilteredCatalogue();
  if (!list.length) {
    container.innerHTML = `<div style="color:#9aa5b5;font-size:12px;">No items match this filter.</div>`;
    return;
  }
  container.innerHTML = "";
  list.forEach((item) => {
    const isCustomMode = Boolean(uploadedGarmentBase64);
    const isSel = !isCustomMode && item.id === selectedItemId;
    const btn = document.createElement("button");
    btn.className = "cat-chip" + (isSel ? " selected" : "");
    btn.onclick = () => selectCatalogueItem(item.id, true);

    const displayName = activeLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
    const thumbHtml = item.image_url
      ? `<div class="cat-thumb-wrap"><img class="cat-thumb" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(displayName)}" loading="lazy" /></div>`
      : "";

    btn.innerHTML = `
      ${thumbHtml}
      <div class="cat-name">
        <span class="swatch-dot" style="background:${escapeHtml(item.primary_hex || "#9B1B30")}"></span>
        <span>${escapeHtml(displayName)}</span>
      </div>
      <div class="cat-price">₹${Number(item.price_inr || 0).toLocaleString("en-IN")}</div>
      <div class="cat-weave">${escapeHtml(item.weave_type || item.category || "")}</div>
    `;
    container.appendChild(btn);
  });
}

window.selectCatalogueItem = function (itemId, allowReDrape = false) {
  const found = catalogueItems.find((i) => i.id === itemId);
  if (!found) return;
  // Selecting a shop saree switches out of custom-upload override cleanly
  if (uploadedGarmentBase64) {
    clearUploadedGarment(true);
  }
  selectedItemId = found.id;
  renderCatalogueStrip();
  updateActiveSareeCard();
  loadActiveCatalogueCutout();

  // Seamless saree switch while try-on preview is open (without restarting app!)
  const stage = document.getElementById("tryon-stage");
  if (allowReDrape && stage && !stage.classList.contains("hidden") && hasCameraConsent) {
    const frame = lastBeforeFrameBase64 || captureInMemoryFrameBase64();
    sendToVoxBackend(`Try on ${found.name}`, {
      intentHint: "VIRTUAL_TRYON",
      imageBase64: frame,
      catalogueId: found.id,
      beforeFrame: frame,
    });
  }
};

function updateActiveSareeCard() {
  const nameEl = document.getElementById("active-saree-name");
  const subEl = document.getElementById("active-saree-sub");
  const metaEl = document.getElementById("active-saree-meta");
  const thumbEl = document.getElementById("active-saree-thumb");

  if (uploadedGarmentBase64) {
    nameEl.innerText = uploadedGarmentName || "Uploaded Garment";
    subEl.innerText = document.getElementById("garment-category-select").value || "Saree";
    metaEl.innerText = "Custom Upload • Ready for Try-On";
    thumbEl.src = uploadedGarmentBase64;
    thumbEl.classList.remove("hidden");
    return;
  }

  const item = catalogueItems.find((i) => i.id === selectedItemId);
  if (!item) {
    nameEl.innerText = "No items in catalogue";
    subEl.innerText = "Add items via /portal";
    metaEl.innerText = "";
    thumbEl.classList.add("hidden");
    return;
  }

  const displayName = activeLang === "kn-IN" && item.name_kn ? item.name_kn : item.name;
  const stockTag = Number(item.in_stock) === 0 ? "Out of stock" : "In stock";
  nameEl.innerText = displayName;
  subEl.innerText = `₹${Number(item.price_inr || 0).toLocaleString("en-IN")} • ${item.weave_type}`;
  metaEl.innerText = `${item.fabric || item.weave_type} · ${item.cluster_origin} · ${stockTag}`;
  if (item.image_url) {
    thumbEl.src = item.image_url;
    thumbEl.classList.remove("hidden");
  } else {
    thumbEl.classList.add("hidden");
  }
}

function loadActiveCatalogueCutout() {
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  if (!item || !item.image_url) {
    activeCatalogueCutoutCanvas = null;
    return;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      activeCatalogueCutoutCanvas = extractCleanGarmentCutoutCanvas(img);
    } catch (_) {
      activeCatalogueCutoutCanvas = null;
    }
  };
  img.onerror = () => {
    activeCatalogueCutoutCanvas = null;
  };
  img.src = item.image_url;
}

function trySelectCatalogueByVoice(text) {
  if (!text || !catalogueItems.length) return null;
  const q = text.toLowerCase();
  const aliases = {
    mysore: ["mysore", "mysuru", "crimson", "red", "ಮೈಸೂರು", "ಕೆಂಪು", "मैसूर", "लाल"],
    ilkal: ["ilkal", "kasuti", "emerald", "green", "ಇಳಕಲ್", "ಹಸಿರು", "इल्कल", "हरा"],
    molakalmuru: ["molakalmuru", "temple", "blue", "peacock", "ಮೊಳಕಾಲ್ಮೂರು", "ನೀಲಿ", "नीला"],
    udupi: ["udupi", "cotton", "yellow", "mustard", "ಉಡುಪಿ", "ಹಳದಿ", "ಹತ್ತಿ", "पीला"],
    doddaballapura: ["doddaballapura", "brocade", "magenta", "pink", "ದೊಡ್ಡಬಳ್ಳಾಪುರ", "ಗುಲಾಬಿ"],
    guledgudda: ["guledgudda", "khana", "jacket", "kurta", "rust", "terracotta", "ಗುಳೇದಗುಡ್ಡ", "ಖಣ"],
  };

  let bestItem = null;
  let bestScore = 0;
  for (const it of catalogueItems) {
    const hay = [it.id, it.name, it.name_kn, it.weave_type, it.color, it.fabric, it.cluster_origin]
      .join(" ")
      .toLowerCase();
    let score = 0;
    for (const tok of q.split(/[\s,?.!]+/)) {
      if (tok.length >= 3 && hay.includes(tok)) score += 1;
    }
    for (const [k, words] of Object.entries(aliases)) {
      if (hay.includes(k) && words.some((w) => q.includes(w))) score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      bestItem = it;
    }
  }
  if (bestItem && bestScore >= 2) {
    selectCatalogueItem(bestItem.id, false);
    return bestItem;
  }
  return null;
}

// ==================== CAMERA + LIVE MEDIAPIPE POSE & SEGMENTATION ====================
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
    const tag = lastErr && lastErr.name ? ` (${lastErr.name})` : "";
    poseEl.innerText = ui("poseDenied") + tag;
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

  setupMediaPipeAR(video);
}

window.retryCamera = function () {
  initCameraAndPose();
};

window.flipMirror = function () {
  mirrorFlipped = !mirrorFlipped;
  document.getElementById("video").classList.toggle("mirrored", mirrorFlipped);
};

window.toggleLiveAR = function () {
  arEnabled = !arEnabled;
  document.getElementById("btn-ar-toggle").innerText = arEnabled ? "🪄 AR Fit: ON" : "🪄 AR Fit: OFF";
  if (!arEnabled) {
    const ar = document.getElementById("arCanvas");
    if (ar) ar.getContext("2d").clearRect(0, 0, ar.width, ar.height);
  }
};

function updatePoseBadge(found, shoulderW) {
  const poseEl = document.getElementById("pose-status");
  if (!poseEl || !cameraReady) return;
  if (!found) {
    poseEl.innerText = ui("poseMissing");
    poseEl.classList.remove("detected");
    return;
  }
  poseEl.classList.add("detected");
  poseEl.innerText = shoulderW > 0.62 ? ui("poseTooClose") : ui("poseDetected");
}

async function setupMediaPipeAR(video) {
  try {
    const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
    const filesetResolver = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    const [poseInst, segInst] = await Promise.all([
      vision.PoseLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      }),
      vision.ImageSegmenter.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite",
        },
        runningMode: "VIDEO",
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      }).catch(() => null),
    ]);

    poseLandmarker = poseInst;
    imageSegmenter = segInst;

    let lastDetectTs = 0;
    const renderLoop = (ts) => {
      if (video.readyState >= 2 && ts - lastDetectTs > 85) {
        lastDetectTs = ts;
        try {
          if (poseLandmarker) {
            const pRes = poseLandmarker.detectForVideo(video, ts);
            if (pRes && pRes.landmarks && pRes.landmarks[0]) {
              const lm = pRes.landmarks[0];
              const fx = (x) => (mirrorFlipped ? 1 - x : x);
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
                const lx = fx(ls.x);
                const rx = fx(rs.x);
                const leftX = Math.min(lx, rx);
                const rightX = Math.max(lx, rx);
                const leftY = lx <= rx ? ls.y : rs.y;
                const rightY = lx <= rx ? rs.y : ls.y;
                const shoulderW = Math.max(0.14, rightX - leftX);
                const faceW = Math.min(0.40, shoulderW * 0.56);
                const faceH = faceW * 1.15;
                const shoulderY = (ls.y + rs.y) / 2;
                const waistY = lh && rh ? (lh.y + rh.y) / 2 : shoulderY + shoulderW * 1.18;
                const hipLx = lh && rh ? Math.min(fx(lh.x), fx(rh.x)) : leftX;
                const hipRx = lh && rh ? Math.max(fx(lh.x), fx(rh.x)) : rightX;
                const hasAnkles = la && ra && (la.visibility || 0) > 0.45 && (ra.visibility || 0) > 0.45;

                latestBodyLandmarks = {
                  face_box: {
                    x: Math.max(0, fx(nose.x) - faceW / 2),
                    y: Math.max(0, nose.y - faceH * 0.55),
                    w: faceW,
                    h: faceH,
                  },
                  shoulders: { left_x: leftX, right_x: rightX, y: shoulderY, left_y: leftY, right_y: rightY },
                  waist_y: waistY,
                  hips: { left_x: hipLx, right_x: hipRx },
                  ankles: hasAnkles ? { y: (la.y + ra.y) / 2 } : null,
                  left_elbow: le ? { x: fx(le.x), y: le.y } : null,
                  right_elbow: re ? { x: fx(re.x), y: re.y } : null,
                  left_wrist: lw ? { x: fx(lw.x), y: lw.y } : null,
                  right_wrist: rw ? { x: fx(rw.x), y: rw.y } : null,
                };
                shopperDetected = true;
                updatePoseBadge(true, shoulderW);
              }
            } else {
              shopperDetected = false;
              latestBodyLandmarks = null;
              updatePoseBadge(false, 0);
            }
          }

          if (imageSegmenter && (arEnabled || uploadedGarmentCutoutCanvas || activeCatalogueCutoutCanvas)) {
            const seg = imageSegmenter.segmentForVideo(video, ts);
            if (seg && seg.categoryMask) {
              updateSegMaskCanvases(seg.categoryMask);
              seg.categoryMask.close();
            }
          }

          drawLiveARGarmentOverlay(video);
        } catch (_) {}
      }
      requestAnimationFrame(renderLoop);
    };
    requestAnimationFrame(renderLoop);
  } catch (err) {
    console.warn("MediaPipe AR fallback:", err);
  }
}

function updateSegMaskCanvases(categoryMask) {
  const mw = categoryMask.width;
  const mh = categoryMask.height;
  const data = categoryMask.getAsUint8Array();

  if (!latestClothesMaskCanvas) latestClothesMaskCanvas = document.createElement("canvas");
  if (!latestSegMaskCanvas) latestSegMaskCanvas = document.createElement("canvas");
  if (!latestHairFaceMaskCanvas) latestHairFaceMaskCanvas = document.createElement("canvas");

  latestClothesMaskCanvas.width = latestSegMaskCanvas.width = latestHairFaceMaskCanvas.width = mw;
  latestClothesMaskCanvas.height = latestSegMaskCanvas.height = latestHairFaceMaskCanvas.height = mh;

  const cCtx = latestClothesMaskCanvas.getContext("2d");
  const sCtx = latestSegMaskCanvas.getContext("2d");
  const hfCtx = latestHairFaceMaskCanvas.getContext("2d");

  const cImg = cCtx.createImageData(mw, mh);
  const sImg = sCtx.createImageData(mw, mh);
  const hfImg = hfCtx.createImageData(mw, mh);

  const cd = cImg.data;
  const sd = sImg.data;
  const hd = hfImg.data;

  // Classes: 0=bg, 1=hair, 2=body-skin, 3=face-skin, 4=clothes, 5=accessories
  for (let i = 0; i < data.length; i++) {
    const cls = data[i];
    const p = i * 4;
    // Raw class ID mask for backend VTON silhouette + arm + hair preservation
    sd[p] = sd[p + 1] = sd[p + 2] = cls;
    sd[p + 3] = 255;

    if (cls === 4) {
      cd[p] = cd[p + 1] = cd[p + 2] = 255;
      cd[p + 3] = 240;
    }
    if (cls === 1 || cls === 3 || cls === 5) {
      hd[p] = hd[p + 1] = hd[p + 2] = 255;
      hd[p + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  sCtx.putImageData(sImg, 0, 0);
  hfCtx.putImageData(hfImg, 0, 0);
}

function drawLiveARGarmentOverlay(video) {
  const ar = document.getElementById("arCanvas");
  if (!ar) return;
  const vw = video.videoWidth || window.innerWidth;
  const vh = video.videoHeight || window.innerHeight;
  if (ar.width !== vw || ar.height !== vh) {
    ar.width = vw;
    ar.height = vh;
  }
  const ctx = ar.getContext("2d");
  ctx.clearRect(0, 0, vw, vh);

  const activeCutout = uploadedGarmentCutoutCanvas || activeCatalogueCutoutCanvas;
  if (!arEnabled || !activeCutout || !latestBodyLandmarks) return;

  const sh = latestBodyLandmarks.shoulders;
  const leftX = sh.left_x * vw;
  const rightX = sh.right_x * vw;
  const shoulderW = Math.max(vw * 0.18, rightX - leftX);
  const startY = Math.max(0, sh.y * vh - vh * 0.025);
  const waistY = (latestBodyLandmarks.waist_y || sh.y + 0.35) * vh;
  const torsoH = Math.max(vh * 0.16, waistY - startY);

  // Full anatomical drape height (extends cleanly below bottom frame for half-body camera shots)
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  const cat = uploadedGarmentBase64
    ? document.getElementById("garment-category-select").value
    : item?.category || "Saree";
  const isSaree = cat.toLowerCase().includes("saree") || cat.toLowerCase().includes("dress");
  const targetH = isSaree ? torsoH * 2.75 : torsoH * 1.58;
  const targetW = shoulderW * (isSaree ? 1.52 : 1.38);
  const centerX = (leftX + rightX) / 2;
  const startX = centerX - targetW / 2;

  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.drawImage(activeCutout, startX, startY, targetW, targetH);

  // Keep hair, face, and glasses strictly ABOVE the live AR saree overlay
  if (latestHairFaceMaskCanvas) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.save();
    if (mirrorFlipped) {
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
    }
    ctx.filter = "blur(2px)";
    ctx.drawImage(latestHairFaceMaskCanvas, 0, 0, vw, vh);
    ctx.restore();
  }
  ctx.restore();
}

// ==================== CLEAN GARMENT CUTOUT ON UPLOAD / CATALOGUE ====================
function extractCleanGarmentCutoutCanvas(img) {
  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const visited = new Uint8Array(w * h);
  const queue = [];

  for (let x = 0; x < w; x += 2) {
    queue.push(x);
    visited[x] = 1;
    const b = (h - 1) * w + x;
    queue.push(b);
    visited[b] = 1;
  }
  for (let y = 0; y < h; y += 2) {
    const l = y * w;
    const r = y * w + (w - 1);
    if (!visited[l]) {
      visited[l] = 1;
      queue.push(l);
    }
    if (!visited[r]) {
      visited[r] = 1;
      queue.push(r);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const p = idx * 4;
    const r0 = d[p],
      g0 = d[p + 1],
      b0 = d[p + 2];
    const maxC = Math.max(r0, g0, b0),
      minC = Math.min(r0, g0, b0);
    if (d[p + 3] < 40 || (maxC - minC < 44 && maxC > 135)) {
      d[p + 3] = 0;
      const x = idx % w;
      const y = (idx - x) / w;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x + 1 < w ? idx + 1 : -1,
        y > 0 ? idx - w : -1,
        y + 1 < h ? idx + w : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !visited[n]) {
          const np = n * 4;
          const dist = Math.abs(d[np] - r0) + Math.abs(d[np + 1] - g0) + Math.abs(d[np + 2] - b0);
          if (dist < 38) {
            visited[n] = 1;
            queue.push(n);
          }
        }
      }
    }
  }

  // Also strip cream/white mannequin neck in top 22% center
  const topLim = Math.round(h * 0.22);
  const leftLim = Math.round(w * 0.30);
  const rightLim = Math.round(w * 0.70);
  for (let y = 0; y < topLim; y++) {
    for (let x = leftLim; x < rightLim; x++) {
      const p = (y * w + x) * 4;
      const maxC = Math.max(d[p], d[p + 1], d[p + 2]);
      const minC = Math.min(d[p], d[p + 1], d[p + 2]);
      if (maxC - minC < 46 && maxC > 148) d[p + 3] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Tightly crop transparent margins so AR overlay starts right at garment shoulder!
  let minX = w,
    minY = h,
    maxX = 0,
    maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 30) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX > minX + 10 && maxY > minY + 10) {
    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;
    const trimmed = document.createElement("canvas");
    trimmed.width = cw;
    trimmed.height = ch;
    trimmed.getContext("2d").drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
    return trimmed;
  }
  return c;
}

window.handleGarmentUpload = function (event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  uploadedGarmentName = file.name.replace(/\.[^/.]+$/, "");
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      stopAllTTS();
      uploadedGarmentCutoutCanvas = extractCleanGarmentCutoutCanvas(img);
      const normCanvas = document.createElement("canvas");
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      normCanvas.width = Math.max(1, Math.round(img.width * scale));
      normCanvas.height = Math.max(1, Math.round(img.height * scale));
      normCanvas.getContext("2d").drawImage(img, 0, 0, normCanvas.width, normCanvas.height);
      uploadedGarmentBase64 = normCanvas.toDataURL("image/jpeg", 0.92);

      const thumb = document.getElementById("uploaded-garment-thumb");
      const nameEl = document.getElementById("uploaded-file-name");
      thumb.src = uploadedGarmentCutoutCanvas.toDataURL("image/png");
      thumb.classList.remove("hidden");
      nameEl.innerText = uploadedGarmentName;
      nameEl.classList.remove("hidden");
      document.getElementById("clear-upload-btn").classList.remove("hidden");

      renderCatalogueStrip();
      updateActiveSareeCard();
      setAIResponse(ui("uploadReadyMsg"));
      speakOnce(ui("uploadReadyMsg"));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

window.clearUploadedGarment = function (silent = false) {
  uploadedGarmentBase64 = null;
  uploadedGarmentName = "";
  uploadedGarmentCutoutCanvas = null;
  const input = document.getElementById("garment-upload-input");
  if (input) input.value = "";
  document.getElementById("uploaded-garment-thumb").classList.add("hidden");
  document.getElementById("uploaded-file-name").classList.add("hidden");
  document.getElementById("clear-upload-btn").classList.add("hidden");
  if (!silent) {
    renderCatalogueStrip();
    updateActiveSareeCard();
  }
};

// ==================== BEFORE/AFTER COMPARISON & CONSENTED SAVE ====================
window.toggleCompareMode = function () {
  if (!lastBeforeFrameBase64) return;
  compareMode = !compareMode;
  applyCompareUI();
};

function applyCompareUI() {
  const beforeImg = document.getElementById("tryon-before-img");
  const divider = document.getElementById("compare-divider");
  const sliderWrap = document.getElementById("compare-slider-wrap");
  const toggleBtn = document.getElementById("compare-toggle-btn");

  if (compareMode && lastBeforeFrameBase64) {
    beforeImg.src = lastBeforeFrameBase64;
    beforeImg.classList.remove("hidden");
    divider.classList.remove("hidden");
    sliderWrap.classList.remove("hidden");
    toggleBtn.classList.add("active");
    const slider = document.getElementById("compare-slider");
    updateCompareSplit(slider ? slider.value : 50);
  } else {
    beforeImg.classList.add("hidden");
    divider.classList.add("hidden");
    sliderWrap.classList.add("hidden");
    toggleBtn.classList.remove("active");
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
  if (!img || !img.src || !img.src.startsWith("data:image/")) return;
  if (!confirm(ui("saveConfirmMsg"))) return;
  const a = document.createElement("a");
  a.href = img.src;
  const item = catalogueItems.find((i) => i.id === selectedItemId);
  const slug = (uploadedGarmentName || item?.id || "saree").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  a.download = `voxai-tryon-${slug}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// ==================== PERSONA (JARVIS & LISA) & SENTIMENT ====================
window.setPersona = function (persona, announce = true) {
  currentPersona = persona === "lisa" ? "lisa" : "jarvis";
  document.getElementById("persona-jarvis-btn").classList.toggle("active", currentPersona === "jarvis");
  document.getElementById("persona-lisa-btn").classList.toggle("active", currentPersona === "lisa");
  updateAIHeader();

  if (announce) {
    const msg = ui("greeting")(currentPersona);
    setAIResponse(msg);
    speakOnce(msg);
  }
};

function updateAIHeader() {
  const icon = currentPersona === "lisa" ? "👩 LISA" : "🤵 JARVIS";
  document.getElementById("ai-status").innerText = `${icon} • VOX AI`;
}

function updateSentimentBadge(sentiment) {
  const el = document.getElementById("sentiment-pill");
  if (!el || !sentiment) return;
  el.innerText = sentiment.badge || "😐 Neutral";
}

// ==================== FULL 8-LANGUAGE UI LOCALIZATION ====================
function applyLanguageUI() {
  document.documentElement.lang = ui("tts");
  document.getElementById("brand-tag").innerText = ui("brandTag");
  document.getElementById("privacy-pill").innerText = ui("privacyPill");
  updateVoiceStatusUI();
  document.getElementById("loading").innerText = ui("loadingText");
  document.getElementById("tryon-loading-text").innerText = ui("tryonLoading");
  document.getElementById("upload-box-title").innerText = ui("uploadBoxTitle");
  document.getElementById("upload-garment-label").innerText = ui("uploadLabel");
  document.getElementById("catalogue-title").innerText = ui("catalogueTitle");
  document.getElementById("selected-label").innerText = ui("selectedLabel");
  document.getElementById("btn-tryon").innerText = ui("btnTryOn");
  document.getElementById("btn-scan").innerText = ui("btnScan");
  document.getElementById("btn-style").innerText = ui("btnStyle");
  document.getElementById("btn-mute").innerText = ui("btnMute");
  document.getElementById("btn-erase").innerText = ui("btnErase");
  document.getElementById("flip-cam-btn").innerText = ui("btnFlip");
  document.getElementById("retry-cam-btn").innerText = ui("btnRetryCam");
  document.getElementById("close-tryon-btn").innerText = ui("btnCloseTryOn");
  document.getElementById("retry-tryon-btn").innerText = ui("btnRetakeTryOn");
  document.getElementById("compare-toggle-btn").innerText = ui("btnCompare");
  document.getElementById("save-tryon-btn").innerText = ui("btnSaveLook");
  document.getElementById("tryon-badge").innerText = ui("tryonBadge");
  document.getElementById("news-title").innerText = ui("newsTitle");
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
    document.getElementById("pose-status").innerText = ui("poseDenied");
  } else {
    updatePoseBadge(shopperDetected, 0.3);
  }

  renderCatalogueStrip();
  updateActiveSareeCard();
  updateAIHeader();
  updateClock();
}

function setLanguage(langCode, speakConfirmation = true, source = "ui") {
  if (!SUPPORTED_LANG_CODES.includes(langCode) || !UI_STRINGS[langCode]) return;
  const prevLang = activeLang;
  stopAllTTS();
  activeLang = langCode;
  console.info(`[VOX Lang] activeLang: ${prevLang} -> ${activeLang} (source=${source})`);

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === activeLang);
  });

  applyLanguageUI();
  fetchNews();

  if (recognition) {
    safeStop();
    recognition.lang = activeLang;
    if (!isSpeaking && !isProcessing && voiceState !== VOICE_STATES.SLEEPING) {
      safeStart(200);
    }
  }

  if (speakConfirmation) {
    const msg = ui("switchConfirm");
    setAIResponse(msg);
    speakOnce(msg);
  }
}

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => setLanguage(btn.dataset.lang, true, "pill"));
});

// ==================== CONSENT & IN-MEMORY CAMERA CAPTURE ====================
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
    return canvas.toDataURL("image/jpeg", 0.9);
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
  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  return dataUrl;
}

function getMirroredMaskBase64(maskCanvas) {
  if (!maskCanvas) return null;
  const tmp = document.createElement("canvas");
  tmp.width = maskCanvas.width;
  tmp.height = maskCanvas.height;
  const ctx = tmp.getContext("2d");
  ctx.save();
  if (mirrorFlipped) {
    ctx.scale(-1, 1);
    ctx.drawImage(maskCanvas, -tmp.width, 0);
  } else {
    ctx.drawImage(maskCanvas, 0, 0);
  }
  ctx.restore();
  return tmp.toDataURL("image/png");
}

window.clearTryOnPreview = function () {
  document.getElementById("tryon-stage").classList.add("hidden");
  document.getElementById("tryon-result-img").src = "";
  document.getElementById("tryon-before-img").src = "";
  document.getElementById("tryon-meta").innerText = "";
  document.getElementById("arCanvas")?.classList.remove("hidden");
  lastBeforeFrameBase64 = null;
  compareMode = false;
  applyCompareUI();
};

window.endSessionAndErase = async function () {
  interruptAllVoiceActivity("erase_command");
  clearTryOnPreview();
  clearUploadedGarment();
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
  enterSleepMode("session_erased", false);
  speakOnce(ui("erasedMsg"));
};

// ==================== ORCHESTRATION CALLS ====================
async function sendToVoxBackend(queryText, options = {}) {
  abortPendingVoiceRequests("new_chat_turn");
  isProcessing = true;
  safeStop();
  const loadingEl = document.getElementById("loading");
  loadingEl.classList.remove("hidden");

  const isTryOn = options.intentHint === "VIRTUAL_TRYON";
  const tryonSpinner = document.getElementById("tryon-loading-overlay");
  if (isTryOn && tryonSpinner) tryonSpinner.classList.remove("hidden");

  const useCustom = Boolean(uploadedGarmentBase64);
  const activeId = options.catalogueId || (useCustom ? "CUSTOM-UPLOAD" : selectedItemId);
  const garmentCat = document.getElementById("garment-category-select").value || "Saree";

  const controller = new AbortController();
  activeChatAbortController = controller;

  try {
    const payload = {
      session_id: SESSION_ID,
      query: queryText,
      language: activeLang,
      strict_language: true,
      persona: currentPersona === "lisa" ? "Lisa" : "Jarvis",
      catalogue_id: activeId,
      intent_hint: options.intentHint || null,
      has_consent: hasCameraConsent,
      image_base64: options.imageBase64 || null,
      garment_image_base64: useCustom ? uploadedGarmentBase64 : null,
      garment_category: garmentCat,
      garment_name: useCustom ? uploadedGarmentName : "",
      body_landmarks: latestBodyLandmarks || null,
      clothes_mask_base64: isTryOn ? getMirroredMaskBase64(latestClothesMaskCanvas) : null,
      segmentation_mask_base64: isTryOn ? getMirroredMaskBase64(latestSegMaskCanvas) : null,
    };

    const res = await fetch("/api/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (activeChatAbortController === controller) activeChatAbortController = null;
    loadingEl.classList.add("hidden");
    if (tryonSpinner) tryonSpinner.classList.add("hidden");
    isProcessing = false;

    if (!res.ok) {
      const errMsg = data.error || `Chat endpoint /api/orchestrate failed (${res.status})`;
      console.error("[VOX Chat] /api/orchestrate HTTP error:", res.status, data);
      setAIResponse(`⚠ ${errMsg}`);
      safeStart(400);
      return;
    }

    if (data.sentiment) {
      updateSentimentBadge(data.sentiment);
    }

    if (data.needs_consent) {
      ensureConsent(() => {
        const frame = captureInMemoryFrameBase64();
        sendToVoxBackend(queryText, { intentHint: data.intent, imageBase64: frame, beforeFrame: frame });
      });
      return;
    }

    // Only change activeLang when backend detected an explicit language switch command
    if (data.switched_language && SUPPORTED_LANG_CODES.includes(data.switched_language) && data.switched_language !== activeLang) {
      setLanguage(data.switched_language, false, "backend_switch");
    }

    // Sync catalogue card highlight if backend matched a scanned/spoken saree
    if (data.catalogue_item && data.catalogue_item.id && data.catalogue_item.id !== "CUSTOM-UPLOAD") {
      if (data.catalogue_item.id !== selectedItemId) {
        selectedItemId = data.catalogue_item.id;
        renderCatalogueStrip();
        updateActiveSareeCard();
        loadActiveCatalogueCutout();
      }
    }

    if (data.preview_image_base64) {
      showMirrorTryOnResult(
        data.preview_image_base64,
        options.beforeFrame || options.imageBase64,
        useCustom ? uploadedGarmentName || garmentCat : data.catalogue_item?.name || "Handloom Saree",
        data.catalogue_item?.price_inr,
        data.vton_provider || "vton",
        data.latency_ms || 0
      );
    } else if (isTryOn && data.vton_error) {
      updateAIHeader();
      setAIResponse(data.vton_error);
      speakOnce(data.vton_error);
      return;
    }

    updateAIHeader();
    setAIResponse(data.reply || "Done.");
    speakOnce(data.reply || "");
  } catch (err) {
    if (activeChatAbortController === controller) activeChatAbortController = null;
    loadingEl.classList.add("hidden");
    if (tryonSpinner) tryonSpinner.classList.add("hidden");
    isProcessing = false;
    if (err && err.name === "AbortError") {
      console.info("[VOX Chat] /api/orchestrate request aborted cleanly.");
      return;
    }
    console.error("[VOX Chat] /api/orchestrate request failed:", err);
    setAIResponse(`⚠ Unable to reach VOX AI backend (${err?.message || "network error"}).`);
    safeStart(400);
  }
}

function showMirrorTryOnResult(resultB64, beforeFrame, itemLabel, priceInr, provider, latencyMs) {
  if (!resultB64 || !String(resultB64).startsWith("data:image/")) {
    throw new Error("Generated try-on response did not contain a valid image.");
  }
  if (beforeFrame) {
    lastBeforeFrameBase64 = beforeFrame;
  }
  const stage = document.getElementById("tryon-stage");
  const resultImg = document.getElementById("tryon-result-img");
  resultImg.onerror = () => {
    console.error("[VOX Try-On] Failed to decode generated image into <img>.");
    stage.classList.add("hidden");
    document.getElementById("arCanvas")?.classList.remove("hidden");
    setAIResponse("⚠ Generated try-on image could not be decoded. Please retry.");
  };
  resultImg.src = resultB64;
  const priceNote = priceInr ? ` • ₹${Number(priceInr).toLocaleString("en-IN")}` : "";
  document.getElementById("tryon-meta").innerText =
    `${itemLabel}${priceNote} (${provider || "vton"}, ${Math.round(latencyMs || 0)} ms • Face protected & RAM erased)`;
  compareMode = false;
  applyCompareUI();
  document.getElementById("arCanvas")?.classList.add("hidden");
  stage.classList.remove("hidden");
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
  const res = await fetch(`${hfBase}/upload`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`HF upload failed (${res.status})`);
  const arr = await res.json();
  return arr[0];
}

function awaitGradioSSE(sseUrl, fileBase) {
  return new Promise((resolve, reject) => {
    const es = new EventSource(sseUrl);
    const timeout = setTimeout(() => {
      es.close();
      reject(new Error("AI virtual try-on timed out. Please try again."));
    }, 90000);

    es.addEventListener("complete", (ev) => {
      clearTimeout(timeout);
      es.close();
      try {
        const payload = JSON.parse(ev.data);
        const first = Array.isArray(payload) ? payload[0] : null;
        const imgUrl = first?.url || (first?.path && fileBase ? `${fileBase}${first.path}` : null);
        if (imgUrl) resolve(imgUrl);
        else reject(new Error("Virtual try-on completed without an output image."));
      } catch (_) {
        reject(new Error("Could not parse virtual try-on response."));
      }
    });

    es.addEventListener("error", (ev) => {
      clearTimeout(timeout);
      es.close();
      const rawDetail = ev && ev.data ? String(ev.data) : "";
      console.error("[VOX Try-On] HF SSE error event:", rawDetail || ev);
      reject(
        new Error(
          rawDetail
            ? `AI virtual try-on model error: ${rawDetail}`
            : "AI virtual try-on model returned an error or GPU queue limit. Please retry."
        )
      );
    });
  });
}

async function runBrowserHFDiffusion(job) {
  const hfBase = job.hf_base;
  const loadText = document.getElementById("tryon-loading-text");
  if (loadText) loadText.innerText = "✨ Uploading & running AI try-on model (15–35s)...";

  const [pPath, gPath, lPath, cPath] = await Promise.all([
    uploadToHF(hfBase, b64ToBlob(job.person_b64, "image/jpeg"), "person.jpg"),
    uploadToHF(hfBase, b64ToBlob(job.garment_b64, "image/jpeg"), "garment.jpg"),
    uploadToHF(hfBase, b64ToBlob(job.layer_b64, "image/png"), "mask.png"),
    uploadToHF(hfBase, b64ToBlob(job.composite_b64, "image/jpeg"), "comp.jpg"),
  ]);

  const callRes = await fetch(`${hfBase}/call/tryon`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  if (!callRes.ok) {
    const errBody = await callRes.text().catch(() => "");
    console.error("[VOX Try-On] HF /call/tryon failed:", callRes.status, errBody);
    throw new Error(`HF queue submission failed (${callRes.status})${errBody ? ": " + errBody.slice(0, 120) : ""}`);
  }
  const callData = await callRes.json();
  if (!callData.event_id) throw new Error("HF Space did not return an event_id.");
  return awaitGradioSSE(`${hfBase}/call/tryon/${callData.event_id}`, `${hfBase}/file=`);
}

async function runMirrorVirtualTryOn(activeItem) {
  const video = document.getElementById("video");
  if (!cameraReady || !video || video.readyState < 2 || !video.videoWidth) {
    await initCameraAndPose();
    await new Promise((r) => setTimeout(r, 450));
  }
  if (!video || video.readyState < 2 || !video.videoWidth) {
    const camMsg = "⚠ Webcam is not active yet. Please allow camera access and click Retry, then try again.";
    console.error("[VOX Try-On] Aborted: webcam video stream unavailable.");
    setAIResponse(camMsg);
    speakOnce(camMsg);
    return;
  }

  const frame = captureInMemoryFrameBase64();
  const useCustom = Boolean(uploadedGarmentBase64);
  const garmentCat = document.getElementById("garment-category-select").value || "Saree";
  const tryBtn = document.getElementById("btn-tryon");
  const loadingEl = document.getElementById("loading");
  const tryonSpinner = document.getElementById("tryon-loading-overlay");
  const loadText = document.getElementById("tryon-loading-text");
  const stage = document.getElementById("tryon-stage");

  isProcessing = true;
  safeStop();
  if (stage) stage.classList.add("hidden");
  if (tryBtn) tryBtn.disabled = true;
  if (loadingEl) loadingEl.classList.remove("hidden");
  if (loadText) loadText.innerText = ui("tryonLoading");
  if (tryonSpinner) tryonSpinner.classList.remove("hidden");
  const tStart = performance.now();

  console.info("[VOX Try-On] Starting diffusion try-on:", {
    useCustom,
    catalogueId: useCustom ? "CUSTOM-UPLOAD" : activeItem?.id,
    garmentCategory: garmentCat,
    language: activeLang,
    persona: currentPersona,
  });

  try {
    const res = await fetch("/api/tryon/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: SESSION_ID,
        language: activeLang,
        has_consent: true,
        image_base64: frame,
        catalogue_id: useCustom ? "CUSTOM-UPLOAD" : activeItem.id,
        garment_image_base64: useCustom ? uploadedGarmentBase64 : null,
        garment_category: garmentCat,
        garment_name: useCustom ? uploadedGarmentName : activeItem?.name || "",
        body_landmarks: latestBodyLandmarks || null,
        clothes_mask_base64: getMirroredMaskBase64(latestClothesMaskCanvas),
        segmentation_mask_base64: getMirroredMaskBase64(latestSegMaskCanvas),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("[VOX Try-On] /api/tryon/start error:", res.status, data);
      throw new Error(data.error || `Virtual try-on failed (${res.status})`);
    }

    let previewB64 = data.preview_image_base64;
    if (!previewB64 && data.status === "client_hf_submit") {
      const outUrl = await runBrowserHFDiffusion(data);
      if (loadText) loadText.innerText = "✨ Finalizing generated try-on image...";
      const fetchRes = await fetch("/api/tryon/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: outUrl }),
      });
      const fetched = await fetchRes.json().catch(() => ({}));
      if (!fetchRes.ok || !fetched.preview_image_base64) {
        console.error("[VOX Try-On] /api/tryon/fetch error:", fetchRes.status, fetched);
        throw new Error(fetched.error || `Failed to retrieve generated try-on image (${fetchRes.status}).`);
      }
      previewB64 = fetched.preview_image_base64;
    }

    if (!previewB64) {
      throw new Error("Virtual try-on did not return an image.");
    }

    const itemLabel = useCustom ? uploadedGarmentName || garmentCat : data.catalogue_item?.name || activeItem?.name || "Handloom Saree";
    showMirrorTryOnResult(
      previewB64,
      frame,
      itemLabel,
      data.catalogue_item?.price_inr,
      data.provider || "hf_idm_vton",
      performance.now() - tStart
    );
    const doneMsg = activeLang === "kn-IN" ? `✨ ${itemLabel} ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಸಿದ್ಧವಾಗಿದೆ!` : `✨ Virtual try-on ready for ${itemLabel}!`;
    updateAIHeader();
    setAIResponse(doneMsg);
    speakOnce(doneMsg);
  } catch (err) {
    const errMsg = err?.message || "Virtual try-on failed. Please retry.";
    console.error("[VOX Try-On] Generation failed:", err);
    if (stage) stage.classList.add("hidden");
    document.getElementById("arCanvas")?.classList.remove("hidden");
    const trEl = document.getElementById("transcript");
    if (trEl) trEl.innerText = `⚠ Try-On error: ${errMsg}`;
    updateAIHeader();
    setAIResponse(`⚠ Try-On could not generate an image: ${errMsg}`);
    speakOnce(`Try-on failed. ${errMsg}`);
  } finally {
    if (loadingEl) loadingEl.classList.add("hidden");
    if (tryonSpinner) tryonSpinner.classList.add("hidden");
    if (loadText) loadText.innerText = ui("tryonLoading");
    if (tryBtn) tryBtn.disabled = false;
    isProcessing = false;
    safeStart(400);
  }
}

window.triggerTryOnFlow = function (overrideCatalogueId = null) {
  const activeItem = catalogueItems.find((i) => i.id === (overrideCatalogueId || selectedItemId));
  if (!uploadedGarmentBase64 && !activeItem) {
    setAIResponse(ui("needUploadMsg"));
    speakOnce(ui("needUploadMsg"));
    return;
  }
  ensureConsent(() => runMirrorVirtualTryOn(activeItem));
};

window.triggerCatalogueScan = function () {
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    sendToVoxBackend("Scan this saree or garment and tell me its weave, fabric, origin, and price.", {
      intentHint: "CATALOGUE_SCAN",
      imageBase64: frame,
    });
  });
};

window.triggerStylingAdvice = function () {
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    sendToVoxBackend("Suggest matching sarees, blouse colors, and accessories for my look.", {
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
  resetTurnTranscriptBuffers(false);
  document.getElementById("transcript").innerText = `👂 ${text}`;
  processTranscript(text, { fromTextAsk: true });
};

// ==================== EXPLICIT VOICE STATE MACHINE & WAKE ENGINE ====================
function isInstantStopCommand(rawText) {
  const norm = normalizeTranscript(rawText);
  if (!norm) return false;
  return (
    /^(stop|stop talking|stop speaking|quiet|shut up|silence|mute|cancel|hush|be quiet)(\s+(jarvis|lisa|vox))?$/i.test(norm) ||
    /^(ನಿಲ್ಲಿಸು|ನಿಲ್ಲಿಸಿ|ಸಾಕು|ಬೇಡ|रुको|चुप|शांत|ఆపు|நிறுத்து|നിർത്തൂ|थांबा|থামো)/.test(rawText.trim())
  );
}

function isSleepCommand(rawText) {
  const norm = normalizeTranscript(rawText);
  if (!norm) return false;
  return (
    /^(sleep|go to sleep|bye|goodbye|good night|done|stop listening|standby)(\s+(jarvis|lisa|vox))?$/i.test(norm) ||
    /^(ಮುಗಿಸಿ|ನಿದ್ರೆ|ಬೈ|सो जाओ|बाय|अलविदा|వెళ్ళు|தூங்கு)/.test(rawText.trim())
  );
}

function isEraseCommand(rawText) {
  const norm = normalizeTranscript(rawText);
  if (!norm) return false;
  return /^(erase|clear|clear session|reset session|wipe)(\s+(all|session|everything))?$/i.test(norm) || /^(ಅಳಿಸಿ|मिटाएं)/.test(rawText.trim());
}

function interruptAllVoiceActivity(reason = "stop") {
  console.info(`[VOX Barge-In] Interrupting voice & pending requests: reason=${reason}`);
  speakCount++;
  stopAllTTS();
  abortPendingVoiceRequests(reason);
  resetTurnTranscriptBuffers(false);
  safeStop();
}

function enterSleepMode(reason = "sleep_command", announceSleep = true) {
  if (sleepRearmTimer) {
    clearTimeout(sleepRearmTimer);
    sleepRearmTimer = null;
  }
  interruptAllVoiceActivity(reason);
  transitionVoiceState(VOICE_STATES.SLEEPING, reason);
  speechCooldownUntil = Date.now() + VOICE_COOLDOWN_MS;
  if (announceSleep) {
    const tr = document.getElementById("transcript");
    if (tr) tr.innerText = `💤 Entering sleep mode (${activeLang})...`;
  }
  sleepRearmTimer = setTimeout(() => {
    sleepRearmTimer = null;
    if (voiceState === VOICE_STATES.SLEEPING) {
      transitionVoiceState(VOICE_STATES.WAKE_LISTEN, "post_sleep_cooldown");
      safeStart(0);
    }
  }, VOICE_COOLDOWN_MS);
}

function detectPersonaWakeWord(text) {
  const norm = normalizeTranscript(text);
  const raw = String(text || "");
  if (
    /\b(lisa|leesa|elisa|alisa|liza|leela|lesa|lissa|lysa)\b/i.test(norm) ||
    /ಲೀಸಾ|ಲಿಸಾ|ಲೀಜಾ|लीसा|लिसा|लीज़ा|లీసా|లిసా|லீசா|லிசா|ലിസ|ലീസ|লিসা/.test(raw)
  ) {
    return "lisa";
  }
  if (
    /\b(jarvis|javis|jarvish|javish|jarwis|jervis|charvis|chavis|travis|davis|service|garvis)\b/i.test(norm) ||
    /ಜಾರ್ವಿಸ್|ಜಾರ್ವಿಶ್|ಜಾವಿಸ್|ಜಾರ್ವಿ|जार्विस|जार्विश|जाविस|జర్విస్|జార్విస్|జావిస్|ஜார்விஸ்|சார்விஸ்|ജാർവിസ്|জার্ভিস/.test(raw)
  ) {
    return "jarvis";
  }
  if (
    /\b(vox|fox|box|walks|works|vocks|woks|rocks|voice)\b/i.test(norm) ||
    /ವೋಕ್ಸ್|ವಾಕ್ಸ್|ಬಾಕ್ಸ್|ಫಾಕ್ಸ್|वॉक्स|बॉक्स|వోక్స్|బాక్స్|வோக்ஸ்|വോക്സ്|व्हॉक्स|ভক্স/.test(raw)
  ) {
    return currentPersona;
  }
  return null;
}

function stripWakeWord(text) {
  return String(text || "")
    .replace(
      /^(hey|hi|hello|ok|okay|namaskara|ನಮಸ್ಕಾರ)?[\s,]*?(jarvis|javis|jarvish|javish|jarwis|jervis|charvis|chavis|travis|davis|service|garvis|lisa|leesa|elisa|alisa|liza|leela|lesa|lissa|lysa|vox|fox|box|walks|works|vocks|woks|rocks|ಜಾರ್ವಿಸ್|ಜಾವಿಸ್|ಲೀಸಾ|ಲಿಸಾ|ವೋಕ್ಸ್|ವಾಕ್ಸ್|जार्विस|जाविस|लीसा|लिसा|वॉक्स|జార్విస్|లీసా|వోక్స్|ஜார்விஸ்|லீசா|வோக்ஸ்)[\s,.:!?-]*/i,
      ""
    )
    .trim();
}

function parseVoiceLanguageSwitch(text) {
  const raw = (text || "").trim();
  if (!raw) return null;
  const q = normalizeTranscript(raw);
  const hasCue =
    /\b(switch|change|set|use|talk|speak|reply|answer|language|lang|bhasha|bhashe|mein|maathadi|matadi|heli|matladu|pesu|bolo|bolun|parayoo|bola)\b/i.test(
      q
    ) ||
    /ಭಾಷೆ|ಮಾತಾಡಿ|ಹೇಳಿ|ಬದಲಿಸಿ|भाषा|बोलो|बदलें|భాష|మాట్లాడు|மொழி|பேசு|ഭാഷ|मराठीत|বাংলায়/.test(raw);
  const isBare = q.split(/\s+/).filter(Boolean).length <= 2;
  if (!hasCue && !isBare) return null;

  const map = [
    ["kn-IN", /\b(kannada|kannad)\b/i, /ಕನ್ನಡ/],
    ["te-IN", /\b(telugu|thelungu)\b/i, /తెలుగు/],
    ["hi-IN", /\b(hindi|hindhi)\b/i, /हिन्दी|हिंदी/],
    ["ta-IN", /\b(tamil|tamizh|thamil)\b/i, /தமிழ்/],
    ["ml-IN", /\b(malayalam)\b/i, /മലയാളം/],
    ["mr-IN", /\b(marathi)\b/i, /मराठी/],
    ["bn-IN", /\b(bengali|bangla)\b/i, /বাংলা/],
    ["en-IN", /\b(english)\b/i, /ಇಂಗ್ಲಿಷ್|अंग्रेजी/],
  ];
  for (const [code, rxEn, rxNat] of map) {
    if (rxEn.test(q) || rxNat.test(raw)) return code;
  }
  return null;
}

function checkVoiceControls(text) {
  const q = normalizeTranscript(text);

  const targetLang = parseVoiceLanguageSwitch(text);
  if (targetLang) {
    setLanguage(targetLang, true, "voice_switch");
    return true;
  }

  if ((q.includes("switch") || q.includes("change") || q.includes("female")) && detectPersonaWakeWord(text) === "lisa") {
    setPersona("lisa", true);
    return true;
  }
  if ((q.includes("switch") || q.includes("change") || q.includes("male")) && detectPersonaWakeWord(text) === "jarvis") {
    setPersona("jarvis", true);
    return true;
  }
  return false;
}

function processTranscript(rawText, opts = {}) {
  if (silenceDebounceTimer) {
    clearTimeout(silenceDebounceTimer);
    silenceDebounceTimer = null;
  }
  if (!rawText || !rawText.trim()) return;

  const normRaw = normalizeTranscript(rawText);
  console.info("[VOX Turn] Processing transcript:", {
    raw: rawText,
    normalized: normRaw,
    voiceState,
    activeLang,
    persona: currentPersona,
    fromTextAsk: Boolean(opts.fromTextAsk),
  });

  // Intercept instant Stop / Barge-in & Erase & Sleep BEFORE any LLM or /api/orchestrate call
  if (isInstantStopCommand(rawText)) {
    interruptAllVoiceActivity("stop_command");
    speechCooldownUntil = Date.now() + VOICE_COOLDOWN_MS;
    const stopNotice = activeLang === "kn-IN" ? "🔇 ನಿಲ್ಲಿಸಲಾಗಿದೆ." : "🔇 Stopped.";
    setAIResponse(stopNotice);
    const tr = document.getElementById("transcript");
    if (tr) tr.innerText = stopNotice;
    if (voiceState === VOICE_STATES.ACTIVE_TURN) {
      transitionVoiceState(VOICE_STATES.WAKE_LISTEN, "stop_command");
    }
    safeStart(VOICE_COOLDOWN_MS);
    return;
  }

  if (isEraseCommand(rawText)) {
    endSessionAndErase();
    return;
  }

  if (isSleepCommand(rawText)) {
    enterSleepMode("voice_sleep_command", true);
    return;
  }

  if (isProcessing) return;

  const now = Date.now();
  if (normRaw && normRaw === lastProcessedText && now - lastProcessedTime < 2200) {
    return;
  }
  lastProcessedText = normRaw;
  lastProcessedTime = now;

  const wokePersona = detectPersonaWakeWord(rawText);
  if (wokePersona && wokePersona !== currentPersona) {
    setPersona(wokePersona, false);
  }

  const cleaned = stripWakeWord(rawText);
  if (!cleaned) {
    transitionVoiceState(VOICE_STATES.ACTIVE_TURN, "wake_only_prompt");
    const g = ui("greeting")(currentPersona);
    setAIResponse(g);
    speakOnce(g);
    return;
  }

  const q = normalizeTranscript(cleaned);
  if (checkVoiceControls(cleaned)) return;

  if (/\b(time|current time)\b/i.test(q) || cleaned.includes("ಸಮಯ") || cleaned.includes("समय")) {
    const timeStr = new Date().toLocaleTimeString(activeLang, { hour: "2-digit", minute: "2-digit" });
    const msg = activeLang === "kn-IN" ? `ಈಗ ಸಮಯ ${timeStr}.` : `The time is ${timeStr}.`;
    setAIResponse(msg);
    speakOnce(msg);
    return;
  }

  if (/\b(weather|temperature|climate)\b/i.test(q) || cleaned.includes("ಹವಾಮಾನ") || cleaned.includes("मौसम")) {
    const msg = currentWeatherText || "26°C, Pleasant in Bangalore";
    setAIResponse(msg);
    speakOnce(msg);
    return;
  }

  if (/\b(news|headlines|headline)\b/i.test(q) || cleaned.includes("ಸುದ್ದಿ") || cleaned.includes("खबर") || cleaned.includes("वार्त")) {
    const msg = currentHeadlinesText || document.getElementById("news-items").innerText;
    setAIResponse(msg);
    speakOnce(msg);
    return;
  }

  // Voice product selection against live catalogue
  const matchedItem = trySelectCatalogueByVoice(cleaned);

  if (/\b(scan|what is this|which saree is this|identify)\b/i.test(q) || cleaned.includes("ಸ್ಕ್ಯಾನ್") || cleaned.includes("ಇದು ಯಾವ") || cleaned.includes("स्कैन")) {
    triggerCatalogueScan();
    return;
  }

  if (/\b(try on|try this|drape|wear this)\b/i.test(q) || cleaned.includes("ಟ್ರೈ") || cleaned.includes("ट्राई") || cleaned.includes("ట్రై")) {
    triggerTryOnFlow(matchedItem ? matchedItem.id : null);
    return;
  }

  if (/\b(how do i look|outfit check)\b/i.test(q) || cleaned.includes("ಔಟ್‌ಫಿಟ್")) {
    triggerStylingAdvice();
    return;
  }

  sendToVoxBackend(cleaned, { catalogueId: matchedItem ? matchedItem.id : undefined });
}

function setupSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    console.warn("[VOX STT] Browser SpeechRecognition is unsupported. Use Voice Clip or text Ask.");
    const ws = document.getElementById("wake-status");
    if (ws) ws.innerText = `🎙 Tap Voice Clip or type Ask [${voiceState} · ${activeLang}]`;
    return;
  }

  recognition = new SR();
  recognition.lang = activeLang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    recognitionRunning = true;
    console.info(`[VOX STT] Recognition started (state=${voiceState}, activeLang=${activeLang})`);
  };

  recognition.onresult = (event) => {
    let finalTranscript = "";
    let interimTranscript = "";
    let allAlternatives = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) finalTranscript += res[0].transcript + " ";
      else interimTranscript += res[0].transcript + " ";
      for (let j = 0; j < res.length; j++) {
        allAlternatives += " " + res[j].transcript;
      }
    }

    const heard = (finalTranscript || interimTranscript).trim();
    if (!heard) return;
    const normalized = normalizeTranscript(heard);

    // Allow instant barge-in "stop" even during cooldown/processing
    if (isInstantStopCommand(heard)) {
      console.info("[VOX STT] Transcript (barge-in stop):", { raw: heard, normalized, voiceState, activeLang });
      processTranscript(heard);
      return;
    }

    if (isSpeaking || ignoreInput || isProcessing || Date.now() < speechCooldownUntil || voiceState === VOICE_STATES.SLEEPING) {
      return;
    }

    console.info("[VOX STT] Transcript:", {
      raw: heard,
      normalized,
      isFinal: Boolean(finalTranscript.trim()),
      voiceState,
      activeLang,
    });
    document.getElementById("transcript").innerText = "👂 " + heard;

    if (checkVoiceControls(heard) || checkVoiceControls(allAlternatives)) {
      resetTurnTranscriptBuffers(false);
      return;
    }

    // Wake-word matching in WAKE_LISTEN (or SLEEPING if cooldown already expired)
    if (voiceState !== VOICE_STATES.ACTIVE_TURN) {
      const matchedPersona = detectPersonaWakeWord(allAlternatives) || detectPersonaWakeWord(heard);
      if (matchedPersona) {
        resetTurnTranscriptBuffers(false);
        transitionVoiceState(VOICE_STATES.ACTIVE_TURN, `wake_word_${matchedPersona}`);
        if (matchedPersona !== currentPersona) setPersona(matchedPersona, false);
        const cmd = stripWakeWord(heard);
        if (cmd && cmd.length > 2) {
          processTranscript(cmd);
        } else {
          const g = ui("greeting")(currentPersona);
          setAIResponse(g);
          speakOnce(g);
        }
      } else if (finalTranscript.trim()) {
        console.info("[VOX Wake] Ignored speech without wake word:", { raw: finalTranscript.trim(), normalized, voiceState, activeLang });
        document.getElementById("transcript").innerText =
          `👂 "${finalTranscript.trim()}" — say "${currentPersona === "lisa" ? "Lisa" : "Jarvis"}" or tap mic [${voiceState}]`;
      }
      return;
    }

    // ACTIVE_TURN processing
    if (finalTranscript.trim()) {
      const finalText = finalTranscript.trim();
      resetTurnTranscriptBuffers(false);
      document.getElementById("transcript").innerText = "👂 " + finalText;
      processTranscript(finalText);
      return;
    }

    if (interimTranscript.trim() && voiceState === VOICE_STATES.ACTIVE_TURN && !isProcessing) {
      if (silenceDebounceTimer) clearTimeout(silenceDebounceTimer);
      const snapshot = interimTranscript.trim();
      silenceDebounceTimer = setTimeout(() => {
        if (voiceState === VOICE_STATES.ACTIVE_TURN && !isProcessing && !isSpeaking) {
          processTranscript(snapshot);
        }
      }, 750);
    }
  };

  recognition.onerror = (ev) => {
    recognitionRunning = false;
    const errCode = ev?.error || "unknown";
    if (errCode === "no-speech" || errCode === "aborted") {
      console.debug("[VOX STT] Non-fatal status:", { code: errCode, voiceState, activeLang });
      if (!isSpeaking && !isProcessing && voiceState !== VOICE_STATES.SLEEPING) safeStart(600);
      return;
    }
    console.error("[VOX STT] Error:", { code: errCode, message: ev?.message || "", voiceState, activeLang });
    if (errCode === "not-allowed" || errCode === "service-not-allowed") {
      const msg = `⚠ Mic permission denied (${errCode}). Allow mic access or use Ask.`;
      const ws = document.getElementById("wake-status");
      if (ws) ws.innerText = `🎤 Mic denied (${errCode}) [${voiceState} · ${activeLang}]`;
      document.getElementById("transcript").innerText = msg;
      setAIResponse(msg);
      return;
    }
    document.getElementById("transcript").innerText = `⚠ STT error (${errCode}) — retrying or use Voice Clip / Ask`;
    if (!isSpeaking && !isProcessing && voiceState !== VOICE_STATES.SLEEPING) safeStart(800);
  };

  recognition.onend = () => {
    recognitionRunning = false;
    if (!isSpeaking && !isProcessing && voiceState !== VOICE_STATES.SLEEPING) safeStart(450);
  };
}

function safeStart(delay = 300) {
  if (restartTimer) clearTimeout(restartTimer);
  const cooldownRemaining = Math.max(0, speechCooldownUntil - Date.now());
  const effectiveDelay = Math.max(delay, cooldownRemaining);
  restartTimer = setTimeout(() => {
    if (!recognition || recognitionRunning || isSpeaking || isProcessing || voiceState === VOICE_STATES.SLEEPING) {
      return;
    }
    try {
      recognition.lang = activeLang;
      recognition.start();
    } catch (err) {
      console.warn("[VOX STT] recognition.start() skipped/failed:", err?.message || err);
    }
  }, effectiveDelay);
}

function safeStop() {
  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }
  if (recognition && recognitionRunning) {
    try {
      recognition.stop();
    } catch (err) {
      console.warn("[VOX STT] recognition.stop() warning:", err?.message || err);
    }
    recognitionRunning = false;
  }
}

window.toggleManualMic = function () {
  if (!recognition) {
    const msg = "⚠ Live speech recognition is unavailable in this browser. Use Voice Clip or type Ask below.";
    console.error("[VOX STT] Manual mic toggle failed: SpeechRecognition unsupported.");
    setAIResponse(msg);
    return;
  }
  resetTurnTranscriptBuffers(true);
  if (voiceState === VOICE_STATES.ACTIVE_TURN) {
    enterSleepMode("manual_mic_toggle", false);
  } else {
    if (sleepRearmTimer) {
      clearTimeout(sleepRearmTimer);
      sleepRearmTimer = null;
    }
    speechCooldownUntil = 0;
    transitionVoiceState(VOICE_STATES.ACTIVE_TURN, "manual_mic_toggle");
    safeStart(120);
  }
};

// ==================== WHISPER CLIP (LOCKED TO activeLang) ====================
window.toggleWhisperClip = async function () {
  const btn = document.getElementById("whisper-rec-btn");
  if (isRecordingClip && mediaRecorder) {
    mediaRecorder.stop();
    isRecordingClip = false;
    btn.classList.remove("recording");
    btn.innerText = ui("btnClip");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    const msg = "⚠ Microphone recording is unsupported in this browser.";
    console.error("[VOX Mic] getUserMedia unsupported.");
    setAIResponse(msg);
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
      resetTurnTranscriptBuffers(false);
      const blob = new Blob(audioChunks, { type: "audio/webm" });
      const form = new FormData();
      form.append("audio", blob, "clip.webm");
      form.append("language", activeLang);
      document.getElementById("loading").classList.remove("hidden");
      const asrController = new AbortController();
      activeAsrAbortController = asrController;
      try {
        const res = await fetch("/api/asr", { method: "POST", body: form, signal: asrController.signal });
        const data = await res.json().catch(() => ({}));
        if (activeAsrAbortController === asrController) activeAsrAbortController = null;
        document.getElementById("loading").classList.add("hidden");
        if (!res.ok) {
          const errMsg = data.error || `ASR service error (${res.status})`;
          console.error("[VOX ASR] /api/asr HTTP error:", res.status, data);
          document.getElementById("transcript").innerText = `⚠ ${errMsg}`;
          setAIResponse(`⚠ Voice transcription failed: ${errMsg}`);
          return;
        }
        if (data.text) {
          console.info("[VOX ASR] Transcribed:", { text: data.text, activeLang, whisperDetected: data.detected_language });
          document.getElementById("transcript").innerText = `👂 ${data.text}`;
          processTranscript(data.text);
        } else {
          const noSpeech = data.error || "No speech detected in clip.";
          console.warn("[VOX ASR] Empty transcription:", data);
          document.getElementById("transcript").innerText = `⚠ ${noSpeech}`;
          setAIResponse(`⚠ ${noSpeech}`);
        }
      } catch (err) {
        if (activeAsrAbortController === asrController) activeAsrAbortController = null;
        document.getElementById("loading").classList.add("hidden");
        if (err && err.name === "AbortError") {
          console.info("[VOX ASR] Request aborted cleanly.");
          return;
        }
        console.error("[VOX ASR] /api/asr request failed:", err);
        document.getElementById("transcript").innerText = `⚠ ASR failed: ${err?.message || "network error"}`;
        setAIResponse(`⚠ ASR request failed (${err?.message || "network error"}).`);
      }
    };
    mediaRecorder.start();
    isRecordingClip = true;
    btn.classList.add("recording");
    btn.innerText = ui("btnClipStop");
  } catch (err) {
    const errMsg = `⚠ Microphone permission denied or unavailable (${err?.name || "error"}).`;
    console.error("[VOX Mic] Voice clip getUserMedia failed:", err);
    document.getElementById("transcript").innerText = errMsg;
    setAIResponse(errMsg);
  }
};

// ==================== CHUNKED TTS WITH STRICT SINGLE-LANGUAGE & ZERO ECHO ====================
function stopAllTTS() {
  if (currentTTSAudio) {
    try {
      currentTTSAudio.onended = null;
      currentTTSAudio.onerror = null;
      currentTTSAudio.pause();
      currentTTSAudio.currentTime = 0;
      currentTTSAudio.src = "";
    } catch (_) {}
    currentTTSAudio = null;
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
  isSpeaking = false;
  ignoreInput = false;
}

window.silenceVoice = function () {
  interruptAllVoiceActivity("mute_button");
  speechCooldownUntil = Date.now() + VOICE_COOLDOWN_MS;
  if (voiceState === VOICE_STATES.ACTIVE_TURN) {
    transitionVoiceState(VOICE_STATES.WAKE_LISTEN, "mute_button");
  }
  safeStart(VOICE_COOLDOWN_MS);
};

function splitIntoSpeechChunks(text, maxLen = 200) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?।])\s+/);
  const chunks = [];
  let buf = "";
  for (const s of sentences) {
    if ((buf + " " + s).trim().length <= maxLen) {
      buf = (buf + " " + s).trim();
    } else {
      if (buf) chunks.push(buf);
      if (s.length <= maxLen) {
        buf = s;
      } else {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        buf = "";
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks.slice(0, 4);
}

function speakOnce(text) {
  speakCount++;
  const myCount = speakCount;
  stopAllTTS();
  safeStop();

  const chunks = splitIntoSpeechChunks(text, 200);
  if (!chunks.length) {
    if (voiceState !== VOICE_STATES.SLEEPING) safeStart(250);
    return;
  }

  ignoreInput = true;
  isSpeaking = true;

  const finishSpeech = () => {
    if (myCount !== speakCount) return;
    isSpeaking = false;
    ignoreInput = false;
    speechCooldownUntil = Date.now() + VOICE_COOLDOWN_MS;
    console.info(`[VOX TTS] Finished speaking; enforcing ${VOICE_COOLDOWN_MS}ms cooldown before re-arming STT (state=${voiceState}, activeLang=${activeLang})`);
    if (voiceState !== VOICE_STATES.SLEEPING) {
      safeStart(VOICE_COOLDOWN_MS);
    }
  };

  const ttsLang = ui("tts");
  const playChunk = (idx) => {
    if (myCount !== speakCount || idx >= chunks.length) {
      finishSpeech();
      return;
    }
    const chunk = chunks[idx];
    let chunkDone = false;
    const nextChunk = () => {
      if (chunkDone || myCount !== speakCount) return;
      chunkDone = true;
      clearTimeout(watchdog);
      playChunk(idx + 1);
    };
    const watchdog = setTimeout(nextChunk, Math.max(4000, Math.min(15000, chunk.length * 105)));

    if (ttsLang === "en" || activeLang === "en-IN") {
      playBrowserTTS(chunk, activeLang, nextChunk);
      return;
    }

    const audioUrl = `/api/tts?lang=${encodeURIComponent(ttsLang)}&text=${encodeURIComponent(chunk)}`;
    const audio = new Audio(audioUrl);
    currentTTSAudio = audio;
    audio.onended = nextChunk;
    audio.onerror = (ev) => {
      if (myCount !== speakCount) return;
      console.error("[VOX TTS] /api/tts audio load/playback error; falling back to browser TTS:", ev);
      playBrowserTTS(chunk, activeLang, nextChunk);
    };
    audio.play().catch((err) => {
      if (myCount !== speakCount) return;
      console.warn("[VOX TTS] /api/tts audio.play() rejected; falling back to browser TTS:", err?.name || err);
      playBrowserTTS(chunk, activeLang, nextChunk);
    });
  };

  playChunk(0);
}

function playBrowserTTS(text, langCode, onComplete) {
  if (!("speechSynthesis" in window)) {
    console.warn("[VOX TTS] Browser speechSynthesis API unavailable.");
    onComplete();
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = langCode;
  utter.rate = 1.0;

  const voices = window.speechSynthesis.getVoices();
  let chosen = voices.find((v) => v.lang === langCode || v.lang.replace("_", "-") === langCode);
  if (langCode.startsWith("en")) {
    const enVoices = voices.filter((v) => v.lang.startsWith("en"));
    if (currentPersona === "lisa") {
      utter.pitch = 1.32;
      chosen = enVoices.find((v) => /lisa|zira|samantha|victoria|karen|aria|jenny|female/i.test(v.name)) || chosen;
    } else {
      utter.pitch = 0.86;
      chosen = enVoices.find((v) => /david|mark|james|daniel|guy|ryan|male/i.test(v.name)) || chosen;
    }
  } else {
    utter.pitch = currentPersona === "lisa" ? 1.18 : 0.92;
  }
  if (chosen) utter.voice = chosen;

  utter.onend = onComplete;
  utter.onerror = (ev) => {
    const errCode = ev?.error || "unknown";
    if (errCode !== "interrupted" && errCode !== "canceled") {
      console.error("[VOX TTS] speechSynthesis error:", errCode, ev);
      if (errCode === "not-allowed") {
        const trEl = document.getElementById("transcript");
        if (trEl) trEl.innerText = "🔇 Audio autoplay blocked by browser — tap anywhere or click Ask to enable voice.";
      }
    }
    onComplete();
  };
  try {
    window.speechSynthesis.speak(utter);
  } catch (err) {
    console.error("[VOX TTS] speechSynthesis.speak threw:", err);
    onComplete();
  }
}

function setAIResponse(msg) {
  document.getElementById("ai-response").innerText = msg;
}

// ==================== BOOTSTRAP ====================
function bootMirror() {
  if (booted) return;
  booted = true;
  transitionVoiceState(VOICE_STATES.WAKE_LISTEN, "boot");
  applyLanguageUI();
  setInterval(updateClock, 1000);
  loadCatalogue();
  fetchWeather();
  fetchNews();
  setInterval(fetchWeather, 10 * 60 * 1000);
  setInterval(fetchNews, 15 * 60 * 1000);
  initCameraAndPose();
  setupSpeechRecognition();
  safeStart(300);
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
