export interface DialectLanguageProfile {
  code: string;
  name: string;
  script: string;
  honorificNote: string;
  sarvamCode: string;
  dialectGuide: string;
  keyterms: string[];
}

export const LANGUAGE_KNOWLEDGE: Record<string, DialectLanguageProfile> = {
  'or-IN': {
    code: 'or-IN',
    name: 'Odia',
    script: 'Odia (ଓଡ଼ିଆ)',
    honorificNote: 'Use respectful ଆପଣ/ତୁମେ phrasing.',
    sarvamCode: 'od-IN',
    dialectGuide:
      'Coastal Odia (Cuttack/Puri/Bhubaneswar: kouthi, kouthi achi, rakhithili, kahili, chabi, chasma, ausadha, batika, bhala laguni, munda bulauchi, padigali, kete bajila, aau tike dhire kuha, akhyara bada kara, ehi message check kara, thaka/thagi), Western/Sambalpuri Odia (kene, kene achhe, rakhichhe, mui, bhal nai lagbar, khaili, kahileni, badhei de), Southern Odia, and Odia-English code-mixing (BP tablet khaili ki, keys kouthi rakhichi, time kete hela).',
    keyterms: ['Tarang', 'Priya', 'BP tablet', 'sugar tablet', 'chabi', 'chasma', 'ausadha', 'batika', 'OTP', 'KYC', 'Digital Arrest']
  },
  'ml-IN': {
    code: 'ml-IN',
    name: 'Malayalam',
    script: 'Malayalam (മലയാളം)',
    honorificNote: 'Use respectful നിങ്ങൾ/അമ്മേ-friendly warm phrasing.',
    sarvamCode: 'ml-IN',
    dialectGuide:
      'South Malayalam (Thiruvananthapuram/Kollam: enthuva, evideya, cheytho, poyille, kanunnilla, aano, vayya, thala karangunnu, veenu, thakkol, chavi, kannada, marunnu, gulika, kazhicho, kazhichu, samayam ethrayayi, kurachu pathukke parayu, valuthakki kanikku), Central Malayalam (Kottayam/Thrissur: entha, evida, vachirunnu, eduthu, vilikku, mole/makal, paattu idu), Malabar (Kozhikode/Kannur: enthaanu, evideyaanu, ijju, nammal, kittunnilla, poyi, vayyathe), and Manglish (BP gulika kazhicho, keys evideya vachath, scam aano nokku).',
    keyterms: ['Tarang', 'Priya', 'BP gulika', 'marunnu', 'thakkol', 'kannada', 'OTP', 'KYC', 'Digital Arrest']
  },
  'hi-IN': {
    code: 'hi-IN',
    name: 'Hindi',
    script: 'Devanagari (हिन्दी)',
    honorificNote: 'Use warm, respectful आप phrasing.',
    sarvamCode: 'hi-IN',
    dialectGuide:
      'Standard Hindi, UP/Bihar/Bhojpuri-inflected (kahan rakhe hain, ka baje, dawai khaye ka, hum gir gaye), Delhi/Punjabi-Hinglish, and Mumbaiya Hinglish (chabi, chashma, goli, chakkar, tabiyat kharab, dhire bolo, bada dikhao, asli hai ya nakli, farzi, thagi, kitne baje).',
    keyterms: ['Tarang', 'Priya', 'BP tablet', 'sugar tablet', 'chabi', 'chashma', 'dawai', 'goli', 'OTP', 'KYC', 'Digital Arrest']
  },
  'ta-IN': {
    code: 'ta-IN',
    name: 'Tamil',
    script: 'Tamil (தமிழ்)',
    honorificNote: 'Use warm, respectful நீங்கள் phrasing.',
    sarvamCode: 'ta-IN',
    dialectGuide:
      'Chennai colloquial (enga vechhen, saavi, kannadi, marunthu, maathirai, saptacha, saptuten, thalai suthuthu, vizhundhuten, medhuva pesu, perisa kaattu, enna time aachu, yemaathu/scam), Madurai/Southern (yenga, sollunga, udambu sari illa), Kongu/Coimbatore (ennanga, vechirukken), and Tanglish.',
    keyterms: ['Tarang', 'Priya', 'BP maathirai', 'marunthu', 'saavi', 'kannadi', 'OTP', 'KYC', 'Digital Arrest']
  },
  'te-IN': {
    code: 'te-IN',
    name: 'Telugu',
    script: 'Telugu (తెలుగు)',
    honorificNote: 'Use warm, respectful మీరు phrasing.',
    sarvamCode: 'te-IN',
    dialectGuide:
      'Telangana (ekkada pettina, taalam, kallajodu, mandu veskunnana, veskunna, thala tirugutondi, padipoyanu, mellaga cheppu, peddaga chupinchu, samayam entha, mosam), Coastal Andhra (ekkada pettanu, vesukunnana), Rayalaseema (yaada pettina), and Tenglish.',
    keyterms: ['Tarang', 'Priya', 'BP mandu', 'mandu', 'taalam', 'kallajodu', 'OTP', 'KYC', 'Digital Arrest']
  },
  'bn-IN': {
    code: 'bn-IN',
    name: 'Bengali',
    script: 'Bengali (বাংলা)',
    honorificNote: 'Use warm, respectful আপনি phrasing.',
    sarvamCode: 'bn-IN',
    dialectGuide:
      'Kolkata/Ghoti (kothay rekhechi, chabi, choshma, oshudh kheyechi ki, kheyechi, matha ghurchhe, pore gechi, aste bolo, boro kore dekhao, kota baje, protharona/fake), East Bengali/Bangal (koi rakhsi, khaisi ni, bhalo lagteche na), and Banglish.',
    keyterms: ['Tarang', 'Priya', 'BP oshudh', 'oshudh', 'chabi', 'choshma', 'OTP', 'KYC', 'Digital Arrest']
  },
  'mr-IN': {
    code: 'mr-IN',
    name: 'Marathi',
    script: 'Devanagari (मराठी)',
    honorificNote: 'Use warm, respectful तुम्ही/आपण phrasing.',
    sarvamCode: 'mr-IN',
    dialectGuide:
      'Pune/Standard (kuthe thevli, chavi, chashma, aushadh ghetle ka, ghetle, chakkar yete, padlo/padle, halu bol, motha dakhav, kiti vajle, fasavnuk), Mumbai colloquial, Vidarbha/Nagpuri (kuth thevla, ghetla ka), Konkani-inflected Marathi, and Marathish code-mix.',
    keyterms: ['Tarang', 'Priya', 'BP goli', 'aushadh', 'chavi', 'chashma', 'OTP', 'KYC', 'Digital Arrest']
  }
};

export function getDialectProfile(language: string): DialectLanguageProfile {
  return LANGUAGE_KNOWLEDGE[language] || LANGUAGE_KNOWLEDGE['hi-IN'];
}

export function buildSarvamPromptKeyterms(
  language: string,
  savedMemories?: Array<{ item?: string }>
): string {
  const profile = getDialectProfile(language);
  const memTerms = Array.isArray(savedMemories)
    ? savedMemories
        .map((m) => (m?.item || '').trim())
        .filter(Boolean)
        .slice(0, 10)
    : [];
  const merged = Array.from(
    new Set([
      ...memTerms,
      'BP tablet',
      'sugar tablet',
      'Priya',
      'OTP',
      'KYC',
      'Digital Arrest',
      'Tarang',
      ...profile.keyterms
    ])
  );
  return merged.join(', ');
}

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 2: CODE-MIX LEXICON & BEDTIME SCHEDULE ENGINE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Full code-mix medicine regex. Covers native + transliterated English
 * loanwords across all 7 Indian languages. Used by detective.ts.
 */
export const MEDICINE_CODE_MIX_REGEX =
  /\b(medicine|medicines|med|meds|pill|pills|tablet|tablets|capsule|capsules|dose|dosage|dawai|dawa|goli|goliyan|marunthu|maathirai|mandu|matra|oushadh|aushadh|ausadha|oshudh|aushadhi|gulika|marunnu|batika|goliya|davai|tab|tabs)\b|दवाई|दवा|गोली|गोलियाँ|टैबलेट|मेडिसिन|कैप्सूल|डोज़|औषधि|ଔଷଧ|ବଟିକା|ଟାବଲେଟ୍|ଟାବଲେଟ|ମେଡ଼ିସିନ୍|ମେଡ଼ିସିନ|ମେଡ|ଡୋଜ୍|ପିଲ୍|ମରୁନ|ମରୁନ୍|മരുന്ന്|ഗുളിക|ടാബ്‌ലെറ്റ്|ടാബ്ലറ്റ്|മെഡിസിൻ|മെഡിസിന്|ഡോസ്|மருந்து|மாத்திரை|டேப்லெட்|டேப்லட்|மெடிசின்|மெடிசன்|கேப்சூல்|மருந்துகள்|మందు|మాత్ర|మాత్రలు|టాబ్లెట్|మెడిసిన్|మెడిసన్|డోస్|ఔషధం|ওষুধ|বড়ি|ট্যাবলেট|মেডিসিন|মেডিসন|ক্যাপসুল|ডোজ|ওষুধপত্র|औषध|गोळी|गोळ्या|टॅबलेट|मेडिसिन|कॅप्सुल|डोज/i;

/**
 * Bedtime intent: matches going-to-sleep / night-time / bedtime phrases
 * across all 7 Indian languages + English.
 */
export const BEDTIME_QUERY_REGEX =
  /\b(sleep|sleeping|going to sleep|go to sleep|going to bed|bedtime|at night|before bed|before sleeping|before i sleep|at bedtime|night time|goodnight|good night)\b|सोने|सो जाना|सोना|रात को|रात में|नींद|सोने जा|सोने से पहले|शयनकाल|ଶୋଇବ|ଶୋଇବାକୁ|ରାତ|ନିଦ|ଶୟନ|ଶୋଇ|ରାତ୍ରି|ഉറങ്ങ|ഉറങ്ങാൻ|ഉറക്കം|രാത്രി|ഉറങ്ങുക|കിടക്ക|ഉറക്കത്തിന്|தூங்க|தூக்கம்|இரவு|படுக்கை|தூக்கத்திற்கு|தூங்குவதற்கு|படுக்கச்|పడుకో|పడుకోబోతున్నాను|రాత్రి|నిద్ర|పడుకునే|నిద్రపోతు|ఆ రాత్రి|ঘুমাতে|ঘুম|রাতে|ঘুমাতে যাচ্ছি|রাত্রে|শুতে|झोप|झोपायला|रात्री|झोपण्यापूर्वी|रात्रीचे|झोपताना/i;

/**
 * All-medicines query: matches "what all medicines", "which all tablets", etc.
 */
export const ALL_MEDICINES_QUERY_REGEX =
  /\b(what all|which all|all my|all the|all medicines|all tablets|all pills|how many medicines|how many tablets|what medicines|which medicines|which tablets|what pills|everything i need|all my meds|my medicines|my tablets|my pills)\b|सभी|सारी|सारे दवाई|कौन कौन सी|कौन सी दवाई|कौन सी गोली|सब दवाई|सब गोली|सब गोलियाँ|ସବୁ|ସବୁ ଔଷଧ|ସବୁ ଟାବଲେଟ୍|କେଉଁ ଔଷଧ|எல்லா|எல்லா மருந்து|எல்லா மாத்திரை|எந்த மருந்து|எல்லாமே|అన్ని|అన్ని మందులు|అన్ని మాత్రలు|ఏ ఏ మందులు|ఏమేమి|সব|সব ওষুধ|কোন কোন ওষুধ|সব মেডিসিন|सर्व|सर्व गोळ्या|सगळ्या|सर्व औषधे|எல்லா|எல்லா மரன்|ഏതൊക്കെ|ഏതൊക്കെ മരുന്ന്/i;

/**
 * Generic deflection regex: matches Gemini hallucination replies like
 * "What do you want to know?" in all 7 languages. These must be overridden.
 */
export const GENERIC_DEFLECTION_REGEX =
  /\b(what do you want to know|tell me what you want|what would you like to know|how can i help you today|what can i help you with|what are you looking for|i am listening|please tell me|what do you need|what do you want|what can i do|please speak|please say something)\b|କଣ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି|ଆପଣ କ'ଣ ଜାଣିବାକୁ|ଆପଣ କ'ଣ ଚାହୁଁଛନ୍ତି|ମୁଁ ଶୁଣୁଛି|ఏమి తెలుసుకోవాలనుకుంటున్నారు|మీరు ఏమి అడగాలనుకుంటున్నారు|నేను వింటున్నాను|क्या जानना चाहते हैं|आप क्या जानना चाहते|मैं सुन रहा|क्या जाणायचे आहे|काय जाणायचे|ഏതൊക്കെ അറിയണം|നിങ്ങൾ എന്ത് അറിയണം|ഞാൻ കേൾക്കുന്നുണ്ട്|என்ன தெரிந்துகொள்ள வேண்டும்|என்ன கேட்கணும்|நான் கேட்கிறேன்|কী জানতে চাইছেন|আপনি কী জানতে চান|আমি শুনছি/i;

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN ANALYSIS HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Check if a dose pattern code has a night/bedtime slot */
export function patternHasNightSlot(patternCode: string): boolean {
  const p = patternCode.trim().toUpperCase();
  if (/^\d-\d-\d(-\d)?$/.test(p)) {
    const parts = p.split('-').map(Number);
    return parts[2] > 0 || (parts.length > 3 && parts[3] > 0);
  }
  return /\b(TDS|QID|BD|BID|HS|BEDTIME|NOCTE|THREE TIMES|FOUR TIMES|TWICE DAILY|AT NIGHT|NIGHT)\b/i.test(p);
}

/** Check if a dose pattern code has a morning slot */
export function patternHasMorningSlot(patternCode: string): boolean {
  const p = patternCode.trim().toUpperCase();
  if (/^\d-\d-\d(-\d)?$/.test(p)) {
    const parts = p.split('-').map(Number);
    return parts[0] > 0;
  }
  return /\b(TDS|QID|BD|BID|OD|ONCE DAILY|MORNING)\b/i.test(p);
}

// ─────────────────────────────────────────────────────────────────────────────
// BEDTIME SCHEDULE EVALUATION (pure function — no DB calls)
// ─────────────────────────────────────────────────────────────────────────────

export type BedtimeMedicineStatus = 'TAKE_TONIGHT' | 'NOT_NEEDED_TONIGHT' | 'TAKEN_TONIGHT';

export interface BedtimeMedicineResult {
  medicineKey: string;
  medicineName: string;
  patternCode: string;
  status: BedtimeMedicineStatus;
}

export interface BedtimeScheduleResult {
  medicines: BedtimeMedicineResult[];
  hasTakeTonight: boolean;
  hasAlreadyTaken: boolean;
  spokenReply: string;
}

/**
 * Evaluate which medicines need to be taken tonight.
 * @param rules  - Active prescription rules (pre-fetched from DB / demo)
 * @param todayLogs - Today's logged doses (pre-fetched from IndexedDB)
 * @param now    - Current Date object
 * @param language - Active UI language code
 */
export function evaluateBedtimeSchedule(
  rules: Array<{ medicineKey: string; medicineName: string; patternCode: string }>,
  todayLogs: Array<{ medicineKey?: string; takenAt?: number; slot?: string }>,
  now: Date,
  language: string
): BedtimeScheduleResult {
  const currentHour = now.getHours();
  const isNightTime = currentHour >= 18 || currentHour < 6;

  const results: BedtimeMedicineResult[] = rules.map((rule) => {
    const needsNight = patternHasNightSlot(rule.patternCode);
    if (!needsNight) {
      return {
        medicineKey: rule.medicineKey,
        medicineName: rule.medicineName,
        patternCode: rule.patternCode,
        status: 'NOT_NEEDED_TONIGHT' as BedtimeMedicineStatus
      };
    }

    const tonightCutoff = isNightTime
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0, 0).getTime()
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 18, 0, 0, 0).getTime();

    const takenTonight = todayLogs.some(
      (log) =>
        (log.medicineKey === rule.medicineKey || log.medicineKey === 'general_medicine') &&
        typeof log.takenAt === 'number' &&
        log.takenAt >= tonightCutoff
    );

    return {
      medicineKey: rule.medicineKey,
      medicineName: rule.medicineName,
      patternCode: rule.patternCode,
      status: takenTonight
        ? ('TAKEN_TONIGHT' as BedtimeMedicineStatus)
        : ('TAKE_TONIGHT' as BedtimeMedicineStatus)
    };
  });

  const hasTakeTonight = results.some((r) => r.status === 'TAKE_TONIGHT');
  const hasAlreadyTaken = results.some((r) => r.status === 'TAKEN_TONIGHT');
  const takeList = results.filter((r) => r.status === 'TAKE_TONIGHT').map((r) => r.medicineName);
  const takenList = results.filter((r) => r.status === 'TAKEN_TONIGHT').map((r) => r.medicineName);
  const notNeededList = results.filter((r) => r.status === 'NOT_NEEDED_TONIGHT').map((r) => r.medicineName);

  const spokenReply = formatBedtimeReply(takeList, takenList, notNeededList, hasTakeTonight, hasAlreadyTaken, language);

  return { medicines: results, hasTakeTonight, hasAlreadyTaken, spokenReply };
}

/**
 * Format warm, specific, localized bedtime reply for all 7 Indian languages.
 */
export function formatBedtimeReply(
  takeList: string[],
  takenList: string[],
  notNeededList: string[],
  hasTakeTonight: boolean,
  hasAlreadyTaken: boolean,
  language: string
): string {
  const join = (names: string[]): string => names.join(', ');

  if (!hasTakeTonight && !hasAlreadyTaken && notNeededList.length === 0) {
    return _noPrescriptionReply(language);
  }

  switch (language) {
    case 'or-IN': {
      let r = '';
      if (hasTakeTonight)   r += `ରାତ୍ରି ଖାଇବା ପରେ ${join(takeList)} ନେବାର ଅଛି। `;
      if (hasAlreadyTaken)  r += `${join(takenList)} ଆଜି ରାତ୍ରି ପାଇଁ ନେଇ ସାରିଛନ୍ତି। `;
      if (notNeededList.length) r += `${join(notNeededList)} କେବଳ ସକାଳ ପାଇଁ, ରାତ୍ରିରେ ଦରକାର ନାହିଁ।`;
      return r.trim() || 'ଆଜି ରାତ୍ରି ଔଷଧ ଆବଶ୍ୟକ ନାହିଁ।';
    }
    case 'ml-IN': {
      let r = '';
      if (hasTakeTonight)   r += `ഇന്ന് രാത്രി ഭക്ഷണം കഴിഞ്ഞ് ${join(takeList)} കഴിക്കണം. `;
      if (hasAlreadyTaken)  r += `${join(takenList)} ഇന്ന് രാത്രി ഇതിനകം കഴിച്ചു. `;
      if (notNeededList.length) r += `${join(notNeededList)} രാവിലെ മാത്രം — ഇന്ന് രാത്രി വേണ്ട.`;
      return r.trim() || 'ഇന്ന് രാത്രി മരുന്ന് ആവശ്യമില്ല.';
    }
    case 'ta-IN': {
      let r = '';
      if (hasTakeTonight)   r += `இரவு சாப்பிட்ட பிறகு ${join(takeList)} சாப்பிட வேண்டும். `;
      if (hasAlreadyTaken)  r += `${join(takenList)} இன்றிரவு ஏற்கனவே எடுத்தாயிற்று. `;
      if (notNeededList.length) r += `${join(notNeededList)} காலையில் மட்டும் — இன்றிரவு தேவையில்லை.`;
      return r.trim() || 'இன்றிரவு மருந்து தேவையில்லை.';
    }
    case 'te-IN': {
      let r = '';
      if (hasTakeTonight)   r += `రాత్రి భోజనం తర్వాత ${join(takeList)} వేసుకోవాలి. `;
      if (hasAlreadyTaken)  r += `${join(takenList)} ఈ రాత్రికి ఇప్పటికే వేసుకున్నారు. `;
      if (notNeededList.length) r += `${join(notNeededList)} ఉదయం మాత్రమే — ఈ రాత్రి అవసరం లేదు.`;
      return r.trim() || 'ఈ రాత్రి మందు అవసరం లేదు.';
    }
    case 'bn-IN': {
      let r = '';
      if (hasTakeTonight)   r += `রাতের খাবারের পর ${join(takeList)} খেতে হবে। `;
      if (hasAlreadyTaken)  r += `${join(takenList)} আজ রাতের জন্য ইতিমধ্যে খেয়েছেন। `;
      if (notNeededList.length) r += `${join(notNeededList)} শুধু সকালে — আজ রাতে দরকার নেই।`;
      return r.trim() || 'আজ রাতে কোনো ওষুধ দরকার নেই।';
    }
    case 'mr-IN': {
      let r = '';
      if (hasTakeTonight)   r += `रात्रीच्या जेवणानंतर ${join(takeList)} घ्यायची आहे. `;
      if (hasAlreadyTaken)  r += `${join(takenList)} आज रात्री आधीच घेतली आहे. `;
      if (notNeededList.length) r += `${join(notNeededList)} फक्त सकाळसाठी — आज रात्री नको.`;
      return r.trim() || 'आज रात्री कोणतेही औषध नाही.';
    }
    case 'hi-IN':
    default: {
      let r = '';
      if (hasTakeTonight)   r += `रात के खाने के बाद ${join(takeList)} लेनी है। `;
      if (hasAlreadyTaken)  r += `${join(takenList)} आज रात के लिए पहले ही ले चुके हैं। `;
      if (notNeededList.length) r += `${join(notNeededList)} सिर्फ सुबह के लिए है — रात में नहीं चाहिए।`;
      return r.trim() || 'आज रात कोई दवाई नहीं है।';
    }
  }
}

function _noPrescriptionReply(language: string): string {
  switch (language) {
    case 'or-IN': return 'ଆପଣଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ ସଂରକ୍ଷିତ ନାହିଁ। ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପସନ ସ୍କ୍ୟାନ ବା ଯୋଡ଼ ।';
    case 'ml-IN': return 'ഡോക്ടറുടെ കുറിപ്പടി ഇതുവരെ ചേർത്തിട്ടില്ല. Docs-ൽ ചേർക്കൂ.';
    case 'ta-IN': return 'டாக்டர் குறிப்பு இதுவரை சேர்க்கப்படவில்லை. Docs-ல் சேர்க்கவும்.';
    case 'te-IN': return 'డాక్టర్ ప్రిస్క్రిప్షన్ ఇంకా జోడించలేదు. Docs-లో జోడించండి.';
    case 'bn-IN': return 'ডাক্তারের প্রেসক্রিপশন এখনও যোগ করা হয়নি। Docs-এ যোগ করুন।';
    case 'mr-IN': return 'डॉक्टरांचे प्रिस्क्रिप्शन अद्याप जोडलेले नाही. Docs मध्ये जोडा.';
    default:      return 'डॉक्टर का प्रिस्क्रिप्शन अभी तक सेव नहीं हुआ। Docs में स्कैन करें।';
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 3: EXPANDED 7-LANGUAGE SOS, DAILY RECAP, SCAM & MEMORY PATTERNS
// ═══════════════════════════════════════════════════════════════════════════

export const SOS_HEALTH_REGEX =
  /help me|i fell|fell down|feeling dizzy|dizzy|chakkar|chest pain|chest tightness|breathless|short of breath|high bp|low sugar|sugar low|bp high|seene mein dard|saans phool|tabiyat kharab|emergency|\bsos\b|bachao|madad|call ambulance|call priya|gir gaya|gir gayi|udambu sari illa|thalai suthuthu|vizhundhuten|vizhunduvitten|nenju vali|moochu thinarugirathu|priyavai koopidu|thala karangunnu|veenu|veenupoyi|vayya|vayyathe|nenchuvedana|shwasam muttunnu|priyaye vilikku|thala tirugutondi|kalla tiruguthondi|kallu tirugutunnayi|padipoyanu|chhatilo noppi|oopiri adatam ledu|ontlo bagoledu|priyaku phone chey|matha ghurche|matha ghurchhe|pore gechi|buke byatha|shwashkoshto|shorir kharap|priyake phone koro|bhalo lagteche na|mote bhala laguni|bhal nai|bhal nai lagbar|munda bulauchi|padigali|chhatire jantrana|nishwas nebaku kasta|deha kharap|priyaku phone kara|chakkar yete|chhatit dukhtay|padlo|padle|shwas ghyayla tras|bara vatat nahi|priyala phone kar|madat kara|गिर गया|गिर गई|चक्कर|चक्कर आ रहा|मदद|बचाओ|सीने में दर्द|सांस फूल रही|तबीयत खराब|प्रिया को फोन|ମୋତେ ଭଲ ଲାଗୁନି|ଭଲ ନାଇଁ|ମୁଣ୍ଡ ବୁଲାଉଛି|ଛାତିରେ ଯନ୍ତ୍ରଣା|ପଡ଼ିଗଲି|ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ|ଦେହ ଖରାପ|ପ୍ରିୟାକୁ ଫୋନ୍ କର|ସାହାଯ୍ୟ|തല കറങ്ങുന്നു|നെഞ്ചുവേദന|ഞാൻ വീണു|വീണുപോയി|ശ്വാസം മുട്ടുന്നു|സഹായിക്കൂ|വയ്യ|പ്രിയയെ വിളിക്കൂ|தலை சுற்றுகிறது|நெஞ்சு வலி|விழுந்தேன்|விழுந்துவிட்டேன்|மூச்சு திணறுகிறது|உடம்பு சரியில்லை|பிரியாவை கூப்பிடு|உதவி|కళ్ళు తిరుగుతున్నాయి|ఛాతీలో నొప్పి|పడిపోయాను|ఊపిరి ఆడటం లేదు|ఒంట్లో బాగోలేదు|ప్రియాకు ఫోన్ చెయ్|సహాయం|মাথা ঘুরছে|বুকে ব্যথা|পড়ে গেছি|শ্বাসকষ্ট হচ্ছে|শরীর খারাপ|প্রিয়াকে ফোন করো|সাহায্য|चक्कर येतेय|छातीत दुखतंय|पडलो|पडले|श्वास घ्यायला त्रास|बरं वाटत नाही|प्रियाला फोन कर|मदत करा/i;

export const DAILY_RECAP_QUERY_REGEX =
  /what did i tell you today|what did i do today|today summary|today's summary|daily recap|aaj kya kya|aaj ka hisaab|aaj maine|आज का हिसाब|आज क्या|ଆଜିର ହିସାବ|ଆଜି କଣ କଣ|ଆଜି କ'ଣ|ഇന്നത്തെ വിവരങ്ങൾ|ഇന്ന് എന്തൊക്കെ|இன்றைய விவரம்|இன்று என்ன|ఈరోజు వివరాలు|ఈ రోజు ఏమి|আজকের হিসাব|আজ কী কী|आजचा तपशील|आज काय काय/i;

export const SCAM_SHIELD_QUERY_REGEX =
  /\b(scam|fraud|fake|farzi|phishing|lottery|digital arrest|virtual arrest|police|cbi|ncb|customs|otp|kyc|pin|anydesk|teamviewer|quicksupport|link|sms|bank block|account block|electricity cut|power cut|message check|check message|check this message|check sms|ye message|ehi message|ee message|asli|nakli|thagi|thaka|mosam|yemaathu|protharona|fasavnuk)\b|धोखा|फ्रॉड|ठगी|नकली|असली|डिजिटल अरेस्ट|सीबीआई|पुलिस|लिंक|बैंक ब्लॉक|बिजली कट|ଓଟିପି|ଠକେଇ|ଜାଲି|ଏହି ମେସେଜ୍|ଲିଙ୍କ୍|ଆକାଉଣ୍ଟ ବନ୍ଦ|ବିଜୁଳି କଟିଯିବ|ମୋସମ|തട്ടിപ്പ്|വ്യാജ|ഈ മെസ്സേജ്|മെസ്സേജ് നോക്കൂ|പരിശോധിക്കൂ|ലിങ്ക്|അക്കൗണ്ട് ബ്ലോക്ക്|മോசடி|ஏமாற்று|லிங்க்|அக்கவுண்ட் பிளாக்|మోసం|లింక్|ఖాతా బ్లాక్|కరెంట్ కట్|জালিয়াতি|প্রতারণা|লিংক|অ্যাকাউন্ট ব্লক|फसवणूक|लिंक|खाते बंद/i;

/**
 * Compact regional honorifics & code-mix summary injected into the Gemini system prompt
 * so cloud multimodal classification matches offline/detective accuracy across all 7 languages.
 */
export function buildCompactRegionalPromptSummary(language: string): string {
  const profile = getDialectProfile(language);
  return [
    `Regional Honorifics & Warmth: Address seniors respectfully (Maa/Baba/Amma/Aaji/Paatti — ${profile.honorificNote}).`,
    `Key Vocabulary (${profile.name}): ${profile.keyterms.join(', ')}.`,
    `Household Items (all 7 scripts): keys (ଚାବି/తాళం/चाबी/താക്കോൽ/சாவி/চাবি/किल्ली), glasses (ଚଷମା/కళ్ళద్దాలు/चश्मा/കണ്ണട/கண்ணாடி/চশমা/चष्मा), wallet/purse (ପର୍ସ/పర్స్/बटुआ/പേഴ്സ്), phone/charger (ଫୋନ୍/ଚାର୍ଜର/ఫోన్/ఛార్జర్/फोन), remote (ରିମୋଟ୍/రిమోట్/रिमोट), passbook (ପାସବୁକ୍/పాస్బుక్/पासबुक).`,
    `Emergency SOS triggers: chest pain, dizziness, fall, breathlessness, high BP, low sugar, or urgent "call Priya/ambulance" in any script -> ALWAYS "sos_help".`
  ].join('\n');
}

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 4: 4-LANGUAGE CLARIFICATION-FIRST MUSIC & BHAJAN RESOLVER
// ═══════════════════════════════════════════════════════════════════════════

export type MusicLanguageCodeServer = 'or' | 'ml' | 'hi' | 'en';

export interface ServerMusicAction {
  title: string;
  artist: string;
  language: MusicLanguageCodeServer;
  searchQuery: string;
}

export const MUSIC_GENERIC_REQUEST_REGEX =
  /bhajan|bhakti|song|songs|gaana|music|devotional|kirtan|aarti|lagao|chalao|sunao|sunna|suno|ଭଜନ|ଗୀତ|ସଙ୍ଗୀତ|ଶୁଣାଅ|ଶୁଣିବାକୁ|ଲଗାଅ|ଚଲାଅ|गाना|भजन|संगीत|सुनाओ|सुनना|चलाओ|लगाओ|പാട്ട്|paattu|ഗാനം|ഭജന|ഭജൻ|ഭക്തിഗാനം|കേൾക്കണം|കേൾപ്പിക്കൂ|വെയ്ക്കൂ|വെക്കൂ/i;

export const MUSIC_ANYTHING_CHOICE_REGEX =
  /\b(anything|any bhajan|any song|you choose|you pick|whatever|surprise me|koi bhi|kuch bhi|tum chuno|aap chuno|ethekilum|ethum mathi|jekounasi|tume bachha)\b|ଯେକୌଣସି|ତୁମେ ବାଛ|ଆପଣ ବାଛନ୍ତୁ|ଯାହା ବି|ഏതെങ്കിലും|നിങ്ങൾ തിരഞ്ഞെടുക്കൂ|कोई भी|तुम चुनो|अपनी पसंद|कुछ भी/i;

const KNOWN_BHAJAN_CATALOG: Array<{ pattern: RegExp; action: ServerMusicAction }> = [
  {
    pattern: /ahe nila saila|nila saila|ଆହେ ନୀଳ ଶୈଳ|ନୀଳ ଶୈଳ|bhikhari bal|ଭିକାରୀ ବଳ|jagannath|ଜଗନ୍ନାଥ/i,
    action: {
      title: 'Ahe Nila Saila',
      artist: 'Bhikhari Bal',
      language: 'or',
      searchQuery: 'Ahe Nila Saila Bhikhari Bal Odia Jagannath Bhajan'
    }
  },
  {
    pattern: /harivarasanam|ഹരിവരാസനം|ayyappa|അയ്യപ്പ|yesudas|യേശുദാസ്/i,
    action: {
      title: 'Harivarasanam',
      artist: 'K. J. Yesudas',
      language: 'ml',
      searchQuery: 'Harivarasanam K J Yesudas Malayalam Devotional'
    }
  },
  {
    pattern: /hanuman chalisa|हनुमान चालीसा|ହନୁମାନ ଚାଳିଶା|ഹനുമാൻ ചാലീസ|hariharan|gulshan kumar/i,
    action: {
      title: 'Shri Hanuman Chalisa',
      artist: 'Hariharan',
      language: 'hi',
      searchQuery: 'Shri Hanuman Chalisa Hariharan Hindi'
    }
  },
  {
    pattern: /krishna|କୃଷ୍ଣ|कृष्ण|കൃഷ്ണ|achyutam|achutam|keshavam|govind/i,
    action: {
      title: 'Achyutam Keshavam',
      artist: 'Traditional Bhajan',
      language: 'hi',
      searchQuery: 'Achyutam Keshavam Krishna Bhajan'
    }
  },
  {
    pattern: /om jai jagdish|ओम जय जगदीश|ଓମ୍ ଜୟ ଜଗଦୀଶ|aarti/i,
    action: {
      title: 'Om Jai Jagdish Hare',
      artist: 'Anuradha Paudwal',
      language: 'hi',
      searchQuery: 'Om Jai Jagdish Hare Aarti Hindi'
    }
  },
  {
    pattern: /suprabhatam|venkateswara|subbulakshmi|സുപ്രഭാതം/i,
    action: {
      title: 'Venkateswara Suprabhatam',
      artist: 'M. S. Subbulakshmi',
      language: 'en',
      searchQuery: 'Venkateswara Suprabhatam M S Subbulakshmi'
    }
  },
  {
    pattern: /shiva|mahadev|om namah shivaya|ଶିବ|शिव|ശിവ|gayatri/i,
    action: {
      title: 'Om Namah Shivaya',
      artist: 'Devotional Chant',
      language: 'hi',
      searchQuery: 'Om Namah Shivaya Peaceful Chant'
    }
  },
  {
    pattern: /rama|ram|ରାମ|राम|രാമ|raghupati|kabhi ram banke/i,
    action: {
      title: 'Raghupati Raghav Raja Ram',
      artist: 'Traditional Bhajan',
      language: 'hi',
      searchQuery: 'Raghupati Raghav Raja Ram Bhajan'
    }
  },
  {
    pattern: /flute|instrumental|meditation|peaceful/i,
    action: {
      title: 'Peaceful Instrumental Bhajan',
      artist: 'Spiritual Melodies',
      language: 'en',
      searchQuery: 'Peaceful Indian Flute Instrumental Meditation'
    }
  }
];

export function toMusicShortLang(language: string, transcript = ''): MusicLanguageCodeServer {
  if (language === 'or-IN' || language === 'or') return 'or';
  if (language === 'ml-IN' || language === 'ml') return 'ml';
  if (language === 'hi-IN' || language === 'hi') return 'hi';
  // If purely ASCII English request, allow 'en'
  if (/^[a-zA-Z0-9\s.,!?'"-]+$/.test(transcript.trim()) && transcript.trim().length > 0) {
    return 'en';
  }
  return 'hi';
}

export function getMusicClarificationPrompt(shortLang: MusicLanguageCodeServer): string {
  switch (shortLang) {
    case 'or':
      return "ଆପଣ କେଉଁ ଭଜନ ବା ଗୀତ ଶୁଣିବାକୁ ଚାହୁଁଛନ୍ତି? ଯେପରିକି ଜଗନ୍ନାଥ ଭଜନ ('ଆହେ ନୀଳ ଶୈଳ'), ହନୁମାନ ଚାଳିଶା, ନା ଅନ୍ୟ କିଛି?";
    case 'ml':
      return 'ഏത് ഭജനയോ പാട്ടോ ആണ് കേൾക്കാൻ ആഗ്രഹിക്കുന്നത്? ഉദാഹരണത്തിന് ഹരിവരാസനം, കൃഷ്ണ ഭജന, അതോ മറ്റെന്തെങ്കിലും?';
    case 'hi':
      return 'आप कौन सा भजन या गाना सुनना चाहेंगे? जैसे हनुमान चालीसा, कृष्ण भजन, या कोई और?';
    case 'en':
    default:
      return 'Which bhajan or song would you like to listen to? For example, Hanuman Chalisa, Ahe Nila Saila, or something else?';
  }
}

export function getClassicMusicAction(shortLang: MusicLanguageCodeServer): ServerMusicAction {
  switch (shortLang) {
    case 'or':
      return {
        title: 'Ahe Nila Saila',
        artist: 'Bhikhari Bal',
        language: 'or',
        searchQuery: 'Ahe Nila Saila Bhikhari Bal Odia Jagannath Bhajan'
      };
    case 'ml':
      return {
        title: 'Harivarasanam',
        artist: 'K. J. Yesudas',
        language: 'ml',
        searchQuery: 'Harivarasanam K J Yesudas Malayalam Devotional'
      };
    case 'hi':
      return {
        title: 'Shri Hanuman Chalisa',
        artist: 'Hariharan',
        language: 'hi',
        searchQuery: 'Shri Hanuman Chalisa Hariharan Hindi'
      };
    case 'en':
    default:
      return {
        title: 'Peaceful Instrumental Bhajan',
        artist: 'Spiritual Melodies',
        language: 'en',
        searchQuery: 'Peaceful Indian Flute Instrumental Meditation'
      };
  }
}

export function formatMusicPlayingReply(title: string, shortLang: MusicLanguageCodeServer): string {
  switch (shortLang) {
    case 'or':
      return `ଠିକ୍ ଅଛି, '${title}' ଚଲାଉଛି।`;
    case 'ml':
      return `ശരി, '${title}' വെയ്ക്കുകയാണ്.`;
    case 'hi':
      return `ठीक है, '${title}' चला रही हूँ।`;
    case 'en':
    default:
      return `Sure, playing ${title} for you.`;
  }
}

export function resolveMusicTurn(
  transcript: string,
  uiLanguage: string,
  pendingAction?: string | null
): {
  mode: 'clarify' | 'play';
  reply: string;
  musicAction?: ServerMusicAction;
} | null {
  const trimmed = transcript.trim();
  if (!trimmed) return null;
  const shortLang =
    /^[a-zA-Z0-9\s.,!?'"-]+$/.test(trimmed) && !['or-IN', 'ml-IN', 'hi-IN'].includes(uiLanguage)
      ? 'en'
      : toMusicShortLang(uiLanguage, trimmed);

  // Rule C: "Play anything / You choose"
  if (MUSIC_ANYTHING_CHOICE_REGEX.test(trimmed)) {
    const classic = getClassicMusicAction(shortLang);
    return {
      mode: 'play',
      musicAction: classic,
      reply: formatMusicPlayingReply(classic.title, shortLang)
    };
  }

  // Rule B (Known specific bhajan/deity/singer)
  for (const entry of KNOWN_BHAJAN_CATALOG) {
    if (entry.pattern.test(trimmed)) {
      return {
        mode: 'play',
        musicAction: entry.action,
        reply: formatMusicPlayingReply(entry.action.title, shortLang)
      };
    }
  }

  // Rule B (Follow-up after clarification question — user named any custom song)
  if (pendingAction === 'awaiting_music_choice') {
    const cleanTitle = trimmed
      .replace(/^(play|listen to|put on|chala do|lagao|sunao)\s+/i, '')
      .trim() || trimmed;
    const langTag = shortLang === 'or' ? 'Odia' : shortLang === 'ml' ? 'Malayalam' : shortLang === 'hi' ? 'Hindi' : '';
    const customAction: ServerMusicAction = {
      title: cleanTitle,
      artist: langTag ? `${langTag} Devotional / Music` : 'Devotional Music',
      language: shortLang,
      searchQuery: `${cleanTitle} ${langTag} bhajan song`.trim()
    };
    return {
      mode: 'play',
      musicAction: customAction,
      reply: formatMusicPlayingReply(customAction.title, shortLang)
    };
  }

  // Rule A (Generic music/bhajan request with no specific name)
  if (MUSIC_GENERIC_REQUEST_REGEX.test(trimmed)) {
    return {
      mode: 'clarify',
      reply: getMusicClarificationPrompt(shortLang)
    };
  }

  return null;
}
