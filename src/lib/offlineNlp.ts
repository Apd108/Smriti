import { ClassificationResult, DocumentPresetId, LanguageCode } from '../types';
import { LANGUAGES } from '../data/languages';
import {
  canonicalToItemKey,
  getMedicineDisplayName,
  resolveMedicineKey,
  SYNONYM_MAP
} from './memoryDb';
import { LOCALIZED_ITEM_NAMES } from '../data/demoData';
import {
  CLIENT_MUSIC_ANYTHING_REGEX,
  CLIENT_MUSIC_GENERIC_REGEX,
  resolveClientMusicTurn
} from './musicIntent';

const LANGUAGE_SWITCH_MAP: Record<string, LanguageCode> = {
  hindi: 'hi-IN',
  hindustani: 'hi-IN',
  हिन्दी: 'hi-IN',
  हिंदी: 'hi-IN',
  tamil: 'ta-IN',
  தமிழ்: 'ta-IN',
  telugu: 'te-IN',
  తెలుగు: 'te-IN',
  bengali: 'bn-IN',
  bangla: 'bn-IN',
  বাংলা: 'bn-IN',
  marathi: 'mr-IN',
  मराठी: 'mr-IN',
  odia: 'or-IN',
  oriya: 'or-IN',
  ଓଡ଼ିଆ: 'or-IN',
  malayalam: 'ml-IN',
  മലയാളം: 'ml-IN'
};

const YES_WORDS = new Set([
  'yes', 'yeah', 'yep', 'haan', 'ha', 'haa', 'ji', 'theek', 'sahi', 'correct', 'ok',
  'okay', 'aama', 'avunu', 'hya', 'hoy', 'ho', 'hnn', 'athe', 'sheri', 'aano',
  'हाँ', 'हा', 'जी', 'सही', 'ठीक', 'சரி', 'ஆம்', 'అవును', 'సరే', 'হ্যাঁ', 'ঠিক',
  'होय', 'बरोबर', 'ହଁ', 'ଠିକ୍', 'അതെ', 'ശരി', 'ആം'
]);

const NO_WORDS = new Set([
  'no', 'nope', 'nahi', 'nahin', 'na', 'galat', 'wrong', 'cancel', 'illai',
  'ledu', 'naa', 'nako', 'nahii', 'alla', 'venda', 'illa', 'nai',
  'नहीं', 'ना', 'गलत', 'இல்லை', 'வேண்டாம்', 'లేదు', 'కాదు', 'না', 'ভুল',
  'नाही', 'नको', 'ନାହିଁ', 'ଭୁଲ୍', 'ନାଇଁ', 'അല്ല', 'വേണ്ട', 'ഇല്ല'
]);

function extractItemFromText(text: string): { item: string; canonical: string } | null {
  const lower = text.toLowerCase();

  for (const [canonical, synonyms] of Object.entries(SYNONYM_MAP)) {
    for (const syn of synonyms) {
      const synLower = syn.toLowerCase();
      const escaped = synLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\s|[.,!?-])${escaped}($|\\s|[.,!?-])`, 'i');
      if (regex.test(lower) || lower.includes(synLower)) {
        return { item: syn, canonical };
      }
    }
  }
  return null;
}

function extractPlace(text: string, itemStr: string, language: LanguageCode): string {
  let cleaned = text;
  if (itemStr) {
    const escaped = itemStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(escaped, 'i'), '');
  }

  cleaned = cleaned
    .replace(/(rakhi hai|rakha hai|rakha|rakhi|rakhe|mein hai|par hai|pe hai|mein|par|pe)/gi, '')
    .replace(/(kept in|put in|placed on|is in|is on|in the|on the|at)/gi, '')
    .replace(/(le li|kha li|subah|shaam|ko|liya hai|liya)/gi, '')
    .replace(/(ରଖିଛି|ରଖିଛେ|ରଖିଥିଲି|ରଖାଯାଇଛି|ରେ ଅଛି|ରେ|ଉପରେ|ଖାଇଲି|ନେଲି|rakhichhe|rakhithili)/gi, '')
    .replace(/(வைத்துள்ளேன்|உள்ளது|இல் உள்ளது|சாப்பிட்டேன்)/gi, '')
    .replace(/(పెట్టాను|ఉన్నాయి|లో ఉంది|పై ఉంది|వేసుకున్నాను)/gi, '')
    .replace(/(রেখেছি|রাখা আছে|এ আছে|খেয়েছি|নিয়েছি)/gi, '')
    .replace(/(ठेवले आहे|ठेवली आहे|मध्ये आहे|घेतले)/gi, '')
    .replace(/(വെച്ചിട്ടുണ്ട്|വെച്ചു|വെച്ചത്|വച്ചിരുന്നു|കഴിച്ചു|vechu|vachirunnu|kazhichu|orthu vekkuka)/gi, '')
    .trim();

  if (cleaned.length >= 2) {
    return cleaned;
  }

  return (LANGUAGES[language] || LANGUAGES['hi-IN']).defaultDrawerPlace;
}

export function parseMemoryItemAndPlace(
  transcript: string,
  language: LanguageCode,
  fallbackItem: string,
  fallbackPlace: string,
  fallbackItemKey?: string
): { itemKey?: string; item: string; place: string } {
  const trimmed = transcript.trim();
  if (!trimmed) {
    return { itemKey: fallbackItemKey, item: fallbackItem, place: fallbackPlace };
  }
  const localizedItems = LOCALIZED_ITEM_NAMES[language] || LOCALIZED_ITEM_NAMES['hi-IN'];
  const extracted = extractItemFromText(trimmed);
  if (extracted) {
    const nativeItem = localizedItems[extracted.canonical] || extracted.canonical;
    const itemKey = canonicalToItemKey(extracted.canonical);
    const place = extractPlace(trimmed, extracted.item, language);
    return { itemKey, item: nativeItem, place };
  }
  const extractedPlace = extractPlace(trimmed, fallbackItem, language);
  return {
    itemKey: fallbackItemKey,
    item: fallbackItem,
    place: extractedPlace || fallbackPlace
  };
}

function detectDocumentPresetHint(lower: string): DocumentPresetId | undefined {
  if (/bill|electricity|bijli|ବିଲ୍|ബിൽ|கட்டணம்|బిల్లు|বিদ্যুৎ|वीज/.test(lower)) {
    return 'electricity_bill';
  }
  if (/parchi|prescription|doctor|ପ୍ରେସକ୍ରିପସନ୍|കുറിപ്പടി|சீட்டு|ప్రిస్క్రిప్షన్|প্রেসক্রিপশন|प्रिस्क्रिप्शन/.test(lower)) {
    return 'prescription';
  }
  if (/strip|medicine|dawai|tablet|bati|ଔଷଧ|മരുന്ന്|ഗുളിക/.test(lower)) {
    return 'medicine_strip';
  }
  return undefined;
}

function formatCurrentTimeReply(language: LanguageCode): string {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const dayStr = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });

  switch (language) {
    case 'ml-IN':
      return `ഇപ്പോൾ സമയം ${timeStr} ആണ്. ഇന്ന് ${dayStr}.`;
    case 'or-IN':
      return `ଏବେ ସମୟ ${timeStr} ହୋଇଛି। ଆଜି ${dayStr} ଅଟେ।`;
    case 'ta-IN':
      return `இப்போது நேரம் ${timeStr}. இன்று ${dayStr}.`;
    case 'te-IN':
      return `ఇప్పుడు సమయం ${timeStr} అయింది. ఈ రోజు ${dayStr}.`;
    case 'bn-IN':
      return `এখন সময় ${timeStr}। আজ ${dayStr}।`;
    case 'mr-IN':
      return `आता ${timeStr} वाजले आहेत. आज ${dayStr} आहे.`;
    case 'hi-IN':
    default:
      return `अभी ${timeStr} बजे हैं। आज ${dayStr} है।`;
  }
}

const SCHEDULE_TIMING_REGEX =
  /\b(when should i take|when to take|when do i take|when is my next|when is the next|next dose|next\s+\w*\s*(?:tablet|pill|dose|medicine|goli|dawai)|medicine schedule|tablet schedule|pill schedule|dose timing|what does (?:the|my) prescription say|according to.*(?:doctor|prescription)|as per.*(?:doctor|prescription)|doctor'?s?\s+prescription.*when|hisaab se|kab leni|kab khani|agli\s+(?:goli|dawai|dose))\b|पर्ची के हिसाब|डॉक्टर के अनुसार.*(?:दवा|गोली|कब)|प्रेसक्रिप्शन के अनुसार|अगली\s*(?:दवा|गोली)|ପ୍ରେସକ୍ରିପସନ୍\s*ଅନୁସାରେ|ଡାକ୍ତରଙ୍କ.*ଅନୁସାରେ|କେତେବେଳେ\s*(?:ଖାଇବି|ନେବି|ଖାଇବାର)|ପରବର୍ତ୍ତୀ\s*(?:ଔଷଧ|ବଟିକା|ଟାବଲେଟ୍|ଡୋଜ୍)|കുറിപ്പടി\s*പ്രകാരം|ഡോക്ടറുടെ.*പ്രകാരം|എപ്പോൾ\s*(?:കഴിക്കണം|കഴിക്കേണ്ടത്)|അടുത്ത\s*(?:മരുന്ന്|ഗുളിക|ഡോസ്)|மருந்து சீட்டு(?:ப்)?படி|எப்போது\s*(?:சாப்பிட|எடுக்க)|அடுத்த\s*(?:மாத்திரை|மருந்து)|ప్రిస్క్రిప్షన్\s*ప్రకారం|ఎప్పుడు\s*(?:వేసుకోవాలి|తీసుకోవాలి)|తర్వాతి\s*(?:మాత్ర|మందు)|প্রেসক্রিপশন\s*অনুযায়ী|কখন\s*(?:খাব|নেব)|পরের\s*(?:ওষুধ|বড়ি)|प्रिस्क्रिप्शननुसार|डॉक्टरांच्या सल्ल्यानुसार|केव्हा\s*(?:घ्यायची|खायची)|पुढची\s*गोळी/i;

const WATER_KEYWORD_REGEX =
  /\b(water|glass of water|glasses of water|paani|pani|jal|neer|thanni|tanni|neellu|nillu|jol|paniyo|hydration)\b|पानी|जल|ପାଣି|ଜଳ|വെള്ളം|ജലം|ദാഹം|தண்ணீர்|நீர்|నీళ్ళు|నీరు|మంచి నీళ్ళు|জল|পানি|पाणी/i;

const WATER_CHECK_CUE_REGEX =
  /\b(how much water|how many glasses|did i drink|have i drunk|have i drank|kitna paani|kitne glass|ketti glass|keta glass|ethra glass|evlo thanni|enni glass|koto glass|kiti glass|koy glass|paani piya kya|pani piya kya|hydration)\b|कितना पानी|कितने गिलास|କେତେ ଗ୍ଲାସ୍|କେତେ ପାଣି|ପିଇଛି କି|ପିଇଲିଣି କି|എത്ര ഗ്ലാസ്സ്|എത്ര വെള്ളം|കുടിച്ചോ|எவ்வளவு தண்ணீர்|குடித்தேனா|ఎంత నీళ్ళు|ఎన్ని గ్లాసులు|తాగానా|কত গ্লাস|কতটা জল|খেয়েছি কি|किती ग्लास|किती पाणी|प्यायलो का/i;

const WATER_LOG_CUE_REGEX =
  /\b(drank|just drank|had water|had a glass|drink water|log water|pi liya|pi li|piya|pi rahi|pi raha|piyli|piili|kudichen|kudichuten|taaganu|taagenu|kheyechi|khelam|pilo|pyalo|pyayle|kudichu)\b|पी लिया|पी ली|पिया|ପିଇଲି|ପିଇସାରିଲି|ପିଇଛି|କୁଡ଼ିଚୁ|കുടിച്ചു|കഴിച്ചു|குடித்தேன்|குடித்துவிட்டேன்|తాగాను|తాగేసాను|খেয়েছি|খেলাম|प्यायलो|प्यायले|पिलो/i;

export function classifyOffline(
  transcript: string,
  language: LanguageCode,
  awaitingMusicChoice = false
): ClassificationResult {
  const trimmed = transcript.trim();
  const lower = trimmed.toLowerCase();
  const langConfig = LANGUAGES[language] || LANGUAGES['hi-IN'];
  const localizedItems = LOCALIZED_ITEM_NAMES[language] || LOCALIZED_ITEM_NAMES['hi-IN'];

  // 1. SOS Emergency (Highest Priority across all 7 languages + dialects)
  if (
    /help me|i fell|fell down|feeling dizzy|dizzy|chakkar|chest pain|chest tightness|breathless|short of breath|high bp|low sugar|sugar low|bp high|seene mein dard|saans phool|tabiyat kharab|emergency|\bsos\b|bachao|madad|call ambulance|call priya|priya ko phone|gir gaya|gir gayi|hum gir gaye|gira|गिर गया|गिर गई|चक्कर|चक्कर आ रहा|मदद|बचाओ|सीने में दर्द|सांस फूल रही|तबीयत खराब|प्रिया को फोन|ମୋତେ ଭଲ ଲାଗୁନି|ଭଲ ନାଇଁ|ମୁଣ୍ଡ ବୁଲାଉଛି|ଛାତିରେ ଯନ୍ତ୍ରଣା|ପଡ଼ିଗଲି|ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ|ଦେହ ଖରାପ|ପ୍ରିୟାକୁ ଫୋନ୍ କର|ସାହାଯ୍ୟ|mote bhala laguni|bhala laguni|bhal nai|bhal nai lagbar|munda bulauchi|padigali|തല കറങ്ങുന്നു|നെഞ്ചുവേദന|ഞാൻ വീണു|വീണുപോയി|വീണു|ശ്വാസം മുട്ടുന്നു|സഹായിക്കൂ|വയ്യ|പ്രിയയെ വിളിക്കൂ|thala karangunnu|veenu|vayya|vayyathe|thalai suthuthu|vizhundhuten|vizhunduvitten|udambu sari illa|தலை சுற்றுகிறது|நெஞ்சு வலி|கீழே விழுந்தேன்|விழுந்துவிட்டேன்|மூச்சு திணறுகிறது|உடம்பு சரியில்லை|பிரியாவை கூப்பிடு|உதவி|kalla tiruguthondi|thala tirugutondi|padi poyanu|padipoyanu|కళ్ళు తిరుగుతున్నాయి|ఛాతీలో నొప్పి|పడిపోయాను|ఊపిరి ఆడటం లేదు|ఒంట్లో బాగోలేదు|ప్రియాకు ఫోన్ చెయ్|సహాయం|matha ghurche|matha ghurchhe|bhalo lagteche na|মাথা ঘুরছে|বুকে ব্যথা|পড়ে গেছি|শ্বাসকষ্ট হচ্ছে|শরীর খারাপ|প্রিয়াকে ফোন করো|সাহায্য|chakkar yete|madat kara|पडलो|पडले|चक्कर येतेय|छातीत दुखतंय|श्वास घ्यायला त्रास|बरं वाटत नाही|प्रियाला फोन कर|मदत करा/i.test(
      lower
    )
  ) {
    return {
      intent: 'sos_help',
      slots: { contact: 'Priya' },
      confidence: 0.98,
      language,
      reply: langConfig.sosReassurance,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 2. Accessibility controls
  if (
    /speak slower|speak slowly|slow down|thoda dheere|dheere bolo|dhire bolo|dhire kuha|kurachu pathukke|pathukke parayu|medhuva pesu|mellaga cheppu|aste bolo|halu bol|धीरे बोलो|ଧୀରେ କୁହ|ଆଉ ଟିକେ ଧୀରେ|പതുക്കെ|medhuva|மெதுவாக|mellaga|మెల్లగా|aste|আস্তে|halu|हळू/i.test(
      lower
    )
  ) {
    return {
      intent: 'speak_slower',
      slots: {},
      confidence: 0.95,
      language,
      reply: langConfig.slowerConfirmed,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  if (
    /speak faster|speak normal|normal speed|tez bolo|तेज़ बोलो|जल्दी|ଜୋରରେ|ସାଧାରଣ ଗତି|ജോറിൽ|വേഗത|వేగంగా|வேகமாக/i.test(
      lower
    )
  ) {
    return {
      intent: 'speak_faster',
      slots: {},
      confidence: 0.93,
      language,
      reply: langConfig.fasterConfirmed,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  if (
    /make text bigger|bigger text|larger text|bada dikhao|aur bada|chhota dikh raha|akhyara bada kara|badhei de|valuthakki kanikku|perisa kaattu|peddaga chupinchu|boro kore dekhao|motha dakhav|बड़ा दिखाओ|ବଡ଼ କର|ଅକ୍ଷର ବଡ଼|വലുതാക്കി|വലിയ അക്ഷരം|perisa|பெரிதாக்கு|పెద్దది|বড় করো|मोठे अक्षर/i.test(
      lower
    )
  ) {
    return {
      intent: 'bigger_text',
      slots: {},
      confidence: 0.95,
      language,
      reply: langConfig.biggerConfirmed,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  if (
    /normal text|normal size|smaller text|chhota karo|छोटा करो|ସାଧାରଣ ଆକାର|സാധാരണ വലുപ്പം/i.test(
      lower
    )
  ) {
    return {
      intent: 'normal_text',
      slots: {},
      confidence: 0.93,
      language,
      reply: langConfig.normalTextConfirmed,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 2B. Voice Theme Switching (Dark / Light mode across all 7 languages)
  const isDarkThemeCmd =
    /\b(dark|night)\s*(mode|theme|screen)\b|(switch|turn|put|set|change|enable).{0,18}\b(dark|night)\b|डार्क\s*मोड|नाइट\s*मोड|ଡାର୍କ\s*ମୋଡ୍|ରାତି\s*ମୋଡ୍|ഡാർക്ക്\s*മോഡ്|രാത്രി\s*മോഡ്|ടാർക്ക്|டார்க்\s*மோட்|డార్క్\s*మోడ్|ডার্ক\s*মোড|डार्क\s*थीम/i.test(
      lower
    );
  const isLightThemeCmd =
    /\b(light|day|bright)\s*(mode|theme|screen)\b|(switch|turn|put|set|change|enable).{0,18}\b(light|day)\b|लाइट\s*मोड|डे\s*मोड|ଲାଇଟ୍\s*ମୋଡ୍|ଦିନ\s*ମୋଡ୍|ലൈറ്റ്\s*മോഡ്|ഡേ\s*മോഡ്|லைட்\s*மோட்|లైట్\s*మోడ్|লাইট\s*মোড|लाईट\s*मोड/i.test(
      lower
    );
  if (isDarkThemeCmd || isLightThemeCmd) {
    const targetTheme = isDarkThemeCmd ? 'dark' : 'light';
    return {
      intent: 'switch_theme',
      slots: { targetTheme },
      confidence: 0.95,
      language,
      reply: isDarkThemeCmd ? langConfig.darkThemeConfirmed : langConfig.lightThemeConfirmed,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 3. Daily Recap
  if (
    /what did i tell you today|what did i do today|today summary|today's summary|daily recap|aaj kya kya|aaj ka hisaab|aaj maine|आज का हिसाब|आज क्या|ଆଜିର ହିସାବ|ଆଜି କଣ କଣ|ଆଜି କ'ଣ|ഇന്നത്തെ വിവരങ്ങൾ|ഇന്ന് എന്തൊക്കെ|ഇന്നത്തെ|இன்றைய விவரம்|இன்று என்ன|ఈరోజు వివరాలు|ఈ రోజు ఏమి|আজকের হিসাব|আজ কী কী|আজকে|आजचा तपशील|आज काय काय/i.test(
      lower
    )
  ) {
    return {
      intent: 'daily_recap',
      slots: {},
      confidence: 0.93,
      language,
      reply: langConfig.dailyRecapTitle,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 3B. Explicit Time & Date Queries (strictly BEFORE check_medicine / find_memory)
  const isScheduleQuestion = SCHEDULE_TIMING_REGEX.test(lower);
  if (
    !resolveMedicineKey(trimmed) &&
    !isScheduleQuestion &&
    /what is the time|what'?s the time|what time|time now|current time|time is it|tell me the time|kya time|kitne baje|time kya|samay kya|samay|what day|today'?s date|what date|which day|aaj kya din|aaj ki tarikh|bajila|bajichi|samayam|ଟାଇମ୍|ସମୟ|ବାଜିଲା|କେତେ ଟା|ଆଜି କେତେ ତାରିଖ|କେତେ ବାଜିଲା|സമയം|എത്ര മണി|എത്രയായി|ഇന്ന് ഏത്|आज का समय|कितने बजे|समय क्या|என்ன நேரம்|సమయం|কটা বাজে|সময় কত|किती वाजले/i.test(
      lower
    )
  ) {
    return {
      intent: 'general_answer',
      slots: {},
      confidence: 0.96,
      language,
      reply: formatCurrentTimeReply(language),
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 4. Explain Document (never hijack prescription schedule timing questions)
  if (
    !isScheduleQuestion &&
    /read this medicine|explain this|explain bill|explain document|electricity bill|bijli bill|ye dawai kya hai|ye parchi|parchi padho|prescription|medicine strip|bill check|ଏହି ଔଷଧ ପଢ଼|କାଗଜ ପଢ଼|ବିଜୁଳି ବିଲ୍|ഈ മരുന്ന് വായിക്കൂ|ബിൽ നോക്കൂ|കുറിപ്പടി|மருந்து சீட்டு|மின்சார பில்|బిల్లు|ప్రిస్క్రిప్షన్|ওষুধের পাতা|বিদ্যুতের বিল|औषधाची पावती|वीज बिल/i.test(
      lower
    )
  ) {
    const docHint = detectDocumentPresetHint(lower);
    return {
      intent: 'explain_document',
      slots: { documentType: docHint },
      confidence: 0.92,
      language,
      reply: langConfig.showDocTitle,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 5. Yes / No Confirmations
  const singleWord = lower.replace(/[^a-zA-Z0-9\u0900-\u0D7F]/g, '');
  if (
    YES_WORDS.has(singleWord) ||
    /^(haan|ha|ji|yes|aama|avunu|hoy|ho|athe|sheri|aano)\b/i.test(lower)
  ) {
    return {
      intent: 'yes',
      slots: {},
      confidence: 0.95,
      language,
      reply: langConfig.yesLabel,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  if (
    NO_WORDS.has(singleWord) ||
    /^(nahi|na|no|illai|ledu|nako|alla|venda)\b/i.test(lower)
  ) {
    return {
      intent: 'no',
      slots: {},
      confidence: 0.95,
      language,
      reply: langConfig.cancelledReply,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 6. Switch Language
  if (
    /mein bolo|lo cheppu|re kuha|speak|change language|switch language|bol|bolo|മലയാളം|malayalam/i.test(
      lower
    ) ||
    /language/i.test(lower)
  ) {
    for (const [name, code] of Object.entries(LANGUAGE_SWITCH_MAP)) {
      if (lower.includes(name)) {
        const targetConfig = LANGUAGES[code];
        return {
          intent: 'switch_language',
          slots: { targetLanguage: code },
          confidence: 0.92,
          language: code,
          reply: targetConfig.switchedLanguage(targetConfig.nativeName),
          engine: 'offline',
          sttEngine: 'offline',
          keyConfigured: false,
          transcript: trimmed
        };
      }
    }
  }

  // 6B. Bedtime Multi-Medicine Schedule (HIGHEST priority within medicine intents)
  //     Detects: "I am going to sleep, what medicines should I take?" in all 7 languages
  const BEDTIME_RE =
    /\b(sleep|sleeping|going to sleep|go to sleep|going to bed|bedtime|at night|before bed|before sleeping|before i sleep|at bedtime|night time|goodnight|good night)\b|सोने|सो जाना|सोना|रात को|रात में|नींद|सोने जा|सोने से पहले|शयनकाल|ଶୋଇବ|ଶୋଇବାକୁ|ରାତ|ନିଦ|ଶୟନ|ଶୋଇ|ରାତ୍ରି|ഉറങ്ങ|ഉറങ്ങാൻ|ഉറക്കം|രാത്രി|ഉറങ്ങുക|കിടക്ക|ഉറക്കത്തിന്|தூங்க|தூக்கம்|இரவு|படுக்கை|தூக்கத்திற்கு|தூங்குவதற்கு|படுக்கச்|పడుకో|పడుకోబోతున్నాను|రాత్రి|నిద్ర|పడుకునే|నిద్రపోతు|ఆ రాత్రి|ঘুমাতে|ঘুম|রাতে|ঘুমাতে যাচ্ছি|রাত্রে|শুতে|झोप|झोपायला|रात्री|झोपण्यापूर्वी|रात्रीचे|झोपताना/i;

  const MEDICINE_CODE_MIX_RE =
    /\b(medicine|medicines|med|meds|pill|pills|tablet|tablets|capsule|capsules|dose|dosage|dawai|dawa|goli|goliyan|marunthu|maathirai|mandu|matra|oushadh|aushadh|ausadha|oshudh|aushadhi|gulika|marunnu|batika|goliya|davai|tab|tabs)\b|दवाई|दवा|गोली|गोलियाँ|टैबलेट|मेडिसिन|कैप्सूल|डोज़|औषधि|ଔଷଧ|ବଟିକା|ଟାବଲେଟ୍|ଟାବଲେଟ|ମେଡ଼ିସିନ୍|ମେଡ଼ିସିନ|ମେଡ|ଡୋଜ୍|ପିଲ୍|ମରୁନ|ମରୁନ୍|മരുന്ന്|ഗുളിക|ടാബ്‌ലെറ്റ്|ടാബ്ലറ്റ്|മെഡിസിൻ|മെഡിസിന്|ഡോസ്|மருந்து|மாத்திரை|டேப்லெட்|டேப்லட்|மெடிசின்|மெடிசன்|கேப்சூல்|மருந்துகள்|మందు|మాత్ర|మాత్రలు|టాబ్లెట్|మెడిసిన్|మెడిసన్|డోస్|ఔషధం|ওষুধ|বড়ি|ট্যাবলেট|মেডিসিন|মেডিসন|ক্যাপসুল|ডোজ|ওষুধপত্র|औषध|गोळी|गोळ्या|टॅबलेट|मेडिसिन|कॅप्सुल|डोज/i;

  const ALL_MED_RE =
    /\b(what all|which all|all my|all the|all medicines|all tablets|all pills|how many medicines|how many tablets|what medicines|which medicines|which tablets|what pills|everything i need|all my meds|my medicines|my tablets|my pills)\b|सभी|सारी|सारे दवाई|कौन कौन सी|कौन सी दवाई|कौन सी गोली|सब दवाई|सब गोली|सब गोलियाँ|ସବୁ|ସବୁ ଔଷଧ|ସବୁ ଟାବଲେଟ୍|କେଉଁ ଔଷଧ|எல்லா|எல்லா மருந்து|எல்லா மாத்திரை|எந்த மருந்து|எல்லாமே|అన్ని|అన్ని మందులు|అన్ని మాత్రలు|ఏ ఏ మందులు|ఏమేమి|সব|সব ওষుধ|কোন কোন ওষুধ|সব মেডিসিন|सर्व|सर्व गोळ्या|सगळ्या|सर्व औषधे|ഏതൊക്കെ|ഏതൊക്കെ മരുന്ന്/i;

  const hasBedtime = BEDTIME_RE.test(lower);
  const hasCodeMixMed = MEDICINE_CODE_MIX_RE.test(trimmed);
  const hasAllMed = ALL_MED_RE.test(lower);

  // Bedtime + any medicine word → all_medicines / bedtime schedule
  if (hasBedtime && (hasCodeMixMed || isScheduleQuestion)) {
    return {
      intent: 'check_medicine',
      slots: {
        medicineKey: 'all_medicines',
        askingSchedule: true,
        queryMode: 'bedtime'
      },
      confidence: 0.97,
      language,
      reply: '',
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // "What all medicines / which medicines" question → all_medicines overview
  if ((hasAllMed && hasCodeMixMed) || (hasAllMed && isScheduleQuestion)) {
    return {
      intent: 'check_medicine',
      slots: {
        medicineKey: 'all_medicines',
        askingSchedule: true,
        queryMode: 'all_today'
      },
      confidence: 0.95,
      language,
      reply: '',
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 7. Medicine Guardian across colloquial dialects (strictly above check_scam)
  const resolvedMedKey = resolveMedicineKey(trimmed);
  const medKey = resolvedMedKey || (hasCodeMixMed && isScheduleQuestion ? 'general_medicine' : null) || (isScheduleQuestion ? 'general_medicine' : null);
  const isMedQuestion =
    isScheduleQuestion ||
    /when did i take|did i take|have i taken|should i take|take.*or not|can i take|do i need to take|have to take|need to take|check if i took|whether i took|khaye ka|li kya|liya kya|le li kya|kha li kya|khai kya|khayi kya|leni hai kya|lena hai kya|khani hai kya|leni chahiye|khani chahiye|ली क्या|लिया क्या|खाई क्या|लेनी है क्या|खानी है क्या|लेनी चाहिए|khaaichi ki|khayichi ki|khaibi ki|nebi ki|khaili ki|ଖାଇଛି କି|ନେବି କି|ନେଇଛି କି|ଖାଏଲି କି|ଖାଇବି କି|କେତେବେଳେ|କରିବି କି|കഴിച്ചോ|കഴിക്കണോ|വേണ്ടയോ|ചെയ്തോ|എടുത്തോ|എപ്പോഴാണ്|എടുക്കണോ|kazhicho|kazhikkano|vendayo|cheytho|saptacha|saaptacha|veskunnana|vesukunnana|khaisi ni|kheyechi ki|ghetle ka|ghetla ka|சாப்பிட்டேனா|சாப்பிடலாமா|வேண்டுமா|వేసుకున్నానా|వేసుకోవాలా|వద్దా|খেয়েছি কি|খেতে হবে কি|खायची का|घ्यायची का|घेतली का|याद है क्या/i.test(
      lower
    );

  const isMedTakenStatement =
    /i took|took my|just took|taken my|le li|le rahi|le raha|liya hai|kha li|khayi hai|khai hai|khaili|saptuten|veskunna|vesukunna|ghetle|ghetli|ଖାଇଲି|ଖାଇସାରିଲି|ନେଲି|କରିଦେଲି|കഴിച്ചു|എടുത്തു|kazhichu|eduthu|சாப்பிட்டேன்|వేసుకున్నాను|খেয়েছি|নিয়েছি|घेतली|घेतले/i.test(
      lower
    );

  if (medKey && isMedQuestion) {
    const displayName = getMedicineDisplayName(medKey, language);
    return {
      intent: 'check_medicine',
      slots: {
        medicineKey: medKey,
        medicineName: displayName,
        item: displayName,
        itemKey: medKey,
        ...(isScheduleQuestion ? { askingSchedule: true } : {})
      },
      confidence: 0.94,
      language,
      reply: displayName,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  if (medKey && isMedTakenStatement) {
    const displayName = getMedicineDisplayName(medKey, language);
    return {
      intent: 'log_medicine',
      slots: {
        medicineKey: medKey,
        medicineName: displayName,
        item: displayName,
        itemKey: medKey
      },
      confidence: 0.94,
      language,
      reply: langConfig.confirmMedTemplate(displayName),
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 7B. Hydration Reminder ("Drink Water" log & check — zero collision with medicine)
  if (!resolvedMedKey && WATER_KEYWORD_REGEX.test(trimmed)) {
    if (
      WATER_CHECK_CUE_REGEX.test(lower) ||
      /\b(how much|how many|did i|have i)\b/i.test(lower)
    ) {
      return {
        intent: 'check_water',
        slots: {},
        confidence: 0.94,
        language,
        reply: langConfig.waterReminderTitle,
        engine: 'offline',
        sttEngine: 'offline',
        keyConfigured: false,
        transcript: trimmed
      };
    }
    if (
      WATER_LOG_CUE_REGEX.test(lower) ||
      /\b(had|took|finished)\b/i.test(lower)
    ) {
      return {
        intent: 'log_water',
        slots: {},
        confidence: 0.94,
        language,
        reply: langConfig.waterReminderTitle,
        engine: 'offline',
        sttEngine: 'offline',
        keyConfigured: false,
        transcript: trimmed
      };
    }
  }

  // 8. Check Scam (Inbox check OR verbal scam call/SMS description — requires scam/message context)
  const isVerbalScamDescription =
    /police.*call|police video call|digital arrest|virtual arrest|\bcbi\b|\bncb\b|customs|arrest warrant|asking.*otp|asking.*pin|kyc blocked|account blocked|lottery call|someone.*asking.*money|bank call.*otp|aadhaar.*call|anydesk|teamviewer|quicksupport/i.test(
      lower
    );

  if (
    isVerbalScamDescription ||
    /scam|fraud|fake|farzi|thagi|thaka|yemaathu|protharona|fasavnuk|\botp\b|\bkyc\b|\bpolice\b|\bcbi\b|\blink\b|digital arrest|bank block|account block|electricity cut|power cut|lottery|phishing|message check|check message|check this message|check sms|ye message|ehi message|ee message|scam aano|nokku|ई मैसेज|यह मैसेज|ଏହି ମେସେଜ୍|ഈ മെസ്സേജ്|மெசேஜ்.*சரி|మెసేజ్.*నిజ|মেসেজ.*আসল|हा मेसेज|is this safe|is this a scam|is it safe|is it fake|asli|nakli|धोखा|फ्रॉड|डिजिटल अरेस्ट|सीबीआई|पुलिस|लिंक|बैंक ब्लॉक|बिजली कट|ଓଟିପି|ଠକେଇ|ଜାଲି|ଲିଙ୍କ୍|ଆକାଉଣ୍ଟ ବନ୍ଦ|ବିଜୁଳି କଟିଯିବ|మోసం|లింక్|ఖాతా బ్లాక్|కరెంట్ కట్|மோசடி|லிங்க்|அக்கவுண்ட் பிளாக்|തട്ടിപ്പ്|ലിങ്ക്|അക്കൗണ്ട് ബ്ലോക്ക്|മെസ്സേജ് നോക്കൂ|സന്ദേശം പരിശോധിക്കൂ|জালিয়াতি|প্রতারণা|লিংক|অ্যাকাউন্ট ব্লক|फसवणूक|लिंक|खाते बंद/i.test(
      lower
    )
  ) {
    const scamReplies: Record<LanguageCode, string> = {
      'ml-IN': 'സന്ദേശം തട്ടിപ്പാണോ എന്ന് പരിശോധിക്കുകയാണ്.',
      'or-IN': 'ମୁଁ ଆପଣଙ୍କ ମେସେଜ୍ ଯାଞ୍ଚ କରୁଛି। ଠକେଇ ବା ନକଲି ଲିଙ୍କ୍ ଦେଖୁଛି।',
      'hi-IN': 'मैं आपका मैसेज चेक कर रही हूँ कि यह असली है या कोई फ्रॉड।',
      'ta-IN': 'உங்கள் மெசேஜை சரிபார்க்கிறேன். இது மோசடியா என்று பார்க்கிறேன்.',
      'te-IN': 'మీ మెసేజ్ చెక్ చేస్తున్నాను. ఇది మోసమా కాదా చూస్తున్నాను.',
      'bn-IN': 'আমি আপনার মেসেজ পরীক্ষা করছি। এটি নিরাপদ কিনা দেখছি।',
      'mr-IN': 'मी तुमचा मेसेज तपासत आहे. यात काही फसवणूक आहे का ते पाहत आहे.',
      'en-IN': 'Checking your message to see if it is safe or a scam.'
    };
    return {
      intent: 'check_scam',
      slots: isVerbalScamDescription ? { spokenScamText: trimmed } : {},
      confidence: 0.92,
      language,
      reply: scamReplies[language] || scamReplies['hi-IN'],
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 9. Read Message
  if (
    /read message|message padho|sms padho|kya aaya|message sunao|padh ke sunao|ପଢ଼|ମେସେଜ୍ ପଢ଼|संदेश|पढ़ो|വായിക്കൂ|മെസ്സേജ് വായി|സന്ദേശം/i.test(
      lower
    )
  ) {
    const readReplies: Record<LanguageCode, string> = {
      'ml-IN': 'ഞാൻ നിങ്ങളുടെ സന്ദേശം വായിച്ചു കേൾപ്പിക്കാം.',
      'or-IN': 'ମୁଁ ଆପଣଙ୍କ ମେସେଜ୍ ପଢ଼ି ଶୁଣାଉଛି।',
      'hi-IN': 'मैं आपका मैसेज पढ़कर सुना रही हूँ।',
      'ta-IN': 'உங்கள் மெசேஜை வாசித்து காட்டுகிறேன்.',
      'te-IN': 'మీ మెసేజ్ చదివి వినిపిస్తున్నాను.',
      'bn-IN': 'আমি আপনার মেসেজ পড়ে শোনাচ্ছি।',
      'mr-IN': 'मी तुमचा मेसेज वाचून दाखवत आहे.',
      'en-IN': 'I will read your message aloud.'
    };
    return {
      intent: 'read_message',
      slots: {},
      confidence: 0.88,
      language,
      reply: readReplies[language] || readReplies['hi-IN'],
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 10. Video Call
  if (
    /video call|call karo|phone lagao|beti ko call|priya ko call|call daughter|call priya|କଲ୍ କର|ଫୋନ୍ କର|कॉल करो|വിളിക്കൂ|വിളിക്ക്|vilikku|മകൾ|മോൾ|മോളേ/i.test(
      lower
    )
  ) {
    const callReplies: Record<LanguageCode, string> = {
      'ml-IN': 'പ്രിയയെ വീഡിയോ കോൾ വിളിക്കട്ടെ?',
      'or-IN': 'ପ୍ରିୟାଙ୍କୁ ଭିଡିଓ କଲ୍ ଲଗାଉଛି।',
      'hi-IN': 'प्रिया को अभी वीडियो कॉल लगा रही हूँ।',
      'ta-IN': 'பிரியாவுக்கு இப்போது வீடியோ கால் செய்கிறேன்.',
      'te-IN': 'ప్రియాకు వీడియో కాల్ కనెక్ట్ చేస్తున్నాను.',
      'bn-IN': 'প্রিয়াকে ভিডিও কল করছি।',
      'mr-IN': 'प्रियाला व्हिडिओ कॉल लावत आहे.',
      'en-IN': 'Connecting a video call to Priya.'
    };
    return {
      intent: 'video_call',
      slots: { contact: 'Priya' },
      confidence: 0.9,
      language,
      reply: callReplies[language] || callReplies['hi-IN'],
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 11. Clarification-First 4-Language Music & Bhajan (Rules A, B, C)
  if (
    awaitingMusicChoice ||
    CLIENT_MUSIC_ANYTHING_REGEX.test(lower) ||
    CLIENT_MUSIC_GENERIC_REGEX.test(lower)
  ) {
    const decision = resolveClientMusicTurn(trimmed, language, awaitingMusicChoice);
    if (decision) {
      if (decision.mode === 'clarify') {
        return {
          intent: 'general_answer',
          slots: { awaitingMusicChoice: true },
          confidence: 0.94,
          language,
          reply: decision.reply,
          engine: 'offline',
          sttEngine: 'offline',
          keyConfigured: false,
          transcript: trimmed
        };
      }
      if (decision.mode === 'play' && decision.musicAction) {
        return {
          intent: 'play_music',
          slots: {
            awaitingMusicChoice: false,
            query: decision.musicAction.searchQuery,
            musicAction: decision.musicAction
          },
          confidence: 0.95,
          language,
          reply: decision.reply,
          engine: 'offline',
          sttEngine: 'offline',
          keyConfigured: false,
          transcript: trimmed
        };
      }
    }
  }

  // 12. Find Memory (Coastal/Sambalpuri Odia + South/Central/Malabar Malayalam + all 7 dialects)
  const isQuestion =
    /kahan|kaha|kahan rakhe|kidhar|where|batao|yaad hai|kothay|koi rakh|enge|yenga|ekkada|yaada|kuthe|kuth|kouthi|kouthi achi|kothi|koothi|kothire|kene|kenu|evide|evideya|evida|evideyaanu|kando|kanunnilla|kittunnilla|parayu|କେଉଁଠି|କେଉଁଠାରେ|କୌଠି|କୋଠି|କେନେ|କେନୁ|କାହିଁ|कहाँ|किधर|कोठी|कौठी|कहुं|எங்கே|ఎక్కడ|কোথায়|कुठे|എവിടെ|എവിടെയാ|എവിടെയാണ്|എവിടാ|കാണുന്നില്ല|കാണാനില്ല|കിട്ടുന്നില്ല|കണ്ടോ/i.test(
      lower
    );

  const extracted = extractItemFromText(trimmed);

  if (isQuestion && extracted) {
    const nativeItem = localizedItems[extracted.canonical] || extracted.canonical;
    const itemKey = canonicalToItemKey(extracted.canonical);
    const findReplies: Record<LanguageCode, string> = {
      'ml-IN': `${nativeItem} എവിടെയാണ് വെച്ചതെന്ന് നോക്കാം.`,
      'or-IN': `ଆପଣଙ୍କ ${nativeItem} କେଉଁଠି ରଖାଯାଇଛି ଦେଖୁଛି।`,
      'hi-IN': `देख रही हूँ कि आपकी ${nativeItem} कहाँ रखी है।`,
      'ta-IN': `உங்கள் ${nativeItem} எங்குள்ளது என்று பார்க்கிறேன்.`,
      'te-IN': `మీ ${nativeItem} ఎక్కడ ఉందో చూస్తున్నాను.`,
      'bn-IN': `আপনার ${nativeItem} কোথায় আছে দেখছি।`,
      'mr-IN': `तुमची ${nativeItem} कुठे ठेवली आहे ते पाहत आहे.`,
      'en-IN': `Let me check where you kept your ${nativeItem}.`
    };

    return {
      intent: 'find_memory',
      slots: {
        itemKey,
        item: nativeItem,
        query: extracted.item
      },
      confidence: 0.92,
      language,
      reply: findReplies[language] || findReplies['hi-IN'],
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 13. Save Memory
  const isSaveStatement =
    /rakhi hai|rakha hai|rakha|rakhi|kept|put|placed|drawer|table|almirah|bag|kitchen|yaad rakhna|remember|save|vechu|vechhen|vechirukken|vachath|vachirunnu|pettina|pettanu|rekhechi|rakhsi|thevli|thevla|orthu vekkuka|rakhichhe|rakhithili|ରଖିଛି|ରଖିଛେ|ରଖିଥିଲି|ରଖାଯାଇଛି|ମନେ ରଖ|ଉପରେ|ଦରାଜ|रखा है|रखी है|याद रखना|വെച്ചു|വെച്ചിട്ടുണ്ട്|വച്ചിരുന്നു|ഓർത്തു വെക്കൂ|വലിപ്പിൽ|മേശയിൽ|അലമാരയിൽ|வைத்திருக்கிறேன்|வைத்தேன்|பெட்டியில்|மேசையில்|పెట్టాను|ఉంచాను|డ్రాయర్లో|টেবিলে|রেখেছি|রাখা আছে|মনে রেখো|ठेवले आहे|ठेवली आहे|लक्षात ठेव/i.test(
      lower
    );

  if (
    extracted &&
    (isSaveStatement ||
      lower.includes('mein') ||
      lower.includes('par') ||
      lower.includes('in') ||
      lower.includes('on') ||
      lower.includes('ରେ') ||
      lower.includes('ൽ') ||
      lower.includes('യിൽ') ||
      lower.includes('లో') ||
      lower.includes('పై') ||
      lower.includes('में') ||
      lower.includes('पर') ||
      lower.includes('ல்') ||
      lower.includes('তে') ||
      lower.includes('मध्ये') ||
      lower.includes('वर'))
  ) {
    const nativeItem = localizedItems[extracted.canonical] || extracted.canonical;
    const itemKey = canonicalToItemKey(extracted.canonical);
    const rawPlace = extractPlace(trimmed, extracted.item, language);
    return {
      intent: 'save_memory',
      slots: {
        itemKey,
        item: nativeItem,
        place: rawPlace
      },
      confidence: 0.88,
      language,
      reply: langConfig.confirmSaveTemplate(nativeItem, rawPlace),
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  if (extracted) {
    const nativeItem = localizedItems[extracted.canonical] || extracted.canonical;
    const itemKey = canonicalToItemKey(extracted.canonical);
    return {
      intent: 'find_memory',
      slots: {
        itemKey,
        item: nativeItem,
        query: extracted.item
      },
      confidence: 0.78,
      language,
      reply: langConfig.youToldMe,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 14. Everyday Queries (Greetings -> general_answer in zero-key mode)
  if (
    /hello|\bhi\b|namaste|namaskar|namaskaram|vanakkam|nomoshkar|how are you|kaise ho|kemon acho|epdi irukinga|ela unnaru|kasha ahes|kemiti achha|enthuva|enthaanu|kana|സുഖമാണോ|എന്തുവാ|എന്താണ്|କେମିତି ଅଛ/i.test(
      lower
    )
  ) {
    return {
      intent: 'general_answer',
      slots: {},
      confidence: 0.9,
      language,
      reply: langConfig.greeting,
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 15. Fallback
  return {
    intent: 'unknown',
    slots: {},
    confidence: 0.3,
    language,
    reply: langConfig.didNotUnderstand,
    engine: 'offline',
    sttEngine: 'offline',
    keyConfigured: false,
    transcript: trimmed
  };
}
