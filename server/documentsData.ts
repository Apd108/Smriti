// Pre-localized realistic Indian documents across all 7 languages for zero-key & demo mode

export type ServerPresetId = 'prescription' | 'medicine_strip' | 'electricity_bill';

export interface ServerDocumentExplanation {
  title: string;
  summarySpoken: string;
  keyPoints: string[];
  medicineKey?: 'bp_tablet' | 'sugar_tablet' | 'thyroid_tablet' | 'heart_tablet' | 'general_medicine';
  canSaveAsMedicine?: boolean;
  warning?: string;
}

export const OFFLINE_PHOTO_NEEDED_NOTICE: Record<string, ServerDocumentExplanation> = {
  'hi-IN': {
    title: 'फोटो पढ़ने के लिए AI कुंजी चाहिए',
    summarySpoken:
      'फोटो पढ़ने के लिए जेमिनी की ज़रूरत है। अभी आज़माने के लिए नीचे दिए गए तीन सैंपल भारतीय दस्तावेज़ चुनें।',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  },
  'or-IN': {
    title: 'ଫଟୋ ପଢ଼ିବା ପାଇଁ AI କି ଆବଶ୍ୟକ',
    summarySpoken:
      'ଫଟୋ ପଢ଼ିବା ପାଇଁ ଜେମିନି କି ଦରକାର। ଏବେ ପରୀକ୍ଷା କରିବା ପାଇଁ ତଳେ ଥିବା ୩ଟି ନମୁନା କାଗଜପତ୍ର ଦେଖନ୍ତୁ।',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  },
  'ml-IN': {
    title: 'ഫോട്ടോ വായിക്കാൻ AI കീ ആവശ്യമാണ്',
    summarySpoken:
      'ഫോട്ടോ വായിക്കാൻ ജെമിനി കീ ആവശ്യമാണ്. ഇപ്പോൾ പരീക്ഷിക്കാൻ താഴെയുള്ള മൂന്ന് ഇന്ത്യൻ രേഖകളിൽ ഒന്ന് തിരഞ്ഞെടുക്കൂ.',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  },
  'ta-IN': {
    title: 'புகைப்படம் படிக்க AI விசை தேவை',
    summarySpoken:
      'புகைப்படம் படிக்க ஜெமினி விசை தேவை. இப்போது சோதிக்க கீழே உள்ள 3 மாதிரி ஆவணங்களில் ஒன்றைத் தட்டவும்.',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  },
  'te-IN': {
    title: 'ఫోటో చదవడానికి AI కీ అవసరం',
    summarySpoken:
      'ఫోటో చదవడానికి జెమిని కీ అవసరం. ఇప్పుడే పరీక్షించడానికి క్రింద ఉన్న 3 నమూనా పత్రాలను ప్రయత్నించండి.',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  },
  'bn-IN': {
    title: 'ছবি পড়ার জন্য AI কী প্রয়োজন',
    summarySpoken:
      'ছবি পড়তে জেমিনি কী দরকার। এখনই পরীক্ষা করতে নিচের ৩টি নমুনা ভারতীয় নথি থেকে একটি বেছে নিন।',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  },
  'mr-IN': {
    title: 'फोटो वाचण्यासाठी AI की आवश्यक आहे',
    summarySpoken:
      'फोटो वाचण्यासाठी जेमिनी की हवी आहे. आत्ता तपासण्यासाठी खालील ३ नमुना भारतीय कागदपत्रांपैकी एक निवडा.',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ]
  }
};

export const PRESET_DOCUMENT_EXPLANATIONS: Record<
  ServerPresetId,
  Record<string, ServerDocumentExplanation>
> = {
  medicine_strip: {
    'hi-IN': {
      title: 'एमलोडिपिन 5mg (बीपी की गोली)',
      summarySpoken:
        'यह ब्लड प्रेशर की दवाई एमलोडिपिन 5 मिलीग्राम है। इसे रोज़ नाश्ते के बाद एक गोली लेना है, और यह नवंबर 2027 तक सुरक्षित है।',
      keyPoints: [
        'दवाई का नाम: Amlong-5 (Amlodipine 5mg) — ब्लड प्रेशर के लिए',
        'खुराक: रोज़ सुबह नाश्ते के बाद 1 गोली',
        'समाप्ति तिथि (Exp): 11/2027 (बिलकुल सुरक्षित)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'सुबह नाश्ते के बाद केवल 1 गोली लें'
    },
    'or-IN': {
      title: 'ଆମଲୋଡିପିନ୍ 5mg (ବିପି ବଟିକା)',
      summarySpoken:
        'ଏହା ରକ୍ତଚାପ ବା ବିପି ପାଇଁ ଆମଲଙ୍ଗ-୫ ବଟିକା ଅଟେ। ପ୍ରତିଦିନ ସକାଳ ଜଳଖିଆ ପରେ ଗୋଟିଏ ବଟିକା ଖାଇବାକୁ ହେବ, ଏବଂ ଏହା ନଭେମ୍ବର ୨୦୨୭ ଯାଏଁ ଠିକ୍ ଅଛି।',
      keyPoints: [
        'ଔଷଧ ନାମ: Amlong-5 (Amlodipine 5mg) — ରକ୍ତଚାପ ପାଇଁ',
        'ନିୟମ: ପ୍ରତିଦିନ ସକାଳ ଜଳଖିଆ ପରେ ୧ଟି ବଟିକା',
        'ଶେଷ ତାରିଖ (Exp): 11/2027 (ସୁରକ୍ଷିତ ଅଛି)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'ଦିନକୁ କେବଳ ଥରେ ସକାଳେ ଖାଆନ୍ତୁ'
    },
    'ml-IN': {
      title: 'അംലോഡിപിൻ 5mg (ബി.പി ഗുളിക)',
      summarySpoken:
        'ഇത് രക്തസമ്മർദ്ദത്തിനുള്ള അംലോംഗ്-5 ഗുളികയാണ്. ദിവസവും രാവിലെ പ്രഭാതഭക്ഷണത്തിന് ശേഷം ഒരു ഗുളിക കഴിക്കണം, 2027 നവംബർ വരെ കാലാവധിയുണ്ട്.',
      keyPoints: [
        'മരുന്ന്: Amlong-5 (Amlodipine 5mg) — ബി.പിക്കുള്ളത്',
        'കഴിക്കേണ്ട വിധം: രാവിലെ ഭക്ഷണത്തിന് ശേഷം 1 ഗുളിക',
        'കാലാവധി (Exp): 11/2027 (സുരക്ഷിതമാണ്)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'രാവിലെ ഒരു ഗുളിക മാത്രം കഴിക്കുക'
    },
    'ta-IN': {
      title: 'அம்லோடிபின் 5mg (பிபி மாத்திரை)',
      summarySpoken:
        'இது ரத்த அழுத்தத்திற்கான அம்லாங்-5 மாத்திரை. தினமும் காலை உணவுக்குப் பிறகு 1 மாத்திரை சாப்பிட வேண்டும், நவம்பர் 2027 வரை காலாவதி ஆகாது.',
      keyPoints: [
        'மருந்து: Amlong-5 (Amlodipine 5mg) — ரத்த அழுத்த மாத்திரை',
        'அளவு: தினமும் காலை சிற்றுண்டிக்குப் பின் 1 மாத்திரை',
        'காலாவதி தேதி (Exp): 11/2027 (பாதுகாப்பானது)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'காலை உணவுக்குப் பின் 1 மாத்திரை மட்டும்'
    },
    'te-IN': {
      title: 'అమ్లోడిపిన్ 5mg (బీపీ మాత్ర)',
      summarySpoken:
        'ఇది బీపీ కోసం వాడే ఆమ్లాంగ్-5 మాత్ర. రోజూ ఉదయం అల్పాహారం తర్వాత 1 మాత్ర వేసుకోవాలి, నవంబర్ 2027 వరకు గడువు ఉంది.',
      keyPoints: [
        'మందు పేరు: Amlong-5 (Amlodipine 5mg) — బీపీ కోసం',
        'మోతాదు: రోజూ ఉదయం టిఫిన్ తర్వాత 1 మాత్ర',
        'గడువు తేదీ (Exp): 11/2027 (సురక్షితం)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'ఉదయం అల్పాహారం తర్వాత 1 మాత్ర మాత్రమే'
    },
    'bn-IN': {
      title: 'অ্যামলোডিপিন ৫ মিগ্রা (বিপি ওষুধ)',
      summarySpoken:
        'এটি রক্তচাপের ওষুধ অ্যামলং-৫। প্রতিদিন সকালে জলখাবারের পর ১টি ট্যাবলেট খেতে হবে, এবং এটি ২০২৭ সালের নভেম্বর পর্যন্ত ভালো আছে।',
      keyPoints: [
        'ওষুধের নাম: Amlong-5 (Amlodipine 5mg) — রক্তচাপের জন্য',
        'নিয়ম: প্রতিদিন সকালে খাবারের পর ১টি করে',
        'মেয়াদ উত্তীর্ণ (Exp): 11/2027 (নিরাপদ)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'সকালে খাবারের পর কেবল ১টি ট্যাবলেট খান'
    },
    'mr-IN': {
      title: 'अ‍ॅम्लोडिपिन ५ मिग्रॅ (बीपीची गोळी)',
      summarySpoken:
        'ही रक्तदाबाची अ‍ॅम्लॉंग-५ गोळी आहे. रोज सकाळी नाश्त्यानंतर एक गोळी घ्यायची आहे आणि ती नोव्हेंबर २०२७ पर्यंत चांगली आहे.',
      keyPoints: [
        'औषध: Amlong-5 (Amlodipine 5mg) — बीपीसाठी',
        'मात्रा: रोज सकाळी नाश्त्यानंतर १ गोळी',
        'अंतिम तारीख (Exp): 11/2027 (सुरक्षित)'
      ],
      medicineKey: 'bp_tablet',
      canSaveAsMedicine: true,
      warning: 'सकाळी नाश्त्यानंतर फक्त १ गोळी घ्या'
    }
  },
  prescription: {
    'hi-IN': {
      title: 'डॉ. आर. मोहंती का पर्चा',
      summarySpoken:
        'डॉक्टर मोहंती ने दो दवाइयां लिखी हैं: शुगर के लिए मेटफॉर्मिन सुबह-रात खाने के बाद, और बीपी के लिए एमलोडिपिन सिर्फ सुबह। 30 दिन बाद फिर दिखाना है।',
      keyPoints: [
        'Metformin 500mg: सुबह और रात खाने के बाद (1-0-1)',
        'Amlodipine 5mg: केवल सुबह (1-0-0) बीपी के लिए',
        'अगली जांच: 30 दिन बाद डॉक्टर से मिलें'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'दोनों गोलियां भोजन के बाद समय पर लें'
    },
    'or-IN': {
      title: 'ଡାକ୍ତର ଆର. ମହାନ୍ତିଙ୍କ ପ୍ରେସକ୍ରିପସନ୍',
      summarySpoken:
        'ଡାକ୍ତର ମହାନ୍ତି ଦୁଇଟି ଔଷଧ ଲେଖିଛନ୍ତି: ସୁଗାର ପାଇଁ ମେଟଫରମିନ୍ ସକାଳ ଓ ରାତି ଖାଇବା ପରେ, ଏବଂ ବିପି ପାଇଁ ଆମଲୋଡିପିନ୍ କେବଳ ସକାଳେ। ୩୦ ଦିନ ପରେ ପୁଣି ଦେଖାଇବାକୁ ହେବ।',
      keyPoints: [
        'Metformin 500mg: ସକାଳ ଓ ରାତି ଖାଇବା ପରେ (1-0-1)',
        'Amlodipine 5mg: କେବଳ ସକାଳେ (1-0-0) ବିପି ପାଇଁ',
        'ପରବର୍ତ୍ତୀ ଦେଖା: ୩୦ ଦିନ ପରେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'ଖାଇବା ପରେ ସଠିକ୍ ସମୟରେ ଔଷଧ ଖାଆନ୍ତୁ'
    },
    'ml-IN': {
      title: 'ഡോ. ആർ. മൊഹന്തിയുടെ കുറിപ്പടി',
      summarySpoken:
        'ഡോക്ടർ രണ്ട് മരുന്നുകൾ കുറിച്ചിട്ടുണ്ട്: പ്രമേഹത്തിന് മെറ്റ്‌ഫോർമിൻ രാവിലെയും രാത്രിയും ഭക്ഷണശേഷം, ബി.പിക്കുള്ള അംലോഡിപിൻ രാവിലെ മാത്രം. 30 ദിവസം കഴിഞ്ഞ് വീണ്ടും കാണണം.',
      keyPoints: [
        'Metformin 500mg: രാവിലെയും രാത്രിയും ഭക്ഷണശേഷം (1-0-1)',
        'Amlodipine 5mg: രാവിലെ മാത്രം (1-0-0)',
        'തുടർ പരിശോധന: 30 ദിവസത്തിന് ശേഷം ഡോക്ടറെ കാണുക'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'മരുന്നുകൾ ഭക്ഷണത്തിന് ശേഷം മാത്രം കഴിക്കുക'
    },
    'ta-IN': {
      title: 'டாக்டர் ஆர். மொஹந்தியின் மருந்து சீட்டு',
      summarySpoken:
        'டாக்டர் இரண்டு மாத்திரைகள் எழுதியுள்ளார்: சர்க்கரைக்கு மெட்ஃபார்மின் காலை இரவு உணவுக்குப் பின், பிபிக்கு அம்லோடிபின் காலை மட்டும். 30 நாட்களில் மீண்டும் பார்க்க வேண்டும்.',
      keyPoints: [
        'Metformin 500mg: காலை மற்றும் இரவு உணவுக்குப் பின் (1-0-1)',
        'Amlodipine 5mg: காலை மட்டும் (1-0-0)',
        'மறு பரிசோதனை: 30 நாட்கள் கழித்து'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'உணவுக்குப் பிறகு மாத்திரைகளை எடுக்கவும்'
    },
    'te-IN': {
      title: 'డా. ఆర్. మొహంతి ప్రిస్క్రిప్షన్',
      summarySpoken:
        'డాక్టర్ గారు రెండు మందులు రాశారు: షుగర్ కోసం మెట్‌ఫార్మిన్ ఉదయం రాత్రి భోజనం తర్వాత, బీపీ కోసం ఆమ్లోడిపిన్ ఉదయం మాత్రమే. 30 రోజుల తర్వాత మళ్ళీ కలవాలి.',
      keyPoints: [
        'Metformin 500mg: ఉదయం, రాత్రి భోజనం తర్వాత (1-0-1)',
        'Amlodipine 5mg: ఉదయం మాత్రమే (1-0-0)',
        'తదుపరి సందర్శన: 30 రోజుల తర్వాత'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'భోజనం తర్వాత సమయానికి మాత్రలు వేసుకోండి'
    },
    'bn-IN': {
      title: 'ডাঃ আর. মহান্তির প্রেসক্রিপশন',
      summarySpoken:
        'ডাক্তার দুটি ওষুধ লিখেছেন: সুগারের জন্য মেটফরমিন সকালে ও রাতে খাওয়ার পর, আর বিপির জন্য অ্যামলোডিপিন শুধু সকালে। ৩০ দিন পর আবার দেখাতে হবে।',
      keyPoints: [
        'Metformin 500mg: সকালে ও রাতে খাওয়ার পর (1-0-1)',
        'Amlodipine 5mg: কেবল সকালে (1-0-0)',
        'পরবর্তী চেকআপ: ৩০ দিন পর'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'খাওয়ার পর নিয়মিত ওষুধ খান'
    },
    'mr-IN': {
      title: 'डॉ. आर. मोहंती यांचे प्रिस्क्रिप्शन',
      summarySpoken:
        'डॉक्टरांनी दोन गोळ्या दिल्या आहेत: शुगरसाठी मेटफॉर्मिन सकाळी व रात्री जेवणानंतर, आणि बीपीसाठी अ‍ॅम्लोडिपिन फक्त सकाळी. ३० दिवसांनी पुन्हा तपासायचे आहे.',
      keyPoints: [
        'Metformin 500mg: सकाळी आणि रात्री जेवणानंतर (1-0-1)',
        'Amlodipine 5mg: फक्त सकाळी (1-0-0)',
        'पुढील तपासणी: ३० दिवसांनंतर'
      ],
      medicineKey: 'sugar_tablet',
      canSaveAsMedicine: true,
      warning: 'वेळेवर जेवणानंतर गोळ्या घ्या'
    }
  },
  electricity_bill: {
    'hi-IN': {
      title: 'बिजली का बिल (TPCODL / BESCOM)',
      summarySpoken:
        'इस महीने बिजली का बिल 1,420 रुपये आया है और जमा करने की आखिरी तारीख 5 दिसंबर 2026 है। यह बिल्कुल सामान्य बिल है, कोई जुर्माना नहीं लगा है।',
      keyPoints: [
        'कुल राशि: ₹1,420 (सामान्य मासिक खर्च, कोई पेनल्टी नहीं)',
        'अंतिम तिथि: 5 दिसंबर 2026',
        'उपभोक्ता संख्या: 40291833'
      ],
      canSaveAsMedicine: false
    },
    'or-IN': {
      title: 'ବିଜୁଳି ବିଲ୍ (TPCODL / BESCOM)',
      summarySpoken:
        'ଏହି ମାସର ବିଜୁଳି ବିଲ୍ ୧,୪୨୦ ଟଙ୍କା ଆସିଛି ଏବଂ ଦେବାର ଶେଷ ତାରିଖ ୫ ଡିସେମ୍ବର ୨୦୨୬ ଅଟେ। ଏହା ସାଧାରଣ ବିଲ୍ ଅଟେ, କୌଣସି ଜରିମାନା ଲାଗିନାହିଁ।',
      keyPoints: [
        'ମୋଟ ବିଲ୍: ₹1,420 (ସାଧାରଣ ମାସିକ ବ୍ୟବହାର, ଜରିମାନା ନାହିଁ)',
        'ଶେଷ ତାରିଖ: 5 ଡିସେମ୍ବର 2026',
        'ଉପଭୋକ୍ତା ନମ୍ବର: 40291833'
      ],
      canSaveAsMedicine: false
    },
    'ml-IN': {
      title: 'വൈദ്യുതി ബിൽ (TPCODL / BESCOM)',
      summarySpoken:
        'ഈ മാസത്തെ കറന്റ് ബിൽ 1,420 രൂപയാണ്, അടയ്ക്കേണ്ട അവസാന തീയതി 2026 ഡിസംബർ 5 ആണ്. സാധാരണ ഉപയോഗം മാത്രമാണ്, പിഴയൊന്നുമില്ല.',
      keyPoints: [
        'അടയ്ക്കാനുള്ള തുക: ₹1,420 (സാധാരണ ബിൽ, പിഴയില്ല)',
        'അവസാന തീയതി: 5 ഡിസംബർ 2026',
        'കൺസ്യൂമർ നമ്പർ: 40291833'
      ],
      canSaveAsMedicine: false
    },
    'ta-IN': {
      title: 'மின்சார பில் (TPCODL / BESCOM)',
      summarySpoken:
        'இந்த மாத மின்சார கட்டணம் 1,420 ரூபாய், கடைசி தேதி டிசம்பர் 5, 2026. இது வழக்கமான கட்டணம் தான், எந்த அபராதமும் இல்லை.',
      keyPoints: [
        'மொத்த தொகை: ₹1,420 (வழக்கமான பயன்பாடு, அபராதம் இல்லை)',
        'கடைசி தேதி: 5 டிசம்பர் 2026',
        'நுகர்வோர் எண்: 40291833'
      ],
      canSaveAsMedicine: false
    },
    'te-IN': {
      title: 'కరెంటు బిల్లు (TPCODL / BESCOM)',
      summarySpoken:
        'ఈ నెల కరెంటు బిల్లు 1,420 రూపాయలు వచ్చింది, చివరి తేదీ డిసెంబర్ 5, 2026. ఇది సాధారణ బిల్లు మాత్రమే, అదనపు జరిమానా లేదు.',
      keyPoints: [
        'చెల్లించాల్సిన మొత్తం: ₹1,420 (సాధారణ వాడకం, జరిమానా లేదు)',
        'చివరి తేదీ: 5 డిసెంబర్ 2026',
        'వినియోగదారు సంఖ్య: 40291833'
      ],
      canSaveAsMedicine: false
    },
    'bn-IN': {
      title: 'বিদ্যুতের বিল (TPCODL / BESCOM)',
      summarySpoken:
        'এই মাসের বিদ্যুতের বিল ১,৪২০ টাকা এসেছে এবং জমা দেওয়ার শেষ তারিখ ৫ ডিসেম্বর ২০২৬। এটি স্বাভাবিক বিল, কোনো জরিমানা নেই।',
      keyPoints: [
        'মোট বিল: ₹1,420 (স্বাভাবিক মাসিক খরচ, জরিমানা নেই)',
        'শেষ তারিখ: ৫ ডিসেম্বর ২০২৬',
        'গ্রাহক নম্বর: 40291833'
      ],
      canSaveAsMedicine: false
    },
    'mr-IN': {
      title: 'वीज बिल (TPCODL / BESCOM)',
      summarySpoken:
        'या महिन्याचे वीज बिल १,४२० रुपये आले आहे आणि भरण्याची शेवटची तारीख ५ डिसेंबर २०२६ आहे. हे नेहमीचे सामान्य बिल आहे, कोणताही दंड नाही.',
      keyPoints: [
        'एकूण बिल: ₹1,420 (सामान्य वापर, दंड नाही)',
        'अंतिम तारीख: ५ डिसेंबर २०२६',
        'ग्राहक क्रमांक: 40291833'
      ],
      canSaveAsMedicine: false
    }
  }
};
