import {
  MEDICINE_CODE_MIX_REGEX,
  BEDTIME_QUERY_REGEX,
  ALL_MEDICINES_QUERY_REGEX,
  GENERIC_DEFLECTION_REGEX,
  SOS_HEALTH_REGEX,
  DAILY_RECAP_QUERY_REGEX,
  SCAM_SHIELD_QUERY_REGEX,
  MUSIC_GENERIC_REQUEST_REGEX,
  MUSIC_ANYTHING_CHOICE_REGEX,
  resolveMusicTurn
} from './languageKnowledge';

export interface DetectiveScamResult {
  verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE';
  riskScore: number;
  scamType: string;
  redFlags: string[];
  reason: string;
  spokenReply: string;
}

type ScamVectorKey =
  | 'digital_arrest'
  | 'otp_upi_trap'
  | 'kyc_utility_threat'
  | 'lottery_emergency_scam'
  | 'safe_message';

const SCAM_TYPE_LABELS: Record<ScamVectorKey, Record<string, string>> = {
  digital_arrest: {
    'hi-IN': 'डिजिटल अरेस्ट / पुलिस धमकी धोखा',
    'ta-IN': 'போலி போலீஸ் / டிஜிட்டல் கைது மோசடி',
    'te-IN': 'నకిలీ పోలీస్ / డిజిటల్ అరెస్ట్ మోసం',
    'bn-IN': 'ভুয়ো পুলিশ / ডিজিটাল অ্যারেস্ট জালিয়াতি',
    'mr-IN': 'बनावट पोलीस / डिजिटल अरेस्ट फसवणूक',
    'or-IN': 'ନକଲି ପୋଲିସ୍ / ଡିଜିଟାଲ୍ ଆରେଷ୍ଟ ଠକେଇ',
    'ml-IN': 'വ്യാജ പോലീസ് / ഡിജിറ്റൽ അറസ്റ്റ് തട്ടിപ്പ്'
  },
  otp_upi_trap: {
    'hi-IN': 'ओटीपी / यूपीआई पिन चोरी का जाल',
    'ta-IN': 'ஓடிபி / யுபிஐ பின் திருட்டு மோசடி',
    'te-IN': 'ఓటీపీ / యూపీఐ పిన్ దొంగతనం మోసం',
    'bn-IN': 'ওটিপি / ইউপিআই পিন চুরির ফাঁদ',
    'mr-IN': 'ओटीपी / यूपीआय पिन चोरीचा सापळा',
    'or-IN': 'ଓଟିପି / ୟୁପିଆଇ ପିନ୍ ଚୋରି ଠକେଇ',
    'ml-IN': 'ഒ.ടി.പി / യു.പി.ഐ പിൻ തട്ടിപ്പ്'
  },
  kyc_utility_threat: {
    'hi-IN': 'नकली बैंक केवाईसी / बिजली बिल धमकी',
    'ta-IN': 'போலி வங்கி கேஒய்சி / மின்சார பில் மிரட்டல்',
    'te-IN': 'నకిలీ బ్యాంక్ కేవైసీ / బిల్లు బెదిరింపు',
    'bn-IN': 'ভুয়ো ব্যাংক কেওয়াইসি / বিদ্যুৎ বিল হুমকি',
    'mr-IN': 'बनावट बँक केवायसी / वीज बिल धमकी',
    'or-IN': 'ନକଲି ବ୍ୟାଙ୍କ କେୱାଇସି / ବିଜୁଳି ବିଲ୍ ଠକେଇ',
    'ml-IN': 'വ്യാജ ബാങ്ക് കെ.വൈ.സി / ബിൽ ഭീഷണി'
  },
  lottery_emergency_scam: {
    'hi-IN': 'नकली लॉटरी / इनाम या झूठी आपात मदद',
    'ta-IN': 'போலி பரிசு / அவசர பண மோசடி',
    'te-IN': 'నకిలీ లాటరీ / అత్యవసర డబ్బు మోసం',
    'bn-IN': 'ভুয়ো লটারি / জরুরি টাকা চাওয়ার ফাঁদ',
    'mr-IN': 'बनावट लॉटरी / खोट्या मदतीची फसवणूक',
    'or-IN': 'ନକଲି ଲଟେରୀ / ମିଛ ଜରୁରୀକାଳୀନ ଠକେଇ',
    'ml-IN': 'വ്യാജ ലോട്ടറി / അത്യാഹിത പണത്തട്ടിപ്പ്'
  },
  safe_message: {
    'hi-IN': 'सामान्य सुरक्षित संदेश',
    'ta-IN': 'பாதுகாப்பான சாதாரண செய்தி',
    'te-IN': 'సురక్షితమైన సాధారణ సందేశం',
    'bn-IN': 'সাধারণ নিরাপদ বার্তা',
    'mr-IN': 'सुरक्षित सामान्य संदेश',
    'or-IN': 'ସାଧାରଣ ସୁରକ୍ଷିତ ବାର୍ତ୍ତା',
    'ml-IN': 'സുരക്ഷിതമായ സാധാരണ സന്ദേശം'
  }
};

const RED_FLAG_LABELS: Record<string, Record<string, string>> = {
  impersonation: {
    'hi-IN': 'नकली पुलिस / सीबीआई / कस्टम की धमकी',
    'ta-IN': 'போலி போலீஸ் / சிபிஐ மிரட்டல்',
    'te-IN': 'నకిలీ పోలీస్ / సీబీఐ బెదిరింపు',
    'bn-IN': 'ভুয়ো পুলিশ / সিবিআই পরিচয়',
    'mr-IN': 'बनावट पोलीस / सीबीआय धमकी',
    'or-IN': 'ନକଲି ପୋଲିସ୍ / ସିବିଆଇ ଭୟ',
    'ml-IN': 'വ്യാജ പോലീസ് / സി.ബി.ഐ ഭീഷണി'
  },
  otp_pin: {
    'hi-IN': 'ओटीपी, यूपीआई पिन या स्क्रीन शेयर ऐप की मांग',
    'ta-IN': 'ஓடிபி, யுபிஐ பின் அல்லது ஸ்கிரீன்-ஷேர் செயலி',
    'te-IN': 'ఓటీపీ, యూపీఐ పిన్ లేదా స్క్రీన్-షేర్ యాప్',
    'bn-IN': 'ওটিপি, পিন বা স্ক্রিন-শেয়ার অ্যাপ দাবি',
    'mr-IN': 'ओटीपी, यूपीआय पिन किंवा स्क्रीन-शेअर अ‍ॅप',
    'or-IN': 'ଓଟିପି, ପିନ୍ କିମ୍ବା ସ୍କ୍ରିନ୍-ସେୟାର୍ ଆପ୍ ଦାବି',
    'ml-IN': 'ഒ.ടി.പി, പിൻ അല്ലെങ്കിൽ സ്ക്രീൻ-ഷെയർ ആപ്പ്'
  },
  kyc_urgency: {
    'hi-IN': 'खाता या बिजली बंद होने की झूठी जल्दी',
    'ta-IN': 'கணக்கு அல்லது மின்சாரம் துண்டிக்கப்படும் மிரட்டல்',
    'te-IN': 'ఖాతా లేదా కరెంట్ కట్ అవుతుందని బెదిరింపు',
    'bn-IN': 'অ্যাকাউন্ট বা বিদ্যুৎ বন্ধের মিথ্যে তাড়া',
    'mr-IN': 'खाते किंवा वीज बंद होण्याची खोटी घाई',
    'or-IN': 'ଖାତା ବା ବିଜୁଳି କଟିଯିବାର ମିଛ ଧମକ',
    'ml-IN': 'അക്കൗണ്ട് / വൈദ്യുതി കട്ട് ചെയ്യുമെന്ന് ഭീഷണി'
  },
  suspicious_link: {
    'hi-IN': 'संदिग्ध या छोटा फिशिंग लिंक',
    'ta-IN': 'சந்தேகத்திற்கிடமான போலி லிங்க்',
    'te-IN': 'అనుమానాస్పద నకిలీ లింక్',
    'bn-IN': 'সন্দেহজনক ভুয়ো লিঙ্ক',
    'mr-IN': 'संशयास्पद बनावट लिंक',
    'or-IN': 'ସନ୍ଦେହଜନକ ନକଲି ଲିଙ୍କ୍',
    'ml-IN': 'സംശയാസ്പദമായ വ്യാജ ലിങ്ക്'
  },
  lottery_trap: {
    'hi-IN': 'लॉटरी इनाम या झूठी पारिवारिक दुर्घटना की मांग',
    'ta-IN': 'போலி பரிசு அல்லது குடும்ப அவசர பணம்',
    'te-IN': 'నకిలీ బహుమతి లేదా కుటుంబ అత్యవసర వంచన',
    'bn-IN': 'লটারির পুরস্কার বা ভুয়ো বিপদের অজুহাত',
    'mr-IN': 'लॉटरी बक्षीस किंवा खोट्या अपघाताची मागणी',
    'or-IN': 'ଲଟେରୀ ପୁରସ୍କାର ବା ମିଛ ବିପଦ ବାହାନା',
    'ml-IN': 'വ്യാജ സമ്മാനം / കുടുംബ അത്യാഹിത കഥ'
  }
};

function getLocalizedReasonAndReply(
  verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE',
  language: string
): { reason: string; spokenReply: string } {
  if (verdict === 'SCAM') {
    const reasons: Record<string, string> = {
      'ml-IN': 'വ്യാജ കെ.വൈ.സി / ഒ.ടി.പി അല്ലെങ്കിൽ ഡിജിറ്റൽ അറസ്റ്റ് ഭീഷണി വഴി പണം തട്ടാനുള്ള ശ്രമമാണ്.',
      'or-IN': 'ନକଲି କେୱାଇସି, ଓଟିପି କିମ୍ବା ପୋଲିସ୍ ଭୟ ଦେଖାଇ ଠକେଇ କରିବାକୁ ଚେଷ୍ଟା କରାଯାଉଛି।',
      'hi-IN': 'नकली केवाईसी, ओटीपी या पुलिस धमकी के ज़रिए धोखाधड़ी की कोशिश है।',
      'ta-IN': 'போலி கேஒய்சி, ஓடிபி அல்லது மிரட்டல் லிங்க் மூலம் மோசடி செய்ய முயற்சி.',
      'te-IN': 'నకిలీ కేవైసీ, ఓటీపీ లేదా బెదిరింపు లింక్ ద్వారా మోసం చేసే ప్రయత్నం.',
      'bn-IN': 'ভুয়ো কেওয়াইসি, ওটিপি বা ভয় দেখিয়ে জালিয়াতির চেষ্টা করা হচ্ছে।',
      'mr-IN': 'बनावट केवायसी, ओटीपी किंवा भीती दाखवून फसवणूक करण्याचा प्रयत्न आहे.'
    };
    const replies: Record<string, string> = {
      'ml-IN': 'സൂക്ഷിക്കൂ! ഇത് വലിയ തട്ടിപ്പാണ്. ഒ.ടി.പി പറയരുത്, ലിങ്കിൽ തൊടരുത്. പ്രിയയ്ക്ക് അറിയിപ്പ് അയച്ചു.',
      'or-IN': 'ସାବଧାନ! ଏହା ଏକ ବିପଦପୂର୍ଣ୍ଣ ଠକେଇ ଅଟେ। କାହାକୁ ଓଟିପି ଦିଅନ୍ତୁ ନାହିଁ କିମ୍ବା ଲିଙ୍କ୍ ଖୋଲନ୍ତୁ ନାହିଁ। ପ୍ରିୟାଙ୍କୁ ଖବର ପଠାଯାଇଛି।',
      'hi-IN': 'सावधान! यह एक ख़तरनाक फ्रॉड है। किसी को ओटीपी या पिन मत बताइए और लिंक पर क्लिक मत कीजिए। प्रिया को अलर्ट भेज दिया गया है।',
      'ta-IN': 'எச்சரிக்கை! இது ஒரு மோசடி. ஓடிபி பகிராதீர்கள், லிங்க் தொடாதீர்கள். பிரியாவுக்கு எச்சரிக்கை அனுப்பப்பட்டுள்ளது.',
      'te-IN': 'హెచ్చరిక! ఇది ప్రమాదకరమైన మోసం. ఓటీపీ ఎవరికీ చెప్పవద్దు, లింక్ నొక్కవద్దు. ప్రియాకు సమాచారం పంపాము.',
      'bn-IN': 'সাবধান! এটি একটি জালিয়াতি ফাঁদ। কাউকে ওটিপি বা পিন দেবেন না। প্রিয়াকে সতর্কবার্তা পাঠানো হয়েছে।',
      'mr-IN': 'सावधान! हा एक फसवणुकीचा सापळा आहे. कोणालाही ओटीपी किंवा पिन देऊ नका. प्रियाला अलर्ट पाठवला आहे.'
    };
    return {
      reason: reasons[language] || reasons['hi-IN'],
      spokenReply: replies[language] || replies['hi-IN']
    };
  }

  if (verdict === 'SUSPICIOUS') {
    const reasons: Record<string, string> = {
      'ml-IN': 'സംശയാസ്പദമായ വിവരങ്ങളോ ലിങ്കോ ഇതിൽ അടങ്ങിയിട്ടുണ്ട്.',
      'or-IN': 'ଏଥିରେ ସନ୍ଦେହଜନକ ଲିଙ୍କ୍ କିମ୍ବା ଅଜଣା ଦାବି ରହିଛି।',
      'hi-IN': 'इसमें संदिग्ध जानकारी या अनजान लिंक शामिल है।',
      'ta-IN': 'இதில் சந்தேகத்திற்கிடமான தகவல் அல்லது லிங்க் உள்ளது.',
      'te-IN': 'ఇందులో అనుమానాస్పద సమాచారం లేదా లింక్ ఉంది.',
      'bn-IN': 'এতে সন্দেহজনক তথ্য বা লিঙ্ক রয়েছে।',
      'mr-IN': 'यामध्ये संशयास्पद माहिती किंवा लिंक आहे.'
    };
    const replies: Record<string, string> = {
      'ml-IN': 'എനിക്ക് ഉറപ്പില്ല. ഒന്നും പങ്കുവെക്കരുത്. ആദ്യം പ്രിയയോട് ചോദിക്കൂ.',
      'or-IN': 'ମୁଁ ନିଶ୍ଚିତ ନୁହେଁ। କିଛି ସେୟାର କରନ୍ତୁ ନାହିଁ। ପ୍ରିୟାଙ୍କୁ ପଚାରନ୍ତୁ।',
      'hi-IN': 'मुझे संदेह है। कुछ भी शेयर मत कीजिए। पहले प्रिया से पूछ लीजिए।',
      'ta-IN': 'எனக்கு சந்தேகமாக உள்ளது. எதையும் பகிராதீர்கள். பிரியாவிடம் கேளுங்கள்.',
      'te-IN': 'నాకు అనుమానంగా ఉంది. ఏమీ పంచుకోవద్దు. ప్రియాని అడగండి.',
      'bn-IN': 'আমি নিশ্চিত নই। কোনো তথ্য দেবেন না। আগে প্রিয়াকে জিজ্ঞাসা করুন।',
      'mr-IN': 'मला खात्री नाही. काहीही शेअर करू नका. आधी प्रियाला विचारा.'
    };
    return {
      reason: reasons[language] || reasons['hi-IN'],
      spokenReply: replies[language] || replies['hi-IN']
    };
  }

  const reasons: Record<string, string> = {
    'ml-IN': 'സാധാരണ ഇടപാട് അല്ലെങ്കിൽ കുടുംബ സന്ദേശം പോലെ തോന്നുന്നു.',
    'or-IN': 'ଏହା ସାଧାରଣ ବ୍ୟାଙ୍କ ସୂଚନା କିମ୍ବା ପରିବାର ବାର୍ତ୍ତା ପରି ଲାଗୁଛି।',
    'hi-IN': 'यह सामान्य लेन-देन या परिवार का सुरक्षित संदेश लग रहा है।',
    'ta-IN': 'இது சாதாரண வங்கி அறிவிப்பு அல்லது குடும்ப செய்தி போல் தெரிகிறது.',
    'te-IN': 'ఇది సాధారణ బ్యాంక్ సమాచారం లేదా కుటుంబ సందేశంలా ఉంది.',
    'bn-IN': 'এটি সাধারণ লেনদেন বা পরিবারের বার্তার মতো মনে হচ্ছে।',
    'mr-IN': 'हा नेहमीचा व्यवहार किंवा कुटुंबाचा सुरक्षित मेसेज वाटतो.'
  };
  const replies: Record<string, string> = {
    'ml-IN': 'ഇത് സുരക്ഷിതമാണെന്ന് തോന്നുന്നു.',
    'or-IN': 'ଏହି ମେସେଜ୍ ସୁରକ୍ଷିତ ଏବଂ ସାଧାରଣ ଜଣାପଡୁଛି।',
    'hi-IN': 'यह मैसेज सुरक्षित और सामान्य लग रहा है।',
    'ta-IN': 'இந்த செய்தி பாதுகாப்பாக தெரிகிறது.',
    'te-IN': 'ఈ మెసేజ్ సురక్షితంగా కనిపిస్తోంది.',
    'bn-IN': 'এই বার্তাটি নিরাপদ মনে হচ্ছে।',
    'mr-IN': 'हा मेसेज सुरक्षित वाटत आहे.'
  };
  return {
    reason: reasons[language] || reasons['hi-IN'],
    spokenReply: replies[language] || replies['hi-IN']
  };
}

export function analyzeScamDetective(
  messageText: string,
  sender: string,
  language: string
): DetectiveScamResult {
  const combined = `${sender} ${messageText}`.toLowerCase();
  let score = 0;
  let primaryVector: ScamVectorKey = 'safe_message';
  const redFlags: string[] = [];

  const addFlag = (key: string) => {
    const label = RED_FLAG_LABELS[key]?.[language] || RED_FLAG_LABELS[key]?.['hi-IN'];
    if (label && !redFlags.includes(label)) redFlags.push(label);
  };

  // Vector 1: Digital Arrest / Impersonation (+90)
  const hasDigitalArrest =
    /digital arrest|virtual arrest|police.*(?:video|call|station)|cbi\b|ncb\b|narcotics|cyber cell|crime branch|customs.*parcel|fedex|dhl.*parcel|trai.*disconnect|aadhaar.*(?:launder|block|suspend|link)|sim.*(?:block|disconnect)|stay on (?:the )?(?:video )?call|do not tell (?:family|anyone)|transfer to rbi|arrest warrant|money laundering/i.test(
      combined
    );
  if (hasDigitalArrest) {
    score += 90;
    primaryVector = 'digital_arrest';
    addFlag('impersonation');
  }

  // Vector 2: OTP / UPI PIN / Screen-Share Trap (+85)
  const hasOtpUpiTrap =
    /\botp\b|asking.*otp|share.*otp|6-digit otp|send.*otp|enter (?:your )?otp|verify otp|upi\s*pin|share.*pin|enter pin to receiv|scan qr.*receiv|anydesk|teamviewer|quicksupport|rustdesk|\bcvv\b/i.test(
      combined
    );
  if (hasOtpUpiTrap) {
    score += 85;
    if (primaryVector === 'safe_message') primaryVector = 'otp_upi_trap';
    addFlag('otp_pin');
  }

  // Vector 3: Bank / KYC / Utility Fear-Urgency (+75)
  const hasKycUrgency =
    /kyc.*(?:expir|update|pend|block|suspend)|update.*kyc|(?:sbi|hdfc|icici|axis|bank|pan|account|sim|aadhaar|card).*(?:block|deactivat|suspend|closed|freeze)|(?:electricity|power|water|gas|bill).*(?:disconnect|cut|pending|tonight|unpaid)|disconnect.*(?:tonight|hours|today)|within \d+ hours|in \d+ hours/i.test(
      combined
    );
  const hasSuspiciousLink =
    /http:\/\/|bit\.ly|tinyurl|\.xyz\b|\.top\b|\.in\/|-verify|-kyc|verify-now|update-pan/i.test(
      combined
    );
  if (hasKycUrgency || hasSuspiciousLink) {
    score += 75;
    if (primaryVector === 'safe_message') primaryVector = 'kyc_utility_threat';
    if (hasKycUrgency) addFlag('kyc_urgency');
    if (hasSuspiciousLink) addFlag('suspicious_link');
  }

  // Vector 4: Fake Family Emergency / Lottery (+70)
  const hasLotteryOrEmergency =
    /won rs|won.*lakh|cashback|lottery|\bkbc\b|pm pension|congratulations|claim reward|claim prize|processing fee|50,000|(?:son|daughter|grandchild|beta|beti).*(?:accident|arrested|hospital).*send money|new number.*send money/i.test(
      combined
    );
  if (hasLotteryOrEmergency) {
    score += 70;
    if (primaryVector === 'safe_message') primaryVector = 'lottery_emergency_scam';
    addFlag('lottery_trap');
  }

  // Vector 5: Safe Signals (-40)
  const hasMaskedBankOrSafeFamily =
    /xx\d{3,4}|1800\d+|disputed|if not done by you|priya|dinner|picked up sweets|doctor appointment/i.test(
      combined
    );
  if (
    hasMaskedBankOrSafeFamily &&
    !hasDigitalArrest &&
    !hasOtpUpiTrap &&
    !hasSuspiciousLink &&
    !hasLotteryOrEmergency
  ) {
    score -= 40;
  }

  const riskScore = Math.max(0, Math.min(100, score));
  let verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE' = 'SAFE';
  if (riskScore >= 65) {
    verdict = 'SCAM';
  } else if (riskScore >= 25) {
    verdict = 'SUSPICIOUS';
  }

  const scamType =
    SCAM_TYPE_LABELS[primaryVector]?.[language] ||
    SCAM_TYPE_LABELS[primaryVector]?.['hi-IN'] ||
    '';
  const { reason, spokenReply } = getLocalizedReasonAndReply(verdict, language);

  return {
    verdict,
    riskScore,
    scamType,
    redFlags: redFlags.slice(0, 3),
    reason,
    spokenReply
  };
}

export function looksLikeMostlyEnglish(text: string): boolean {
  if (!text || !text.trim()) return true;
  const cleaned = text.replace(/\b(OTP|KYC|UPI|PIN|RBI|SBI|HDFC|ICICI|PAN|SMS|QR|108|1800)\b/gi, '');
  const latinWords = cleaned.match(/[A-Za-z]{3,}/g) || [];
  const indicChars = cleaned.match(/[\u0900-\u0D7F]/g) || [];
  return latinWords.length >= 3 && indicChars.length < 4;
}

export const MEDICINE_KEYWORD_REGEX =
  /\b(medicine|medicines|pill|pills|tablet|tablets|med|meds|dose|dosage|bp|blood pressure|sugar|diabetes|thyroid|heart|amlong|metformin|thyronorm|ecosprin|aspirin|dawai|dawa|goli|goliyan|marunthu|maathirai|mandu|matra|oushadh|aushadh|ausadha|oshudh|aushadhi|gulika|marunnu|batika|capsule|capsules|tab|tabs|goliya|davai)\b|दवाई|दवा|गोली|गोलियाँ|टैबलेट|मेडिसिन|बीपी|शुगर|थायराइड|दिल|ଔଷଧ|ବଟିକା|ଟାବଲେଟ୍|ଟାବଲେଟ|ପିଲ୍|ବିପି|ବି\.?ପି|ସୁଗାର|ମଧୁମେହ|ଥାଇରଏଡ୍|ହାର୍ଟ|ମେଡ଼ିସିନ୍|ମେଡ|ମେଡ଼ିସିନ|ମରୁନ|ମରୁନ୍|ଡୋଜ୍|മരുന്ന്|ഗുളിക|ടാബ്‌ലെറ്റ്|ടാബ്ലറ്റ്|ബി\.?പി|ഷുഗർ|തൈറോയ്ഡ്|ഹൃദയ|മെഡിസിൻ|മെഡിസിന്|ഡോസ്|மருந்து|மாத்திரை|டேப்லெட்|பிபி|சர்க்கரை|மெடிசின்|மெடிசன்|కేప்சூல்|మందు|మాత్ర|మాత్రలు|టాబ్లెట్|బీపీ|షుగర్|మెడిసిన్|మెడిసన్|డోస్|ఔషధం|ওষুধ|ট্যাবলেট|বড়ি|বিপি|সুগার|মেডিসিন|মেডিসন|ক্যাপসুল|ডোজ|ওষুধপত্র|औषध|गोळी|गोळ्या|साखर|टॅबलेट|मेडिसिन|कॅप्सुल|डोज/i;

export const SCHEDULE_QUESTION_REGEX =
  /\b(when should i take|when to take|when do i take|when is my next|when is the next|next dose|next\s+\w*\s*(?:tablet|pill|dose|medicine|goli|dawai)|medicine schedule|tablet schedule|pill schedule|dose timing|what does (?:the|my) prescription say|according to.*(?:doctor|prescription)|as per.*(?:doctor|prescription)|doctor'?s?\s+prescription.*when|hisaab se|kab leni|kab khani|agli\s+(?:goli|dawai|dose))\b|पर्ची के हिसाब|डॉक्टर के अनुसार.*(?:दवा|गोली|कब)|प्रेसक्रिप्शन के अनुसार|अगली\s*(?:दवा|गोली)|ପ୍ରେସକ୍ରିପସନ୍\s*ଅନୁସାରେ|ଡାକ୍ତରଙ୍କ.*ଅନୁସାରେ|କେତେବେଳେ\s*(?:ଖାଇବି|ନେବି|ଖାଇବାର)|ପରବର୍ତ୍ତୀ\s*(?:ଔଷଧ|ବଟିକା|ଟାବଲେଟ୍|ଡୋଜ୍)|കുറിപ്പടി\s*പ്രകാരം|ഡോക്ടറുടെ.*പ്രകാരം|എപ്പോൾ\s*(?:കഴിക്കണം|കഴിക്കേണ്ടത്)|അടുത്ത\s*(?:മരുന്ന്|ഗുളിക|ഡോസ്)|மருந்து சீட்டு(?:ப்)?படி|எப்போது\s*(?:சாப்பிட|எடுக்க)|அடுத்த\s*(?:மாத்திரை|மருந்து)|ప్రిస్క్రిప్షన్\s*ప్రకారం|ఎప్పుడు\s*(?:వేసుకోవాలి|తీసుకోవాలి)|తర్వాతి\s*(?:మాత్ర|మందు)|প্রেসক্রিপশন\s*অনুযায়ী|কখন\s*(?:খাব|নেব)|পরের\s*(?:ওষুধ|বড়ি)|प्रिस्क्रिप्शननुसार|डॉक्टरांच्या सल्ल्यानुसार|केव्हा\s*(?:घ्यायची|खायची)|पुढची\s*गोळी/i;

export const WATER_KEYWORD_REGEX =
  /\b(water|glass of water|glasses of water|paani|pani|jal|neer|thanni|tanni|neellu|nillu|jol|paniyo|hydration)\b|पानी|जल|ପାଣି|ଜଳ|വെള്ളം|ജലം|ദാഹം|தண்ணீர்|நீர்|నీళ్ళు|నీరు|మంచి నీళ్ళు|জল|পানি|पाणी/i;

export const WATER_CHECK_CUE_REGEX =
  /\b(how much water|how many glasses|did i drink|have i drunk|have i drank|kitna paani|kitne glass|ketti glass|keta glass|ethra glass|evlo thanni|enni glass|koto glass|kiti glass|koy glass|paani piya kya|pani piya kya|hydration)\b|कितना पानी|कितने गिलास|କେତେ ଗ୍ଲାସ୍|କେତେ ପାଣି|ପିଇଛି କି|ପିଇଲିଣି କି|എത്ര ഗ്ലാസ്സ്|എത്ര വെള്ളം|കുടിച്ചോ|எவ்வளவு தண்ணீர்|குடித்தேனா|ఎంత నీళ్ళు|ఎన్ని గ్లాసులు|తాగానా|কত গ্লাস|কতটা জল|খেয়েছি কি|किती ग्लास|किती पाणी|प्यायलो का/i;

export const WATER_LOG_CUE_REGEX =
  /\b(drank|just drank|had water|had a glass|drink water|log water|pi liya|pi li|piya|pi rahi|pi raha|piyli|piili|kudichen|kudichuten|taaganu|taagenu|kheyechi|khelam|pilo|pyalo|pyayle|kudichu)\b|पी लिया|पी ली|पिया|ପିଇଲି|ପିଇସାରିଲି|ପିଇଛି|କୁଡ଼ିଚୁ|കുടിച്ചു|കഴിച്ചു|குடித்தேன்|குடித்துவிட்டேன்|తాగాను|తాగేసాను|খেয়েছি|খেলাম|प्यायलो|प्यायले|पिलो/i;

export const TIME_DATE_QUESTION_REGEX =
  /\b(what is the time|what'?s the time|what time|time now|current time|time is it|tell me the time|what day|today'?s date|what date|which day|kya time|time kya|kitne baje|samay kya|samay|aaj kya din|aaj ki tarikh|bajila|bajichi|samayam|keta hela|kete hela|kota baje|kiti vajle|enna time|samayam entha)\b|समय क्या|कितने बजे|आज क्या दिन|तारीख|ଟାଇମ୍|ସମୟ|ବାଜିଲା|କେତେ ଟା|ଆଜି କେତେ ତାରିଖ|କେତେ ବାଜିଲା|സമയം|എത്ര മണി|എത്രയായി|ഇന്ന് ഏത്|എന്ന നേരം|என்ன நேரம்|సమయం|কটা বাজে|সময় কত|किती वाजले/i;

const SCAM_CONTEXT_REGEX = SCAM_SHIELD_QUERY_REGEX;

const SOS_PHRASE_REGEX = SOS_HEALTH_REGEX;

export function resolveMedicineKeyServer(
  text: string
): 'bp_tablet' | 'sugar_tablet' | 'thyroid_tablet' | 'heart_tablet' | 'general_medicine' {
  const lower = text.toLowerCase();
  if (/\b(bp|blood pressure|amlong|amlodipine|telmisartan)\b|बीपी|ବିପି|ബി\.?പി|பிபி|బీపీ|বিপি/.test(lower)) {
    return 'bp_tablet';
  }
  if (/\b(sugar|diabetes|metformin)\b|शुगर|मधुमेह|ସୁଗାର|ମଧୁମେହ|ഷുഗർ|சர்க்கரை|షుగర్|সুগার|साखर/.test(lower)) {
    return 'sugar_tablet';
  }
  if (/\b(thyroid|thyronorm|eltroxin)\b|थायराइड|ଥାଇରଏଡ୍|തൈറോയ്ഡ്|தைராய்டு|థైరాయిడ్|থাইরয়েড/.test(lower)) {
    return 'thyroid_tablet';
  }
  if (/\b(heart|ecosprin|aspirin|cardiac)\b|दिल|हृदय|ହାର୍ଟ|ഹൃദയം|ഇതയം|இதயம்|గుండె|হার্ট/.test(lower)) {
    return 'heart_tablet';
  }
  return 'general_medicine';
}

export function formatLocalTimeReplyFromContext(language: string, localTime?: string): string {
  const timeStr =
    localTime?.trim() ||
    new Date().toLocaleString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });

  switch (language) {
    case 'ml-IN':
      return `ഇപ്പോൾ സമയം ${timeStr} ആണ്.`;
    case 'or-IN':
      return `ଏବେ ସମୟ ${timeStr} ହୋଇଛି।`;
    case 'ta-IN':
      return `இப்போது நேரம் ${timeStr}.`;
    case 'te-IN':
      return `ఇప్పుడు సమయం ${timeStr} అయింది.`;
    case 'bn-IN':
      return `এখন সময় ${timeStr}।`;
    case 'mr-IN':
      return `आता वेळ ${timeStr} आहे.`;
    case 'hi-IN':
    default:
      return `अभी समय ${timeStr} है।`;
  }
}

function getLocalizedGeneralFallback(transcript: string, language: string): string {
  const lower = transcript.toLowerCase();
  const isDaughterQuestion = /daughter|priya|beti|ମୋ ଝିଅ|ଝିଅର ନାଁ|മകൾ|മകളുടെ പേര്|மகள்|కూతురు|মেয়ে|मुलगी/.test(lower);
  if (isDaughterQuestion) {
    switch (language) {
      case 'ml-IN':
        return 'നിങ്ങളുടെ മകളുടെ പേര് പ്രിയ എന്നാണ്.';
      case 'or-IN':
        return 'ଆପଣଙ୍କ ଝିଅର ନାଁ ପ୍ରିୟା ଅଟେ।';
      case 'ta-IN':
        return 'உங்கள் மகளின் பெயர் பிரியா.';
      case 'te-IN':
        return 'మీ కూతురి పేరు ప్రియా.';
      case 'bn-IN':
        return 'আপনার মেয়ের নাম প্রিয়া।';
      case 'mr-IN':
        return 'तुमच्या मुलीचे नाव प्रिया आहे.';
      case 'hi-IN':
      default:
        return 'आपकी बेटी का नाम प्रिया है।';
    }
  }
  switch (language) {
    case 'ml-IN':
      return 'നിങ്ങൾ പറയുന്നത് കേൾക്കുമ്പോൾ സന്തോഷം തോന്നുന്നു. എന്തെങ്കിലും സഹായമോ സംസാരിക്കാനോ ഉണ്ടെങ്കിൽ എന്നോട് പറയൂ.';
    case 'or-IN':
      return 'ଆପଣଙ୍କ କଥା ଶୁଣି ଭଲ ଲାଗିଲା। ମୁଁ ଏଠାରେ ଆପଣଙ୍କ ପାଖରେ ଅଛି, ଆରାମରେ କୁହନ୍ତୁ।';
    case 'ta-IN':
      return 'நீங்கள் பேசுவதைக் கேட்க மகிழ்ச்சியாக உள்ளது. என்ன விஷயம் என்றாலும் தயங்காமல் சொல்லுங்கள்.';
    case 'te-IN':
      return 'మీరు చెప్పేది వింటుంటే సంతోషంగా ఉంది. ఏ విషయం అయినా నాతో హాయిగా మాట్లాడండి.';
    case 'bn-IN':
      return 'আপনার কথা শুনে ভালো লাগল। আমি এখানে আছি, মন খুলে বলুন।';
    case 'mr-IN':
      return 'तुमचे बोलणे ऐकून बरे वाटले. मी इथेच आहे, मोकळेपणाने बोला.';
    case 'hi-IN':
    default:
      return 'आपकी बात सुनकर अच्छा लगा। मैं यहीं हूँ, आप आराम से मुझसे बात कर सकते हैं।';
  }
}

function detectIndirectMemoryCandidate(
  transcript: string,
  savedMemories: Array<{ id?: string; item?: string; place?: string; transcript?: string }>
): { itemKey: string; matchedMemoryId?: string } | null {
  const lower = transcript.toLowerCase();
  const isAskingLocation =
    /where|find|forgot|lost|thing i use|used for|keep|kept|kahan|kouthi|kene|evideya|evide|evida|enge|ekkada|kothay|kuthe|କେଉଁଠି|କୌଠି|କେନେ|ଏବେ.*କେଉଁଠି|എവിടെ|कहाँ|எங்கே|ఎక్కడ|কোথায়|कुठे/.test(
      lower
    );

  const hintRules: Array<{ key: string; pattern: RegExp }> = [
    { key: 'glasses', pattern: /specs|glasses|spectacles|chashma|chasma|kannadi|kalladdalu|kallajodu|thing.*read|use to read|choshma|ଚଷମା|കണ്ണട|கண்ணாடி|కళ్ళద్దాలు|चश्मा|चष्मा|চশমা/i },
    { key: 'keys', pattern: /\bkeys?\b|chabi|chaabi|saavi|thakkol|thaakkol|taalam|killi|door.*open|open.*door|ଚାବି|ଛାବି|താക്കോൽ|चाबी|சாவி|చావి|తాళం|চাবি|किल्ली/i },
    { key: 'wallet', pattern: /wallet|purse|batua|batwa|money pouch|paisa.*bag|cash|ମନିବ୍ୟାଗ|ପର୍ସ|పర్సు|పర్స్|പേഴ്സ്|बटुआ|पर्स|पाकीट|মানিব্যাগ/i },
    { key: 'remote', pattern: /\bremote\b|tv controller|ରିମୋଟ୍|రిమోట్|रिमोट|റിമോട്ട്|ரிமோட்|রিমোট/i },
    { key: 'phone', pattern: /\bphone\b|\bcharger\b|mobile|ଫୋନ୍|ଚାର୍ଜର|ഫോൺ|फోన్|ఛార్జర్|फ़ोन|चार्जर/i },
    { key: 'documents', pattern: /passbook|aadhaar|aadhar|documents|bank book|papers|ଆଧାର|ପାସବୁକ୍|పాస్బుక్|പാസ്ബുക്ക്|आधार|पासबुक/i }
  ];

  for (const rule of hintRules) {
    if (rule.pattern.test(lower) && isAskingLocation) {
      const match = savedMemories.find((m) => {
        const text = `${m.item || ''} ${m.transcript || ''}`.toLowerCase();
        return rule.pattern.test(text);
      });
      return { itemKey: rule.key, matchedMemoryId: match?.id };
    }
  }

  if (isAskingLocation && savedMemories.length > 0) {
    for (const mem of savedMemories) {
      const name = (mem.item || '').trim().toLowerCase();
      if (name.length >= 2 && lower.includes(name)) {
        return { itemKey: name.replace(/\s+/g, '_'), matchedMemoryId: mem.id };
      }
    }
  }

  return null;
}

export function rescueAndValidateIntent(
  parsed: any,
  context: {
    localTime?: string;
    savedMemories?: Array<{ id?: string; item?: string; place?: string; transcript?: string }>;
    todayMedicines?: Array<{ medicineKey?: string; displayName?: string; takenAtLabel?: string }>;
  },
  language: string,
  fallbackTranscript = '',
  pendingAction?: string | null
): any {
  const transcriptText = (
    (typeof parsed?.transcript === 'string' && parsed.transcript.trim()) ||
    fallbackTranscript ||
    ''
  ).trim();
  const lower = transcriptText.toLowerCase();
  const detectedTone: string | undefined = parsed?.detectedTone;
  const savedMemories = Array.isArray(context?.savedMemories) ? context.savedMemories : [];
  let intent: string = parsed?.intent || 'unknown';
  let confidence: number = typeof parsed?.confidence === 'number' ? parsed.confidence : 0.88;
  let slots: Record<string, any> =
    parsed?.slots && typeof parsed.slots === 'object' ? { ...parsed.slots } : {};
  let reply: string = typeof parsed?.reply === 'string' ? parsed.reply : '';
  let rescueApplied: string | undefined = undefined;

  // Rescue 1: SOS Priority
  if (
    SOS_PHRASE_REGEX.test(lower) ||
    (detectedTone === 'urgent_distress' && /help|pain|hurt|fell|dizzy|doctor|hospital|ambulance|bachao|vayya|bhala laguni/i.test(lower))
  ) {
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'sos_help',
      slots: { ...slots, contact: slots.contact || 'Priya' },
      confidence: Math.max(confidence, 0.95),
      rescueApplied: 'sos_priority'
    };
  }

  const hasMedicineWord = MEDICINE_KEYWORD_REGEX.test(transcriptText);
  const hasWaterWord = WATER_KEYWORD_REGEX.test(transcriptText);
  const isScheduleQuestion = SCHEDULE_QUESTION_REGEX.test(lower);
  const isExplainDocumentCue =
    !isScheduleQuestion &&
    /explain|strip|prescription|parchi|bill|document|ଏହି ଔଷଧ ପଢ଼|ഈ മരുന്ന് വായിക്കൂ|read this medicine/i.test(lower);

  // Rescue 1B: Hydration Reminder (strictly when NO medicine word present)
  if (hasWaterWord && !hasMedicineWord && intent !== 'yes' && intent !== 'no') {
    if (WATER_CHECK_CUE_REGEX.test(lower) || /\b(how much|how many|did i|have i)\b/i.test(lower)) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'check_water',
        slots: {},
        confidence: Math.max(confidence, 0.93),
        rescueApplied: intent === 'check_water' ? undefined : 'water_check'
      };
    }
    if (WATER_LOG_CUE_REGEX.test(lower) || /\b(had|took|finished)\b/i.test(lower)) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'log_water',
        slots: {},
        confidence: Math.max(confidence, 0.93),
        rescueApplied: intent === 'log_water' ? undefined : 'water_log'
      };
    }
  }

  // Rescue 0: Anti-Hallucination Generic Deflection Override
  //   If Gemini returns a generic "What do you want to know?" reply AND the transcript
  //   contains actionable keywords, force the correct intent deterministically.
  const hasCodeMixMedWord = MEDICINE_CODE_MIX_REGEX.test(transcriptText);
  const hasMedWord = hasMedicineWord || hasCodeMixMedWord;
  const isGenericDeflection =
    (reply.trim().length < 85 && GENERIC_DEFLECTION_REGEX.test(reply)) ||
    (reply.trim().length < 15 && (intent === 'unknown' || intent === 'general_answer'));
  if (isGenericDeflection && transcriptText.trim().length > 2) {
    // Bedtime + medicine → all_medicines schedule
    if (BEDTIME_QUERY_REGEX.test(lower) && hasMedWord) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'check_medicine',
        slots: { ...slots, medicineKey: 'all_medicines', askingSchedule: true, queryMode: 'bedtime' },
        confidence: 0.97,
        rescueApplied: 'anti_hallucination_bedtime'
      };
    }
    // All-medicines question → all_medicines overview
    if (ALL_MEDICINES_QUERY_REGEX.test(lower) && hasMedWord) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'check_medicine',
        slots: { ...slots, medicineKey: 'all_medicines', askingSchedule: true, queryMode: 'all_today' },
        confidence: 0.95,
        rescueApplied: 'anti_hallucination_all_medicines'
      };
    }
    // Any medicine word → check_medicine
    if (hasMedWord) {
      const resolvedMed = resolveMedicineKeyServer(transcriptText);
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'check_medicine',
        slots: { ...slots, medicineKey: resolvedMed },
        confidence: 0.9,
        rescueApplied: 'anti_hallucination_medicine'
      };
    }
    // Water word → check_water or log_water
    if (hasWaterWord) {
      const isCheckWater = WATER_CHECK_CUE_REGEX.test(lower);
      return {
        ...parsed,
        transcript: transcriptText,
        intent: isCheckWater ? 'check_water' : 'log_water',
        slots: {},
        confidence: 0.9,
        rescueApplied: 'anti_hallucination_water'
      };
    }
    // Daily recap query
    if (DAILY_RECAP_QUERY_REGEX.test(lower)) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'daily_recap',
        slots: {},
        confidence: 0.92,
        rescueApplied: 'anti_hallucination_daily_recap'
      };
    }
    // Scam Shield query
    if (SCAM_SHIELD_QUERY_REGEX.test(lower)) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'check_scam',
        slots: { ...slots },
        confidence: 0.91,
        rescueApplied: 'anti_hallucination_scam'
      };
    }
    // Memory recall candidate
    const memHint = detectIndirectMemoryCandidate(transcriptText, savedMemories);
    if (memHint) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'find_memory',
        slots: {
          ...slots,
          itemKey: memHint.itemKey,
          ...(memHint.matchedMemoryId ? { matchedMemoryId: memHint.matchedMemoryId } : {})
        },
        confidence: 0.9,
        rescueApplied: 'anti_hallucination_memory'
      };
    }
  }

  // Rescue 1D: Bedtime Multi-Medicine Schedule
  //   "I am going to sleep, what medicines should I take?" in all 7 languages
  if (BEDTIME_QUERY_REGEX.test(lower) && hasMedWord && intent !== 'yes' && intent !== 'no') {
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'check_medicine',
      slots: { ...slots, medicineKey: 'all_medicines', askingSchedule: true, queryMode: 'bedtime' },
      confidence: 0.97,
      rescueApplied: intent === 'check_medicine' && slots.medicineKey === 'all_medicines' ? undefined : 'bedtime_all_medicines'
    };
  }

  // Rescue 1E: All-Today Medicine Schedule
  //   "What all medicines should I take?" / "Which medicines do I need?"
  if (ALL_MEDICINES_QUERY_REGEX.test(lower) && hasMedWord && intent !== 'yes' && intent !== 'no') {
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'check_medicine',
      slots: { ...slots, medicineKey: 'all_medicines', askingSchedule: true, queryMode: 'all_today' },
      confidence: 0.95,
      rescueApplied: intent === 'check_medicine' && slots.medicineKey === 'all_medicines' ? undefined : 'all_medicines_schedule'
    };
  }

  // Strip any hallucinated YouTube IDs or URLs if an LLM ever emitted them
  if (slots.musicAction && typeof slots.musicAction === 'object') {
    const { videoId: _v, youtubeId: _y, url: _u, ...cleanMusic } = slots.musicAction;
    slots = { ...slots, musicAction: cleanMusic };
  }
  delete slots.videoId;
  delete slots.youtubeId;
  delete slots.url;

  // Rescue 1F: Clarification-First 4-Language Music & Bhajan Dialogue (Rules A, B, C)
  const isMusicContext =
    intent === 'play_music' ||
    pendingAction === 'awaiting_music_choice' ||
    MUSIC_GENERIC_REQUEST_REGEX.test(transcriptText) ||
    MUSIC_ANYTHING_CHOICE_REGEX.test(transcriptText);
  if (isMusicContext && intent !== 'yes' && intent !== 'no' && !hasMedicineWord && !hasWaterWord) {
    const musicDecision = resolveMusicTurn(transcriptText, language, pendingAction);
    if (musicDecision) {
      if (musicDecision.mode === 'clarify') {
        return {
          ...parsed,
          transcript: transcriptText,
          intent: 'general_answer',
          slots: { ...slots, awaitingMusicChoice: true },
          confidence: 0.95,
          reply: musicDecision.reply,
          rescueApplied: intent === 'play_music' ? 'music_clarify_first' : 'music_clarify'
        };
      }
      if (musicDecision.mode === 'play' && musicDecision.musicAction) {
        return {
          ...parsed,
          transcript: transcriptText,
          intent: 'play_music',
          slots: {
            ...slots,
            awaitingMusicChoice: false,
            query: musicDecision.musicAction.searchQuery,
            musicAction: musicDecision.musicAction
          },
          confidence: 0.96,
          reply: musicDecision.reply,
          rescueApplied: intent === 'play_music' && slots.musicAction ? undefined : 'music_resolved'
        };
      }
    }
  }

  // Rescue 2: Medicine Time/Status/Schedule vs Log (never let explain_document hijack Rx timing queries)
  if ((hasMedicineWord || isScheduleQuestion) && !isExplainDocumentCue && intent !== 'yes' && intent !== 'no') {
    const resolvedSpecificMed = resolveMedicineKeyServer(transcriptText);
    const medKey =
      resolvedSpecificMed !== 'general_medicine'
        ? resolvedSpecificMed
        : (slots.medicineKey as any) || resolvedSpecificMed;
    const isMedQuestionCue =
      isScheduleQuestion ||
      /\?|when|did i|should i|have i|already|or not|check if|kya|kab|leni hai|khani hai|khayichi|khaaichi|khaibi|nebi|ଖାଇଛି କି|ନେଇଛି କି|ଖାଇବି କି|କେତେବେଳେ|କରିବି କି|കഴിച്ചോ|എപ്പോഴാണ്|കഴിക്കണോ|വേണ്ടയോ|saptacha|saaptacha|veskunnana|vesukunnana|kheyechi ki|khaisi ni|ghetle ka|ghetla ka/i.test(
        lower
      );
    const isMedActionCue =
      /\b(i took|took my|taking|just took|just had|taken my|le li|le rahi|le raha|kha li|khaili|saptuten|veskunna|vesukunna|ghetle|ghetli)\b|ଖାଇଲି|ଖାଇସାରିଲି|ନେଉଛି|ନେଲି|କରିଦେଲି|കഴിച്ചു|എടുത്തു|खाई|ली|लिया|খেয়েছি|নিয়েছি|घेतली|घेतले/i.test(
        lower
      );

    if (isMedQuestionCue) {
      const askingSchedule = Boolean(slots.askingSchedule || isScheduleQuestion);
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'check_medicine',
        slots: {
          ...slots,
          medicineKey: medKey,
          ...(askingSchedule ? { askingSchedule: true } : {})
        },
        confidence: Math.max(confidence, 0.92),
        rescueApplied:
          intent === 'check_medicine' &&
          slots.medicineKey === medKey &&
          Boolean(slots.askingSchedule) === askingSchedule
            ? undefined
            : 'medicine_question'
      };
    }
    if (isMedActionCue && intent !== 'check_medicine') {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'log_medicine',
        slots: { ...slots, medicineKey: medKey },
        confidence: Math.max(confidence, 0.9),
        rescueApplied: intent === 'log_medicine' ? undefined : 'medicine_log'
      };
    }
  }

  // Rescue 1C: Theme Switching (Dark / Light mode)
  const isDarkThemeCue =
    /\b(dark|night)\s*(mode|theme|screen)\b|(switch|turn|put|set|change|enable).{0,18}\b(dark|night)\b|डार्क\s*मोड|नाइट\s*मोड|ଡାର୍କ\s*ମୋଡ୍|ରାତି\s*ମୋଡ୍|ഡാർക്ക്\s*മോഡ്|രാത്രി\s*മോഡ്|ടാർക്ക്|டார்க்\s*மோட்|డార్క్\s*మోడ్|ডার্ক\s*মোড|डार्क\s*थीम/i.test(
      lower
    );
  const isLightThemeCue =
    /\b(light|day|bright)\s*(mode|theme|screen)\b|(switch|turn|put|set|change|enable).{0,18}\b(light|day)\b|लाइट\s*मोड|डे\s*मोड|ଲାଇଟ୍\s*ମୋଡ୍|ଦିନ\s*ମୋଡ୍|ലൈറ്റ്\s*മോഡ്|ഡേ\s*മോഡ്|லைட்\s*மோட்|లైట్\s*మోడ్|লাইট\s*মোড|लाईट\s*मोड/i.test(
      lower
    );
  if (isDarkThemeCue || isLightThemeCue) {
    const targetTheme = isDarkThemeCue ? 'dark' : 'light';
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'switch_theme',
      slots: { ...slots, targetTheme },
      confidence: Math.max(confidence, 0.95),
      rescueApplied: intent === 'switch_theme' ? undefined : `theme_${targetTheme}`
    };
  }

  const isDailyRecapQuery = DAILY_RECAP_QUERY_REGEX.test(lower);

  // Rescue 4: Live Time / Date Query (strictly when NO medicine word or schedule question present)
  if (!hasMedicineWord && !isScheduleQuestion && !isDailyRecapQuery && TIME_DATE_QUESTION_REGEX.test(lower)) {
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'general_answer',
      slots: {},
      confidence: Math.max(confidence, 0.95),
      reply: formatLocalTimeReplyFromContext(language, context.localTime),
      rescueApplied: intent === 'general_answer' ? undefined : 'live_time'
    };
  }

  // Rescue 3: Anti-Bleed Guard
  if ((intent === 'check_medicine' || intent === 'log_medicine') && !hasMedicineWord && !isScheduleQuestion) {
    const indirectMem = detectIndirectMemoryCandidate(transcriptText, savedMemories);
    if (indirectMem) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'find_memory',
        slots: {
          itemKey: indirectMem.itemKey,
          matchedMemoryId: indirectMem.matchedMemoryId
        },
        confidence: 0.88,
        rescueApplied: 'anti_bleed_memory'
      };
    }
    const replyHasMed = MEDICINE_KEYWORD_REGEX.test(reply);
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'general_answer',
      slots: {},
      reply: !replyHasMed && reply.trim() ? reply : getLocalizedGeneralFallback(transcriptText, language),
      rescueApplied: 'anti_bleed_medicine'
    };
  }

  if (
    intent === 'check_scam' &&
    !SCAM_CONTEXT_REGEX.test(lower) &&
    detectedTone !== 'pressured_scam_call'
  ) {
    const indirectMem = detectIndirectMemoryCandidate(transcriptText, savedMemories);
    if (indirectMem) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'find_memory',
        slots: {
          itemKey: indirectMem.itemKey,
          matchedMemoryId: indirectMem.matchedMemoryId
        },
        confidence: 0.88,
        rescueApplied: 'anti_bleed_scam_to_memory'
      };
    }
    const replyHasScam = SCAM_CONTEXT_REGEX.test(reply);
    return {
      ...parsed,
      transcript: transcriptText,
      intent: 'general_answer',
      slots: {},
      reply: !replyHasScam && reply.trim() ? reply : getLocalizedGeneralFallback(transcriptText, language),
      rescueApplied: 'anti_bleed_scam'
    };
  }

  // Rescue 5: Indirect Memory Detective
  if (intent === 'find_memory' || intent === 'unknown' || intent === 'general_answer') {
    const indirectMem = detectIndirectMemoryCandidate(transcriptText, savedMemories);
    if (indirectMem && (intent !== 'find_memory' || !slots.matchedMemoryId || !slots.itemKey)) {
      return {
        ...parsed,
        transcript: transcriptText,
        intent: 'find_memory',
        slots: {
          ...slots,
          itemKey: slots.itemKey || indirectMem.itemKey,
          matchedMemoryId: slots.matchedMemoryId || indirectMem.matchedMemoryId
        },
        confidence: Math.max(confidence, 0.88),
        rescueApplied: 'indirect_memory'
      };
    }
  }

  // Rescue 6: Never Drop Valid Replies
  const isApologiesOrEmpty =
    !reply.trim() ||
    /didn't understand|could not understand|try again|नहीं आई|समझ नहीं पाई|ବୁଝିପାରିଲି ନାହିଁ|മനസ്സിലായില്ല/i.test(
      reply
    );
  if (intent === 'unknown' && transcriptText.length > 0 && !isApologiesOrEmpty) {
    intent = 'general_answer';
    confidence = 0.78;
    rescueApplied = 'valid_reply_upgrade';
  }

  return {
    ...parsed,
    transcript: transcriptText,
    intent,
    slots,
    confidence,
    reply,
    ...(rescueApplied ? { rescueApplied } : {})
  };
}
