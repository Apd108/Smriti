import { ClassificationResult, DocumentPresetId, LanguageCode } from '../types';
import { LANGUAGES } from '../data/languages';
import {
  canonicalToItemKey,
  getMedicineDisplayName,
  resolveMedicineKey,
  SYNONYM_MAP
} from './memoryDb';
import { LOCALIZED_ITEM_NAMES } from '../data/demoData';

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
  const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const dayStr = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });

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

export function classifyOffline(transcript: string, language: LanguageCode): ClassificationResult {
  const trimmed = transcript.trim();
  const lower = trimmed.toLowerCase();
  const langConfig = LANGUAGES[language] || LANGUAGES['hi-IN'];
  const localizedItems = LOCALIZED_ITEM_NAMES[language] || LOCALIZED_ITEM_NAMES['hi-IN'];

  // 1. SOS Emergency (Highest Priority across all 7 languages + dialects)
  if (
    /help me|i fell|fell down|feeling dizzy|dizzy|chakkar|chest pain|seene mein dard|tabiyat kharab|emergency|\bsos\b|bachao|madad|call ambulance|gir gaya|gir gayi|gira|गिर गया|गिर गई|चक्कर|मदद|बचाओ|सीने में दर्द|ମୋତେ ଭଲ ଲାଗୁନି|ଭଲ ନାଇଁ|ମୁଣ୍ଡ ବୁଲାଉଛି|ପଡ଼ିଗଲି|ସାହାଯ୍ୟ|mote bhala laguni|bhal nai|bhal nai lagbar|munda bulauchi|padigali|തല കറങ്ങുന്നു|ഞാൻ വീണു|വീണു|സഹായിക്കൂ|വയ്യ|thala karangunnu|veenu|vayya|thalai suthuthu|vizhundhuten|தலை சுற்றுகிறது|கீழே விழுந்தேன்|உதவி|kalla tiruguthondi|padi poyanu|సహాయం|matha ghurche|পড়ে গেছি|সাহায্য|chakkar yete|madat kara|पडलो|मदत करा/i.test(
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
    /speak slower|speak slowly|slow down|thoda dheere|dheere bolo|dhire|धीरे बोलो|ଧୀରେ କୁହ|ଆଉ ଟିକେ ଧୀରେ|പതുക്കെ|medhuva|மெதுவாக|mellaga|మెల్లగా|aste|আস্তে|halu|हळू/i.test(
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
    /make text bigger|bigger text|larger text|bada dikhao|aur bada|chhota dikh raha|बड़ा दिखाओ|ବଡ଼ କର|ଅକ୍ଷର ବଡ଼|വലുതാക്കി|വലിയ അക്ഷരം|perisa|பெரிதாக்கு|పెద్దది|বড় করো|मोठे अक्षर/i.test(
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

  // 3. Daily Recap
  if (
    /what did i tell you today|today summary|today's summary|daily recap|aaj kya kya|aaj ka hisaab|aaj maine|आज क्या|ଆଜି କଣ କଣ|ഇന്ന് എന്തൊക്കെ|ഇന്നത്തെ|இன்று என்ன|ఈ రోజు ఏమి|আজ কী কী|आज काय काय/i.test(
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

  // 4. Explain Document
  if (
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

  // 7. Medicine Guardian across colloquial dialects (strictly above check_scam)
  const medKey = resolveMedicineKey(trimmed);
  const isMedQuestion =
    /did i take|have i taken|should i take|take.*or not|can i take|do i need to take|have to take|need to take|check if i took|whether i took|li kya|liya kya|le li kya|kha li kya|khai kya|khayi kya|leni hai kya|lena hai kya|khani hai kya|leni chahiye|khani chahiye|ली क्या|लिया क्या|खाई क्या|लेनी है क्या|खानी है क्या|लेनी चाहिए|khaaichi ki|khayichi ki|khaibi ki|nebi ki|ଖାଇଛି କି|ନେବି କି|ନେଇଛି କି|ଖାଏଲି କି|ଖାଇବି କି|କେନେ|കഴിച്ചോ|കഴിക്കണോ|വേണ്ടയോ|ചെയ്തോ|എടുത്തോ|എടുക്കണോ|kazhicho|kazhikkano|vendayo|cheytho|சாப்பிட்டேனா|சாப்பிடலாமா|வேண்டுமா|వేసుకున్నానా|వేసుకోవాలా|వద్దా|খেয়েছি কি|খেতে হবে কি|खायची का|घ्यायची का|घेतली का|याद है क्या/i.test(
      lower
    );

  const isMedTakenStatement =
    /i took|took my|just took|taken my|le li|le rahi|le raha|liya hai|kha li|khayi hai|khai hai|khaili|ଖାଇଲି|ଖାଇସାରିଲି|ନେଲି|କରିଦେଲି|കഴിച്ചു|എടുത്തു|kazhichu|eduthu|சாப்பிட்டேன்|వేసుకున్నాను|খেয়েছি|নিয়েছি|घेतली|घेतले/i.test(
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
        itemKey: medKey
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

  // 8. Check Scam (Inbox check OR verbal scam call/SMS description — requires scam/message context)
  const isVerbalScamDescription =
    /police.*call|police video call|digital arrest|\bcbi\b|customs|arrest warrant|asking.*otp|asking.*pin|kyc blocked|account blocked|lottery call|someone.*asking.*money|bank call.*otp|aadhaar.*call/i.test(
      lower
    );

  if (
    isVerbalScamDescription ||
    /scam|fraud|fake|\botp\b|\bkyc\b|\bpolice\b|\blink\b|digital arrest|lottery|phishing|message check|check message|check this message|check sms|ye message|ehi message|ee message|ई मैसेज|यह मैसेज|ଏହି ମେସେଜ୍|ഈ മെസ്സേജ്|மெசேஜ்.*சரி|మెసేజ్.*నిజ|মেসেজ.*আসল|हा मेसेज|is this safe|is this a scam|is it safe|is it fake|asli|nakli|धोखा|फ्रॉड|ଓଟିପି|ଠକେଇ|ଜାଲି|మోసం|மோசடி|തട്ടിപ്പ്|മെസ്സേജ് നോക്കൂ|സന്ദേശം പരിശോധിക്കൂ/i.test(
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
      'mr-IN': 'मी तुमचा मेसेज तपासत आहे. यात काही फसवणूक आहे का ते पाहत आहे.'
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
      'mr-IN': 'मी तुमचा मेसेज वाचून दाखवत आहे.'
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
      'mr-IN': 'प्रियाला व्हिडिओ कॉल लावत आहे.'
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

  // 11. Play Music
  if (
    /bhajan|song|gaana|music|youtube|lata|lagao|chalao|play|sunao|ଭଜନ|ଗୀତ|गाना|भजन|പാട്ട്|paattu|ഗാനം|ഭജൻ|yesudas|യേശുദാസ്|വെയ്ക്കൂ/i.test(
      lower
    )
  ) {
    const musicReplies: Record<LanguageCode, string> = {
      'ml-IN': 'നിങ്ങൾക്കായി മനോഹരമായ ഭക്തിഗാനം വെക്കാം.',
      'or-IN': 'ଆପଣଙ୍କ ପାଇଁ ଶାନ୍ତିପୂର୍ଣ୍ଣ ଭଜନ ବଜାଉଛି।',
      'hi-IN': 'आपके लिए मधुर भजन चला रही हूँ।',
      'ta-IN': 'உங்களுக்காக இனிய பக்தி பாடல் ஒலிக்கிறேன்.',
      'te-IN': 'మీ కోసం ప్రశాంతమైన భక్తి పాట ప్లే చేస్తున్నాను.',
      'bn-IN': 'আপনার জন্য ভজন বাজাচ্ছি।',
      'mr-IN': 'तुमच्यासाठी सुंदर भजन लावत आहे.'
    };
    return {
      intent: 'play_music',
      slots: { query: 'bhajan' },
      confidence: 0.9,
      language,
      reply: musicReplies[language] || musicReplies['hi-IN'],
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

  // 12. Find Memory (Coastal/Sambalpuri Odia + South/Central/Malabar Malayalam + all 7 dialects)
  const isQuestion =
    /kahan|kaha|kidhar|where|batao|yaad hai|kothay|enge|ekkada|kuthe|kouthi|kothi|koothi|kothire|kene|kenu|evide|evideya|evida|evideyaanu|kando|kanunnilla|kittunnilla|parayu|କେଉଁଠି|କେଉଁଠାରେ|କୌଠି|କୋଠି|କେନେ|କେନୁ|କାହିଁ|कहाँ|किधर|कोठी|कौठी|कहुं|எங்கே|ఎక్కడ|কোথায়|कुठे|എവിടെ|എവിടെയാ|എവിടെയാണ്|എവിടാ|കാണുന്നില്ല|കാണാനില്ല|കിട്ടുന്നില്ല|കണ്ടോ/i.test(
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
      'mr-IN': `तुमची ${nativeItem} कुठे ठेवली आहे ते पाहत आहे.`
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
    /rakhi hai|rakha hai|rakha|rakhi|kept|put|placed|drawer|table|almirah|bag|kitchen|yaad rakhna|remember|save|vechu|vachirunnu|orthu vekkuka|rakhichhe|rakhithili|ରଖିଛି|ରଖିଛେ|ରଖିଥିଲି|ରଖାଯାଇଛି|ମନେ ରଖ|ଉପରେ|ଦରାଜ|रखा है|रखी है|याद रखना|വെച്ചു|വെച്ചിട്ടുണ്ട്|വച്ചിരുന്നു|ഓർത്തു വെക്കൂ|വലിപ്പിൽ|മേശയിൽ|അലമാരയിൽ/i.test(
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
      lower.includes('യിൽ'))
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

  // 14. Everyday Queries (Time / Date / Greetings -> general_answer in zero-key mode)
  if (
    /what time|time is it|current time|kya time|kitne baje|samay|today.*date|what date|which day|aaj ki tarikh|କେତେ ବାଜିଲା|କେତେ ଟା|ଆଜି କେତେ ତାରିଖ|സമയം എത്ര|എത്ര മണി|ഇന്ന് ഏത്|என்ன நேரம்|సమయం ఎంత|কটা বাজে|किती वाजले/i.test(
      lower
    )
  ) {
    return {
      intent: 'general_answer',
      slots: {},
      confidence: 0.92,
      language,
      reply: formatCurrentTimeReply(language),
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      transcript: trimmed
    };
  }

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
