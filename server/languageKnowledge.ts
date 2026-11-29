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
    keyterms: ['Smriti', 'Priya', 'BP tablet', 'sugar tablet', 'chabi', 'chasma', 'ausadha', 'batika', 'OTP', 'KYC', 'Digital Arrest']
  },
  'ml-IN': {
    code: 'ml-IN',
    name: 'Malayalam',
    script: 'Malayalam (മലയാളം)',
    honorificNote: 'Use respectful നിങ്ങൾ/അമ്മേ-friendly warm phrasing.',
    sarvamCode: 'ml-IN',
    dialectGuide:
      'South Malayalam (Thiruvananthapuram/Kollam: enthuva, evideya, cheytho, poyille, kanunnilla, aano, vayya, thala karangunnu, veenu, thakkol, chavi, kannada, marunnu, gulika, kazhicho, kazhichu, samayam ethrayayi, kurachu pathukke parayu, valuthakki kanikku), Central Malayalam (Kottayam/Thrissur: entha, evida, vachirunnu, eduthu, vilikku, mole/makal, paattu idu), Malabar (Kozhikode/Kannur: enthaanu, evideyaanu, ijju, nammal, kittunnilla, poyi, vayyathe), and Manglish (BP gulika kazhicho, keys evideya vachath, scam aano nokku).',
    keyterms: ['Smriti', 'Priya', 'BP gulika', 'marunnu', 'thakkol', 'kannada', 'OTP', 'KYC', 'Digital Arrest']
  },
  'hi-IN': {
    code: 'hi-IN',
    name: 'Hindi',
    script: 'Devanagari (हिन्दी)',
    honorificNote: 'Use warm, respectful आप phrasing.',
    sarvamCode: 'hi-IN',
    dialectGuide:
      'Standard Hindi, UP/Bihar/Bhojpuri-inflected (kahan rakhe hain, ka baje, dawai khaye ka, hum gir gaye), Delhi/Punjabi-Hinglish, and Mumbaiya Hinglish (chabi, chashma, goli, chakkar, tabiyat kharab, dhire bolo, bada dikhao, asli hai ya nakli, farzi, thagi, kitne baje).',
    keyterms: ['Smriti', 'Priya', 'BP tablet', 'sugar tablet', 'chabi', 'chashma', 'dawai', 'goli', 'OTP', 'KYC', 'Digital Arrest']
  },
  'ta-IN': {
    code: 'ta-IN',
    name: 'Tamil',
    script: 'Tamil (தமிழ்)',
    honorificNote: 'Use warm, respectful நீங்கள் phrasing.',
    sarvamCode: 'ta-IN',
    dialectGuide:
      'Chennai colloquial (enga vechhen, saavi, kannadi, marunthu, maathirai, saptacha, saptuten, thalai suthuthu, vizhundhuten, medhuva pesu, perisa kaattu, enna time aachu, yemaathu/scam), Madurai/Southern (yenga, sollunga, udambu sari illa), Kongu/Coimbatore (ennanga, vechirukken), and Tanglish.',
    keyterms: ['Smriti', 'Priya', 'BP maathirai', 'marunthu', 'saavi', 'kannadi', 'OTP', 'KYC', 'Digital Arrest']
  },
  'te-IN': {
    code: 'te-IN',
    name: 'Telugu',
    script: 'Telugu (తెలుగు)',
    honorificNote: 'Use warm, respectful మీరు phrasing.',
    sarvamCode: 'te-IN',
    dialectGuide:
      'Telangana (ekkada pettina, taalam, kallajodu, mandu veskunnana, veskunna, thala tirugutondi, padipoyanu, mellaga cheppu, peddaga chupinchu, samayam entha, mosam), Coastal Andhra (ekkada pettanu, vesukunnana), Rayalaseema (yaada pettina), and Tenglish.',
    keyterms: ['Smriti', 'Priya', 'BP mandu', 'mandu', 'taalam', 'kallajodu', 'OTP', 'KYC', 'Digital Arrest']
  },
  'bn-IN': {
    code: 'bn-IN',
    name: 'Bengali',
    script: 'Bengali (বাংলা)',
    honorificNote: 'Use warm, respectful আপনি phrasing.',
    sarvamCode: 'bn-IN',
    dialectGuide:
      'Kolkata/Ghoti (kothay rekhechi, chabi, choshma, oshudh kheyechi ki, kheyechi, matha ghurchhe, pore gechi, aste bolo, boro kore dekhao, kota baje, protharona/fake), East Bengali/Bangal (koi rakhsi, khaisi ni, bhalo lagteche na), and Banglish.',
    keyterms: ['Smriti', 'Priya', 'BP oshudh', 'oshudh', 'chabi', 'choshma', 'OTP', 'KYC', 'Digital Arrest']
  },
  'mr-IN': {
    code: 'mr-IN',
    name: 'Marathi',
    script: 'Devanagari (मराठी)',
    honorificNote: 'Use warm, respectful तुम्ही/आपण phrasing.',
    sarvamCode: 'mr-IN',
    dialectGuide:
      'Pune/Standard (kuthe thevli, chavi, chashma, aushadh ghetle ka, ghetle, chakkar yete, padlo/padle, halu bol, motha dakhav, kiti vajle, fasavnuk), Mumbai colloquial, Vidarbha/Nagpuri (kuth thevla, ghetla ka), Konkani-inflected Marathi, and Marathish code-mix.',
    keyterms: ['Smriti', 'Priya', 'BP goli', 'aushadh', 'chavi', 'chashma', 'OTP', 'KYC', 'Digital Arrest']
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
      'Smriti',
      ...profile.keyterms
    ])
  );
  return merged.join(', ');
}
