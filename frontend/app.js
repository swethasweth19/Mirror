/* ============================================================================
   VOX AI — Smart Mirror Client (Jarvis & Lisa | 8 Languages | Headlines & VTON)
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
    uploadBoxTitle: "👗 ಉಡುಪು / ರೇಷ್ಮೆ ಸೀರೆ ಟ್ರೈ-ಆನ್",
    uploadLabel: "📤 ಡ್ರೆಸ್ / ಸೀರೆ ಅಪ್ಲೋಡ್",
    btnTryOn: "👗 ಟ್ರೈ-ಆನ್",
    btnStyle: "👔 ಔಟ್‌ಫಿಟ್ ಚೆಕ್",
    btnErase: "🗑 ಅಳಿಸಿ",
    btnFlip: "⇄ ಫ್ಲಿಪ್",
    btnRetryCam: "📷 ಕ್ಯಾಮೆರಾ ಮತ್ತೆ",
    btnCloseTryOn: "✕ ಮುಚ್ಚಿ",
    btnRetakeTryOn: "↻ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    tryonBadge: "✨ ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ • ಮುಖ ಸುರಕ್ಷಿತ",
    newsTitle: "📰 ಪ್ರಮುಖ ಸುದ್ದಿಗಳು (TOP HEADLINES)",
    weatherDescFallback: "ಹವಾಮಾನ",
    inputPlaceholder: "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (ಉದಾ: ಸುದ್ದಿ ಹೇಳು, ಹವಾಮಾನ, ಔಟ್‌ಫಿಟ್ ಹೇಗಿದೆ)...",
    btnSend: "ಕೇಳಿ",
    btnClip: "🎙 ಧ್ವನಿ ಕ್ಲಿಪ್",
    btnClipStop: "⏹ ನಿಲ್ಲಿಸಿ",
    voiceHints:
      '<span>🗣 <b>"Jarvis / Lisa / ವೋಕ್ಸ್"</b></span> · <span>📰 <b>"ಸುದ್ದಿ"</b></span> · <span>🌤 <b>"ಹವಾಮಾನ"</b></span> · <span>👗 <b>"ಟ್ರೈ ಆನ್"</b></span> · <span>👔 <b>"ಹೇಗೆ ಕಾಣುತ್ತಿದ್ದೇನೆ"</b></span>',
    consentTitle: "ಕ್ಯಾಮೆರಾ ಅನುಮತಿ",
    consentText: "ನಿಮ್ಮ ಮುಖವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇಟ್ಟು ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಮಾಡಲು ಕ್ಯಾಮೆರಾ ಫೋಟೋ ತೆಗೆದುಕೊಳ್ಳಲೇ?",
    consentSub: "ಫೋಟೋ ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತದೆ ಮತ್ತು ಸೆಷನ್ ನಂತರ ತಕ್ಷಣ ಅಳಿಸಲಾಗುತ್ತದೆ.",
    consentAllow: "✓ ಅನುಮತಿ ಇದೆ",
    consentDeny: "✕ ಬೇಡ",
    poseReady: "🟢 ಕ್ಯಾಮೆರಾ ಸಿದ್ಧ",
    poseDenied: "📷 ಕ್ಯಾಮೆರಾ ಬ್ಲಾಕ್ ಆಗಿದೆ",
    poseUnavailable: "📷 ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ",
    needUploadMsg: "ದಯವಿಟ್ಟು ಮೊದಲು 'ಡ್ರೆಸ್ / ಸೀರೆ ಅಪ್ಲೋಡ್' ಮೂಲಕ ಉಡುಪಿನ ಫೋಟೋ ಆಯ್ಕೆ ಮಾಡಿ.",
    uploadReadyMsg: "ಉಡುಪಿನ ಫೋಟೋ ಸಿದ್ಧವಾಗಿದೆ! ಈಗ 'ಟ್ರೈ-ಆನ್' ಒತ್ತಿ ಅಥವಾ 'Try on' ಎಂದು ಹೇಳಿ.",
    switchConfirm: "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
    erasedMsg: "ಸೆಷನ್ ಅಳಿಸಲಾಗಿದೆ.",
    greeting: (persona) =>
      `ನಮಸ್ಕಾರ! ನಾನು ${persona === "lisa" ? "ಲೀಸಾ" : "ಜಾರ್ವಿಸ್"}. ಡ್ರೆಸ್ ಅಥವಾ ರೇಷ್ಮೆ ಸೀರೆ ಅಪ್ಲೋಡ್ ಮಾಡಿ ಟ್ರೈ-ಆನ್ ನೋಡಿ ಅಥವಾ ಏನಾದರೂ ಕೇಳಿ!`,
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
    uploadBoxTitle: "👗 DRESS / SILK SAREE TRY-ON",
    uploadLabel: "📤 Upload Dress / Saree",
    btnTryOn: "👗 Try On",
    btnStyle: "👔 Outfit Check",
    btnErase: "🗑 Erase",
    btnFlip: "⇄ Flip",
    btnRetryCam: "📷 Retry",
    btnCloseTryOn: "✕ Close",
    btnRetakeTryOn: "↻ Retake",
    tryonBadge: "✨ VIRTUAL TRY-ON • FACE PROTECTED",
    newsTitle: "📰 TOP HEADLINES",
    weatherDescFallback: "WEATHER",
    inputPlaceholder: "Ask in English (e.g., Read headlines, Weather, How do I look)...",
    btnSend: "Ask",
    btnClip: "🎙 Voice Clip",
    btnClipStop: "⏹ Stop",
    voiceHints:
      '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"Headlines"</b></span> · <span>🌤 <b>"Weather"</b></span> · <span>👗 <b>"Try on"</b></span> · <span>👔 <b>"How do I look"</b></span> · <span>🗑 <b>"Erase"</b></span>',
    consentTitle: "Camera Consent",
    consentText: "Capture a mirror photo with face protection to try on your uploaded dress or silk saree?",
    consentSub: "Your face is strictly preserved and the temporary image is erased right after this session.",
    consentAllow: "✓ Allow Camera",
    consentDeny: "✕ Cancel",
    poseReady: "🟢 Camera Ready",
    poseDenied: "📷 Camera blocked or busy",
    poseUnavailable: "📷 Camera API unavailable",
    needUploadMsg: "Please upload a dress or silk saree image first using 'Upload Dress / Saree'.",
    uploadReadyMsg: "Dress / saree uploaded! Click 'Try On' or say 'Try this on' to see the full preview.",
    switchConfirm: "Language switched to English.",
    erasedMsg: "Session cleared and temporary photos erased.",
    greeting: (persona) =>
      `Hello! I am ${persona === "lisa" ? "Lisa" : "Jarvis"}. Upload a dress or silk saree photo to try it on, or ask me about headlines, weather, or your outfit!`,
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
    uploadBoxTitle: "👗 డ్రెస్ / పట్టు చీర ట్రై-ಆన్",
    uploadLabel: "📤 డ్రెస్ / చీర అప్‌లోడ్",
    btnTryOn: "👗 ట్రై-ಆన్",
    btnStyle: "👔 అవుట్‌ఫిట్ చెక్",
    btnErase: "🗑 తొలగించు",
    btnFlip: "⇄ ఫ్లిప్",
    btnRetryCam: "📷 కెమెరా మళ్ళీ",
    btnCloseTryOn: "✕ మూసివేయి",
    btnRetakeTryOn: "↻ మళ్ళీ తీయి",
    tryonBadge: "✨ వర్చువల్ ట్రై-ఆన్ • ముఖం సురక్షితం",
    newsTitle: "📰 ముఖ్య వార్తలు (HEADLINES)",
    weatherDescFallback: "వాతావరణం",
    inputPlaceholder: "తెలుగులో అడగండి...",
    btnSend: "అడగండి",
    btnClip: "🎙 వాయిస్ క్లిప్",
    btnClipStop: "⏹ ఆపండి",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"వార్తలు"</b></span> · <span>👗 <b>"ట్రై ఆన్"</b></span>',
    consentTitle: "కెమెరా అనుమతి",
    consentText: "మీ ముఖాన్ని సురక్షితంగా ఉంచి వర్చువల్ ట్రై-ఆన్ ఫోటో తీయవచ్చా?",
    consentSub: "ఫోటో మెమరీలో మాత్రమే ఉంటుంది మరియు సెషన్ తర్వాత తొలగించబడుతుంది.",
    consentAllow: "✓ అనుమతి ఇవ్వు",
    consentDeny: "✕ వద్దు",
    poseReady: "🟢 కెమెరా సిద్ధం",
    poseDenied: "📷 కెమెరా అనుమతి లేదు",
    poseUnavailable: "📷 కెమెరా అందుబాటులో లేదు",
    needUploadMsg: "దయచేసి ముందుగా డ్రెస్ లేదా చీర ఫోటో అప్‌లోడ్ చేయండి.",
    uploadReadyMsg: "ఫోటో అప్‌లోడ్ అయింది! ఇప్పుడు 'ట్రై-ఆన్' నొక్కండి.",
    switchConfirm: "భాష తెలుగులోకి మార్చబడింది.",
    erasedMsg: "సెషన్ క్లియర్ చేయబడింది.",
    greeting: (persona) => `నమస్కారం! నేను ${persona === "lisa" ? "లీసా" : "జార్విస్"}. డ్రెస్ లేదా చీర అప్‌లోడ్ చేసి ట్రై-ಆన్ చూడండి!`,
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
    uploadBoxTitle: "👗 ड्रेस / सिल्क साड़ी ट्राई-ऑन",
    uploadLabel: "📤 ड्रेस / साड़ी अपलोड करें",
    btnTryOn: "👗 ट्राई-ऑन",
    btnStyle: "👔 आउटफिट चेक",
    btnErase: "🗑 मिटाएं",
    btnFlip: "⇄ फ्लिप",
    btnRetryCam: "📷 पुनः प्रयास",
    btnCloseTryOn: "✕ बंद करें",
    btnRetakeTryOn: "↻ फिर लें",
    tryonBadge: "✨ वर्चुअल ट्राई-ऑन • चेहरा सुरक्षित",
    newsTitle: "📰 मुख्य खबरें (HEADLINES)",
    weatherDescFallback: "मौसम",
    inputPlaceholder: "हिन्दी में पूछें...",
    btnSend: "पूछें",
    btnClip: "🎙 वॉइस क्लिप",
    btnClipStop: "⏹ रोकें",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"खबरें"</b></span> · <span>👗 <b>"ट्राई ऑन"</b></span>',
    consentTitle: "कैमरा अनुमति",
    consentText: "चेहरे की सुरक्षा के साथ वर्चुअल ट्राई-ऑन के लिए क्या मैं आपका फोटो लूँ?",
    consentSub: "फोटो केवल मेमोरी में रहता है और सेशन के तुरंत बाद मिटा दिया जाता है।",
    consentAllow: "✓ अनुमति दें",
    consentDeny: "✕ रद्द करें",
    poseReady: "🟢 कैमरा तैयार",
    poseDenied: "📷 कैमरा ब्लॉक है",
    poseUnavailable: "📷 कैमरा उपलब्ध नहीं",
    needUploadMsg: "कृपया पहले ड्रेस या साड़ी की फोटो अपलोड करें।",
    uploadReadyMsg: "फोटो अपलोड हो गई! अब 'ट्राई-ऑन' दबाएं।",
    switchConfirm: "भाषा हिन्दी में बदल दी गई है।",
    erasedMsg: "सेशन साफ़ कर दिया गया।",
    greeting: (persona) => `नमस्ते! मैं ${persona === "lisa" ? "लीसा" : "जार्विस"} हूँ। ड्रेस या साड़ी अपलोड करें या कोई भी सवाल पूछें!`,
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
    uploadBoxTitle: "👗 உடை / பட்டு சேலை ட்ரை-ஆன்",
    uploadLabel: "📤 உடை / சேலை பதிவேற்று",
    btnTryOn: "👗 ட்ரை-ஆன்",
    btnStyle: "👔 உடை ஆய்வு",
    btnErase: "🗑 அழி",
    btnFlip: "⇄ திருப்பு",
    btnRetryCam: "📷 மீண்டும்",
    btnCloseTryOn: "✕ மூடு",
    btnRetakeTryOn: "↻ மீண்டும் எடு",
    tryonBadge: "✨ விர்ச்சுவல் ட்ரை-ஆன் • முகம் பாதுகாப்பானது",
    newsTitle: "📰 முக்கிய செய்திகள் (HEADLINES)",
    weatherDescFallback: "வானிலை",
    inputPlaceholder: "தமிழில் கேளுங்கள்...",
    btnSend: "கேள்",
    btnClip: "🎙 குரல் கிளிப்",
    btnClipStop: "⏹ நிறுத்து",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"செய்திகள்"</b></span> · <span>👗 <b>"ட்ரை ஆன்"</b></span>',
    consentTitle: "கேமரா அனுமதி",
    consentText: "உங்கள் முகத்தை பாதுகாத்து விர்ச்சுவல் ட்ரை-ஆன் படம் எடுக்கலாமா?",
    consentSub: "படம் நினைவகத்தில் மட்டுமே இருக்கும்; அமர்வுக்குப் பிறகு உடனே அழிக்கப்படும்.",
    consentAllow: "✓ அனுமதி",
    consentDeny: "✕ வேண்டாம்",
    poseReady: "🟢 கேமரா தயார்",
    poseDenied: "📷 கேமரா அனுமதி இல்லை",
    poseUnavailable: "📷 கேமரா கிடைக்கவில்லை",
    needUploadMsg: "முதலில் உடை அல்லது சேலை படத்தை பதிவேற்றவும்.",
    uploadReadyMsg: "படம் பதிவேற்றப்பட்டது! இப்போது 'ட்ரை-ஆன்' அழுத்தவும்.",
    switchConfirm: "மொழி தமிழுக்கு மாற்றப்பட்டது.",
    erasedMsg: "அமர்வு அழிக்கப்பட்டது.",
    greeting: (persona) => `வணக்கம்! நான் ${persona === "lisa" ? "லீசா" : "ஜார்விஸ்"}. உடை அல்லது சேலையை பதிவேற்றி முயற்சிக்கவும்!`,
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
    uploadBoxTitle: "👗 ഡ്രസ് / സാരി ട്രൈ-ഓൺ",
    uploadLabel: "📤 ഡ്രസ് / സാരി അപ്‌ലോഡ്",
    btnTryOn: "👗 ട്രൈ-ഓൺ",
    btnStyle: "👔 ഔട്ട്ഫിറ്റ് ചെക്ക്",
    btnErase: "🗑 മായ്ക്കുക",
    btnFlip: "⇄ ഫ്ലിപ്പ്",
    btnRetryCam: "📷 വീണ്ടും",
    btnCloseTryOn: "✕ അടയ്ക്കുക",
    btnRetakeTryOn: "↻ വീണ്ടും",
    tryonBadge: "✨ വെർച്വൽ ട്രൈ-ഓൺ • മുഖം സുരക്ഷിതം",
    newsTitle: "📰 പ്രധാന വാർത്തകൾ (HEADLINES)",
    weatherDescFallback: "കാലാവസ്ഥ",
    inputPlaceholder: "മലയാളത്തിൽ ചോദിക്കൂ...",
    btnSend: "ചോദിക്കുക",
    btnClip: "🎙 വോയ്‌സ് ക്ലിപ്പ്",
    btnClipStop: "⏹ നിർത്തുക",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"വാർത്തകൾ"</b></span>',
    consentTitle: "ക്യാമറ അനുമതി",
    consentText: "മുഖം സുരക്ഷിതമാക്കി വെർച്വൽ ട്രൈ-ഓണിനായി ഫോട്ടോ എടുക്കട്ടെ?",
    consentSub: "ഫോട്ടോ മെമ്മറിയിൽ മാത്രം സൂക്ഷിച്ച് ഉടൻ നീക്കം ചെയ്യും.",
    consentAllow: "✓ അനുവദിക്കുക",
    consentDeny: "✕ വേണ്ട",
    poseReady: "🟢 ക്യാമറ തയ്യാർ",
    poseDenied: "📷 ക്യാമറ അനുമതി ഇല്ല",
    poseUnavailable: "📷 ക്യാമറ ലഭ്യമല്ല",
    needUploadMsg: "ആദ്യം ഡ്രസ് അല്ലെങ്കിൽ സാരിയുടെ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യൂ.",
    uploadReadyMsg: "ഫോട്ടോ അപ്‌ലോഡ് ചെയ്തു! ഇപ്പോൾ 'ട്രൈ-ഓൺ' അമർത്തൂ.",
    switchConfirm: "ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി.",
    erasedMsg: "സെഷൻ മായ്ച്ചു.",
    greeting: (persona) => `നമസ്കാരം! ഞാൻ ${persona === "lisa" ? "ലിസ" : "ജാർവിസ്"} ആണ്. ഡ്രസ് അപ്‌ലോഡ് ചെയ്യൂ അല്ലെങ്കിൽ എന്തെങ്കിലും ചോദിക്കൂ!`,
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
    uploadBoxTitle: "👗 ड्रेस / सिल्क साडी ट्राय-ऑन",
    uploadLabel: "📤 ड्रेस / साडी अपलोड",
    btnTryOn: "👗 ट्राय-ऑन",
    btnStyle: "👔 आउटफिट चेक",
    btnErase: "🗑 पुसा",
    btnFlip: "⇄ फ्लिप",
    btnRetryCam: "📷 पुन्हा",
    btnCloseTryOn: "✕ बंद",
    btnRetakeTryOn: "↻ पुन्हा घ्या",
    tryonBadge: "✨ व्हर्च्युअल ट्राय-ऑन • चेहरा सुरक्षित",
    newsTitle: "📰 मुख्य बातम्या (HEADLINES)",
    weatherDescFallback: "हवामान",
    inputPlaceholder: "मराठीत विचारा...",
    btnSend: "विचारा",
    btnClip: "🎙 व्हॉइस क्लिप",
    btnClipStop: "⏹ थांबवा",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"बातम्या"</b></span>',
    consentTitle: "कॅमेरा परवानगी",
    consentText: "चेहरा सुरक्षित ठेवून व्हर्च्युअल ट्राय-ऑनसाठी फोटो घेऊ का?",
    consentSub: "फोटो फक्त मेमरीमध्ये राहील आणि सेशननंतर लगेच पुसला जाईल.",
    consentAllow: "✓ परवानगी द्या",
    consentDeny: "✕ नको",
    poseReady: "🟢 कॅमेरा तयार",
    poseDenied: "📷 कॅमेरा नाकारला",
    poseUnavailable: "📷 कॅमेरा उपलब्ध नाही",
    needUploadMsg: "कृपया आधी ड्रेस किंवा साडीचा फोटो अपलोड करा.",
    uploadReadyMsg: "फोटो अपलोड झाला! आता 'ट्राय-ऑन' दाबा.",
    switchConfirm: "भाषा मराठीत बदलली आहे.",
    erasedMsg: "सेशन पुसले गेले.",
    greeting: (persona) => `नमस्कार! मी ${persona === "lisa" ? "लिसा" : "जार्विस"} आहे. ड्रेस अपलोड करा किंवा बातम्या/हवामान विचारा!`,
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
    uploadBoxTitle: "👗 ড্রেস / সিল্ক শাড়ি ট্রাই-অন",
    uploadLabel: "📤 ড্রেস / শাড়ি আপলোড",
    btnTryOn: "👗 ট্রাই-অন",
    btnStyle: "👔 আউটফিট চেক",
    btnErase: "🗑 মুছুন",
    btnFlip: "⇄ ফ্লিপ",
    btnRetryCam: "📷 আবার",
    btnCloseTryOn: "✕ বন্ধ",
    btnRetakeTryOn: "↻ আবার তুলুন",
    tryonBadge: "✨ ভার্চুয়াল ট্রাই-অন • মুখ সুরক্ষিত",
    newsTitle: "📰 প্রধান খবর (HEADLINES)",
    weatherDescFallback: "আবহাওয়া",
    inputPlaceholder: "বাংলায় জিজ্ঞাসা করুন...",
    btnSend: "জিজ্ঞাসা",
    btnClip: "🎙 ভয়েস ক্লিপ",
    btnClipStop: "⏹ থামান",
    voiceHints: '<span>🗣 <b>"Jarvis / Lisa / Vox"</b></span> · <span>📰 <b>"খবর"</b></span>',
    consentTitle: "ক্যামেরা অনুমতি",
    consentText: "মুখ সুরক্ষিত রেখে ভার্চুয়াল ট্রাই-অনের জন্য আপনার ছবি তুলতে পারি?",
    consentSub: "ছবি শুধুমাত্র মেমরিতে থাকবে এবং সেশন শেষেই মুছে ফেলা হবে।",
    consentAllow: "✓ অনুমতি দিন",
    consentDeny: "✕ বাতিল",
    poseReady: "🟢 ক্যামেরা প্রস্তুত",
    poseDenied: "📷 ক্যামেরা ব্লক",
    poseUnavailable: "📷 ক্যামেরা নেই",
    needUploadMsg: "দয়া করে প্রথমে একটি ড্রেস বা শাড়ির ছবি আপলোড করুন।",
    uploadReadyMsg: "ছবি আপলোড হয়েছে! এখন 'ট্রাই-অন' বোতামে ক্লিক করুন।",
    switchConfirm: "ভাষা বাংলায় পরিবর্তন করা হয়েছে।",
    erasedMsg: "সেশন মুছে ফেলা হয়েছে।",
    greeting: (persona) => `নমস্কার! আমি ${persona === "lisa" ? "লিসা" : "জার্ভিস"}। ড্রেস বা শাড়ি আপলোড করে ট্রাই-অন দেখুন!`,
  },
};

let currentLang = "kn-IN";
let currentPersona = "jarvis";
let uploadedGarmentBase64 = null;
let uploadedGarmentName = "";
let hasCameraConsent = false;
let pendingConsentAction = null;

// Voice & speech stability state (mirrors copyVOX non-fluctuating pattern)
let conversationActive = false;
let recognition = null;
let recognitionRunning = false;
let isProcessing = false;
let isSpeaking = false;
let ignoreInput = false;
let speakCount = 0;
let currentTTSAudio = null;
let restartTimer = null;
let silenceDebounceTimer = null;
let lastProcessedText = "";
let lastProcessedTime = 0;

let mediaRecorder = null;
let audioChunks = [];
let isRecordingClip = false;
let poseLandmarker = null;
let latestBodyLandmarks = null;
let cameraReady = false;
let mirrorFlipped = true;
let booted = false;

let currentHeadlinesText = "";
let currentWeatherText = "";

function ui(key) {
  const dict = UI_STRINGS[currentLang] || UI_STRINGS["en-IN"];
  return dict[key] !== undefined ? dict[key] : UI_STRINGS["en-IN"][key];
}

// ==================== CLOCK, WEATHER & TOP HEADLINES ====================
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
    const res = await fetch(`/api/news?lang=${encodeURIComponent(currentLang)}`);
    const data = await res.json();
    const list = data.headlines || [];
    const text = list.join("\n");
    box.innerText = text || "No headlines available.";
    currentHeadlinesText = list.join(". ");
  } catch (_) {
    box.innerText = "1. Smart Mirror news feed ready";
  }
};

// ==================== CAMERA & SILENT MEDIAPIPE LANDMARKS ====================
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

  setupSilentPoseLandmarker(video);
}

window.retryCamera = function () {
  initCameraAndPose();
};

window.flipMirror = function () {
  mirrorFlipped = !mirrorFlipped;
  document.getElementById("video").classList.toggle("mirrored", mirrorFlipped);
};

async function setupSilentPoseLandmarker(video) {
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
    let lastTs = 0;
    const step = (ts) => {
      if (poseLandmarker && video.readyState >= 2 && ts - lastTs > 900) {
        lastTs = ts;
        try {
          const res = poseLandmarker.detectForVideo(video, ts);
          if (res && res.landmarks && res.landmarks[0]) {
            const lm = res.landmarks[0];
            // Flip x coordinates if video display is mirrored to match capture canvas
            const fx = (x) => (mirrorFlipped ? 1 - x : x);
            const nose = lm[0];
            const ls = lm[11];
            const rs = lm[12];
            const lh = lm[23];
            const rh = lm[24];
            if (nose && ls && rs) {
              const leftX = Math.min(fx(ls.x), fx(rs.x));
              const rightX = Math.max(fx(ls.x), fx(rs.x));
              const shoulderW = Math.max(0.18, rightX - leftX);
              const faceW = Math.min(0.45, shoulderW * 0.62);
              const faceH = faceW * 1.15;
              const shoulderY = (ls.y + rs.y) / 2;
              const waistY = lh && rh ? (lh.y + rh.y) / 2 : shoulderY + 0.35;
              latestBodyLandmarks = {
                face_box: {
                  x: Math.max(0, fx(nose.x) - faceW / 2),
                  y: Math.max(0, nose.y - faceH * 0.55),
                  w: faceW,
                  h: faceH,
                },
                shoulders: { left_x: leftX, right_x: rightX, y: shoulderY },
                waist_y: waistY,
              };
            }
          }
        } catch (_) {}
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } catch (_) {}
}

// ==================== DRESS / SILK SAREE UPLOAD ====================
window.handleGarmentUpload = function (event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  uploadedGarmentName = file.name.replace(/\.[^/.]+$/, "");
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 768;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
      uploadedGarmentBase64 = c.toDataURL(mime, 0.9);

      const thumb = document.getElementById("uploaded-garment-thumb");
      const nameEl = document.getElementById("uploaded-file-name");
      thumb.src = uploadedGarmentBase64;
      thumb.classList.remove("hidden");
      nameEl.innerText = uploadedGarmentName;
      nameEl.classList.remove("hidden");
      document.getElementById("clear-upload-btn").classList.remove("hidden");

      setAIResponse(ui("uploadReadyMsg"));
      speakOnce(ui("uploadReadyMsg"));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

window.clearUploadedGarment = function () {
  uploadedGarmentBase64 = null;
  uploadedGarmentName = "";
  const input = document.getElementById("garment-upload-input");
  if (input) input.value = "";
  document.getElementById("uploaded-garment-thumb").classList.add("hidden");
  document.getElementById("uploaded-file-name").classList.add("hidden");
  document.getElementById("clear-upload-btn").classList.add("hidden");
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
    speakOnce(msg);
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
  document.getElementById("upload-box-title").innerText = ui("uploadBoxTitle");
  document.getElementById("upload-garment-label").innerText = ui("uploadLabel");
  document.getElementById("btn-tryon").innerText = ui("btnTryOn");
  document.getElementById("btn-style").innerText = ui("btnStyle");
  document.getElementById("btn-erase").innerText = ui("btnErase");
  document.getElementById("flip-cam-btn").innerText = ui("btnFlip");
  document.getElementById("retry-cam-btn").innerText = ui("btnRetryCam");
  document.getElementById("close-tryon-btn").innerText = ui("btnCloseTryOn");
  document.getElementById("retry-tryon-btn").innerText = ui("btnRetakeTryOn");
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
  document.getElementById("pose-status").innerText = cameraReady ? ui("poseReady") : ui("poseDenied");

  updateAIHeader();
  updateClock();
}

function setLanguage(langCode, speakConfirmation = true) {
  if (!UI_STRINGS[langCode]) return;
  currentLang = langCode;

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === langCode);
  });

  applyLanguageUI();
  fetchNews();

  if (recognition) {
    safeStop();
    recognition.lang = currentLang;
    setTimeout(() => safeStart(150), 150);
  }

  if (speakConfirmation) {
    const msg = ui("switchConfirm") + " " + ui("greeting")(currentPersona);
    setAIResponse(msg);
    speakOnce(msg);
  }
}

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => setLanguage(btn.dataset.lang, true));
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
    ctx.fillStyle = "#2b3547";
    ctx.beginPath();
    ctx.arc(240, 150, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(145, 220, 190, 340);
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
  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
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
  speakOnce(ui("erasedMsg"));
};

// ==================== ORCHESTRATION CALLS ====================
async function sendToVoxBackend(queryText, options = {}) {
  isProcessing = true;
  safeStop();
  const loadingEl = document.getElementById("loading");
  loadingEl.classList.remove("hidden");

  const garmentCat = document.getElementById("garment-category-select").value || "Saree";

  try {
    const payload = {
      session_id: SESSION_ID,
      query: queryText,
      language: currentLang,
      strict_language: true,
      persona: currentPersona === "lisa" ? "Lisa" : "Jarvis",
      catalogue_id: "CUSTOM-UPLOAD",
      intent_hint: options.intentHint || null,
      has_consent: hasCameraConsent,
      image_base64: options.imageBase64 || null,
      garment_image_base64: uploadedGarmentBase64 || null,
      garment_category: garmentCat,
      garment_name: uploadedGarmentName || "",
      body_landmarks: latestBodyLandmarks || null,
    };

    const res = await fetch("/api/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    loadingEl.classList.add("hidden");
    isProcessing = false;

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
      document.getElementById("tryon-meta").innerText =
        `${uploadedGarmentName || garmentCat} (${data.vton_provider || "vton"}, ${data.latency_ms || 0} ms • Face protected & RAM erased)`;
      stage.classList.remove("hidden");
    }

    updateAIHeader();
    setAIResponse(data.reply || "Done.");
    speakOnce(data.reply || "");
  } catch (err) {
    loadingEl.classList.add("hidden");
    isProcessing = false;
    setAIResponse("Unable to reach VOX AI backend.");
    safeStart(300);
  }
}

window.triggerTryOnFlow = function () {
  if (!uploadedGarmentBase64) {
    setAIResponse(ui("needUploadMsg"));
    speakOnce(ui("needUploadMsg"));
    return;
  }
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    const label = uploadedGarmentName || "uploaded dress";
    sendToVoxBackend(`Try on ${label}`, { intentHint: "VIRTUAL_TRYON", imageBase64: frame });
  });
};

window.triggerStylingAdvice = function () {
  ensureConsent(() => {
    const frame = captureInMemoryFrameBase64();
    sendToVoxBackend("Analyze my outfit and suggest styling improvements.", {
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
  document.getElementById("transcript").innerText = `👂 ${text}`;
  processTranscript(text);
};

// ==================== NON-FLUCTUATING WAKE WORD & VOICE ENGINE (PORTED FROM copyVOX) ====================
function detectPersonaWakeWord(text) {
  const c = (text || "").toLowerCase();
  if (
    /\b(lisa|leesa|elisa|alisa|liza|leela|lesa|lissa|lysa)\b/i.test(c) ||
    /ಲೀಸಾ|ಲಿಸಾ|ಲೀಜಾ|लीसा|लिसा|लीज़ा|లీసా|లిసా|லீசா|லிசா|ലിസ|ലീസ|লিসা/.test(text)
  ) {
    return "lisa";
  }
  if (
    /\b(jarvis|javis|jarvish|javish|jarwis|jervis|charvis|chavis|travis|davis|service|garvis)\b/i.test(c) ||
    /ಜಾರ್ವಿಸ್|ಜಾರ್ವಿಶ್|ಜಾವಿಸ್|ಜಾರ್ವಿ|जार्विस|जार्विश|जाविस|జర్విస్|జార్విస్|జావిస్|ஜார்விஸ்|சார்விஸ்|ജാർവിസ്|জার্ভিস/.test(text)
  ) {
    return "jarvis";
  }
  if (
    /\b(vox|fox|box|walks|works|vocks|woks|rocks|voice)\b/i.test(c) ||
    /ವೋಕ್ಸ್|ವಾಕ್ಸ್|ಬಾಕ್ಸ್|ಫಾಕ್ಸ್|वॉक्स|बॉक्स|వోక్స్|బాక్స్|வோக்ஸ்|വോക്സ്|व्हॉक्स|ভক্স/.test(text)
  ) {
    return currentPersona;
  }
  return null;
}

function stripWakeWord(text) {
  return (text || "")
    .replace(
      /^(hey|hi|hello|ok|okay|namaskara|ನಮಸ್ಕಾರ)?\s*(jarvis|javis|jarvish|javish|jarwis|jervis|charvis|chavis|travis|davis|service|garvis|lisa|leesa|elisa|alisa|liza|leela|lesa|lissa|lysa|vox|fox|box|walks|works|vocks|woks|rocks|ಜಾರ್ವಿಸ್|ಜಾವಿಸ್|ಲೀಸಾ|ಲಿಸಾ|ವೋಕ್ಸ್|ವಾಕ್ಸ್|जार्विस|जाविस|लीसा|लिसा|वॉक्स|జార్విస్|లీసా|వోక్స్|ஜார்விஸ்|லீசா|வோக்ஸ்)\s*,?\s*/i,
      ""
    )
    .trim();
}

function checkVoiceControls(text) {
  const q = (text || "").toLowerCase();

  // Language switch commands
  if (/\b(kannada|kannad)\b/i.test(q) || q.includes("ಕನ್ನಡ")) return setLanguage("kn-IN", true), true;
  if (/\b(telugu|thelungu)\b/i.test(q) || q.includes("తెలుగు")) return setLanguage("te-IN", true), true;
  if (/\b(hindi|hindhi)\b/i.test(q) || q.includes("हिन्दी") || q.includes("हिंदी")) return setLanguage("hi-IN", true), true;
  if (/\b(tamil|tamizh|thamil)\b/i.test(q) || q.includes("தமிழ்")) return setLanguage("ta-IN", true), true;
  if (/\b(malayalam)\b/i.test(q) || q.includes("മലയാളം")) return setLanguage("ml-IN", true), true;
  if (/\b(marathi)\b/i.test(q) || q.includes("मराठी")) return setLanguage("mr-IN", true), true;
  if (/\b(bengali|bangla)\b/i.test(q) || q.includes("বাংলা")) return setLanguage("bn-IN", true), true;
  if (/\b(english)\b/i.test(q)) return setLanguage("en-IN", true), true;

  // Explicit persona switch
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

function processTranscript(rawText) {
  if (silenceDebounceTimer) clearTimeout(silenceDebounceTimer);
  if (!rawText || !rawText.trim() || isProcessing) return;

  const now = Date.now();
  if (rawText.trim() === lastProcessedText && now - lastProcessedTime < 1800) {
    return;
  }
  lastProcessedText = rawText.trim();
  lastProcessedTime = now;

  const wokePersona = detectPersonaWakeWord(rawText);
  if (wokePersona && wokePersona !== currentPersona) {
    setPersona(wokePersona, false);
  }

  const cleaned = stripWakeWord(rawText);
  if (!cleaned) {
    conversationActive = true;
    document.getElementById("pulseRing").style.display = "block";
    document.getElementById("wake-status").innerText = ui("listeningPrompt");
    const g = ui("greeting")(currentPersona);
    setAIResponse(g);
    speakOnce(g);
    return;
  }

  const q = cleaned.toLowerCase();

  if (/^(sleep|bye|goodbye|erase|clear|done|ಮುಗಿಸಿ|ಅಳಿಸಿ)/i.test(q)) {
    endSessionAndErase();
    return;
  }

  if (checkVoiceControls(cleaned)) return;

  // Instant Local Answers: Time, Weather, Top Headlines
  if (/\b(time|current time)\b/i.test(q) || q.includes("ಸಮಯ") || q.includes("समय")) {
    const timeStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const msg = currentLang === "kn-IN" ? `ಈಗ ಸಮಯ ${timeStr}.` : `The time is ${timeStr}.`;
    setAIResponse(msg);
    speakOnce(msg);
    return;
  }

  if (/\b(weather|temperature|climate)\b/i.test(q) || q.includes("ಹವಾಮಾನ") || q.includes("मौसम")) {
    const msg = currentWeatherText || "26°C, Pleasant in Bangalore";
    setAIResponse(msg);
    speakOnce(msg);
    return;
  }

  if (/\b(news|headlines|headline)\b/i.test(q) || q.includes("ಸುದ್ದಿ") || q.includes("खबर") || q.includes("वार्त")) {
    const msg = currentHeadlinesText || document.getElementById("news-items").innerText;
    setAIResponse(msg);
    speakOnce(msg);
    return;
  }

  if (q.includes("try on") || q.includes("try this") || q.includes("ಟ್ರೈ") || q.includes("ट्राई")) {
    triggerTryOnFlow();
    return;
  }

  if (q.includes("how do i look") || q.includes("outfit") || q.includes("check my") || q.includes("ಔಟ್‌ಫಿಟ್")) {
    triggerStylingAdvice();
    return;
  }

  sendToVoxBackend(cleaned);
}

function setupSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;

  recognition = new SR();
  recognition.lang = currentLang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    recognitionRunning = true;
  };

  recognition.onresult = (event) => {
    if (ignoreInput || isProcessing) return;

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
    document.getElementById("transcript").innerText = "👂 " + heard;

    // Barge-in if user speaks clearly while AI is talking
    if (conversationActive && isSpeaking && heard.length > 2) {
      stopAllTTS();
    }

    if (checkVoiceControls(heard) || checkVoiceControls(allAlternatives)) {
      if (silenceDebounceTimer) clearTimeout(silenceDebounceTimer);
      return;
    }

    if (!conversationActive) {
      const matchedPersona = detectPersonaWakeWord(allAlternatives) || detectPersonaWakeWord(heard);
      if (matchedPersona) {
        if (silenceDebounceTimer) clearTimeout(silenceDebounceTimer);
        conversationActive = true;
        document.getElementById("pulseRing").style.display = "block";
        document.getElementById("wake-status").innerText = ui("listeningPrompt");
        if (matchedPersona !== currentPersona) setPersona(matchedPersona, false);
        const cmd = stripWakeWord(heard);
        if (cmd && cmd.length > 2) processTranscript(cmd);
        else {
          const g = ui("greeting")(currentPersona);
          setAIResponse(g);
          speakOnce(g);
        }
      }
      return;
    }

    if (finalTranscript.trim()) {
      if (silenceDebounceTimer) clearTimeout(silenceDebounceTimer);
      processTranscript(finalTranscript.trim());
      return;
    }

    if (interimTranscript.trim() && conversationActive && !isProcessing) {
      if (silenceDebounceTimer) clearTimeout(silenceDebounceTimer);
      const snapshot = interimTranscript.trim();
      silenceDebounceTimer = setTimeout(() => {
        if (conversationActive && !isProcessing) processTranscript(snapshot);
      }, 550);
    }
  };

  recognition.onerror = (ev) => {
    recognitionRunning = false;
    if (ev.error === "not-allowed" || ev.error === "service-not-allowed") return;
    if (!isSpeaking && !isProcessing) safeStart(500);
  };

  recognition.onend = () => {
    recognitionRunning = false;
    if (!isSpeaking && !isProcessing) safeStart(350);
  };
}

function safeStart(delay = 250) {
  if (restartTimer) clearTimeout(restartTimer);
  restartTimer = setTimeout(() => {
    if (!recognition || recognitionRunning || isSpeaking || isProcessing) return;
    try {
      recognition.lang = currentLang;
      recognition.start();
    } catch (_) {}
  }, delay);
}

function safeStop() {
  if (restartTimer) clearTimeout(restartTimer);
  if (recognition && recognitionRunning) {
    try {
      recognition.stop();
    } catch (_) {}
    recognitionRunning = false;
  }
}

window.toggleManualMic = function () {
  conversationActive = !conversationActive;
  document.getElementById("pulseRing").style.display = conversationActive ? "block" : "none";
  document.getElementById("wake-status").innerText = conversationActive ? ui("listeningPrompt") : ui("wakePrompt");
  if (conversationActive) safeStart(100);
};

// ==================== WHISPER CLIP FALLBACK ====================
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
          document.getElementById("transcript").innerText = `👂 ${data.text}`;
          processTranscript(data.text);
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
function stopAllTTS() {
  if (currentTTSAudio) {
    try {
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
  isSpeaking = false;
  ignoreInput = false;
}

function speakOnce(text) {
  speakCount++;
  const myCount = speakCount;
  stopAllTTS();

  const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 220);
  if (!clean) {
    safeStart(150);
    return;
  }

  ignoreInput = true;
  isSpeaking = true;

  let done = false;
  const finishSpeech = () => {
    if (done || myCount !== speakCount) return;
    done = true;
    isSpeaking = false;
    ignoreInput = false;
    safeStart(200);
  };

  const watchdog = setTimeout(finishSpeech, Math.max(2500, Math.min(5000, clean.length * 65)));
  const ttsLang = ui("tts");

  if (ttsLang === "en" || currentLang === "en-IN") {
    playBrowserTTS(clean, currentLang, () => {
      clearTimeout(watchdog);
      finishSpeech();
    });
    return;
  }

  const audioUrl = `/api/tts?lang=${encodeURIComponent(ttsLang)}&text=${encodeURIComponent(clean)}`;
  const audio = new Audio(audioUrl);
  currentTTSAudio = audio;
  audio.onended = () => {
    clearTimeout(watchdog);
    finishSpeech();
  };
  audio.onerror = () => {
    playBrowserTTS(clean, currentLang, () => {
      clearTimeout(watchdog);
      finishSpeech();
    });
  };
  audio.play().catch(() => {
    playBrowserTTS(clean, currentLang, () => {
      clearTimeout(watchdog);
      finishSpeech();
    });
  });
}

function playBrowserTTS(text, langCode, onComplete) {
  if (!("speechSynthesis" in window)) {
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
      utter.pitch = 1.35;
      chosen = enVoices.find((v) => /lisa|zira|samantha|victoria|karen|aria|jenny|female/i.test(v.name)) || chosen;
    } else {
      utter.pitch = 0.85;
      chosen = enVoices.find((v) => /david|mark|james|daniel|guy|ryan|male/i.test(v.name)) || chosen;
    }
  }
  if (chosen) utter.voice = chosen;

  utter.onend = onComplete;
  utter.onerror = onComplete;
  try {
    window.speechSynthesis.speak(utter);
  } catch (_) {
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
  applyLanguageUI();
  setInterval(updateClock, 1000);
  fetchWeather();
  fetchNews();
  setInterval(fetchWeather, 10 * 60 * 1000);
  setInterval(fetchNews, 15 * 60 * 1000);
  initCameraAndPose();
  setupSpeechRecognition();
  safeStart(250);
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
