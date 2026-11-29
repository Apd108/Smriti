import { LanguageCode } from '../types';

export interface LanguageConfig {
  code: LanguageCode;
  nativeName: string;
  shortLabel: string;
  englishName: string;
  greeting: string;
  tapToSpeak: string;
  listening: string;
  listeningSpeakNow: string;
  speakingLabel: string;
  readyLabel: string;
  oneMoment: string;
  yesLabel: string;
  noLabel: string;
  stopLabel: string;
  interruptLabel: string;
  savedReply: string;
  cancelledReply: string;
  notFoundMemory: string;
  youToldMe: string;
  confirmSaveTemplate: (item: string, place: string) => string;
  confirmCallTemplate: (name: string) => string;
  callingTemplate: (name: string) => string;
  callActiveLabel: string;
  endCallLabel: string;
  callEndedReply: string;
  readAgainQuestion: string;
  messageFromLabel: string;
  messageIntroTemplate: (sender: string, text: string) => string;
  playingBhajanTemplate: (title: string, artist: string) => string;
  musicStoppedReply: string;
  stopMusicLabel: string;
  checkingMessageText: string;
  scamWarning: string;
  suspiciousWarning: string;
  safeMessage: string;
  didNotUnderstand: string;
  couldNotHear: string;
  pleaseTapOne: string;
  trySayingLabel: string;
  quickKeysPrompt: string;
  quickMusicPrompt: string;
  quickScamPrompt: string;
  whichItemQuestion: string;
  demoLoadedSpeech: string;
  defaultKeysItem: string;
  defaultDrawerPlace: string;
  selectedMessagePrompt: string;
  offlineOdiaNotice: string;
  switchedLanguage: (languageName: string) => string;
  // Feature 1: Double-Dose Medicine Guardian + Two-Way Priya Bridge
  doubleDoseTitle: string;
  doubleDoseWarningTemplate: (medName: string, timeAgo: string) => string;
  doubleDoseRejectLabel: string;
  doubleDoseForceLabel: string;
  playEarlierVoiceLabel: string;
  confirmMedTemplate: (medName: string) => string;
  medLoggedTemplate: (medName: string, timeStr: string) => string;
  alreadyTakenTitle: string;
  alreadyTookDoNotRepeatTemplate: (medName: string, timeAgo: string) => string;
  notTakenYetTitle: string;
  notTakenReminderTemplate: (medName: string) => string;
  iJustTookItLabel: string;
  priyaMessageHeader: string;
  yesTookItLabel: string;
  remindLaterLabel: string;
  snoozeReply: string;
  // Feature 2: Document Explainer
  showDocTitle: string;
  takePhotoLabel: string;
  logThisMedLabel: string;
  readAgainBtnLabel: string;
  doneBtnLabel: string;
  readingDocWait: string;
  // Feature 3: Calm Voice SOS
  sosTitle: string;
  sosReassurance: string;
  callPriyaNowLabel: string;
  call108Label: string;
  cancelSosLabel: string;
  sosCancelledReply: string;
  // Feature 4: Accessibility & Daily Recap
  slowerConfirmed: string;
  fasterConfirmed: string;
  biggerConfirmed: string;
  normalTextConfirmed: string;
  dailyRecapTitle: string;
  dailyRecapEmpty: string;
  dailyRecapTemplate: (memSummary: string, medSummary: string) => string;
  // Feature 5: Hydration Reminder ("Drink Water")
  waterReminderBadge: string;
  waterReminderTitle: string;
  waterReminderPrompt: string;
  waterDrankBtnLabel: string;
  waterSnoozeBtnLabel: string;
  waterLoggedTemplate: (count: number, target: number) => string;
  waterSnoozedReply: string;
  waterProgressLabel: (count: number, target: number) => string;
  waterCheckTemplate: (count: number, target: number, lastTimeDesc?: string | null) => string;
  waterDailyRecapLine: (count: number, target: number) => string;
  // Additional 100% native UI localization
  scamDetectedTitle: string;
  suspiciousTitle: string;
  safeTitle: string;
  whyLabel: string;
  senderLabel: string;
  alertSentPriyaNote: string;
  doneBackLabel: string;
  playMyVoiceAgainLabel: string;
  playingVoiceLabel: string;
  readSavedNoteAgainLabel: string;
  playingNoteLabel: string;
  demoSampleNotice: string;
  recordedPrefix: string;
  savedNotePrefix: string;
  sosCalmBadge: string;
  hintExamples: string[];
}

export const LANGUAGES: Record<LanguageCode, LanguageConfig> = {
  'hi-IN': {
    code: 'hi-IN',
    nativeName: 'हिन्दी',
    shortLabel: 'हिन्दी',
    englishName: 'Hindi',
    greeting: 'नमस्ते! मैं स्मृति हूँ। आप बोलकर कुछ भी याद रख सकते हैं या पूछ सकते हैं।',
    tapToSpeak: 'बोलने के लिए दबाएं',
    listening: 'सुन रहे हैं...',
    listeningSpeakNow: 'सुन रहे हैं... अब बोलिए',
    speakingLabel: 'बोल रही हूँ',
    readyLabel: 'स्मृति तैयार है',
    oneMoment: 'एक क्षण रुकिए...',
    yesLabel: 'हाँ',
    noLabel: 'नहीं',
    stopLabel: 'रोकें',
    interruptLabel: 'रोककर बोलें',
    savedReply: 'याद रख लिया है।',
    cancelledReply: 'ठीक है, रद्द कर दिया। जब चाहें फिर से बताइए।',
    notFoundMemory: 'यह मेरे पास लिखा हुआ नहीं है। क्या आप अभी बताना चाहते हैं?',
    youToldMe: 'आपने पहले बताया था।',
    confirmSaveTemplate: (item, place) => `मैं याद रखूँगी: ${item}, ${place}। सही है?`,
    confirmCallTemplate: (name) => `${name} को वीडियो कॉल लगाऊँ?`,
    callingTemplate: (name) => `${name} को कॉल लगा रहे हैं।`,
    callActiveLabel: 'कॉल चल रहा है...',
    endCallLabel: 'कॉल समाप्त करें',
    callEndedReply: 'कॉल समाप्त हो गया।',
    readAgainQuestion: 'क्या दोबारा सुनना चाहते हैं?',
    messageFromLabel: 'मैसेज भेजने वाले:',
    messageIntroTemplate: (sender, text) => `${sender} ने भेजा है: ${text}। क्या दोबारा सुनना चाहते हैं?`,
    playingBhajanTemplate: (title, artist) => `${artist} का भजन ${title} बजा रही हूँ।`,
    musicStoppedReply: 'गाना बंद कर दिया।',
    stopMusicLabel: 'बंद करें',
    checkingMessageText: 'मैसेज चेक कर रहे हैं...',
    scamWarning: 'सावधान! यह एक फ्रॉड मैसेज है। किसी को ओटीपी मत बताइए। प्रिया को अलर्ट भेज दिया गया है।',
    suspiciousWarning: 'मुझे संदेह है। कुछ भी शेयर मत कीजिए। पहले प्रिया से पूछ लीजिए।',
    safeMessage: 'यह मैसेज सुरक्षित लग रहा है।',
    didNotUnderstand: 'मैं समझ नहीं पाई। आप कह सकते हैं: चाबी कहाँ है, दवाई खा ली, या मैसेज चेक करो।',
    couldNotHear: 'आपकी आवाज़ नहीं आई। कृपया धीरे से फिर बोलिए।',
    pleaseTapOne: 'कृपया नीचे दिए गए एक बटन को दबाएं।',
    trySayingLabel: 'आप कह सकते हैं:',
    quickKeysPrompt: 'मेरी चाबी कहाँ है?',
    quickMusicPrompt: 'भजन सुनाओ',
    quickScamPrompt: 'यह मैसेज चेक करो',
    whichItemQuestion: 'आप किस चीज़ के बारे में पूछ रहे हैं?',
    demoLoadedSpeech: 'डेमो डेटा और सुबह की दवाई लोड हो गई है।',
    defaultKeysItem: 'चाबी',
    defaultDrawerPlace: 'ऊपर वाली दराज़ में',
    selectedMessagePrompt: 'मैसेज चुन लिया है। अब आप पूछ सकते हैं: यह मैसेज चेक करो।',
    offlineOdiaNotice: 'ऑफ़लाइन मोड — उड़िया के लिए API कुंजी जोड़ें।',
    switchedLanguage: (lang) => `ठीक है, अब मैं ${lang} में बात करूँगी।`,
    doubleDoseTitle: 'रुको! पहले ही ले चुकी हैं',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `कृपया रुकिए! आप ${med} ${timeAgo} पहले ही ले चुकी हैं। दोहरी खुराक मत लीजिए। अपनी आवाज़ सुनिए।`,
    doubleDoseRejectLabel: 'ठीक है, नहीं लूँगी',
    doubleDoseForceLabel: 'फिर भी लिखें (डॉक्टर की सलाह)',
    playEarlierVoiceLabel: 'मेरी पुरानी आवाज़ सुनें',
    confirmMedTemplate: (med) => `मैं लिख लूँ कि आपने अभी ${med} ले ली है। सही है?`,
    medLoggedTemplate: (med, timeStr) => `नोट कर लिया! ${timeStr} पर ${med} लिख ली और प्रिया को बता दिया।`,
    alreadyTakenTitle: 'आज पहले से ली जा चुकी है',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `आपने ${med} आज ${timeAgo} पहले ही ले ली है। कृपया अभी दूसरी खुराक न लें।`,
    notTakenYetTitle: 'आज अभी तक नहीं ली है',
    notTakenReminderTemplate: (med) => `आज अभी तक ${med} नोट नहीं हुई है।`,
    iJustTookItLabel: 'मैंने अभी ले ली',
    priyaMessageHeader: 'प्रिया का संदेश',
    yesTookItLabel: 'हाँ, ले ली',
    remindLaterLabel: 'बाद में याद दिलाओ',
    snoozeReply: 'ठीक है, थोड़ी देर बाद फिर याद दिलाऊँगी।',
    showDocTitle: 'स्मृति को कागज़ दिखाएँ',
    takePhotoLabel: 'फोटो लें / अपलोड करें',
    logThisMedLabel: 'इस दवाई को अभी नोट करें',
    readAgainBtnLabel: 'फिर से सुनें',
    doneBtnLabel: 'हो गया',
    readingDocWait: 'कागज़ पढ़ रही हूँ...',
    sosTitle: 'मदद भेजी जा रही है',
    sosReassurance: 'शांत रहें और आराम से बैठ जाएँ। मैंने अभी प्रिया को खबर भेज दी है। नीचे दबाकर प्रिया या एम्बुलेंस को कॉल करें।',
    callPriyaNowLabel: 'प्रिया को अभी कॉल करें',
    call108Label: '108 एम्बुलेंस को कॉल करें',
    cancelSosLabel: 'मैं अब ठीक हूँ (SOS बंद करें)',
    sosCancelledReply: 'अच्छा लगा सुनकर कि आप ठीक हैं। मैंने प्रिया को बता दिया है।',
    slowerConfirmed: 'ठीक है, अब से मैं और धीरे और साफ बोलूँगी।',
    fasterConfirmed: 'ठीक है, अब मैं सामान्य गति से बोल रही हूँ।',
    biggerConfirmed: 'हो गया! मैंने अक्षर बहुत बड़े और साफ कर दिए हैं।',
    normalTextConfirmed: 'ठीक है, अक्षर सामान्य आकार के कर दिए हैं।',
    dailyRecapTitle: 'आज का हिसाब',
    dailyRecapEmpty: 'आज अभी तक कोई बात या दवाई नोट नहीं हुई है।',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `आज आपने ${memSummary} बताया है। दवाइयों में: ${medSummary}।`,
    waterReminderBadge: '💧 पानी की याद',
    waterReminderTitle: 'पानी पीने का समय',
    waterReminderPrompt: 'माँ, कृपया अभी एक गिलास पानी पी लीजिए। काफी देर हो गई है।',
    waterDrankBtnLabel: 'मैंने पानी पी लिया',
    waterSnoozeBtnLabel: '15 मिनट बाद याद दिलाएँ',
    waterLoggedTemplate: (count, target) =>
      `बहुत अच्छा! आज आपका ${count} गिलास पानी हो गया (लक्ष्य ${target})।`,
    waterSnoozedReply: 'ठीक है, मैं 15 मिनट बाद फिर प्यार से याद दिलाऊँगी।',
    waterProgressLabel: (count, target) => `आज: ${count} / ${target} गिलास`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `आज अभी तक पानी नोट नहीं हुआ है (लक्ष्य ${target} गिलास)। कृपया थोड़ा पानी पी लें।`
        : `आज आपने अब तक ${count} गिलास पानी पिया है (लक्ष्य ${target})${lastTimeDesc ? `, आखिरी गिलास ${lastTimeDesc}` : ''}।`,
    waterDailyRecapLine: (count, target) => `आज पानी: ${count} / ${target} गिलास`,
    scamDetectedTitle: 'धोखाधड़ी पकड़ी गई',
    suspiciousTitle: 'संदिग्ध संदेश',
    safeTitle: 'सुरक्षित संदेश',
    whyLabel: 'कारण:',
    senderLabel: 'भेजने वाले:',
    alertSentPriyaNote: 'प्रिया को अलर्ट भेजा गया',
    doneBackLabel: 'ठीक है / वापस',
    playMyVoiceAgainLabel: 'मेरी आवाज़ फिर से सुनें',
    playingVoiceLabel: 'आपकी आवाज़ चल रही है...',
    readSavedNoteAgainLabel: 'लिखा हुआ फिर से सुनें',
    playingNoteLabel: 'पढ़कर सुना रही हूँ...',
    demoSampleNotice: 'डेमो उदाहरण — अपनी आवाज़ सुनने के लिए बोलकर सेव करें',
    recordedPrefix: 'रिकॉर्ड समय:',
    savedNotePrefix: 'सेव समय:',
    sosCalmBadge: 'शांत रहें',
    hintExamples: [
      'मेरी चाबी कहाँ है?',
      'मैंने बीपी की गोली खा ली',
      'यह मैसेज चेक करो'
    ]
  },
  'ta-IN': {
    code: 'ta-IN',
    nativeName: 'தமிழ்',
    shortLabel: 'தமிழ்',
    englishName: 'Tamil',
    greeting: 'வணக்கம்! நான் ஸ்மிருதி. எதையும் நினைவில் வைக்க அல்லது கேட்க நீங்கள் பேசலாம்.',
    tapToSpeak: 'பேச தட்டவும்',
    listening: 'கேட்கிறேன்...',
    listeningSpeakNow: 'கேட்கிறேன்... இப்போது பேசுங்கள்',
    speakingLabel: 'பேசுகிறேன்',
    readyLabel: 'ஸ்மிருதி தயார்',
    oneMoment: 'ஒரு நிமிடம்...',
    yesLabel: 'ஆம்',
    noLabel: 'இல்லை',
    stopLabel: 'நிறுத்து',
    interruptLabel: 'இடைமறித்து பேசு',
    savedReply: 'நினைவில் வைத்துக்கொண்டேன்.',
    cancelledReply: 'சரி, ரத்து செய்யப்பட்டது. தயாரானதும் மீண்டும் சொல்லுங்கள்.',
    notFoundMemory: 'இது என்னிடம் பதிவு செய்யப்படவில்லை. இப்போது சொல்ல விரும்புகிறீர்களா?',
    youToldMe: 'நீங்கள் முன்பே சொன்னீர்கள்.',
    confirmSaveTemplate: (item, place) => `நான் நினைவில் வைப்பேன்: ${item}, ${place}. சரியா?`,
    confirmCallTemplate: (name) => `${name}-வுக்கு வீடியோ கால் செய்யவா?`,
    callingTemplate: (name) => `${name}-வுக்கு கால் செய்கிறேன்.`,
    callActiveLabel: 'அழைப்பு இணைக்கப்பட்டது...',
    endCallLabel: 'அழைப்பை முடி',
    callEndedReply: 'அழைப்பு முடிந்தது.',
    readAgainQuestion: 'மீண்டும் படிக்கவா?',
    messageFromLabel: 'செய்தி அனுப்பியவர்:',
    messageIntroTemplate: (sender, text) => `${sender} அனுப்பியது: ${text}. மீண்டும் கேட்க வேண்டுமா?`,
    playingBhajanTemplate: (title, artist) => `${artist} பாடிய ${title} பாடலை ஒலிக்கிறேன்.`,
    musicStoppedReply: 'பாடல் நிறுத்தப்பட்டது.',
    stopMusicLabel: 'நிறுத்து',
    checkingMessageText: 'செய்தியை சரிபார்க்கிறேன்...',
    scamWarning: 'எச்சரிக்கை! இது ஒரு மோசடி செய்தி. ஓடிபி பகிராதீர்கள். பிரியாவுக்கு எச்சரிக்கை அனுப்பப்பட்டுள்ளது.',
    suspiciousWarning: 'எனக்கு சந்தேகமாக உள்ளது. எதையும் பகிராதீர்கள். பிரியாவிடம் கேளுங்கள்.',
    safeMessage: 'இந்த செய்தி பாதுகாப்பாக தெரிகிறது.',
    didNotUnderstand: 'புரியவில்லை. சாவி எங்கே, மாத்திரை சாப்பிட்டேன், அல்லது மெசேஜ் சரிபார் என்று கூறலாம்.',
    couldNotHear: 'உங்கள் குரல் கேட்கவில்லை. தயவுசெய்து மெதுவாக மீண்டும் சொல்லுங்கள்.',
    pleaseTapOne: 'தயவுசெய்து கீழே உள்ள ஒரு பட்டனை அழுத்தவும்.',
    trySayingLabel: 'இப்படி சொல்லலாம்:',
    quickKeysPrompt: 'என் சாவி எங்கே?',
    quickMusicPrompt: 'பக்தி பாடல் போடு',
    quickScamPrompt: 'இந்த மெசேஜை சரிபார்',
    whichItemQuestion: 'எந்த பொருளைப் பற்றி கேட்கிறீர்கள்?',
    demoLoadedSpeech: 'மாதிரி தகவல்கள் மற்றும் காலை மாத்திரை பதிவு சேர்க்கப்பட்டன.',
    defaultKeysItem: 'சாவி',
    defaultDrawerPlace: 'மேல் டிராயரில்',
    selectedMessagePrompt: 'செய்தி தேர்ந்தெடுக்கப்பட்டது. இப்போது இதை சரிபார்க்கச் சொல்லலாம்.',
    offlineOdiaNotice: 'ஆஃப்லைன் முறை — ஒடியாவுக்கு API விசையைச் சேர்க்கவும்.',
    switchedLanguage: (lang) => `சரி, இனி நான் ${lang} மொழியில் பேசுவேன்.`,
    doubleDoseTitle: 'நில்லுங்கள்! ஏற்கனவே எடுத்துவிட்டீர்கள்',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `தயவுசெய்து நில்லுங்கள்! நீங்கள் ${med} ${timeAgo} முன்பே சாப்பிட்டுவிட்டீர்கள். இரட்டை மாத்திரை எடுக்க வேண்டாம்.`,
    doubleDoseRejectLabel: 'சரி, நான் எடுக்க மாட்டேன்',
    doubleDoseForceLabel: 'மீண்டும் பதிவு செய் (மருத்துவர் ஆலோசனை)',
    playEarlierVoiceLabel: 'என் பழைய குரலைக் கேள்',
    confirmMedTemplate: (med) => `நீங்கள் இப்போது ${med} சாப்பிட்டதாக குறித்து வைக்கவா? சரியா?`,
    medLoggedTemplate: (med, timeStr) => `குறித்து வைத்தேன்! ${timeStr}-க்கு ${med} பதிவு செய்து பிரியாவுக்கு அனுப்பினேன்.`,
    alreadyTakenTitle: 'இன்று ஏற்கனவே சாப்பிட்டீர்கள்',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `நீங்கள் ${med} மருந்தை இன்று ${timeAgo} முன்பு ஏற்கனவே சாப்பிட்டுவிட்டீர்கள். தயவுசெய்து இப்போது மீண்டும் சாப்பிட வேண்டாம்.`,
    notTakenYetTitle: 'இன்று இன்னும் சாப்பிடவில்லை',
    notTakenReminderTemplate: (med) => `இன்று இன்னும் ${med} பதிவு செய்யப்படவில்லை.`,
    iJustTookItLabel: 'நான் இப்போது சாப்பிட்டேன்',
    priyaMessageHeader: 'பிரியாவின் செய்தி',
    yesTookItLabel: 'ஆம், சாப்பிட்டேன்',
    remindLaterLabel: 'பிறகு நினைவூட்டு',
    snoozeReply: 'சரி, சிறிது நேரம் கழித்து மீண்டும் நினைவூட்டுகிறேன்.',
    showDocTitle: 'ஸ்மிருதியிடம் காகிதத்தைக் காட்டு',
    takePhotoLabel: 'புகைப்படம் எடு / பதிவேற்று',
    logThisMedLabel: 'இந்த மருந்தை இப்போது பதிவு செய்',
    readAgainBtnLabel: 'மீண்டும் கேள்',
    doneBtnLabel: 'முடிந்தது',
    readingDocWait: 'ஆவணத்தைப் படிக்கிறேன்...',
    sosTitle: 'உதவி அனுப்பப்படுகிறது',
    sosReassurance: 'அமைதியாக அமர்ந்திருங்கள். பிரியாவுக்கு உடனே தகவல் அனுப்பிவிட்டேன். பிரியா அல்லது ஆம்புலன்ஸை அழைக்க கீழே தட்டவும்.',
    callPriyaNowLabel: 'பிரியாவை இப்போது அழை',
    call108Label: '108 ஆம்புலன்ஸை அழை',
    cancelSosLabel: 'நான் நலமாக இருக்கிறேன் (SOS நிறுத்து)',
    sosCancelledReply: 'நீங்கள் நலமாக இருப்பது கேட்டு மகிழ்ச்சி. பிரியாவுக்கு தகவல் தெரிவித்துவிட்டேன்.',
    slowerConfirmed: 'சரி, இனி நான் இன்னும் மெதுவாகவும் தெளிவாகவும் பேசுவேன்.',
    fasterConfirmed: 'சரி, இப்போது சாதாரண வேகத்தில் பேசுகிறேன்.',
    biggerConfirmed: 'செய்துவிட்டேன்! எழுத்துக்களை மிகப் பெரிதாக மாற்றியுள்ளேன்.',
    normalTextConfirmed: 'சரி, எழுத்து அளவை சாதாரணமாக்கிவிட்டேன்.',
    dailyRecapTitle: 'இன்றைய சுருக்கம்',
    dailyRecapEmpty: 'இன்று இன்னும் எந்தத் தகவலும் அல்லது மருந்தும் பதிவு செய்யப்படவில்லை.',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `இன்று நீங்கள் ${memSummary} கூறியுள்ளீர்கள். மருந்துகள்: ${medSummary}.`,
    waterReminderBadge: '💧 தண்ணீர் நேரம்',
    waterReminderTitle: 'தண்ணீர் குடியுங்கள்',
    waterReminderPrompt:
      'அம்மா, தயவுசெய்து இப்போது ஒரு டம்ளர் தண்ணீர் குடியுங்கள். குடித்து சிறிது நேரம் ஆகிவிட்டது.',
    waterDrankBtnLabel: 'நான் தண்ணீர் குடித்தேன்',
    waterSnoozeBtnLabel: '15 நிமிடம் கழித்து நினைவூட்டு',
    waterLoggedTemplate: (count, target) =>
      `மிக நல்லது! இன்று ${count} டம்ளர் தண்ணீர் குடித்துவிட்டீர்கள் (இலக்கு ${target}).`,
    waterSnoozedReply: 'சரி, 15 நிமிடம் கழித்து மீண்டும் அன்பாக நினைவூட்டுகிறேன்.',
    waterProgressLabel: (count, target) => `இன்று: ${count} / ${target} டம்ளர்`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `இன்று இன்னும் தண்ணீர் பதிவு செய்யப்படவில்லை (இலக்கு ${target}). தயவுசெய்து தண்ணீர் குடியுங்கள்.`
        : `இன்று இதுவரை ${count} டம்ளர் தண்ணீர் குடித்துள்ளீர்கள் (இலக்கு ${target})${lastTimeDesc ? `, கடைசியாக ${lastTimeDesc}` : ''}.`,
    waterDailyRecapLine: (count, target) => `இன்று தண்ணீர்: ${count} / ${target} டம்ளர்`,
    scamDetectedTitle: 'மோசடி கண்டறியப்பட்டது',
    suspiciousTitle: 'சந்தேகத்திற்கிடமான செய்தி',
    safeTitle: 'பாதுகாப்பானது',
    whyLabel: 'காரணம்:',
    senderLabel: 'அனுப்புநர்:',
    alertSentPriyaNote: 'பிரியாவுக்கு எச்சரிக்கை அனுப்பப்பட்டது',
    doneBackLabel: 'சரி / பின்செல்',
    playMyVoiceAgainLabel: 'என் குரலை மீண்டும் கேள்',
    playingVoiceLabel: 'உங்கள் குரல் ஒலிக்கிறது...',
    readSavedNoteAgainLabel: 'சேமித்த குறிப்பை மீண்டும் கேள்',
    playingNoteLabel: 'வாசித்து காட்டுகிறேன்...',
    demoSampleNotice: 'மாதிரி பதிவு — உங்கள் குரலைக் கேட்க பேசி சேமிக்கவும்',
    recordedPrefix: 'பதிவு நேரம்:',
    savedNotePrefix: 'சேமித்த நேரம்:',
    sosCalmBadge: 'அமைதியாக இருங்கள்',
    hintExamples: [
      'என் சாவி எங்கே?',
      'நான் பிபி மாத்திரை சாப்பிட்டேன்',
      'இந்த மெசேஜை சரிபார்'
    ]
  },
  'te-IN': {
    code: 'te-IN',
    nativeName: 'తెలుగు',
    shortLabel: 'తెలుగు',
    englishName: 'Telugu',
    greeting: 'నమస్కారం! నేను స్మృతిని. మీరు మాట్లాడి ఏదైనా గుర్తుంచుకోవచ్చు లేదా అడగవచ్చు.',
    tapToSpeak: 'మాట్లాడటానికి నొక్కండి',
    listening: 'వింటున్నాను...',
    listeningSpeakNow: 'వింటున్నాను... మాట్లాడండి',
    speakingLabel: 'మాట్లాడుతున్నాను',
    readyLabel: 'స్మృతి సిద్ధం',
    oneMoment: 'ఒక్క నిమిషం...',
    yesLabel: 'అవును',
    noLabel: 'లేదు',
    stopLabel: 'ఆపండి',
    interruptLabel: 'ఆపి మాట్లాడండి',
    savedReply: 'గుర్తుంచుకున్నాను.',
    cancelledReply: 'సరే, రద్దు చేశాను. మీరు సిద్ధంగా ఉన్నప్పుడు మళ్ళీ చెప్పండి.',
    notFoundMemory: 'ఇది నా దగ్గర భద్రపరచలేదు. ఇప్పుడు చెప్పాలనుకుంటున్నారా?',
    youToldMe: 'మీరు ఇంతకు ముందు చెప్పారు.',
    confirmSaveTemplate: (item, place) => `నేను గుర్తుంచుకుంటాను: ${item}, ${place}. సరైనదేనా?`,
    confirmCallTemplate: (name) => `${name}కి వీడియో కాల్ చేయమంటారా?`,
    callingTemplate: (name) => `${name}కి కాల్ చేస్తున్నాను.`,
    callActiveLabel: 'కాల్ కొనసాగుతోంది...',
    endCallLabel: 'కాల్ ఆపండి',
    callEndedReply: 'కాల్ ముగిసింది.',
    readAgainQuestion: 'మళ్ళీ చదవమంటారా?',
    messageFromLabel: 'మెసేజ్ పంపినవారు:',
    messageIntroTemplate: (sender, text) => `${sender} పంపారు: ${text}. మళ్ళీ వినాలనుకుంటున్నారా?`,
    playingBhajanTemplate: (title, artist) => `${artist} పాడిన ${title} భజన ప్లే చేస్తున్నాను.`,
    musicStoppedReply: 'పాట ఆపివేశాను.',
    stopMusicLabel: 'ఆపండి',
    checkingMessageText: 'మెసేజ్ తనిఖీ చేస్తున్నాను...',
    scamWarning: 'హెచ్చరిక! ఇది మోసపూరిత మెసేజ్. ఓటీపీ ఎవరికీ చెప్పవద్దు. ప్రియాకు సమాచారం పంపాము.',
    suspiciousWarning: 'నాకు అనుమానంగా ఉంది. ఏమీ పంచుకోవద్దు. ప్రియాని అడగండి.',
    safeMessage: 'ఈ మెసేజ్ సురక్షితంగా కనిపిస్తోంది.',
    didNotUnderstand: 'నాకు అర్థం కాలేదు. తాళాలు ఎక్కడ ఉన్నాయి, మందు వేసుకున్నాను, లేదా మెసేజ్ చెక్ చేయి అని అడగవచ్చు.',
    couldNotHear: 'మీ వాయిస్ వినపడలేదు. దయచేసి నెమ్మదిగా మళ్ళీ చెప్పండి.',
    pleaseTapOne: 'దయచేసి క్రింది బటన్లలో ఒకదాన్ని నొక్కండి.',
    trySayingLabel: 'ఇలా అడగవచ్చు:',
    quickKeysPrompt: 'నా తాళాలు ఎక్కడ?',
    quickMusicPrompt: 'భజన పాట వినిపించు',
    quickScamPrompt: 'ఈ మెసేజ్ చెక్ చేయి',
    whichItemQuestion: 'మీరు ఏ వస్తువు గురించి అడుగుతున్నారు?',
    demoLoadedSpeech: 'డెమో సమాచారం మరియు ఉదయం మందు లోడ్ చేయబడ్డాయి.',
    defaultKeysItem: 'తాళాలు',
    defaultDrawerPlace: 'పై డ్రాయర్‌లో',
    selectedMessagePrompt: 'మెసేజ్ ఎంచుకోబడింది. ఇప్పుడు దీనిని చెక్ చేయమని అడగండి.',
    offlineOdiaNotice: 'ఆఫ్‌లైన్ మోడ్ — ఒడియా కోసం API కీని జోడించండి.',
    switchedLanguage: (lang) => `సరే, ఇకపై నేను ${lang}లో మాట్లాడుతాను.`,
    doubleDoseTitle: 'ఆగండి! ఇప్పటికే వేసుకున్నారు',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `దయచేసి ఆగండి! మీరు ${med} ${timeAgo} క్రితమే వేసుకున్నారు. మళ్ళీ వేసుకోవద్దు. మీ పాత వాయిస్ వినండి.`,
    doubleDoseRejectLabel: 'సరే, నేను వేసుకోను',
    doubleDoseForceLabel: 'మళ్ళీ నమోదు చేయి (డాక్టర్ సలహా)',
    playEarlierVoiceLabel: 'నా పాత వాయిస్ వినిపించు',
    confirmMedTemplate: (med) => `మీరు ఇప్పుడే ${med} వేసుకున్నారని రాసుకోమంటారా? సరైనదేనా?`,
    medLoggedTemplate: (med, timeStr) => `నమోదు చేశాను! ${timeStr}కి ${med} రాసి ప్రియాకు తెలియజేశాను.`,
    alreadyTakenTitle: 'ఈరోజు ఇప్పటికే వేసుకున్నారు',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `మీరు ${med} ను ఈరోజు ${timeAgo} క్రితమే వేసుకున్నారు. దయచేసి ఇప్పుడు మళ్ళీ వేసుకోకండి.`,
    notTakenYetTitle: 'ఈరోజు ఇంకా వేసుకోలేదు',
    notTakenReminderTemplate: (med) => `ఈరోజు ఇంకా ${med} నమోదు కాలేదు.`,
    iJustTookItLabel: 'నేను ఇప్పుడే వేసుకున్నాను',
    priyaMessageHeader: 'ప్రియా నుండి సందేశం',
    yesTookItLabel: 'అవును, వేసుకున్నాను',
    remindLaterLabel: 'తర్వాత గుర్తుచేయి',
    snoozeReply: 'సరే, కాసేపటి తర్వాత మళ్ళీ గుర్తు చేస్తాను.',
    showDocTitle: 'స్మృతికి పత్రం చూపించండి',
    takePhotoLabel: 'ఫోటో తీయండి / అప్‌లోడ్ చేయండి',
    logThisMedLabel: 'ఈ మందును ఇప్పుడే నమోదు చేయి',
    readAgainBtnLabel: 'మళ్ళీ చదువు',
    doneBtnLabel: 'పూర్తయింది',
    readingDocWait: 'పత్రాన్ని చదువుతున్నాను...',
    sosTitle: 'సహాయం పంపుతున్నాము',
    sosReassurance: 'ప్రశాంతంగా కూర్చోండి. ప్రియాకు వెంటనే సమాచారం పంపాను. ప్రియా లేదా అంబులెన్స్‌కు కాల్ చేయడానికి క్రింద నొక్కండి.',
    callPriyaNowLabel: 'ప్రియాకు ఇప్పుడే కాల్ చేయి',
    call108Label: '108 అంబులెన్స్‌కు కాల్ చేయి',
    cancelSosLabel: 'నేను ఇప్పుడు బాగానే ఉన్నాను (SOS ఆపు)',
    sosCancelledReply: 'మీరు బాగున్నారని విని సంతోషం. ప్రియాకు తెలియజేశాను.',
    slowerConfirmed: 'సరే, ఇకపై నేను ఇంకా నెమ్మదిగా స్పష్టంగా మాట్లాడతాను.',
    fasterConfirmed: 'సరే, ఇప్పుడు సాధారణ వేగంతో మాట్లాడుతున్నాను.',
    biggerConfirmed: 'అయిపోయింది! అక్షరాలను చాలా పెద్దవిగా మార్చాను.',
    normalTextConfirmed: 'సరే, అక్షరాలను సాధారణ పరిమాణంలో ఉంచాను.',
    dailyRecapTitle: 'ఈరోజు సారాంశం',
    dailyRecapEmpty: 'ఈరోజు ఇంకా ఏ విషయాలు లేదా మందులు నమోదు కాలేదు.',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `ఈరోజు మీరు ${memSummary} చెప్పారు. మందులు: ${medSummary}.`,
    waterReminderBadge: '💧 నీళ్ళు తాగే సమయం',
    waterReminderTitle: 'మంచి నీళ్ళు తాగండి',
    waterReminderPrompt: 'అమ్మా, దయచేసి ఇప్పుడు ఒక గ్లాసు మంచి నీళ్ళు తాగండి. చాలా సేపయింది కదా.',
    waterDrankBtnLabel: 'నేను నీళ్ళు తాగాను',
    waterSnoozeBtnLabel: '15 నిమిషాల తర్వాత గుర్తు చేయి',
    waterLoggedTemplate: (count, target) =>
      `చాలా మంచిది! ఈరోజు మీరు ${count} గ్లాసుల నీళ్ళు తాగారు (లక్ష్యం ${target}).`,
    waterSnoozedReply: 'సరే, 15 నిమిషాల తర్వాత మళ్ళీ నెమ్మదిగా గుర్తు చేస్తాను.',
    waterProgressLabel: (count, target) => `ఈరోజు: ${count} / ${target} గ్లాసులు`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `ఈరోజు ఇంకా నీళ్ళు నమోదు కాలేదు (లక్ష్యం ${target}). దయచేసి కొంచెం నీళ్ళు తాగండి.`
        : `ఈరోజు ఇప్పటివరకు ${count} గ్లాసుల నీళ్ళు తాగారు (లక్ష్యం ${target})${lastTimeDesc ? `, చివరిసారి ${lastTimeDesc}` : ''}.`,
    waterDailyRecapLine: (count, target) => `ఈరోజు నీళ్ళు: ${count} / ${target} గ్లాసులు`,
    scamDetectedTitle: 'మోసం గుర్తించబడింది',
    suspiciousTitle: 'అనుమానాస్పద సందేశం',
    safeTitle: 'సురక్షితంగా ఉంది',
    whyLabel: 'కారణం:',
    senderLabel: 'పంపినవారు:',
    alertSentPriyaNote: 'ప్రియాకు హెచ్చరిక పంపాము',
    doneBackLabel: 'సరే / వెనుకకు',
    playMyVoiceAgainLabel: 'నా వాయిస్ మళ్ళీ వినిపించు',
    playingVoiceLabel: 'మీ వాయిస్ వినిపిస్తున్నాను...',
    readSavedNoteAgainLabel: 'సేవ్ చేసిన నోట్ మళ్ళీ చదువు',
    playingNoteLabel: 'వినిపిస్తున్నాను...',
    demoSampleNotice: 'డెమో నమూనా — మీ స్వరం వినడానికి మాట్లాడి సేవ్ చేయండి',
    recordedPrefix: 'రికార్డ్ సమయం:',
    savedNotePrefix: 'సేవ్ చేసిన సమయం:',
    sosCalmBadge: 'ప్రశాంతంగా ఉండండి',
    hintExamples: [
      'నా తాళాలు ఎక్కడ ఉన్నాయి?',
      'నేను బీపీ మందు వేసుకున్నాను',
      'ఈ మెసేజ్ చెక్ చేయి'
    ]
  },
  'bn-IN': {
    code: 'bn-IN',
    nativeName: 'বাংলা',
    shortLabel: 'বাংলা',
    englishName: 'Bengali',
    greeting: 'নমস্কার! আমি স্মৃতি। মনে রাখার জন্য বা কিছু জানতে আপনি নির্দ্বিধায় বলুন।',
    tapToSpeak: 'কথা বলতে স্পর্শ করুন',
    listening: 'শুনছি...',
    listeningSpeakNow: 'শুনছি... কথা বলুন',
    speakingLabel: 'বলছি',
    readyLabel: 'স্মৃতি প্রস্তুত',
    oneMoment: 'এক মুহূর্ত...',
    yesLabel: 'হ্যাঁ',
    noLabel: 'না',
    stopLabel: 'থামান',
    interruptLabel: 'থামিয়ে বলুন',
    savedReply: 'মনে রেখে দিয়েছি।',
    cancelledReply: 'ঠিক আছে, বাতিল করা হলো। আপনি আবার যখন ইচ্ছা বলতে পারেন।',
    notFoundMemory: 'এটি আমার কাছে লেখা নেই। আপনি কি এখন জানাতে চান?',
    youToldMe: 'আপনি আগেই বলেছিলেন।',
    confirmSaveTemplate: (item, place) => `আমি মনে রাখব: ${item}, ${place}। ঠিক আছে?`,
    confirmCallTemplate: (name) => `${name}-কে ভিডিও কল করব কি?`,
    callingTemplate: (name) => `${name}-কে কল করছি।`,
    callActiveLabel: 'কল চলছে...',
    endCallLabel: 'কল কাটুন',
    callEndedReply: 'কল শেষ হয়েছে।',
    readAgainQuestion: 'আবার পড়ব কি?',
    messageFromLabel: 'বার্তা পাঠিয়েছেন:',
    messageIntroTemplate: (sender, text) => `${sender} পাঠিয়েছেন: ${text}। আবার শুনতে চান?`,
    playingBhajanTemplate: (title, artist) => `${artist}-এর ভজন ${title} বাজাচ্ছি।`,
    musicStoppedReply: 'গান বন্ধ করা হয়েছে।',
    stopMusicLabel: 'বন্ধ করুন',
    checkingMessageText: 'মেসেজ পরীক্ষা করছি...',
    scamWarning: 'সাবধান! এটি একটি জালিয়াতি বার্তা। কাউকে ওটিপি দেবেন না। প্রিয়াকে সতর্কবার্তা পাঠানো হয়েছে।',
    suspiciousWarning: 'আমি নিশ্চিত নই। কোনো তথ্য দেবেন না। প্রিয়াকে জিজ্ঞাসা করুন।',
    safeMessage: 'এই বার্তাটি নিরাপদ মনে হচ্ছে।',
    didNotUnderstand: 'আমি বুঝতে পারিনি। আপনি বলতে পারেন: চাবি কোথায়, ওষুধ খেয়েছি, বা মেসেজ দেখাও।',
    couldNotHear: 'আপনার কথা শোনা যায়নি। অনুগ্রহ করে ধীরে ধীরে আবার বলুন।',
    pleaseTapOne: 'অনুগ্রহ করে নিচের একটি বোতাম চাপুন।',
    trySayingLabel: 'এভাবে বলতে পারেন:',
    quickKeysPrompt: 'আমার চাবি কোথায়?',
    quickMusicPrompt: 'ভজন শোনাও',
    quickScamPrompt: 'এই মেসেজ পরীক্ষা করো',
    whichItemQuestion: 'আপনি কোন জিনিসের কথা বলছেন?',
    demoLoadedSpeech: 'ডেমো তথ্য এবং সকালের ওষুধ লোড হয়েছে।',
    defaultKeysItem: 'চাবি',
    defaultDrawerPlace: 'উপরের ড্রয়ারে',
    selectedMessagePrompt: 'মেসেজ বাছা হয়েছে। এখন এটি পরীক্ষা করতে বলুন।',
    offlineOdiaNotice: 'অফলাইন মোড — ওড়িয়া ভয়েসের জন্য API কী যোগ করুন।',
    switchedLanguage: (lang) => `ঠিক আছে, এখন থেকে আমি ${lang} ভাষায় বলব।`,
    doubleDoseTitle: 'থামুন! আগেই খেয়েছেন',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `দয়া করে থামুন! আপনি ${med} ${timeAgo} আগেই খেয়ে নিয়েছেন। দুবার খাবেন না। নিজের কথা শুনুন।`,
    doubleDoseRejectLabel: 'ঠিক আছে, খাব না',
    doubleDoseForceLabel: 'তবুও লিখুন (ডাক্তারের পরামর্শ)',
    playEarlierVoiceLabel: 'আমার আগের কথা শোনাও',
    confirmMedTemplate: (med) => `আমি লিখে রাখব যে আপনি এখন ${med} খেয়েছেন। ঠিক আছে?`,
    medLoggedTemplate: (med, timeStr) => `লিখে রেখেছি! ${timeStr}-এ ${med} সেভ হয়েছে এবং প্রিয়াকে জানানো হয়েছে।`,
    alreadyTakenTitle: 'আজ আগেই খাওয়া হয়েছে',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `আপনি ${med} আজ ${timeAgo} আগেই খেয়ে নিয়েছেন। দয়া করে এখন আর খাবেন না।`,
    notTakenYetTitle: 'আজ এখনো খাওয়া হয়নি',
    notTakenReminderTemplate: (med) => `আজ এখনো ${med} খাওয়ার তথ্য নেই।`,
    iJustTookItLabel: 'আমি এখনই খেলাম',
    priyaMessageHeader: 'প্রিয়ার বার্তা',
    yesTookItLabel: 'হ্যাঁ, খেয়েছি',
    remindLaterLabel: 'পরে মনে করিয়ে দিও',
    snoozeReply: 'ঠিক আছে, কিছুক্ষণ পর আবার মনে করিয়ে দেব।',
    showDocTitle: 'স্মৃতিকে কাগজ দেখান',
    takePhotoLabel: 'ছবি তুলুন / আপলোড করুন',
    logThisMedLabel: 'এই ওষুধটি এখনই নোট করুন',
    readAgainBtnLabel: 'আবার শুনুন',
    doneBtnLabel: 'হয়ে গেছে',
    readingDocWait: 'কাগজটি পড়ছি...',
    sosTitle: 'সাহায্য পাঠানো হচ্ছে',
    sosReassurance: 'শান্ত হয়ে বসুন। আমি এখনই প্রিয়াকে খবর পাঠিয়েছি। প্রিয়া বা অ্যাম্বুলেন্সকে কল করতে নিচে চাপুন।',
    callPriyaNowLabel: 'প্রিয়াকে এখনই কল করুন',
    call108Label: '১০৮ অ্যাম্বুলেন্সে কল করুন',
    cancelSosLabel: 'আমি এখন ঠিক আছি (SOS বন্ধ করুন)',
    sosCancelledReply: 'আপনি ঠিক আছেন শুনে ভালো লাগল। প্রিয়াকে জানিয়ে দিয়েছি।',
    slowerConfirmed: 'ঠিক আছে, এখন থেকে আমি আরও ধীরে ও স্পষ্ট করে বলব।',
    fasterConfirmed: 'ঠিক আছে, এখন সাধারণ গতিতে কথা বলছি।',
    biggerConfirmed: 'হয়ে গেছে! অক্ষরগুলো অনেক বড় ও স্পষ্ট করে দিয়েছি।',
    normalTextConfirmed: 'ঠিক আছে, লেখা স্বাভাবিক আকারে ফিরিয়ে আনা হয়েছে।',
    dailyRecapTitle: 'আজকের সারাংশ',
    dailyRecapEmpty: 'আজ এখনো কোনো কথা বা ওষুধ নোট করা হয়নি।',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `আজ আপনি ${memSummary} জানিয়েছেন। ওষুধের তথ্য: ${medSummary}।`,
    waterReminderBadge: '💧 জল খাওয়ার সময়',
    waterReminderTitle: 'জল পান করুন',
    waterReminderPrompt: 'মা, দয়া করে এখন এক গ্লাস জল খেয়ে নিন। অনেকক্ষণ হয়ে গেছে।',
    waterDrankBtnLabel: 'আমি জল খেয়েছি',
    waterSnoozeBtnLabel: '১৫ মিনিট পরে মনে করিয়ে দিন',
    waterLoggedTemplate: (count, target) =>
      `খুব ভালো! আজ আপনার ${count} গ্লাস জল খাওয়া হলো (লক্ষ্য ${target})।`,
    waterSnoozedReply: 'ঠিক আছে, ১৫ মিনিট পর আমি আবার মনে করিয়ে দেব।',
    waterProgressLabel: (count, target) => `আজ: ${count} / ${target} গ্লাস`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `আজ এখনো জল খাওয়া লেখা হয়নি (লক্ষ্য ${target})। একটু জল খেয়ে নিন।`
        : `আজ আপনি এ পর্যন্ত ${count} গ্লাস জল খেয়েছেন (লক্ষ্য ${target})${lastTimeDesc ? `, শেষবার ${lastTimeDesc}` : ''}।`,
    waterDailyRecapLine: (count, target) => `আজ জল: ${count} / ${target} গ্লাস`,
    scamDetectedTitle: 'প্রতারণা ধরা পড়েছে',
    suspiciousTitle: 'সন্দেহজনক বার্তা',
    safeTitle: 'নিরাপদ বার্তা',
    whyLabel: 'কারণ:',
    senderLabel: 'প্রেরক:',
    alertSentPriyaNote: 'প্রিয়াকে সতর্কবার্তা পাঠানো হয়েছে',
    doneBackLabel: 'ঠিক আছে / ফিরে যান',
    playMyVoiceAgainLabel: 'আমার কথা আবার শোনাও',
    playingVoiceLabel: 'আপনার কথা শোনাচ্ছি...',
    readSavedNoteAgainLabel: 'সংরক্ষিত কথা আবার শোনাও',
    playingNoteLabel: 'পড়ে শোনাচ্ছি...',
    demoSampleNotice: 'ডেমো নমুনা — নিজের কণ্ঠ শুনতে কথা বলে সেভ করুন',
    recordedPrefix: 'রেকর্ডের সময়:',
    savedNotePrefix: 'সেভের সময়:',
    sosCalmBadge: 'শান্ত থাকুন',
    hintExamples: [
      'আমার চাবি কোথায়?',
      'আমি বিপি ওষুধ খেয়েছি',
      'এই মেসেজটা পরীক্ষা করো'
    ]
  },
  'mr-IN': {
    code: 'mr-IN',
    nativeName: 'मराठी',
    shortLabel: 'मराठी',
    englishName: 'Marathi',
    greeting: 'नमस्कार! मी स्मृती. काहीही लक्षात ठेवण्यासाठी किंवा विचारण्यासाठी फक्त बोला.',
    tapToSpeak: 'बोलण्यासाठी दाबा',
    listening: 'ऐकत आहे...',
    listeningSpeakNow: 'ऐकत आहे... बोला',
    speakingLabel: 'बोलत आहे',
    readyLabel: 'स्मृती तयार आहे',
    oneMoment: 'एक क्षण थांबा...',
    yesLabel: 'होय',
    noLabel: 'नाही',
    stopLabel: 'थांबवा',
    interruptLabel: 'थांबवून बोला',
    savedReply: 'लक्षात ठेवले आहे.',
    cancelledReply: 'ठीक आहे, रद्द केले. तुम्हाला हवे तेव्हा पुन्हा सांगा.',
    notFoundMemory: 'हे माझ्याकडे नोंदवलेले नाही. आपण आता सांगू इच्छिता का?',
    youToldMe: 'तुम्ही आधी सांगितले होते.',
    confirmSaveTemplate: (item, place) => `मी लक्षात ठेवीन: ${item}, ${place}. बरोबर आहे का?`,
    confirmCallTemplate: (name) => `${name}ला व्हिडिओ कॉल लावू का?`,
    callingTemplate: (name) => `${name}ला कॉल जोडत आहे.`,
    callActiveLabel: 'कॉल सुरू आहे...',
    endCallLabel: 'कॉल बंद करा',
    callEndedReply: 'कॉल संपला आहे.',
    readAgainQuestion: 'पुन्हा वाचून दाखवू का?',
    messageFromLabel: 'संदेश पाठवणारे:',
    messageIntroTemplate: (sender, text) => `${sender} यांनी पाठवले आहे: ${text}. पुन्हा ऐकायचे आहे का?`,
    playingBhajanTemplate: (title, artist) => `${artist} यांचे भजन ${title} लावत आहे.`,
    musicStoppedReply: 'गाणे बंद केले आहे.',
    stopMusicLabel: 'बंद करा',
    checkingMessageText: 'संदेश तपासत आहे...',
    scamWarning: 'सावधान! हा एक फसवणुकीचा मेसेज आहे. कोणालाही ओटीपी देऊ नका. प्रियाला अलर्ट पाठवला आहे.',
    suspiciousWarning: 'मला खात्री नाही. काहीही शेअर करू नका. आधी प्रियाला विचारा.',
    safeMessage: 'हा मेसेज सुरक्षित वाटत आहे.',
    didNotUnderstand: 'मला समजले नाही. आपण विचारू शकता: किल्ली कुठे आहे, गोळी घेतली, किंवा संदेश तपासा.',
    couldNotHear: 'तुमचा आवाज आला नाही. कृपया हळूच पुन्हा बोला.',
    pleaseTapOne: 'कृपया खालीलपैकी एक बटण दाबा.',
    trySayingLabel: 'असे बोलू शकता:',
    quickKeysPrompt: 'माझी किल्ली कुठे आहे?',
    quickMusicPrompt: 'भजन ऐकवा',
    quickScamPrompt: 'हा मेसेज तपासा',
    whichItemQuestion: 'तुम्ही कोणत्या वस्तूबद्दल विचारत आहात?',
    demoLoadedSpeech: 'डेमो माहिती आणि सकाळची गोळी लोड झाली आहे.',
    defaultKeysItem: 'किल्ली',
    defaultDrawerPlace: 'वरच्या ड्रॉवरमध्ये',
    selectedMessagePrompt: 'मेसेज निवडला आहे. आता तो तपासण्यासाठी सांगा.',
    offlineOdiaNotice: 'ऑफलाइन मोड — उडिया आवाजासाठी API की जोडा.',
    switchedLanguage: (lang) => `ठीक आहे, आता मी ${lang}मध्ये बोलेन.`,
    doubleDoseTitle: 'थांबा! आधीच घेतली आहे',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `कृपया थांबा! तुम्ही ${med} ${timeAgo} आधीच घेतली आहे. पुन्हा डबल डोस घेऊ नका. तुमचा आधीचा आवाज ऐका.`,
    doubleDoseRejectLabel: 'ठीक आहे, नाही घेणार',
    doubleDoseForceLabel: 'तरीही नोंदवा (डॉक्टरांचा सल्ला)',
    playEarlierVoiceLabel: 'माझा आधीचा आवाज ऐका',
    confirmMedTemplate: (med) => `मी नोंदवू का की तुम्ही आत्ताच ${med} घेतली आहे? बरोबर आहे का?`,
    medLoggedTemplate: (med, timeStr) => `नोंदवले! ${timeStr} वाजता ${med} सेव्ह केले आणि प्रियाला कळवले.`,
    alreadyTakenTitle: 'आज आधीच घेतली आहे',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `तुम्ही ${med} आज ${timeAgo} पूर्वीच घेतली आहे. कृपया आत्ता पुन्हा घेऊ नका.`,
    notTakenYetTitle: 'आज अजून घेतली नाही',
    notTakenReminderTemplate: (med) => `आज अजून ${med} ची नोंद झालेली नाही.`,
    iJustTookItLabel: 'मी आत्ताच घेतली',
    priyaMessageHeader: 'प्रियाचा संदेश',
    yesTookItLabel: 'होय, घेतली',
    remindLaterLabel: 'नंतर आठवण कर',
    snoozeReply: 'ठीक आहे, थोड्या वेळाने पुन्हा आठवण करून देईन.',
    showDocTitle: 'स्मृतीला कागद दाखवा',
    takePhotoLabel: 'फोटो काढा / अपलोड करा',
    logThisMedLabel: 'ही गोळी आत्ताच नोंदवा',
    readAgainBtnLabel: 'पुन्हा ऐका',
    doneBtnLabel: 'झाले',
    readingDocWait: 'कागद वाचत आहे...',
    sosTitle: 'मदत पाठवत आहे',
    sosReassurance: 'शांत राहा आणि खाली बसा. मी प्रियाला आत्ताच संदेश पाठवला आहे. प्रियाला किंवा रुग्णवाहिकेला कॉल करण्यासाठी खाली दाबा.',
    callPriyaNowLabel: 'प्रियाला आत्ता कॉल करा',
    call108Label: '१०८ रुग्णवाहिकेला कॉल करा',
    cancelSosLabel: 'मी आता ठीक आहे (SOS बंद करा)',
    sosCancelledReply: 'तुम्ही ठीक आहात हे ऐकून छान वाटले. मी प्रियाला कळवले आहे.',
    slowerConfirmed: 'ठीक आहे, आतापासून मी आणखी हळू आणि स्पष्ट बोलेन.',
    fasterConfirmed: 'ठीक आहे, आता मी नेहमीच्या वेगाने बोलत आहे.',
    biggerConfirmed: 'झाले! मी अक्षरे खूप मोठी आणि स्पष्ट केली आहेत.',
    normalTextConfirmed: 'ठीक आहे, अक्षरे सामान्य आकाराची केली आहेत.',
    dailyRecapTitle: 'आजचा सारांश',
    dailyRecapEmpty: 'आज अजून कोणतीही गोष्ट किंवा औषध नोंदवलेले नाही.',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `आज तुम्ही ${memSummary} सांगितले आहे. औषधे: ${medSummary}.`,
    waterReminderBadge: '💧 पाणी पिण्याची वेळ',
    waterReminderTitle: 'पाणी प्या',
    waterReminderPrompt: 'आई, कृपया आत्ता एक ग्लास पाणी पिऊन घे. खूप वेळ झाला आहे.',
    waterDrankBtnLabel: 'मी पाणी प्यायले',
    waterSnoozeBtnLabel: '१५ मिनिटांनी आठवण करा',
    waterLoggedTemplate: (count, target) =>
      `खूप छान! आज तुमचे ${count} ग्लास पाणी झाले (लक्ष्य ${target}).`,
    waterSnoozedReply: 'ठीक आहे, मी १५ मिनिटांनी पुन्हा हळूच आठवण करून देईन.',
    waterProgressLabel: (count, target) => `आज: ${count} / ${target} ग्लास`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `आज अजून पाण्याची नोंद नाही (लक्ष्य ${target}). कृपया थोडे पाणी प्या.`
        : `आज तुम्ही आतापर्यंत ${count} ग्लास पाणी प्यायले आहे (लक्ष्य ${target})${lastTimeDesc ? `, शेवटचे ${lastTimeDesc}` : ''}.`,
    waterDailyRecapLine: (count, target) => `आजचे पाणी: ${count} / ${target} ग्लास`,
    scamDetectedTitle: 'फसवणूक पकडली गेली',
    suspiciousTitle: 'संशयास्पद मेसेज',
    safeTitle: 'सुरक्षित मेसेज',
    whyLabel: 'कारण:',
    senderLabel: 'पाठवणारे:',
    alertSentPriyaNote: 'प्रियाला अलर्ट पाठवला',
    doneBackLabel: 'ठीक आहे / मागे',
    playMyVoiceAgainLabel: 'माझा आवाज पुन्हा ऐका',
    playingVoiceLabel: 'तुमचा आवाज चालू आहे...',
    readSavedNoteAgainLabel: 'जतन केलेला मजकूर पुन्हा ऐका',
    playingNoteLabel: 'वाचून दाखवत आहे...',
    demoSampleNotice: 'डेमो नमुना — स्वतःचा आवाज ऐकण्यासाठी बोलून जतन करा',
    recordedPrefix: 'रेकॉर्ड वेळ:',
    savedNotePrefix: 'जतन वेळ:',
    sosCalmBadge: 'शांत राहा',
    hintExamples: [
      'माझी किल्ली कुठे आहे?',
      'मी बीपीची गोळी घेतली',
      'हा मेसेज तपासा'
    ]
  },
  'or-IN': {
    code: 'or-IN',
    nativeName: 'ଓଡ଼ିଆ',
    shortLabel: 'ଓଡ଼ିଆ',
    englishName: 'Odia',
    greeting: 'ନମସ୍କାର! ମୁଁ ସ୍ମୃତି। କିଛି ମନେ ରଖିବାକୁ କିମ୍ବା ପଚାରିବାକୁ ଆପଣ କହିପାରିବେ।',
    tapToSpeak: 'କହିବା ପାଇଁ ଟ୍ୟାପ୍ କରନ୍ତୁ',
    listening: 'ଶୁଣୁଛି...',
    listeningSpeakNow: 'ଶୁଣୁଛି... କଥା କୁହନ୍ତୁ',
    speakingLabel: 'କହୁଛି',
    readyLabel: 'ସ୍ମୃତି ପ୍ରସ୍ତୁତ',
    oneMoment: 'ଟିକେ ଅପେକ୍ଷା କରନ୍ତୁ...',
    yesLabel: 'ହଁ',
    noLabel: 'ନାହିଁ',
    stopLabel: 'ବନ୍ଦ କରନ୍ତୁ',
    interruptLabel: 'ଅଟକାଇ କୁହନ୍ତୁ',
    savedReply: 'ମନେ ରଖିଦେଲି।',
    cancelledReply: 'ଠିକ୍ ଅଛି, ବାତିଲ କରାଗଲା। ଆପଣ ପୁଣି କହିପାରିବେ।',
    notFoundMemory: 'ଏହା ମୋ ପାଖରେ ନାହିଁ। ଆପଣ ଏବେ କହିବାକୁ ଚାହାଁନ୍ତି କି?',
    youToldMe: 'ଆପଣ ପୂର୍ବରୁ କହିଥିଲେ।',
    confirmSaveTemplate: (item, place) => `ମୁଁ ମନେ ରଖିବି: ${item}, ${place}। ଠିକ୍ ଅଛି କି?`,
    confirmCallTemplate: (name) => `${name}ଙ୍କୁ ଭିଡିଓ କଲ୍ କରିବି କି?`,
    callingTemplate: (name) => `${name}ଙ୍କୁ କଲ୍ ଯୋଡ଼ାଯାଉଛି।`,
    callActiveLabel: 'କଲ୍ ଚାଲିଛି...',
    endCallLabel: 'କଲ୍ ଶେଷ କରନ୍ତୁ',
    callEndedReply: 'କଲ୍ କଟିଗଲା।',
    readAgainQuestion: 'ଆଉ ଥରେ ଶୁଣିବେ କି?',
    messageFromLabel: 'ମେସେଜ୍ ପଠାଇଛନ୍ତି:',
    messageIntroTemplate: (sender, text) => `${sender} ପଠାଇଛନ୍ତି: ${text}। ଆଉ ଥରେ ଶୁଣିବେ କି?`,
    playingBhajanTemplate: (title, artist) => `${artist}ଙ୍କ ଭଜନ ${title} ବଜାଉଛି।`,
    musicStoppedReply: 'ଗୀତ ବନ୍ଦ ହେଲା।',
    stopMusicLabel: 'ବନ୍ଦ କରନ୍ତୁ',
    checkingMessageText: 'ମେସେଜ୍ ଯାଞ୍ଚ ହେଉଛି...',
    scamWarning: 'ସାବଧାନ! ଏହା ଏକ ଠକେଇ ମେସେଜ୍। କାହାକୁ ଓଟିପି ଦିଅନ୍ତୁ ନାହିଁ। ପ୍ରିୟାଙ୍କୁ ଖବର ପଠାଯାଇଛି।',
    suspiciousWarning: 'ମୁଁ ନିଶ୍ଚିତ ନୁହେଁ। କିଛି ସେୟାର କରନ୍ତୁ ନାହିଁ। ପ୍ରିୟାଙ୍କୁ ପଚାରନ୍ତୁ।',
    safeMessage: 'ଏହି ମେସେଜ୍ ସୁରକ୍ଷିତ ଜଣାପଡୁଛି।',
    didNotUnderstand: 'ମୁଁ ବୁଝିପାରିଲି ନାହିଁ। ଆପଣ କହିପାରିବେ: ଚାବି କେଉଁଠି ଅଛି, ଔଷଧ ଖାଇଲି, ବା ମେସେଜ୍ ଯାଞ୍ଚ କର।',
    couldNotHear: 'ଆପଣଙ୍କ ସ୍ୱର ଶୁଭିଲା ନାହିଁ। ଦୟାକରି ଧୀରେ ପୁଣି କୁହନ୍ତୁ।',
    pleaseTapOne: 'ଦୟାକରି ତଳେ ଥିବା ଗୋଟିଏ ବଟନ୍ ଦବାନ୍ତୁ।',
    trySayingLabel: 'କହିପାରିବେ:',
    quickKeysPrompt: 'ମୋ ଚାବି କେଉଁଠି ଅଛି?',
    quickMusicPrompt: 'ଭଜନ ବଜାଅ',
    quickScamPrompt: 'ଏହି ମେସେଜ୍ ଯାଞ୍ଚ କର',
    whichItemQuestion: 'ଆପଣ କେଉଁ ଜିନିଷ କଥା କହୁଛନ୍ତି?',
    demoLoadedSpeech: 'ଡେମୋ ତଥ୍ୟ ଏବଂ ସକାଳ ଔଷଧ ଲୋଡ୍ ହୋଇଗଲା।',
    defaultKeysItem: 'ଚାବି',
    defaultDrawerPlace: 'ଉପର ଡ୍ରୟରରେ',
    selectedMessagePrompt: 'ମେସେଜ୍ ବଛାଗଲା। ଏବେ ଏହାକୁ ଯାଞ୍ଚ କରିବାକୁ କୁହନ୍ତୁ।',
    offlineOdiaNotice: 'ଅଫଲାଇନ୍ ମୋଡ୍ — ଓଡ଼ିଆ ଭଏସ୍ ପାଇଁ API କି ଯୋଡ଼ନ୍ତୁ।',
    switchedLanguage: (lang) => `ଠିକ୍ ଅଛି, ଏବେ ମୁଁ ${lang}ରେ କଥା ହେବି।`,
    doubleDoseTitle: 'ଅଟକନ୍ତୁ! ପୂର୍ବରୁ ଖାଇସାରିଛନ୍ତି',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `ଦୟାକରି ଅଟକନ୍ତୁ! ଆପଣ ${med} ${timeAgo} ପୂର୍ବରୁ ଖାଇସାରିଛନ୍ତି। ଆଉ ଥରେ ଖାଆନ୍ତୁ ନାହିଁ। ଆପଣଙ୍କ ପୂର୍ବ ସ୍ୱର ଶୁଣନ୍ତୁ।`,
    doubleDoseRejectLabel: 'ଠିକ୍ ଅଛି, ଖାଇବି ନାହିଁ',
    doubleDoseForceLabel: 'ତଥାପି ଲେଖନ୍ତୁ (ଡାକ୍ତରଙ୍କ ପରାମର୍ଶ)',
    playEarlierVoiceLabel: 'ମୋର ପୂର୍ବ ସ୍ୱର ଶୁଣନ୍ତୁ',
    confirmMedTemplate: (med) => `ମୁଁ ଲେଖି ରଖିବି କି ଆପଣ ଏବେ ${med} ଖାଇଛନ୍ତି? ଠିକ୍ ଅଛି କି?`,
    medLoggedTemplate: (med, timeStr) => `ମନେ ରଖିଲି! ${timeStr}ରେ ${med} ସେଭ୍ ହେଲା ଏବଂ ପ୍ରିୟାଙ୍କୁ ଜଣାଇ ଦିଆଗଲା।`,
    alreadyTakenTitle: 'ଆଜି ପୂର୍ବରୁ ଖାଇସାରିଛନ୍ତି',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `ଆପଣ ଆଜି ${timeAgo} ପୂର୍ବରୁ ${med} ଖାଇସାରିଛନ୍ତି। ଦୟାକରି ଏବେ ଆଉ ଥରେ ଖାଆନ୍ତୁ ନାହିଁ।`,
    notTakenYetTitle: 'ଆଜି ଏଯାଏଁ ଖାଇନାହାଁନ୍ତି',
    notTakenReminderTemplate: (med) => `ଆଜି ଏଯାଏଁ ${med} ଖାଇବା ତଥ୍ୟ ନାହିଁ।`,
    iJustTookItLabel: 'ମୁଁ ଏବେ ଖାଇଲି',
    priyaMessageHeader: 'ପ୍ରିୟାଙ୍କ ବାର୍ତ୍ତା',
    yesTookItLabel: 'ହଁ, ଖାଇଲି',
    remindLaterLabel: 'ପରେ ମନେ ପକାଇବ',
    snoozeReply: 'ଠିକ୍ ଅଛି, କିଛି ସମୟ ପରେ ପୁଣି ମନେ ପକାଇଦେବି।',
    showDocTitle: 'ସ୍ମୃତିକୁ କାଗଜପତ୍ର ଦେଖାନ୍ତୁ',
    takePhotoLabel: 'ଫଟୋ ଉଠାନ୍ତୁ / ଅପଲୋଡ୍ କରନ୍ତୁ',
    logThisMedLabel: 'ଏହି ଔଷଧ ଏବେ ନୋଟ୍ କରନ୍ତୁ',
    readAgainBtnLabel: 'ଆଉ ଥରେ ଶୁଣନ୍ତୁ',
    doneBtnLabel: 'ହୋଇଗଲା',
    readingDocWait: 'କାଗଜ ପଢ଼ୁଛି...',
    sosTitle: 'ସାହାଯ୍ୟ ପଠାଯାଉଛି',
    sosReassurance: 'ଶାନ୍ତ ରୁହନ୍ତୁ ଏବଂ ଆରାମରେ ବସନ୍ତୁ। ମୁଁ ଏବେ ପ୍ରିୟାଙ୍କୁ ଖବର ପଠାଇ ଦେଇଛି। ପ୍ରିୟା ବା ଆମ୍ବୁଲାନ୍ସକୁ କଲ୍ କରିବାକୁ ତଳେ ଦବାନ୍ତୁ।',
    callPriyaNowLabel: 'ପ୍ରିୟାଙ୍କୁ ଏବେ କଲ୍ କରନ୍ତୁ',
    call108Label: '୧୦୮ ଆମ୍ବୁଲାନ୍ସକୁ କଲ୍ କରନ୍ତୁ',
    cancelSosLabel: 'ମୁଁ ଏବେ ଠିକ୍ ଅଛି (SOS ବନ୍ଦ କରନ୍ତୁ)',
    sosCancelledReply: 'ଆପଣ ଠିକ୍ ଅଛନ୍ତି ଶୁଣି ଭଲ ଲାଗିଲା। ପ୍ରିୟାଙ୍କୁ ଜଣାଇ ଦେଇଛି।',
    slowerConfirmed: 'ଠିକ୍ ଅଛି, ଏବେଠାରୁ ମୁଁ ଆହୁରି ଧୀରେ ଏବଂ ସ୍ପଷ୍ଟ କହିବି।',
    fasterConfirmed: 'ଠିକ୍ ଅଛି, ଏବେ ସାଧାରଣ ଗତିରେ କହୁଛି।',
    biggerConfirmed: 'ହୋଇଗଲା! ଅକ୍ଷରଗୁଡ଼ିକୁ ବହୁତ ବଡ଼ ଏବଂ ସ୍ପଷ୍ଟ କରିଦେଲି।',
    normalTextConfirmed: 'ଠିକ୍ ଅଛି, ଅକ୍ଷରଗୁଡ଼ିକ ସାଧାରଣ ଆକାରକୁ ଆଣିଲି।',
    dailyRecapTitle: 'ଆଜିର ହିସାବ',
    dailyRecapEmpty: 'ଆଜି ଏଯାଏଁ କୌଣସି କଥା ବା ଔଷଧ ଲେଖା ହୋଇନାହିଁ।',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `ଆଜି ଆପଣ ${memSummary} କହିଛନ୍ତି। ଔଷଧ ତଥ୍ୟ: ${medSummary}।`,
    waterReminderBadge: '💧 ପାଣି ପିଇବାର ସମୟ',
    waterReminderTitle: 'ପାଣି ପିଅନ୍ତୁ',
    waterReminderPrompt: 'ମାଆ, ଦୟାକରି ଏବେ ଗୋଟିଏ ଗ୍ଲାସ୍ ପାଣି ପିଇଦିଅନ୍ତୁ। ବହୁତ ସମୟ ହେଲାଣି।',
    waterDrankBtnLabel: 'ମୁଁ ପାଣି ପିଇଲି',
    waterSnoozeBtnLabel: '୧୫ ମିନିଟ୍ ପରେ ମନେ ପକାନ୍ତୁ',
    waterLoggedTemplate: (count, target) =>
      `ବହୁତ ଭଲ! ଆଜି ଆପଣଙ୍କର ${count} ଗ୍ଲାସ୍ ପାଣି ହୋଇଗଲା (ଲକ୍ଷ୍ୟ ${target})।`,
    waterSnoozedReply: 'ଠିକ୍ ଅଛି, ମୁଁ ୧୫ ମିନିଟ୍ ପରେ ପୁଣି ମନେ ପକାଇଦେବି।',
    waterProgressLabel: (count, target) => `ଆଜି: ${count} / ${target} ଗ୍ଲାସ୍`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `ଆଜି ଏଯାଏଁ ପାଣି ଲେଖା ହୋଇନାହିଁ (ଲକ୍ଷ୍ୟ ${target} ଗ୍ଲାସ୍)। ଦୟାକରି ଗ୍ଲାସେ ପାଣି ପିଅନ୍ତୁ।`
        : `ଆଜି ଆପଣ ଏପର୍ଯ୍ୟନ୍ତ ${count} ଗ୍ଲାସ୍ ପାଣି ପିଇଛନ୍ତି (ଲକ୍ଷ୍ୟ ${target})${lastTimeDesc ? `, ଶେଷ ଥର ${lastTimeDesc}` : ''}।`,
    waterDailyRecapLine: (count, target) => `ଆଜି ପାଣି: ${count} / ${target} ଗ୍ଲାସ୍`,
    scamDetectedTitle: 'ଠକେଇ ଧରାପଡ଼ିଛି',
    suspiciousTitle: 'ସନ୍ଦେହଜନକ ମେସେଜ୍',
    safeTitle: 'ସୁରକ୍ଷିତ ମେସେଜ୍',
    whyLabel: 'କାରଣ:',
    senderLabel: 'ପଠାଇଛନ୍ତି:',
    alertSentPriyaNote: 'ପ୍ରିୟାଙ୍କୁ ଆଲର୍ଟ ପଠାଯାଇଛି',
    doneBackLabel: 'ଠିକ୍ ଅଛି / ପଛକୁ',
    playMyVoiceAgainLabel: 'ମୋର ସ୍ୱର ଆଉ ଥରେ ଶୁଣନ୍ତୁ',
    playingVoiceLabel: 'ଆପଣଙ୍କ ସ୍ୱର ଚାଲୁଛି...',
    readSavedNoteAgainLabel: 'ସେଭ୍ ଥିବା କଥା ଆଉ ଥରେ ଶୁଣନ୍ତୁ',
    playingNoteLabel: 'ପଢ଼ି ଶୁଣାଉଛି...',
    demoSampleNotice: 'ଡେମୋ ନମୁନା — ନିଜ ସ୍ୱର ଶୁଣିବାକୁ କହି ସେଭ୍ କରନ୍ତୁ',
    recordedPrefix: 'ରେକର୍ଡ ସମୟ:',
    savedNotePrefix: 'ସେଭ୍ ସମୟ:',
    sosCalmBadge: 'ଶାନ୍ତ ରୁହନ୍ତୁ',
    hintExamples: [
      'ମୋ ଚାବି କେଉଁଠି ଅଛି?',
      'ମୁଁ ବିପି ବଟିକା ଖାଇଲି',
      'ଏହି ମେସେଜ୍ ଯାଞ୍ଚ କରନ୍ତୁ'
    ]
  },
  'ml-IN': {
    code: 'ml-IN',
    nativeName: 'മലയാളം',
    shortLabel: 'മലയാളം',
    englishName: 'Malayalam',
    greeting:
      'നമസ്കാരം! ഞാൻ സ്മൃതി. എന്തെങ്കിലും ഓർത്തു വെക്കാനോ ചോദിക്കാനോ താഴെ അമർത്തി സംസാരിക്കൂ.',
    tapToSpeak: 'സംസാരിക്കാൻ അമർത്തൂ',
    listening: 'കേൾക്കുന്നു...',
    listeningSpeakNow: 'കേൾക്കുന്നു... സംസാരിക്കൂ',
    speakingLabel: 'സംസാരിക്കുന്നു',
    readyLabel: 'സ്മൃതി തയ്യാറാണ്',
    oneMoment: 'ഒരു നിമിഷം...',
    yesLabel: 'അതെ',
    noLabel: 'അല്ല',
    stopLabel: 'നിർത്തുക',
    interruptLabel: 'നിർത്തി സംസാരിക്കൂ',
    savedReply: 'ഓർത്തു വെച്ചു.',
    cancelledReply: 'ശരി, മാറ്റി വെച്ചു. ആവശ്യമുള്ളപ്പോൾ വീണ്ടും പറയൂ.',
    notFoundMemory: 'അത് എന്റെ അടുത്ത് ഓർത്തു വെച്ചിട്ടില്ല. ഇപ്പോൾ പറഞ്ഞു തരാമോ?',
    youToldMe: 'നിങ്ങൾ നേരത്തെ പറഞ്ഞതാണ്.',
    confirmSaveTemplate: (item, place) => `ഞാൻ ഓർത്തു വെക്കാം: ${item}, ${place}. ശരിയാണോ?`,
    confirmCallTemplate: (name) => `${name}-യെ ഇപ്പോൾ വിളിക്കണോ?`,
    callingTemplate: (name) => `${name}-ലേക്ക് കോൾ വിളിക്കുന്നു.`,
    callActiveLabel: 'കോൾ തുടരുന്നു...',
    endCallLabel: 'കോൾ കട്ട് ചെയ്യുക',
    callEndedReply: 'കോൾ അവസാനിച്ചു.',
    readAgainQuestion: 'വീണ്ടും വായിക്കണോ?',
    messageFromLabel: 'സന്ദേശം അയച്ചത്:',
    messageIntroTemplate: (sender, text) => `${sender} അയച്ച സന്ദേശം: ${text}. വീണ്ടും വായിക്കണോ?`,
    playingBhajanTemplate: (title, artist) => `${artist} ആലപിച്ച ${title} ഗാനം വെക്കുന്നു.`,
    musicStoppedReply: 'പാട്ട് നിർത്തി.',
    stopMusicLabel: 'നിർത്തുക',
    checkingMessageText: 'സന്ദേശം പരിശോധിക്കുന്നു...',
    scamWarning: 'ഒ.ടി.പി പറയരുത്, പണം അയക്കരുത്. ഇതൊരു തട്ടിപ്പാണ്. പ്രിയയ്ക്ക് അറിയിപ്പ് അയച്ചു.',
    suspiciousWarning: 'എനിക്ക് ഉറപ്പില്ല. ഒന്നും പങ്കുവെക്കരുത്. പ്രിയയോട് ചോദിക്കൂ.',
    safeMessage: 'ഇത് സുരക്ഷിതമാണെന്ന് തോന്നുന്നു.',
    didNotUnderstand:
      'എനിക്ക് മനസ്സിലായില്ല. താക്കോൽ എവിടെ, ഗുളിക കഴിച്ചു, അല്ലെങ്കിൽ മെസ്സേജ് നോക്കൂ എന്ന് പറയാം.',
    couldNotHear: 'ശബ്ദം കേട്ടില്ല. ദയവായി ഒരിക്കൽ കൂടി സാവധാനം പറയൂ.',
    pleaseTapOne: 'ദയവായി താഴെയുള്ള ഒരു ബട്ടൺ അമർത്തൂ.',
    trySayingLabel: 'ഇങ്ങനെ പറയാം:',
    quickKeysPrompt: 'എന്റെ താക്കോൽ എവിടെ?',
    quickMusicPrompt: 'ഭക്തിഗാനം വെയ്ക്കൂ',
    quickScamPrompt: 'ഈ മെസ്സേജ് പരിശോധിക്കൂ',
    whichItemQuestion: 'ഏത് സാധനത്തെക്കുറിച്ചാണ് ചോദിക്കുന്നത്?',
    demoLoadedSpeech: 'ഡെമോ വിവരങ്ങളും രാവിലത്തെ ഗുളികയും ചേർത്തിട്ടുണ്ട്.',
    defaultKeysItem: 'താക്കോൽ',
    defaultDrawerPlace: 'മുകളിലെ വലിപ്പിൽ',
    selectedMessagePrompt: 'സന്ദേശം തിരഞ്ഞെടുത്തു. ഇനി ഇത് പരിശോധിക്കാൻ പറയൂ.',
    offlineOdiaNotice: 'ഓഫ്‌ലൈൻ മോഡ് — മികച്ച ശബ്ദത്തിനായി API കീ ചേർക്കൂ.',
    switchedLanguage: (lang) => `ശരി, ഇനി ഞാൻ ${lang}-ൽ സംസാരിക്കാം.`,
    doubleDoseTitle: 'നിൽക്കൂ! നേരത്തെ കഴിച്ചതാണ്',
    doubleDoseWarningTemplate: (med, timeAgo) =>
      `ദയവായി നിൽക്കൂ! നിങ്ങൾ ${med} ${timeAgo} മുമ്പ് കഴിച്ചതാണ്. ഇരട്ടി മരുന്ന് കഴിക്കരുത്. നിങ്ങളുടെ ശബ്ദം കേൾക്കൂ.`,
    doubleDoseRejectLabel: 'ശരി, ഞാൻ കഴിക്കില്ല',
    doubleDoseForceLabel: 'എങ്കിലും ചേർക്കൂ (ഡോക്ടർ നിർദ്ദേശം)',
    playEarlierVoiceLabel: 'എന്റെ പഴയ ശബ്ദം കേൾക്കൂ',
    confirmMedTemplate: (med) => `നിങ്ങൾ ഇപ്പോൾ ${med} കഴിച്ചു എന്ന് കുറിച്ചു വെക്കട്ടെ? ശരിയാണോ?`,
    medLoggedTemplate: (med, timeStr) => `കുറിച്ചു വെച്ചു! ${timeStr}-ന് ${med} സേവ് ചെയ്ത് പ്രിയയ്ക്ക് അയച്ചു.`,
    alreadyTakenTitle: 'ഇന്ന് നേരത്തെ കഴിച്ചതാണ്',
    alreadyTookDoNotRepeatTemplate: (med, timeAgo) =>
      `നിങ്ങൾ ${med} ഇന്ന് ${timeAgo} മുമ്പ് കഴിച്ചിട്ടുണ്ട്. ദയവായി ഇപ്പോൾ വീണ്ടും കഴിക്കരുത്.`,
    notTakenYetTitle: 'ഇന്ന് ഇതുവരെ കഴിച്ചിട്ടില്ല',
    notTakenReminderTemplate: (med) => `ഇന്ന് ഇതുവരെ ${med} കഴിച്ചതായി കാണുന്നില്ല.`,
    iJustTookItLabel: 'ഞാൻ ഇപ്പോൾ കഴിച്ചു',
    priyaMessageHeader: 'പ്രിയയുടെ സന്ദേശം',
    yesTookItLabel: 'അതെ, കഴിച്ചു',
    remindLaterLabel: 'പിന്നീട് ഓർമ്മിപ്പിക്കൂ',
    snoozeReply: 'ശരി, കുറച്ചു കഴിഞ്ഞ് വീണ്ടും ഓർമ്മിപ്പിക്കാം.',
    showDocTitle: 'സ്മൃതിയെ രേഖ കാണിക്കൂ',
    takePhotoLabel: 'ഫോട്ടോ എടുക്കൂ / അപ്‌ലോഡ് ചെയ്യൂ',
    logThisMedLabel: 'ഈ മരുന്ന് ഇപ്പോൾ ചേർക്കൂ',
    readAgainBtnLabel: 'വീണ്ടും വായിക്കൂ',
    doneBtnLabel: 'കഴിഞ്ഞു',
    readingDocWait: 'രേഖ വായിക്കുകയാണ്...',
    sosTitle: 'സഹായം അയക്കുന്നു',
    sosReassurance: 'ശാന്തമായി ഇരിക്കൂ. ഞാൻ പ്രിയയ്ക്ക് ഇപ്പോൾ തന്നെ സന്ദേശം അയച്ചിട്ടുണ്ട്. പ്രിയയെയോ ആംബുലൻസിനെയോ വിളിക്കാൻ താഴെ അമർത്തൂ.',
    callPriyaNowLabel: 'പ്രിയയെ ഇപ്പോൾ വിളിക്കൂ',
    call108Label: '108 ആംബുലൻസ് വിളിക്കൂ',
    cancelSosLabel: 'ഞാൻ ഇപ്പോൾ സുഖമായിരിക്കുന്നു (SOS നിർത്തുക)',
    sosCancelledReply: 'നിങ്ങൾ സുഖമായിരിക്കുന്നു എന്ന് കേട്ടതിൽ സന്തോഷം. പ്രിയയെ അറിയിച്ചിട്ടുണ്ട്.',
    slowerConfirmed: 'ശരി, ഇനി മുതൽ ഞാൻ കൂടുതൽ പതുക്കെ വ്യക്തമായി സംസാരിക്കാം.',
    fasterConfirmed: 'ശരി, ഇപ്പോൾ സാധാരണ വേഗതയിൽ സംസാരിക്കുകയാണ്.',
    biggerConfirmed: 'ശരി! അക്ഷരങ്ങൾ വളരെ വലുതും വ്യക്തവുമാക്കിയിട്ടുണ്ട്.',
    normalTextConfirmed: 'ശരി, അക്ഷരങ്ങൾ സാധാരണ വലുപ്പത്തിലാക്കി.',
    dailyRecapTitle: 'ഇന്നത്തെ വിവരങ്ങൾ',
    dailyRecapEmpty: 'ഇന്ന് ഇതുവരെ കാര്യങ്ങളോ മരുന്നുകളോ ഒന്നും ചേർത്തിട്ടില്ല.',
    dailyRecapTemplate: (memSummary, medSummary) =>
      `ഇന്ന് നിങ്ങൾ ${memSummary} പറഞ്ഞു. മരുന്നുകൾ: ${medSummary}.`,
    waterReminderBadge: '💧 വെള്ളം കുടിക്കാനുള്ള സമയം',
    waterReminderTitle: 'വെള്ളം കുടിക്കൂ',
    waterReminderPrompt: 'അമ്മേ, ഇപ്പോൾ ഒരു ഗ്ലാസ്സ് വെള്ളം കുടിക്കൂ. കുറെ നേരമായില്ലേ.',
    waterDrankBtnLabel: 'ഞാൻ വെള്ളം കുടിച്ചു',
    waterSnoozeBtnLabel: '15 മിനിറ്റിന് ശേഷം ഓർമ്മിപ്പിക്കൂ',
    waterLoggedTemplate: (count, target) =>
      `വളരെ നല്ലത്! ഇന്ന് ${count} ഗ്ലാസ്സ് വെള്ളം കുടിച്ചു (ലക്ഷ്യം ${target}).`,
    waterSnoozedReply: 'ശരി, 15 മിനിറ്റ് കഴിഞ്ഞ് വീണ്ടും ഓർമ്മിപ്പിക്കാം.',
    waterProgressLabel: (count, target) => `ഇന്ന്: ${count} / ${target} ഗ്ലാസ്സ്`,
    waterCheckTemplate: (count, target, lastTimeDesc) =>
      count === 0
        ? `ഇന്ന് ഇതുവരെ വെള്ളം കുടിച്ചത് കുറിച്ചിട്ടില്ല (ലക്ഷ്യം ${target} ഗ്ലാസ്സ്). ദയവായി കുറച്ച് വെള്ളം കുടിക്കൂ.`
        : `ഇന്ന് ഇതുവരെ ${count} ഗ్లాസ്സ് വെള്ളം കുടിച്ചു (ലക്ഷ്യം ${target})${lastTimeDesc ? `, അവസാനം ${lastTimeDesc}` : ''}.`,
    waterDailyRecapLine: (count, target) => `ഇന്ന് വെള്ളം: ${count} / ${target} ഗ്ലാസ്സ്`,
    scamDetectedTitle: 'തട്ടിപ്പ് കണ്ടെത്തി',
    suspiciousTitle: 'സംശയാസ്പദമായ സന്ദേശം',
    safeTitle: 'സുരക്ഷിതമാണ്',
    whyLabel: 'കാരണം:',
    senderLabel: 'അയച്ചത്:',
    alertSentPriyaNote: 'പ്രിയയ്ക്ക് അറിയിപ്പ് അയച്ചു',
    doneBackLabel: 'ശരി / തിരികെ',
    playMyVoiceAgainLabel: 'എന്റെ ശബ്ദം വീണ്ടും കേൾക്കൂ',
    playingVoiceLabel: 'നിങ്ങളുടെ ശബ്ദം കേൾക്കുന്നു...',
    readSavedNoteAgainLabel: 'സേവ് ചെയ്ത കുറിപ്പ് വീണ്ടും കേൾക്കൂ',
    playingNoteLabel: 'വായിക്കുന്നു...',
    demoSampleNotice: 'ഡെമോ മാതൃക — സ്വന്തം ശബ്ദം കേൾക്കാൻ സംസാരിച്ച് സേവ് ചെയ്യൂ',
    recordedPrefix: 'റെക്കോർഡ് സമയം:',
    savedNotePrefix: 'സേവ് ചെയ്ത സമയം:',
    sosCalmBadge: 'ശാന്തമായിരിക്കൂ',
    hintExamples: [
      'എന്റെ താക്കോൽ എവിടെയാണ്?',
      'ഞാൻ ബിപി ഗുളിക കഴിച്ചു',
      'ഈ മെസ്സേജ് പരിശോധിക്കൂ'
    ]
  }
};
