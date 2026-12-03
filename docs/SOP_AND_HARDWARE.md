# VOX AI — Hardware BOM & Standard Operating Procedure (SOP)

## 1. Prototype Hardware Bill of Materials (₹8,000 Target Budget)
*Department-supplied:* Raspberry Pi 5 / Mini-PC, 24-inch LED display, lab computers.

| Component | Spec | Est. Cost (₹) |
| :--- | :--- | ---: |
| Two-way acrylic mirror sheet | 24 inch | 800 |
| USB 1080p webcam | Eye-level mounting | 1,800 |
| USB microphone | Directional shop-floor pickup | 900 |
| Speakers (USB / 3.5 mm) | Clear voice output | 600 |
| PIR motion sensor + LED strip | Auto-wake presence trigger | 400 |
| 3D-printed frame & mounts | PLA fabrication | 1,500 |
| Consumables, APIs, field travel & misc | Cables, fasteners, survey, tests | 2,000 |
| **Total** | | **8,000** |

---

## 2. Shop Owner Standard Operating Procedure (English & ಕನ್ನಡ)

### English (For Store Staff)
1. **Power On:** Switch on the smart mirror unit; Chromium opens `http://localhost:5000/` automatically.
2. **Manage Catalogue (Zero Coding):** Open `http://localhost:5000/portal` on your phone or counter PC to upload saree photos, weave type, price, and weaver cluster stories.
3. **Customer Try-On:** Invite the shopper to stand in front of the mirror and say **"Vox"** (or **"ವೋಕ್ಸ್"**).
4. **Consent & Privacy:** Customer confirms consent on-screen/by voice before capture. Photos stay in memory only and vanish when **"Erase Session"** is tapped or spoken.
5. **View Demand Insights:** Check `/portal` at the end of the day to see which weaves and designs drew the most try-ons.

### ಕನ್ನಡ (ಅಂಗಡಿ ಮಾಲೀಕರಿಗಾಗಿ ಮಾರ್ಗದರ್ಶಿ)
1. **ಚಾಲನೆ:** ಸ್ಮಾರ್ಟ್ ಮಿರರ್ ಆನ್ ಮಾಡಿದಾಗ `http://localhost:5000/` ಸ್ವಯಂಚಾಲಿತವಾಗಿ ತೆರೆಯುತ್ತದೆ.
2. **ಸೀರೆ ಕ್ಯಾಟಲಾಗ್ ಸೇರಿಸಿ:** ನಿಮ್ಮ ಫೋನ್ ಅಥವಾ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ `http://localhost:5000/portal` ತೆರೆದು ಹೊಸ ಸೀರೆಗಳ ಫೋಟೋ, ನೇಯ್ಗೆಯ ವಿವರ ಮತ್ತು ಬೆಲೆಯನ್ನು ಸುಲಭವಾಗಿ ಸೇರಿಸಬಹುದು.
3. **ಗ್ರಾಹಕರ ಟ್ರೈ-ಆನ್:** ಗ್ರಾಹಕರು ಕನ್ನಡಿಯ ಮುಂದೆ ನಿಂತು **"ವೋಕ್ಸ್"** ಎಂದು ಮಾತನಾಡಬಹುದು ಮತ್ತು ಕನ್ನಡ ಸೇರಿ 8 ಭಾಷೆಗಳಲ್ಲಿ ಮಾಹಿತಿ ಪಡೆಯಬಹುದು.
4. **ಗೌಪ್ಯತೆ (Privacy):** ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ಕೇಳಿದ ನಂತರವೇ ಫೋಟೋ ಸ್ಕ್ಯಾನ್ ಮಾಡಲಾಗುತ್ತದೆ. ಸೆಷನ್ ಮುಗಿದ ತಕ್ಷಣ ಫೋಟೋ ಸಂಪೂರ್ಣವಾಗಿ ಅಳಿಸಲ್ಪಡುತ್ತದೆ.
5. **ವಿಶ್ಲೇಷಣೆ:** ಅಂಗಡಿಯವರು `/portal` ನಲ್ಲಿ ಗ್ರಾಹಕರು ಹೆಚ್ಚು ಇಷ್ಟಪಟ್ಟ ಸೀರೆ ವಿನ್ಯಾಸಗಳ ಅಂಕಿಅಂಶಗಳನ್ನು ನೋಡಬಹುದು.
