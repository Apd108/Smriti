import {
  Contact,
  DocumentPresetId,
  InboxMessage,
  LanguageCode,
  MedicineKey,
  MemoryItem
} from '../types';

export const DEMO_CONTACTS: Contact[] = [
  {
    id: 'contact_priya',
    name: 'Priya',
    relationAliases: [
      'priya',
      'daughter',
      'beti',
      'ladki',
      'magal',
      'kuthuru',
      'meye',
      'mulgi',
      'jhia',
      'molu',
      'mole',
      'makal',
      'മകൾ',
      'മോൾ',
      'മോളേ'
    ],
    phone: '+919876543210'
  }
];

export const LOCALIZED_ITEM_NAMES: Record<LanguageCode, Record<string, string>> = {
  'or-IN': {
    keys: 'ଚାବି',
    glasses: 'ଚଷମା',
    'BP tablet': 'ବିପି ଔଷଧ',
    bp_tablet: 'ବିପି ଔଷଧ',
    wallet: 'ମନିବ୍ୟାଗ',
    phone: 'ଫୋନ୍',
    remote: 'ରିମୋଟ୍',
    documents: 'ଆଧାର କାର୍ଡ'
  },
  'ml-IN': {
    keys: 'താക്കോൽ',
    glasses: 'കണ്ണട',
    'BP tablet': 'ബി.പി ഗുളിക',
    bp_tablet: 'ബി.പി ഗുളിക',
    wallet: 'പേഴ്സ്',
    phone: 'ഫോൺ',
    remote: 'റിമോട്ട്',
    documents: 'രേഖകൾ'
  },
  'hi-IN': {
    keys: 'चाबी',
    glasses: 'चश्मा',
    'BP tablet': 'बीपी की दवाई',
    bp_tablet: 'बीपी की दवाई',
    wallet: 'बटुआ',
    phone: 'फ़ोन',
    remote: 'रिमोट',
    documents: 'ज़रूरी कागज़'
  },
  'ta-IN': {
    keys: 'சாவி',
    glasses: 'கண்ணாடி',
    'BP tablet': 'பிபி மாத்திரை',
    bp_tablet: 'பிபி மாத்திரை',
    wallet: 'பணப்பை',
    phone: 'போன்',
    remote: 'ரிமோட்',
    documents: 'ஆவணங்கள்'
  },
  'te-IN': {
    keys: 'తాళాలు',
    glasses: 'కళ్ళద్దాలు',
    'BP tablet': 'బీపీ మందు',
    bp_tablet: 'బీపీ మందు',
    wallet: 'పర్సు',
    phone: 'ఫోన్',
    remote: 'రిమోట్',
    documents: 'పత్రాలు'
  },
  'bn-IN': {
    keys: 'চাবি',
    glasses: 'চশমা',
    'BP tablet': 'বিপি ওষুধ',
    bp_tablet: 'বিপি ওষুধ',
    wallet: 'মানিব্যাগ',
    phone: 'ফোন',
    remote: 'রিমোট',
    documents: 'জরুরী কাগজ'
  },
  'mr-IN': {
    keys: 'किल्ली',
    glasses: 'चष्मा',
    'BP tablet': 'बीपीचे औषध',
    bp_tablet: 'बीपीचे औषध',
    wallet: 'पाकीट',
    phone: 'फोन',
    remote: 'रिमोट',
    documents: 'कागदपत्रे'
  },
  'en-IN': {
    keys: 'Keys',
    glasses: 'Glasses',
    'BP tablet': 'BP Tablet',
    bp_tablet: 'BP Tablet',
    wallet: 'Wallet',
    phone: 'Phone',
    remote: 'Remote',
    documents: 'Documents'
  }
};

export function getLocalizedDemoMemories(language: LanguageCode): MemoryItem[] {
  const now = Date.now();
  switch (language) {
    case 'ml-IN':
      return [
        {
          id: 'mem_ml_1',
          itemKey: 'keys',
          item: 'താക്കോൽ',
          place: 'മുകളിലെ വലിപ്പിൽ',
          transcript: 'വീടിന്റെ താക്കോൽ മുകളിലെ വലിപ്പിൽ വെച്ചിട്ടുണ്ട്',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'ml-IN',
          isDemo: true
        },
        {
          id: 'mem_ml_2',
          itemKey: 'glasses',
          item: 'കണ്ണട',
          place: 'കട്ടിലിന്റെ അടുത്ത മേശയിൽ',
          transcript: 'കണ്ണട കട്ടിലിന്റെ അടുത്ത മേശയിൽ വെച്ചിട്ടുണ്ട്',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'ml-IN',
          isDemo: true
        },
        {
          id: 'mem_ml_3',
          itemKey: 'bp_tablet',
          item: 'ബി.പി ഗുളിക',
          place: 'രാവിലെ 8 മണിക്ക് കഴിച്ചു',
          transcript: 'രാവിലെ എട്ട് മണിക്ക് ബി.പി ഗുളിക കഴിച്ചു',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'ml-IN',
          isDemo: true
        }
      ];

    case 'or-IN':
      return [
        {
          id: 'mem_or_1',
          itemKey: 'keys',
          item: 'ଚାବି',
          place: 'ଉପର ଡ୍ରୟରରେ',
          transcript: 'ମୁଁ ଚାବି ଉପର ଡ୍ରୟରରେ ରଖିଛି',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'or-IN',
          isDemo: true
        },
        {
          id: 'mem_or_2',
          itemKey: 'glasses',
          item: 'ଚଷମା',
          place: 'ଶେଯ ପାଖ ଟେବୁଲ୍ ଉପରେ',
          transcript: 'ଚଷମା ଶେଯ ପାଖ ଟେବୁଲ୍ ଉପରେ ଅଛି',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'or-IN',
          isDemo: true
        },
        {
          id: 'mem_or_3',
          itemKey: 'bp_tablet',
          item: 'ବିପି ଔଷଧ',
          place: 'ଆଜି ସକାଳ ୮ଟାରେ ଖାଇଛି',
          transcript: 'ସକାଳ ୮ଟାରେ ବିପି ଔଷଧ ଖାଇସାରିଛି',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'or-IN',
          isDemo: true
        }
      ];

    case 'ta-IN':
      return [
        {
          id: 'mem_ta_1',
          itemKey: 'keys',
          item: 'சாவி',
          place: 'மேல் டிராயரில்',
          transcript: 'சாவி மேல் டிராயரில் வைக்கப்பட்டுள்ளது',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'ta-IN',
          isDemo: true
        },
        {
          id: 'mem_ta_2',
          itemKey: 'glasses',
          item: 'கண்ணாடி',
          place: 'படுக்கை பக்க மேஜையில்',
          transcript: 'கண்ணாடி படுக்கை பக்க மேஜையில் உள்ளது',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'ta-IN',
          isDemo: true
        },
        {
          id: 'mem_ta_3',
          itemKey: 'bp_tablet',
          item: 'பிபி மாத்திரை',
          place: 'காலை 8 மணிக்கு சாப்பிட்டேன்',
          transcript: 'காலை 8 மணிக்கு பிபி மாத்திரை சாப்பிட்டேன்',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'ta-IN',
          isDemo: true
        }
      ];

    case 'te-IN':
      return [
        {
          id: 'mem_te_1',
          itemKey: 'keys',
          item: 'తాళాలు',
          place: 'పై డ్రాయర్‌లో',
          transcript: 'తాళాలు పై డ్రాయర్‌లో పెట్టాను',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'te-IN',
          isDemo: true
        },
        {
          id: 'mem_te_2',
          itemKey: 'glasses',
          item: 'కళ్ళద్దాలు',
          place: 'మంచం పక్క బల్లపై',
          transcript: 'కళ్ళద్దాలు మంచం పక్క బల్లపై ఉన్నాయి',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'te-IN',
          isDemo: true
        },
        {
          id: 'mem_te_3',
          itemKey: 'bp_tablet',
          item: 'బీపీ మందు',
          place: 'ఉదయం 8 గంటలకు వేసుకున్నాను',
          transcript: 'ఉదయం 8 గంటలకు బీపీ మందు వేసుకున్నాను',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'te-IN',
          isDemo: true
        }
      ];

    case 'bn-IN':
      return [
        {
          id: 'mem_bn_1',
          itemKey: 'keys',
          item: 'চাবি',
          place: 'উপরের ড্রয়ারে',
          transcript: 'চাবি উপরের ড্রয়ারে রাখা আছে',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'bn-IN',
          isDemo: true
        },
        {
          id: 'mem_bn_2',
          itemKey: 'glasses',
          item: 'চশমা',
          place: 'বিছানার পাশের টেবিলে',
          transcript: 'চশমা বিছানার পাশের টেবিলে রেখেছি',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'bn-IN',
          isDemo: true
        },
        {
          id: 'mem_bn_3',
          itemKey: 'bp_tablet',
          item: 'বিপি ওষুধ',
          place: 'আজ সকাল ৮টায় নিয়েছি',
          transcript: 'সকাল ৮টায় রক্তচাপের ওষুধ খেয়েছি',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'bn-IN',
          isDemo: true
        }
      ];

    case 'mr-IN':
      return [
        {
          id: 'mem_mr_1',
          itemKey: 'keys',
          item: 'किल्ली',
          place: 'वरच्या ड्रॉवरमध्ये',
          transcript: 'किल्ली वरच्या ड्रॉवरमध्ये ठेवली आहे',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'mr-IN',
          isDemo: true
        },
        {
          id: 'mem_mr_2',
          itemKey: 'glasses',
          item: 'चष्मा',
          place: 'बेडच्या बाजूच्या टेबलावर',
          transcript: 'चष्मा बेडच्या बाजूच्या टेबलावर ठेवला आहे',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'mr-IN',
          isDemo: true
        },
        {
          id: 'mem_mr_3',
          itemKey: 'bp_tablet',
          item: 'बीपीचे औषध',
          place: 'आज सकाळी ८ वाजता घेतले',
          transcript: 'सकाळी ८ वाजता बीपीचे औषध घेतले',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'mr-IN',
          isDemo: true
        }
      ];

    case 'hi-IN':
    default:
      return [
        {
          id: 'mem_hi_1',
          itemKey: 'keys',
          item: 'चाबी',
          place: 'ऊपर वाली दराज़ में',
          transcript: 'चाबी ऊपर वाली दराज़ में रखी है',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 2,
          language: 'hi-IN',
          isDemo: true
        },
        {
          id: 'mem_hi_2',
          itemKey: 'glasses',
          item: 'चश्मा',
          place: 'बेड के साइड टेबल पर',
          transcript: 'चश्मा बेड के साइड टेबल पर रखा है',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 6,
          language: 'hi-IN',
          isDemo: true
        },
        {
          id: 'mem_hi_3',
          itemKey: 'bp_tablet',
          item: 'बीपी की दवाई',
          place: 'आज सुबह 8 बजे ली',
          transcript: 'सुबह 8 बजे बीपी की दवाई ले ली',
          audioBlob: null,
          timestamp: now - 3600 * 1000 * 5,
          language: 'hi-IN',
          isDemo: true
        }
      ];
  }
}

export const DEMO_MEMORIES = getLocalizedDemoMemories('hi-IN');

export const DEMO_INBOX: InboxMessage[] = [
  {
    id: 'msg_1',
    sender: 'SBI-ALERT',
    text: 'URGENT: Your SBI KYC has expired. Your account will be blocked in 2 hours. Click http://sbi-kyc-verify-now.in immediately to update.',
    timeLabel: '10:15 AM',
    category: 'fake_kyc'
  },
  {
    id: 'msg_2',
    sender: 'Unknown +91-8800123456',
    text: 'Congratulations! You won Rs 50,000 electricity cashback. Share the 6-digit OTP just sent to your phone to receive money now.',
    timeLabel: '11:30 AM',
    category: 'otp_scam'
  },
  {
    id: 'msg_3',
    sender: 'HDFCBK',
    text: 'Rs 1,250.00 debited from A/c XX4821 on 28-Nov for Apollo Pharmacy. Avl Bal: Rs 42,810.50. Not you? Call 18002026161.',
    timeLabel: '12:05 PM',
    category: 'real_bank'
  },
  {
    id: 'msg_4',
    sender: 'AMZNIN',
    text: 'Your Amazon order for Sugar-Free Chyawanprash is out for delivery today. Delivery partner Ramesh will call before arriving.',
    timeLabel: '12:45 PM',
    category: 'delivery'
  },
  {
    id: 'msg_5',
    sender: 'Priya (Daughter)',
    text: 'Maa, reached office safely! Did you take your morning BP tablet? I will video call you at 7 pm tonight.',
    timeLabel: '01:10 PM',
    category: 'family'
  }
];

export interface Bhajan {
  id: string;
  title: string;
  artist: string;
  language: 'or' | 'ml' | 'hi' | 'en';
  searchQuery: string;
}

export const CURATED_BHAJANS: Bhajan[] = [
  {
    id: 'bhajan_or_classic',
    title: 'Ahe Nila Saila',
    artist: 'Bhikhari Bal',
    language: 'or',
    searchQuery: 'Ahe Nila Saila Bhikhari Bal Odia Jagannath Bhajan'
  },
  {
    id: 'bhajan_ml_classic',
    title: 'Harivarasanam',
    artist: 'K. J. Yesudas',
    language: 'ml',
    searchQuery: 'Harivarasanam K J Yesudas Malayalam Devotional'
  },
  {
    id: 'bhajan_hi_classic',
    title: 'Shri Hanuman Chalisa',
    artist: 'Hariharan',
    language: 'hi',
    searchQuery: 'Shri Hanuman Chalisa Hariharan Hindi'
  },
  {
    id: 'bhajan_en_classic',
    title: 'Peaceful Instrumental Bhajan',
    artist: 'Spiritual Melodies',
    language: 'en',
    searchQuery: 'Peaceful Indian Flute Instrumental Meditation'
  }
];

export interface CaregiverReminderPreset {
  id: string;
  chipLabel: string;
  medicineKey?: MedicineKey;
  messages: Record<LanguageCode, string>;
}

export const CAREGIVER_REMINDERS: CaregiverReminderPreset[] = [
  {
    id: 'bp_reminder',
    chipLabel: 'Send BP Reminder',
    medicineKey: 'bp_tablet',
    messages: {
      'hi-IN': 'माँ, प्रिया ने याद दिलाया है: कृपया नाश्ते के बाद अपनी बीपी की गोली समय पर ले लीजिए।',
      'or-IN': 'ମାଆ, ପ୍ରିୟା ମନେ ପକାଇଛନ୍ତି: ଦୟାକରି ଜଳଖିଆ ପରେ ଆପଣଙ୍କ ବିପି ବଟିକା ସମୟରେ ଖାଇନିଅନ୍ତୁ।',
      'ml-IN': 'അമ്മേ, പ്രിയ ഓർമ്മിപ്പിക്കുന്നു: പ്രഭാതഭക്ഷണത്തിന് ശേഷം ബി.പി ഗുളിക കൃത്യസമയത്ത് കഴിക്കണേ.',
      'ta-IN': 'அம்மா, பிரியா நினைவூட்டுகிறாள்: தயவுசெய்து காலை உணவுக்குப் பிறகு பிபி மாத்திரையைச் சாப்பிடுங்கள்.',
      'te-IN': 'అమ్మా, ప్రియా గుర్తు చేస్తోంది: దయచేసి టిఫిన్ తర్వాత మీ బీపీ మాత్ర సమయానికి వేసుకోండి.',
      'bn-IN': 'মা, প্রিয়া মনে করিয়ে দিয়েছে: জলখাবারের পর দয়া করে সময়মতো বিপির ওষুধ খেয়ে নিও।',
      'mr-IN': 'आई, प्रियाने आठवण करून दिली आहे: कृपया नाश्त्यानंतर बीपीची गोळी वेळेवर घे.',
      'en-IN': 'Maa, Priya reminded you: please take your BP tablet on time after breakfast.'
    }
  },
  {
    id: 'sugar_reminder',
    chipLabel: 'Send Sugar Reminder',
    medicineKey: 'sugar_tablet',
    messages: {
      'hi-IN': 'माँ, प्रिया कह रही है कि खाने के बाद शुगर की दवाई लेना मत भूलिए।',
      'or-IN': 'ମାଆ, ପ୍ରିୟା କହୁଛନ୍ତି ଖାଇବା ପରେ ସୁଗାର ଔଷଧ ଖାଇବାକୁ ଭୁଲିବେ ନାହିଁ।',
      'ml-IN': 'അമ്മേ, ഭക്ഷണത്തിന് ശേഷം ഷുഗർ ഗുളിക കഴിക്കാൻ മറക്കരുതെന്ന് പ്രിയ പറയുന്നു.',
      'ta-IN': 'அம்மா, சாப்பிட்ட பிறகு சர்க்கரை மாத்திரை சாப்பிட மறக்காதீர்கள் என பிரியா சொல்கிறாள்.',
      'te-IN': 'అమ్మా, భోజనం తర్వాత షుగర్ మందు వేసుకోవడం మర్చిపోవద్దని ప్రియా చెప్పింది.',
      'bn-IN': 'মা, প্রিয়া বলছে খাওয়ার পর সুগারের ওষুধ খেতে ভুলো না।',
      'mr-IN': 'आई, प्रिया म्हणतेय की जेवणानंतर शुगरची गोळी घ्यायला विसरू नकोस.',
      'en-IN': 'Maa, Priya says please do not forget to take your sugar tablet after meals.'
    }
  },
  {
    id: 'water_reminder',
    chipLabel: 'Drink Water',
    messages: {
      'hi-IN': 'माँ, प्रिया ने प्यार से कहा है: अभी एक गिलास पानी पी लीजिए।',
      'or-IN': 'ମାଆ, ପ୍ରିୟା ସ୍ନେହରେ କହିଛନ୍ତି: ଏବେ ଗିଲାସେ ପାଣି ପିଇନିଅନ୍ତୁ।',
      'ml-IN': 'അമ്മേ, പ്രിയ സ്നേഹത്തോടെ പറയുന്നു: ഇപ്പോൾ ഒരു ഗ്ലാസ്സ് വെള്ളം കുടിക്കൂ.',
      'ta-IN': 'அம்மா, பிரியா அன்புடன் சொல்கிறாள்: இப்போது ஒரு டம்ளர் தண்ணீர் குடியுங்கள்.',
      'te-IN': 'అమ్మా, ప్రియా ప్రేమగా చెప్పింది: ఇప్పుడు ఒక గ్లాసు మంచి నీళ్ళు తాగండి.',
      'bn-IN': 'মা, প্রিয়া ভালোবাসা জানিয়ে বলেছে: এখনই এক গ্লাস জল খেয়ে নাও।',
      'mr-IN': 'आई, प्रियाने प्रेमाने सांगितले आहे: आत्ता एक ग्लास पाणी पिऊन घे.',
      'en-IN': 'Maa, Priya sent a gentle reminder: please drink a glass of water now.'
    }
  },
  {
    id: 'call_7pm',
    chipLabel: 'Call at 7 PM',
    messages: {
      'hi-IN': 'माँ, प्रिया शाम 7 बजे आपको वीडियो कॉल करेगी। आराम कीजिए।',
      'or-IN': 'ମାଆ, ପ୍ରିୟା ସନ୍ଧ୍ୟା ୭ଟାରେ ଆପଣଙ୍କୁ ଭିଡିଓ କଲ୍ କରିବେ। ଆରାମ କରନ୍ତୁ।',
      'ml-IN': 'അമ്മേ, പ്രിയ വൈകിട്ട് 7 മണിക്ക് വീഡിയോ കോൾ ചെയ്യാം എന്ന് പറഞ്ഞു. വിശ്രമിക്കൂ.',
      'ta-IN': 'அம்மா, பிரியா மாலை 7 மணிக்கு உங்களுக்கு வீடியோ கால் செய்வாள். ஓய்வெடுங்கள்.',
      'te-IN': 'అమ్మా, ప్రియా సాయంత్రం 7 గంటలకు వీడియో కాల్ చేస్తుంది. విశ్రాంతి తీసుకోండి.',
      'bn-IN': 'মা, প্রিয়া সন্ধ্যা ৭টায় তোমাকে ভিডিও কল করবে। তুমি একটু বিশ্রাম নাও।',
      'mr-IN': 'आई, प्रिया संध्याकाळी ७ वाजता तुला व्हिडिओ कॉल करेल. विश्रांती घे.',
      'en-IN': 'Maa, Priya will video call you at 7 PM this evening. Take some rest.'
    }
  }
];

export interface DemoDocumentCardMeta {
  presetId: DocumentPresetId;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
}

export const DEMO_DOCUMENT_CARDS: DemoDocumentCardMeta[] = [
  {
    presetId: 'prescription',
    badge: 'Doctor Rx',
    title: 'Doctor Prescription',
    subtitle: 'Dr. R. Mohanty, MD • BP & Sugar schedule',
    accentColor: '#2563EB'
  },
  {
    presetId: 'medicine_strip',
    badge: 'Medicine Strip',
    title: 'Amlodipine 5mg (Amlong-5)',
    subtitle: 'Medicine strip • 1 tab daily after breakfast',
    accentColor: '#059669'
  },
  {
    presetId: 'electricity_bill',
    badge: 'Electricity Bill',
    title: 'Electricity Bill',
    subtitle: 'Monthly bill • ₹1,420 due 5 Dec',
    accentColor: '#D97706'
  }
];
