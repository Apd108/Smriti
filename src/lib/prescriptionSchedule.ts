import {
  LanguageCode,
  MedicineDoseLog,
  PrescriptionRule,
  PrescriptionSlot
} from '../types';

export type NextDoseStatus =
  | 'due_now'
  | 'upcoming_today'
  | 'upcoming_today_with_missed_earlier'
  | 'missed_today_next_tomorrow'
  | 'completed_today';

export interface NextDoseComputation {
  status: NextDoseStatus;
  rule: PrescriptionRule;
  currentSlot: PrescriptionSlot | null;
  nextSlot: PrescriptionSlot;
  nextSlotTime: Date;
  isNextSlotTomorrow: boolean;
  countdownMinutes: number;
  countdownText: string;
  takenSlotsCount: number;
  missedSlots: PrescriptionSlot[];
  lastTakenLog: MedicineDoseLog | null;
  safetyNote: string;
}

export interface LocalizedScheduleCardView {
  statusBadge: string;
  slotSummary: string;
  nextDoseHighlight: string;
  safetyNote: string;
  spokenText: string;
}

/**
 * Matches Demo Prescription & Medicine Strip artwork (SampleDocumentArtwork.tsx) 100% verbatim:
 * Dr. R. Mohanty, MD:
 * 1. Tab. Metformin 500mg — 1-0-1 (After Meals)
 * 2. Tab. Amlodipine 5mg (AMLONG-5) — 1-0-0 (Morning / after breakfast)
 */
export const DEFAULT_DEMO_PRESCRIPTIONS: PrescriptionRule[] = [
  {
    medicineKey: 'bp_tablet',
    medicineName: 'Amlodipine 5mg (BP Tablet)',
    doctorName: 'Dr. R. Mohanty, MD',
    patternCode: '1-0-0 (OD)',
    slots: [
      {
        label: 'morning',
        hour: 8,
        minute: 0,
        mealTiming: 'after_food'
      }
    ],
    sourceDocId: 'prescription',
    notes: '1 Tablet daily in the morning after breakfast',
    updatedAt: 0
  },
  {
    medicineKey: 'sugar_tablet',
    medicineName: 'Metformin 500mg (Sugar Tablet)',
    doctorName: 'Dr. R. Mohanty, MD',
    patternCode: '1-0-1 (BD)',
    slots: [
      {
        label: 'morning',
        hour: 8,
        minute: 0,
        mealTiming: 'after_food'
      },
      {
        label: 'night',
        hour: 20,
        minute: 0,
        mealTiming: 'after_food'
      }
    ],
    sourceDocId: 'prescription',
    notes: '1 Tablet morning and night after meals',
    updatedAt: 0
  }
];

function sortSlotsChronologically(slots: PrescriptionSlot[]): PrescriptionSlot[] {
  return [...slots].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
}

function getSlotWindow(slot: PrescriptionSlot): 'morning' | 'afternoon' | 'evening_night' {
  if (slot.hour < 12) return 'morning';
  if (slot.hour < 17) return 'afternoon';
  return 'evening_night';
}

function getLogWindow(takenAt: number): 'morning' | 'afternoon' | 'evening_night' {
  const hour = new Date(takenAt).getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening_night';
}

export function formatSlotClock(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
}

export function formatDateClock(date: Date): string {
  return formatSlotClock(date.getHours(), date.getMinutes());
}

export function formatCountdownText(minutes: number, language: LanguageCode): string {
  const clamped = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(clamped / 60);
  const mins = clamped % 60;

  switch (language) {
    case 'hi-IN':
      return hrs > 0 ? `${hrs} घंटे ${mins} मिनट में` : `${mins} मिनट में`;
    case 'or-IN':
      return hrs > 0 ? `${hrs} ଘଣ୍ଟା ${mins} ମିନିଟରେ` : `${mins} ମିନିଟରେ`;
    case 'ml-IN':
      return hrs > 0 ? `${hrs} മണിക്കൂർ ${mins} മിനിറ്റിനുള്ളിൽ` : `${mins} മിനിറ്റിനുള്ളിൽ`;
    case 'ta-IN':
      return hrs > 0 ? `${hrs} மணி ${mins} நிமிடத்தில்` : `${mins} நிமிடத்தில்`;
    case 'te-IN':
      return hrs > 0 ? `${hrs} గంట ${mins} నిమిషాల్లో` : `${mins} నిమిషాల్లో`;
    case 'bn-IN':
      return hrs > 0 ? `${hrs} ঘণ্টা ${mins} মিনিটে` : `${mins} মিনিটে`;
    case 'mr-IN':
      return hrs > 0 ? `${hrs} तास ${mins} मिनिटांत` : `${mins} मिनिटांत`;
    default:
      return hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
  }
}

export function formatCountdownShortEn(minutes: number): string {
  const clamped = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return hrs > 0 ? (mins > 0 ? `in ${hrs}h ${mins}m` : `in ${hrs}h`) : `in ${mins}m`;
}

function getSlotLabelText(
  label: PrescriptionSlot['label'],
  language: LanguageCode
): string {
  const map: Record<LanguageCode, Record<PrescriptionSlot['label'], string>> = {
    'hi-IN': {
      morning: 'सुबह',
      afternoon: 'दोपहर',
      evening: 'शाम',
      night: 'रात',
      bedtime: 'सोते समय'
    },
    'or-IN': {
      morning: 'ସକାଳେ',
      afternoon: 'ମଧ୍ୟାହ୍ନରେ',
      evening: 'ସନ୍ଧ୍ୟାରେ',
      night: 'ରାତିରେ',
      bedtime: 'ଶୋଇବା ପୂର୍ବରୁ'
    },
    'ml-IN': {
      morning: 'രാവിലെ',
      afternoon: 'ഉച്ചയ്ക്ക്',
      evening: 'വൈകിട്ട്',
      night: 'രാത്രി',
      bedtime: 'ഉറങ്ങുന്നതിന് മുമ്പ്'
    },
    'ta-IN': {
      morning: 'காலை',
      afternoon: 'மதியம்',
      evening: 'மாலை',
      night: 'இரவு',
      bedtime: 'தூங்கும் முன்'
    },
    'te-IN': {
      morning: 'ఉదయం',
      afternoon: 'మధ్యాహ్నం',
      evening: 'సాయంత్రం',
      night: 'రాత్రి',
      bedtime: 'పడుకునే ముందు'
    },
    'bn-IN': {
      morning: 'সকালে',
      afternoon: 'দুপুরে',
      evening: 'বিকেলে',
      night: 'রাতে',
      bedtime: 'ঘুমানোর আগে'
    },
    'mr-IN': {
      morning: 'सकाळी',
      afternoon: 'दुपारी',
      evening: 'संध्याकाळी',
      night: 'रात्री',
      bedtime: 'झोपण्यापूर्वी'
    },
    'en-IN': {
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      night: 'Night',
      bedtime: 'Bedtime'
    }
  };
  return (map[language] || map['hi-IN'])[label];
}

function getMealTimingText(
  mealTiming: PrescriptionSlot['mealTiming'],
  isMorning: boolean,
  language: LanguageCode
): string {
  const map: Record<LanguageCode, Record<PrescriptionSlot['mealTiming'], string>> = {
    'hi-IN': {
      before_food: 'खाने से पहले',
      after_food: isMorning ? 'नाश्ते के बाद' : 'खाने के बाद',
      empty_stomach: 'खाली पेट',
      bedtime: 'सोते समय',
      any: 'कभी भी'
    },
    'or-IN': {
      before_food: 'ଖାଇବା ପୂର୍ବରୁ',
      after_food: isMorning ? 'ଜଳଖିଆ ପରେ' : 'ଖାଇବା ପରେ',
      empty_stomach: 'ଖାଲି ପେଟରେ',
      bedtime: 'ଶୋଇବା ବେଳେ',
      any: 'ଯେକୌଣସି ସମୟରେ'
    },
    'ml-IN': {
      before_food: 'ഭക്ഷണത്തിന് മുമ്പ്',
      after_food: isMorning ? 'പ്രഭാതഭക്ഷണത്തിന് ശേഷം' : 'ഭക്ഷണത്തിന് ശേഷം',
      empty_stomach: 'വെറും വയറ്റിൽ',
      bedtime: 'ഉറങ്ങുന്നതിന് മുമ്പ്',
      any: 'എപ്പോൾ വേണമെങ്കിലും'
    },
    'ta-IN': {
      before_food: 'உணவுக்கு முன்',
      after_food: isMorning ? 'காலை உணவுக்குப் பின்' : 'உணவுக்குப் பின்',
      empty_stomach: 'வெறும் வயிற்றில்',
      bedtime: 'தூங்கும் முன்',
      any: 'எப்போது வேண்டுமானாலும்'
    },
    'te-IN': {
      before_food: 'భోజనానికి ముందు',
      after_food: isMorning ? 'టిఫిన్ తర్వాత' : 'భోజనం తర్వాత',
      empty_stomach: 'ఖాళీ కడుపుతో',
      bedtime: 'పడుకునే ముందు',
      any: 'ఎప్పుడైనా'
    },
    'bn-IN': {
      before_food: 'খাওয়ার আগে',
      after_food: isMorning ? 'সকালের খাবারের পর' : 'খাওয়ার পর',
      empty_stomach: 'খালি পেটে',
      bedtime: 'ঘুমানোর আগে',
      any: 'যেকোনো সময়'
    },
    'mr-IN': {
      before_food: 'जेवणापूर्वी',
      after_food: isMorning ? 'नाश्त्यानंतर' : 'जेवणानंतर',
      empty_stomach: 'उपाशीपोटी',
      bedtime: 'झोपताना',
      any: 'केव्हाही'
    },
    'en-IN': {
      before_food: 'before food',
      after_food: isMorning ? 'after breakfast' : 'after food',
      empty_stomach: 'empty stomach',
      bedtime: 'at bedtime',
      any: 'anytime'
    }
  };
  return (map[language] || map['hi-IN'])[mealTiming];
}

function getTomorrowWord(language: LanguageCode): string {
  switch (language) {
    case 'hi-IN':
      return 'कल';
    case 'or-IN':
      return 'ଆସନ୍ତାକାଲି';
    case 'ml-IN':
      return 'നാളെ';
    case 'ta-IN':
      return 'நாளை';
    case 'te-IN':
      return 'రేపు';
    case 'bn-IN':
      return 'আগামীকাল';
    case 'mr-IN':
      return 'उद्या';
    case 'en-IN':
    default:
      return 'tomorrow';
  }
}

export function getMedicineLocalizedShortName(
  medicineKey: string,
  fallbackName: string,
  language: LanguageCode
): string {
  const byLang: Record<LanguageCode, Record<string, string>> = {
    'hi-IN': {
      bp_tablet: 'बीपी की दवाई (Amlodipine 5mg)',
      sugar_tablet: 'शुगर की दवाई (Metformin 500mg)',
      thyroid_tablet: 'थायराइड की दवाई',
      heart_tablet: 'दिल की दवाई'
    },
    'or-IN': {
      bp_tablet: 'ବିପି ବଟିକା (Amlodipine 5mg)',
      sugar_tablet: 'ସୁଗାର ଔଷଧ (Metformin 500mg)',
      thyroid_tablet: 'ଥାଇରଏଡ୍ ବଟିକା',
      heart_tablet: 'ହାର୍ଟ ଔଷଧ'
    },
    'ml-IN': {
      bp_tablet: 'ബി.പി ഗുളിക (Amlodipine 5mg)',
      sugar_tablet: 'ഷുഗർ ഗുളിക (Metformin 500mg)',
      thyroid_tablet: 'തൈറോയ്ഡ് ഗുളിക',
      heart_tablet: 'ഹൃദയ ഗുളിക'
    },
    'ta-IN': {
      bp_tablet: 'பிபி மாத்திரை (Amlodipine 5mg)',
      sugar_tablet: 'சர்க்கரை மாத்திரை (Metformin 500mg)',
      thyroid_tablet: 'தைராய்டு மாத்திரை',
      heart_tablet: 'இதய மாத்திரை'
    },
    'te-IN': {
      bp_tablet: 'బీపీ మందు (Amlodipine 5mg)',
      sugar_tablet: 'షుగర్ మందు (Metformin 500mg)',
      thyroid_tablet: 'థైరాయిడ్ మందు',
      heart_tablet: 'గుండె మందు'
    },
    'bn-IN': {
      bp_tablet: 'বিপি ওষুধ (Amlodipine 5mg)',
      sugar_tablet: 'সুগারের ওষুধ (Metformin 500mg)',
      thyroid_tablet: 'থাইরয়েড ওষুধ',
      heart_tablet: 'হার্টের ওষুধ'
    },
    'mr-IN': {
      bp_tablet: 'बीपीची गोळी (Amlodipine 5mg)',
      sugar_tablet: 'शुगरची गोळी (Metformin 500mg)',
      thyroid_tablet: 'थायरॉईड गोळी',
      heart_tablet: 'हृदयाची गोळी'
    },
    'en-IN': {
      bp_tablet: 'BP Tablet (Amlodipine 5mg)',
      sugar_tablet: 'Sugar Tablet (Metformin 500mg)',
      thyroid_tablet: 'Thyroid Tablet',
      heart_tablet: 'Heart Tablet'
    }
  };
  return byLang[language]?.[medicineKey] || fallbackName;
}

/**
 * Deterministic Next-Dose Calculator connecting Doctor's Prescription, live clock, and today's medicine logs.
 */
export function computeNextDose(
  rule: PrescriptionRule,
  todayLogs: MedicineDoseLog[],
  now: Date = new Date()
): NextDoseComputation {
  const orderedSlots = sortSlotsChronologically(
    rule.slots.length > 0
      ? rule.slots
      : [{ label: 'morning', hour: 8, minute: 0, mealTiming: 'after_food' }]
  );

  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  const dayEnd = dayStart + 24 * 3600 * 1000;

  const matchingTodayLogs = [...todayLogs]
    .filter((log) => {
      if (log.takenAt < dayStart || log.takenAt >= dayEnd) return false;
      if (rule.medicineKey === 'general_medicine') return true;
      return log.medicineKey === rule.medicineKey;
    })
    .sort((a, b) => a.takenAt - b.takenAt);

  const usedLogIds = new Set<string>();
  const untakenSlots: PrescriptionSlot[] = [];
  let takenCount = 0;

  for (const slot of orderedSlots) {
    const expectedWindow = getSlotWindow(slot);
    const matchedLog = matchingTodayLogs.find(
      (log) => !usedLogIds.has(log.id) && getLogWindow(log.takenAt) === expectedWindow
    );
    if (matchedLog) {
      usedLogIds.add(matchedLog.id);
      takenCount += 1;
    } else {
      untakenSlots.push(slot);
    }
  }

  const lastTakenLog =
    matchingTodayLogs.length > 0
      ? matchingTodayLogs[matchingTodayLogs.length - 1]
      : null;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Case 1: ALL scheduled slots completed today -> Tomorrow at first slot
  if (untakenSlots.length === 0) {
    const firstSlot = orderedSlots[0];
    const tomorrowDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      firstSlot.hour,
      firstSlot.minute,
      0,
      0
    );
    const diffMins = Math.round((tomorrowDate.getTime() - now.getTime()) / 60000);
    return {
      status: 'completed_today',
      rule,
      currentSlot: null,
      nextSlot: firstSlot,
      nextSlotTime: tomorrowDate,
      isNextSlotTomorrow: true,
      countdownMinutes: Math.max(0, diffMins),
      countdownText: formatCountdownShortEn(diffMins),
      takenSlotsCount: takenCount,
      missedSlots: [],
      lastTakenLog,
      safetyNote: ''
    };
  }

  // Classify untaken slots against current clock
  const missedSlots: PrescriptionSlot[] = [];
  let dueSlot: PrescriptionSlot | null = null;
  let upcomingSlot: PrescriptionSlot | null = null;

  for (const slot of untakenSlots) {
    const slotMins = slot.hour * 60 + slot.minute;
    const minutesUntilSlot = slotMins - nowMinutes;

    if (minutesUntilSlot >= -90 && minutesUntilSlot <= 45) {
      if (!dueSlot) dueSlot = slot;
    } else if (minutesUntilSlot > 45) {
      if (!upcomingSlot) upcomingSlot = slot;
    } else {
      // minutesUntilSlot < -90 -> missed slot window today
      missedSlots.push(slot);
    }
  }

  // Case 2: Untaken slot currently DUE NOW (-90m .. +45m)
  if (dueSlot) {
    const nextSlotTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      dueSlot.hour,
      dueSlot.minute,
      0,
      0
    );
    const safetyNote =
      missedSlots.length > 0
        ? `Earlier ${missedSlots[0].label} dose was not logged — take only this single scheduled dose now (do not double up).`
        : '';
    return {
      status: 'due_now',
      rule,
      currentSlot: dueSlot,
      nextSlot: dueSlot,
      nextSlotTime,
      isNextSlotTomorrow: false,
      countdownMinutes: 0,
      countdownText: 'Due now',
      takenSlotsCount: takenCount,
      missedSlots,
      lastTakenLog,
      safetyNote
    };
  }

  // Case 3: Upcoming untaken slot later today (> 45 mins away)
  if (upcomingSlot) {
    const nextSlotTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      upcomingSlot.hour,
      upcomingSlot.minute,
      0,
      0
    );
    const diffMins = Math.round((nextSlotTime.getTime() - now.getTime()) / 60000);
    if (missedSlots.length > 0) {
      const missed = missedSlots[0];
      const missedClock = formatSlotClock(missed.hour, missed.minute);
      const nextClock = formatSlotClock(upcomingSlot.hour, upcomingSlot.minute);
      return {
        status: 'upcoming_today_with_missed_earlier',
        rule,
        currentSlot: null,
        nextSlot: upcomingSlot,
        nextSlotTime,
        isNextSlotTomorrow: false,
        countdownMinutes: diffMins,
        countdownText: formatCountdownShortEn(diffMins),
        takenSlotsCount: takenCount,
        missedSlots,
        lastTakenLog,
        safetyNote: `${missed.label} (${missedClock}) dose was not logged today. Next scheduled dose is ${upcomingSlot.label} at ${nextClock} — please do not take 2 pills together.`
      };
    }
    return {
      status: 'upcoming_today',
      rule,
      currentSlot: null,
      nextSlot: upcomingSlot,
      nextSlotTime,
      isNextSlotTomorrow: false,
      countdownMinutes: diffMins,
      countdownText: formatCountdownShortEn(diffMins),
      takenSlotsCount: takenCount,
      missedSlots: [],
      lastTakenLog,
      safetyNote: ''
    };
  }

  // Case 4: All remaining untaken slots today were already missed -> Next scheduled dose is tomorrow
  const firstSlot = orderedSlots[0];
  const tomorrowDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    firstSlot.hour,
    firstSlot.minute,
    0,
    0
  );
  const diffMins = Math.round((tomorrowDate.getTime() - now.getTime()) / 60000);
  const nowClock = formatDateClock(now);
  const rxClock = formatSlotClock(firstSlot.hour, firstSlot.minute);
  const mealPhrase =
    firstSlot.mealTiming === 'after_food'
      ? firstSlot.hour < 12
        ? 'after breakfast'
        : 'after meals'
      : firstSlot.mealTiming === 'empty_stomach'
      ? 'on an empty stomach'
      : firstSlot.mealTiming === 'before_food'
      ? 'before food'
      : '';

  return {
    status: 'missed_today_next_tomorrow',
    rule,
    currentSlot: null,
    nextSlot: firstSlot,
    nextSlotTime: tomorrowDate,
    isNextSlotTomorrow: true,
    countdownMinutes: Math.max(0, diffMins),
    countdownText: formatCountdownShortEn(diffMins),
    takenSlotsCount: takenCount,
    missedSlots,
    lastTakenLog,
    safetyNote: `It is ${nowClock} now. Your prescription says ${firstSlot.label} at ${rxClock}${
      mealPhrase ? ' ' + mealPhrase : ''
    }. Your next scheduled dose is tomorrow at ${rxClock} — please check with your doctor or Priya before taking a late dose.`
  };
}

/**
 * Formats localized card labels, highlights, safety notes, and natural spoken output across all 7 languages.
 */
export function formatScheduleSpeech(
  comp: NextDoseComputation,
  rule: PrescriptionRule,
  language: LanguageCode,
  now: Date = new Date()
): LocalizedScheduleCardView {
  const orderedSlots = sortSlotsChronologically(rule.slots);
  const medLabel = getMedicineLocalizedShortName(rule.medicineKey, rule.medicineName, language);
  const nowClock = formatDateClock(now);
  const nextSlotClock = formatSlotClock(comp.nextSlot.hour, comp.nextSlot.minute);
  const nextSlotPeriod = getSlotLabelText(comp.nextSlot.label, language);
  const nextMeal = getMealTimingText(
    comp.nextSlot.mealTiming,
    comp.nextSlot.hour < 12,
    language
  );
  const tomorrowWord = getTomorrowWord(language);
  const countdownLocal = formatCountdownText(comp.countdownMinutes, language);

  const slotSummaryParts = orderedSlots.map((s) => {
    const sTime = formatSlotClock(s.hour, s.minute);
    const sPeriod = getSlotLabelText(s.label, language);
    const sMeal = getMealTimingText(s.mealTiming, s.hour < 12, language);
    return `${sPeriod} ${sTime} • ${sMeal}`;
  });
  const slotSummary = slotSummaryParts.join('  |  ');

  const statusBadges: Record<LanguageCode, Record<NextDoseStatus, string>> = {
    'hi-IN': {
      due_now: '⏰ अभी खुराक का समय है',
      upcoming_today: '🕒 आज अगली खुराक बाकी है',
      upcoming_today_with_missed_earlier: '⚠️ पहले की खुराक छूटी • अगली आज',
      missed_today_next_tomorrow: '⚠️ आज की खुराक का समय निकल गया',
      completed_today: '✓ आज की खुराक पूरी हो चुकी है'
    },
    'or-IN': {
      due_now: '⏰ ଏବେ ଔଷଧ ଖାଇବା ସମୟ ହୋଇଛି',
      upcoming_today: '🕒 ଆଜି ପରବର୍ତ୍ତୀ ଡୋଜ୍ ଅଛି',
      upcoming_today_with_missed_earlier: '⚠️ ପୂର୍ବ ଡୋଜ୍ ଛାଡ଼ିଯାଇଛି • ପରବର୍ତ୍ତୀ ଆଜି',
      missed_today_next_tomorrow: '⚠️ ଆଜିର ଡୋଜ୍ ସମୟ ଗଡ଼ିଯାଇଛି',
      completed_today: '✓ ଆଜିର ଔଷଧ ଖାଇସାରିଛନ୍ତି'
    },
    'ml-IN': {
      due_now: '⏰ ഇപ്പോൾ മരുന്ന് കഴിക്കേണ്ട സമയമാണ്',
      upcoming_today: '🕒 ഇന്ന് അടുത്ത ഡോസ് വരാനുണ്ട്',
      upcoming_today_with_missed_earlier: '⚠️ നേരത്തെയുള്ള ഡോസ് വിട്ടുപോയി • അടുത്തത് ഇന്ന്',
      missed_today_next_tomorrow: '⚠️ ഇന്നത്തെ ഡോസ് സമയം കഴിഞ്ഞു',
      completed_today: '✓ ഇന്നത്തെ മരുന്ന് പൂർത്തിയായി'
    },
    'ta-IN': {
      due_now: '⏰ இப்போது மாத்திரை நேரம்',
      upcoming_today: '🕒 இன்று அடுத்த வேளை உள்ளது',
      upcoming_today_with_missed_earlier: '⚠️ முந்தைய வேளை தவறியது • அடுத்து இன்று',
      missed_today_next_tomorrow: '⚠️ இன்றைய வேளை நேரம் முடிந்தது',
      completed_today: '✓ இன்றைய மாத்திரை முடிந்தது'
    },
    'te-IN': {
      due_now: '⏰ ఇప్పుడు మందు వేసుకునే సమయం',
      upcoming_today: '🕒 ఈరోజు తదుపరి మోతాదు ఉంది',
      upcoming_today_with_missed_earlier: '⚠️ ఉదయం మోతాదు మిస్ అయింది • తదుపరి ఈరోజే',
      missed_today_next_tomorrow: '⚠️ ఈరోజు సమయం దాటిపోయింది',
      completed_today: '✓ ఈరోజు మందు పూర్తయింది'
    },
    'bn-IN': {
      due_now: '⏰ এখন ওষুধ খাওয়ার সময়',
      upcoming_today: '🕒 আজ পরের ডোজ বাকি আছে',
      upcoming_today_with_missed_earlier: '⚠️ আগের ডোজ বাদ পড়েছে • পরেরটা আজ',
      missed_today_next_tomorrow: '⚠️ আজকের সময় পেরিয়ে গেছে',
      completed_today: '✓ আজকের সব ডোজ নেওয়া হয়েছে'
    },
    'mr-IN': {
      due_now: '⏰ आत्ता गोळी घेण्याची वेळ आहे',
      upcoming_today: '🕒 आज पुढचा डोस बाकी आहे',
      upcoming_today_with_missed_earlier: '⚠️ आधीचा डोस राहिला • पुढचा आजच',
      missed_today_next_tomorrow: '⚠️ आजची वेळ निघून गेली आहे',
      completed_today: '✓ आजचा डोस पूर्ण झाला आहे'
    },
    'en-IN': {
      due_now: '⏰ Dose due now',
      upcoming_today: '🕒 Next dose today',
      upcoming_today_with_missed_earlier: '⚠️ Earlier dose missed • Next today',
      missed_today_next_tomorrow: '⚠️ Today’s dose window passed',
      completed_today: '✓ Completed for today'
    }
  };

  const statusBadge = (statusBadges[language] || statusBadges['hi-IN'])[comp.status];

  const nextTargetPhrase = comp.isNextSlotTomorrow
    ? `${tomorrowWord} ${nextSlotPeriod} ${nextSlotClock}`
    : `${nextSlotPeriod} ${nextSlotClock}`;

  const nextDoseHighlight = (() => {
    switch (language) {
      case 'hi-IN':
        return comp.status === 'due_now'
          ? `⏰ अभी समय: ${nowClock} → अभी ले लें (${nextTargetPhrase})`
          : `⏰ अभी: ${nowClock} → अगली खुराक: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'or-IN':
        return comp.status === 'due_now'
          ? `⏰ ଏବେ ସମୟ: ${nowClock} → ଏବେ ଖାଆନ୍ତୁ (${nextTargetPhrase})`
          : `⏰ ଏବେ: ${nowClock} → ପରବର୍ତ୍ତୀ ଡୋଜ୍: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'ml-IN':
        return comp.status === 'due_now'
          ? `⏰ സമയം: ${nowClock} → ഇപ്പോൾ കഴിക്കാം (${nextTargetPhrase})`
          : `⏰ ഇപ്പോൾ: ${nowClock} → അടുത്ത ഡോസ്: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'ta-IN':
        return comp.status === 'due_now'
          ? `⏰ நேரம்: ${nowClock} → இப்போது சாப்பிடலாம் (${nextTargetPhrase})`
          : `⏰ இப்போது: ${nowClock} → அடுத்த வேளை: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'te-IN':
        return comp.status === 'due_now'
          ? `⏰ సమయం: ${nowClock} → ఇప్పుడు వేసుకోండి (${nextTargetPhrase})`
          : `⏰ ఇప్పుడు: ${nowClock} → తదుపరి మోతాదు: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'bn-IN':
        return comp.status === 'due_now'
          ? `⏰ সময়: ${nowClock} → এখন খেয়ে নিন (${nextTargetPhrase})`
          : `⏰ এখন: ${nowClock} → পরের ডোজ: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'mr-IN':
        return comp.status === 'due_now'
          ? `⏰ वेळ: ${nowClock} → आत्ताच घ्या (${nextTargetPhrase})`
          : `⏰ आत्ता: ${nowClock} → पुढचा डोस: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
      case 'en-IN':
      default:
        return comp.status === 'due_now'
          ? `⏰ Time: ${nowClock} → Take now (${nextTargetPhrase})`
          : `⏰ Now: ${nowClock} → Next dose: ${nextTargetPhrase}${
              !comp.isNextSlotTomorrow ? ` (${countdownLocal})` : ''
            }`;
    }
  })();

  const lastTakenClock = comp.lastTakenLog ? formatDateClock(new Date(comp.lastTakenLog.takenAt)) : '';

  const safetyNote = (() => {
    if (comp.status === 'missed_today_next_tomorrow') {
      switch (language) {
        case 'hi-IN':
          return `अभी ${nowClock} बजे हैं। डॉक्टर के पर्चे के अनुसार ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) लेनी थी। अगली खुराक ${tomorrowWord} ${nextSlotClock} पर है — देर से गोली लेने से पहले डॉक्टर या प्रिया से पूछ लें।`;
        case 'or-IN':
          return `ଏବେ ${nowClock} ହୋଇଛି। ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ ଅନୁସାରେ ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) ଖାଇବାର ଥିଲା। ପରବର୍ତ୍ତୀ ଡୋଜ୍ ${tomorrowWord} ${nextSlotClock}ରେ ଅଛି — ବିଳମ୍ବିତ ଡୋଜ୍ ନେବା ପୂର୍ବରୁ ଡାକ୍ତର ବା ପ୍ରିୟାଙ୍କୁ ପଚାରନ୍ତୁ।`;
        case 'ml-IN':
          return `ഇപ്പോൾ സമയം ${nowClock} ആണ്. ഡോക്ടറുടെ കുറിപ്പടി പ്രകാരം ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) ആയിരുന്നു സമയം. അടുത്ത ഡോസ് ${tomorrowWord} ${nextSlotClock}-നാണ് — വൈകി ഗുളിക കഴിക്കുന്നതിന് മുമ്പ് ഡോക്ടറോടോ പ്രിയയോടോ ചോദിക്കൂ.`;
        case 'ta-IN':
          return `இப்போது நேரம் ${nowClock}. மருத்துவர் சீட்டின்படி ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) சாப்பிட வேண்டும். அடுத்த வேளை ${tomorrowWord} ${nextSlotClock}-க்கு உள்ளது — தாமதமாக எடுக்கும் முன் மருத்துவர் அல்லது பிரியாவிடம் கேளுங்கள்.`;
        case 'te-IN':
          return `ఇప్పుడు సమయం ${nowClock} అయింది. డాక్టర్ ప్రిస్క్రిప్షన్ ప్రకారం ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) వేసుకోవాలి. తదుపరి మోతాదు ${tomorrowWord} ${nextSlotClock}కి ఉంది — ఆలస్యంగా వేసుకునే ముందు డాక్టర్ లేదా ప్రియాని అడగండి.`;
        case 'bn-IN':
          return `এখন ${nowClock} বাজে। ডাক্তারের প্রেসক্রিপশন অনুযায়ী ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) খাওয়ার কথা ছিল। পরের ডোজ ${tomorrowWord} ${nextSlotClock}-য় — দেরিতে ওষুধ খাওয়ার আগে ডাক্তার বা প্রিয়াকে জিজ্ঞাসা করুন।`;
        case 'mr-IN':
          return `आत्ता ${nowClock} वाजले आहेत. डॉक्टरांच्या चिठ्ठीनुसार ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}) घ्यायची होती. पुढचा डोस ${tomorrowWord} ${nextSlotClock} वाजता आहे — उशिरा गोळी घेण्यापूर्वी डॉक्टर किंवा प्रियाला विचारा.`;
        case 'en-IN':
        default:
          return `It is ${nowClock}. Per your doctor's prescription, the dose was at ${nextSlotPeriod} ${nextSlotClock} (${nextMeal}). Next dose is ${tomorrowWord} at ${nextSlotClock} — please ask your doctor or Priya before taking a late dose.`;
      }
    }
    if (comp.status === 'upcoming_today_with_missed_earlier' && comp.missedSlots.length > 0) {
      const mSlot = comp.missedSlots[0];
      const mPeriod = getSlotLabelText(mSlot.label, language);
      const mClock = formatSlotClock(mSlot.hour, mSlot.minute);
      switch (language) {
        case 'hi-IN':
          return `${mPeriod} (${mClock}) की खुराक नोट नहीं हुई है। कृपया दो गोलियां साथ न लें — आज ${nextSlotPeriod} ${nextSlotClock} पर केवल एक खुराक लें या प्रिया से पूछें।`;
        case 'or-IN':
          return `${mPeriod} (${mClock}) ଡୋଜ୍ ଲେଖା ହୋଇନାହିଁ। ଦୟାକରି ଦୁଇଟି ବଟିକା ଏକାଠି ଖାଆନ୍ତୁ ନାହିଁ — ଆଜି ${nextSlotPeriod} ${nextSlotClock}ରେ ଗୋଟିଏ ଡୋଜ୍ ନିଅନ୍ତୁ ବା ପ୍ରିୟାଙ୍କୁ ପଚାରନ୍ତୁ।`;
        case 'ml-IN':
          return `${mPeriod} (${mClock}) ഡോസ് കുറിച്ചിട്ടില്ല. ദയവായി രണ്ട് ഗുളിക ഒരുമിച്ച് കഴിക്കരുത് — ഇന്ന് ${nextSlotPeriod} ${nextSlotClock}-ന് ഒരു ഡോസ് മാത്രം എടുക്കുക അല്ലെങ്കിൽ പ്രിയയോട് ചോദിക്കൂ.`;
        case 'ta-IN':
          return `${mPeriod} (${mClock}) வேளை பதிவு செய்யப்படவில்லை. தயவுசெய்து இரண்டு மாத்திரை சேர்த்து எடுக்காதீர்கள் — இன்று ${nextSlotPeriod} ${nextSlotClock}-க்கு ஒரு வேளை மட்டும் எடுக்கவும்.`;
        case 'te-IN':
          return `${mPeriod} (${mClock}) మోతాదు నమోదు కాలేదు. దయచేసి రెండు మాత్రలు కలిపి వేసుకోవద్దు — ఈరోజు ${nextSlotPeriod} ${nextSlotClock}కి ఒకటే వేసుకోండి.`;
        case 'bn-IN':
          return `${mPeriod} (${mClock}) ডোজ লেখা হয়নি। দয়া করে একসাথে দুটি ট্যাবলেট খাবেন না — আজ ${nextSlotPeriod} ${nextSlotClock}-য় কেবল একটি ডোজ নিন।`;
        case 'mr-IN':
          return `${mPeriod} (${mClock}) डोस नोंदवलेला नाही. कृपया दोन गोळ्या एकत्र घेऊ नका — आज ${nextSlotPeriod} ${nextSlotClock} वाजता एकच गोळी घ्या.`;
        case 'en-IN':
        default:
          return `The ${mPeriod} (${mClock}) dose was not logged. Please do not double up — take only one dose at ${nextSlotPeriod} ${nextSlotClock} today.`;
      }
    }
    if (comp.status === 'due_now' && comp.missedSlots.length > 0) {
      switch (language) {
        case 'hi-IN':
          return 'पहले की खुराक छूटी है, इसलिए अभी केवल एक ही गोली लें (दोगुनी न लें)।';
        case 'or-IN':
          return 'ପୂର୍ବ ଡୋଜ୍ ଛାଡ଼ିଯାଇଛି, ତେଣୁ ଏବେ କେବଳ ଗୋଟିଏ ବଟିକା ହିଁ ଖାଆନ୍ତୁ।';
        case 'ml-IN':
          return 'നേരത്തെയുള്ള ഡോസ് വിട്ടുപോയതിനാൽ ഇപ്പോൾ ഒരു ഗുളിക മാത്രം കഴിക്കുക.';
        case 'ta-IN':
          return 'முந்தைய வேளை தவறியதால் இப்போது ஒரு மாத்திரை மட்டும் எடுத்துக்கொள்ளுங்கள்.';
        case 'te-IN':
          return 'ముందటి మోతాదు మిస్ అయినందున ఇప్పుడు ఒక మాత్ర మాత్రమే వేసుకోండి.';
        case 'bn-IN':
          return 'আগের ডোজ বাদ পড়েছে, তাই এখন কেবল একটিই ওষুধ খাবেন।';
        case 'mr-IN':
          return 'आधीचा डोस राहिला असल्याने आत्ता फक्त एकच गोळी घ्या.';
        case 'en-IN':
        default:
          return 'An earlier dose was missed, so please take only one tablet now (do not double up).';
      }
    }
    return '';
  })();

  const spokenText = (() => {
    if (comp.status === 'completed_today') {
      switch (language) {
        case 'hi-IN':
          return `अभी ${nowClock} बजे हैं। आपने आज ${lastTakenClock} पर ${medLabel} ले ली है। ${rule.doctorName} के पर्चे (${rule.patternCode}) के अनुसार आज की खुराक पूरी हो गई है — अगली खुराक ${nextTargetPhrase} (${nextMeal}) है।`;
        case 'or-IN':
          return `ଏବେ ${nowClock} ହୋଇଛି। ଆପଣ ଆଜି ${lastTakenClock}ରେ ${medLabel} ଖାଇସାରିଛନ୍ତି। ${rule.doctorName}ଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ (${rule.patternCode}) ଅନୁସାରେ ପରବର୍ତ୍ତୀ ଡୋଜ୍ ${nextTargetPhrase} (${nextMeal}) ଅଟେ।`;
        case 'ml-IN':
          return `ഇപ്പോൾ സമയം ${nowClock} ആണ്. നിങ്ങൾ ഇന്ന് ${lastTakenClock}-ന് ${medLabel} കഴിച്ചു. ${rule.doctorName}-യുടെ കുറിപ്പടി (${rule.patternCode}) പ്രകാരം അടുത്ത ഡോസ് ${nextTargetPhrase} (${nextMeal}) ആണ്.`;
        case 'ta-IN':
          return `இப்போது நேரம் ${nowClock}. இன்று ${lastTakenClock}-க்கு ${medLabel} சாப்பிட்டுவிட்டீர்கள். ${rule.doctorName} சீட்டுப்படி (${rule.patternCode}) அடுத்த வேளை ${nextTargetPhrase} (${nextMeal}) ஆகும்.`;
        case 'te-IN':
          return `ఇప్పుడు సమయం ${nowClock}. మీరు ఈరోజు ${lastTakenClock}కి ${medLabel} వేసుకున్నారు. ${rule.doctorName} ప్రిస్క్రిప్షన్ (${rule.patternCode}) ప్రకారం తదుపరి మోతాదు ${nextTargetPhrase} (${nextMeal}).`;
        case 'bn-IN':
          return `এখন ${nowClock} বাজে। আপনি আজ ${lastTakenClock}-য় ${medLabel} খেয়েছেন। ${rule.doctorName}-এর প্রেসক্রিপশন (${rule.patternCode}) অনুযায়ী পরের ডোজ ${nextTargetPhrase} (${nextMeal})।`;
        case 'mr-IN':
          return `आत्ता ${nowClock} वाजले आहेत. तुम्ही आज ${lastTakenClock} वाजता ${medLabel} घेतली आहे. ${rule.doctorName} यांच्या चिठ्ठीनुसार (${rule.patternCode}) पुढचा डोस ${nextTargetPhrase} (${nextMeal}) आहे.`;
        case 'en-IN':
        default:
          return `It is ${nowClock}. You took ${medLabel} today at ${lastTakenClock}. Per ${rule.doctorName}'s prescription (${rule.patternCode}), today's doses are complete — next dose is ${nextTargetPhrase} (${nextMeal}).`;
      }
    }

    if (comp.status === 'due_now') {
      switch (language) {
        case 'hi-IN':
          return `अभी ${nowClock} बजे हैं। ${rule.doctorName} के पर्चे (${rule.patternCode}) के अनुसार ${medLabel} लेने का समय हो गया है — ${nextTargetPhrase}, ${nextMeal}।`;
        case 'or-IN':
          return `ଏବେ ${nowClock} ହୋଇଛି। ${rule.doctorName}ଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ (${rule.patternCode}) ଅନୁସାରେ ଏବେ ${medLabel} ଖାଇବା ସମୟ ହୋଇଛି — ${nextTargetPhrase}, ${nextMeal}।`;
        case 'ml-IN':
          return `ഇപ്പോൾ സമയം ${nowClock} ആണ്. ${rule.doctorName}-യുടെ കുറിപ്പടി (${rule.patternCode}) പ്രകാരം ഇപ്പോൾ ${medLabel} കഴിക്കേണ്ട സമയമാണ് — ${nextTargetPhrase}, ${nextMeal}.`;
        case 'ta-IN':
          return `இப்போது நேரம் ${nowClock}. ${rule.doctorName} சீட்டுப்படி (${rule.patternCode}) இப்போது ${medLabel} சாப்பிட வேண்டிய நேரம் — ${nextTargetPhrase}, ${nextMeal}.`;
        case 'te-IN':
          return `ఇప్పుడు సమయం ${nowClock}. ${rule.doctorName} ప్రిస్క్రిప్షన్ (${rule.patternCode}) ప్రకారం ఇప్పుడు ${medLabel} వేసుకునే సమయం — ${nextTargetPhrase}, ${nextMeal}.`;
        case 'bn-IN':
          return `এখন ${nowClock} বাজে। ${rule.doctorName}-এর প্রেসক্রিপশন (${rule.patternCode}) অনুযায়ী এখন ${medLabel} খাওয়ার সময় হয়েছে — ${nextTargetPhrase}, ${nextMeal}।`;
        case 'mr-IN':
          return `आत्ता ${nowClock} वाजले आहेत. ${rule.doctorName} यांच्या चिठ्ठीनुसार (${rule.patternCode}) आत्ता ${medLabel} घेण्याची वेळ झाली आहे — ${nextTargetPhrase}, ${nextMeal}.`;
        case 'en-IN':
        default:
          return `It is ${nowClock}. Per ${rule.doctorName}'s prescription (${rule.patternCode}), it is time for ${medLabel} — ${nextTargetPhrase}, ${nextMeal}.`;
      }
    }

    if (comp.status === 'missed_today_next_tomorrow') {
      return safetyNote;
    }

    // upcoming_today or upcoming_today_with_missed_earlier
    const baseUpcoming = (() => {
      switch (language) {
        case 'hi-IN':
          return `अभी ${nowClock} बजे हैं। ${rule.doctorName} के पर्चे (${rule.patternCode}) के अनुसार ${medLabel} की अगली खुराक ${nextTargetPhrase} (${countdownLocal}), ${nextMeal} है।`;
        case 'or-IN':
          return `ଏବେ ${nowClock} ହୋଇଛି। ${rule.doctorName}ଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ (${rule.patternCode}) ଅନୁସାରେ ${medLabel}ର ପରବର୍ତ୍ତୀ ଡୋଜ୍ ${nextTargetPhrase} (${countdownLocal}), ${nextMeal} ଅଟେ।`;
        case 'ml-IN':
          return `ഇപ്പോൾ സമയം ${nowClock} ആണ്. ${rule.doctorName}-യുടെ കുറിപ്പടി (${rule.patternCode}) പ്രകാരം ${medLabel}-യുടെ അടുത്ത ഡോസ് ${nextTargetPhrase} (${countdownLocal}), ${nextMeal} ആണ്.`;
        case 'ta-IN':
          return `இப்போது நேரம் ${nowClock}. ${rule.doctorName} சீட்டுப்படி (${rule.patternCode}) ${medLabel} அடுத்த வேளை ${nextTargetPhrase} (${countdownLocal}), ${nextMeal} ஆகும்.`;
        case 'te-IN':
          return `ఇప్పుడు సమయం ${nowClock}. ${rule.doctorName} ప్రిస్క్రిప్షన్ (${rule.patternCode}) ప్రకారం ${medLabel} తదుపరి మోతాదు ${nextTargetPhrase} (${countdownLocal}), ${nextMeal}.`;
        case 'bn-IN':
          return `এখন ${nowClock} বাজে। ${rule.doctorName}-এর প্রেসক্রিপশন (${rule.patternCode}) অনুযায়ী ${medLabel}-এর পরের ডোজ ${nextTargetPhrase} (${countdownLocal}), ${nextMeal}।`;
        case 'mr-IN':
          return `आत्ता ${nowClock} वाजले आहेत. ${rule.doctorName} यांच्या चिठ्ठीनुसार (${rule.patternCode}) ${medLabel} चा पुढचा डोस ${nextTargetPhrase} (${countdownLocal}), ${nextMeal} आहे.`;
        case 'en-IN':
        default:
          return `It is ${nowClock}. Per ${rule.doctorName}'s prescription (${rule.patternCode}), the next dose of ${medLabel} is ${nextTargetPhrase} (${countdownLocal}), ${nextMeal}.`;
      }
    })();

    return safetyNote ? `${baseUpcoming} ${safetyNote}` : baseUpcoming;
  })();

  return {
    statusBadge,
    slotSummary,
    nextDoseHighlight,
    safetyNote,
    spokenText
  };
}

export function getDoctorRxHeaderLabel(language: LanguageCode): string {
  switch (language) {
    case 'hi-IN':
      return 'डॉक्टर का पर्चा';
    case 'or-IN':
      return 'ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପସନ୍';
    case 'ml-IN':
      return 'ഡോക്ടറുടെ കുറിപ്പടി';
    case 'ta-IN':
      return 'மருத்துவர் சீட்டு';
    case 'te-IN':
      return 'డాక్టర్ ప్రిస్క్రిప్షన్';
    case 'bn-IN':
      return 'ডাক্তারের প্রেসক্রিপশন';
    case 'mr-IN':
      return 'डॉक्टरांची चिठ्ठी';
    case 'en-IN':
    default:
      return "Doctor's Prescription";
  }
}

export type FullScheduleItemStatus =
  | 'TAKE_TONIGHT'
  | 'DUE_NOW'
  | 'TAKEN'
  | 'NOT_NEEDED_TONIGHT'
  | 'UPCOMING';

export interface FullScheduleItem {
  rule: PrescriptionRule;
  localizedName: string;
  status: FullScheduleItemStatus;
  statusPill: string;
  nightSlotTimeLabel?: string;
}

export interface FullPrescriptionScheduleEvaluation {
  queryMode: 'bedtime' | 'all_today';
  items: FullScheduleItem[];
  hasTakeTonight: boolean;
  hasDueNow: boolean;
  dueMedicineRule: PrescriptionRule | null;
  spokenText: string;
}

function ruleHasNightSlot(rule: PrescriptionRule): PrescriptionSlot | null {
  const nightSlot = rule.slots.find(
    (s) => s.label === 'night' || s.label === 'bedtime' || s.hour >= 18
  );
  if (nightSlot) return nightSlot;

  const p = (rule.patternCode || '').trim().toUpperCase();
  const numericMatch = p.match(/^(\d)-(\d)-(\d)(?:-(\d))?/);
  if (numericMatch) {
    const nightCount = Number(numericMatch[3] || 0) + Number(numericMatch[4] || 0);
    if (nightCount > 0) {
      return { label: 'night', hour: 20, minute: 0, mealTiming: 'after_food' };
    }
    return null;
  }
  if (/\b(TDS|QID|BD|BID|HS|BEDTIME|NOCTE|NIGHT)\b/i.test(p)) {
    return { label: 'night', hour: 20, minute: 0, mealTiming: 'after_food' };
  }
  return null;
}

function formatLocalizedMealTimingShort(
  mealTiming: PrescriptionSlot['mealTiming'],
  language: LanguageCode | 'en'
): string {
  if (mealTiming === 'before_food' || mealTiming === 'empty_stomach') {
    switch (language) {
      case 'or-IN': return 'ଖାଇବା ପୂର୍ବରୁ';
      case 'te-IN': return 'భోజనానికి ముందు';
      case 'ml-IN': return 'ഭക്ഷണത്തിന് മുമ്പ്';
      case 'ta-IN': return 'சாப்பாட்டுக்கு முன்';
      case 'bn-IN': return 'খাওয়ার আগে';
      case 'mr-IN': return 'जेवणापूर्वी';
      case 'en': return 'before food';
      case 'hi-IN':
      default: return 'खाने से पहले';
    }
  }
  if (mealTiming === 'bedtime') {
    switch (language) {
      case 'or-IN': return 'ଶୋଇବା ପୂର୍ବରୁ';
      case 'te-IN': return 'పడుకునే ముందు';
      case 'ml-IN': return 'ഉറങ്ങുന്നതിന് മുമ്പ്';
      case 'ta-IN': return 'தூங்கும் முன்';
      case 'bn-IN': return 'ঘুমানোর আগে';
      case 'mr-IN': return 'झोपण्यापूर्वी';
      case 'en': return 'at bedtime';
      case 'hi-IN':
      default: return 'सोने से पहले';
    }
  }
  switch (language) {
    case 'or-IN': return 'ଖାଇବା ପରେ';
    case 'te-IN': return 'భోజనం తర్వాత';
    case 'ml-IN': return 'ഭക്ഷണത്തിന് ശേഷം';
    case 'ta-IN': return 'சாப்பிட்ட பிறகு';
    case 'bn-IN': return 'খাবারের পর';
    case 'mr-IN': return 'जेवणानंतर';
    case 'en': return 'after food';
    case 'hi-IN':
    default: return 'खाने के बाद';
  }
}

function formatFullScheduleStatusPill(
  status: FullScheduleItemStatus,
  timeLabel: string,
  mealLabel: string,
  language: LanguageCode | 'en'
): string {
  switch (status) {
    case 'TAKE_TONIGHT':
      switch (language) {
        case 'or-IN': return `ରାତିରେ ନିଅନ୍ତୁ (${mealLabel}) • ${timeLabel}`;
        case 'te-IN': return `రాత్రి వేసుకోండి (${mealLabel}) • ${timeLabel}`;
        case 'ml-IN': return `രാത്രി കഴിക്കണം (${mealLabel}) • ${timeLabel}`;
        case 'ta-IN': return `இரவு சாப்பிடவும் (${mealLabel}) • ${timeLabel}`;
        case 'bn-IN': return `রাতে খাবেন (${mealLabel}) • ${timeLabel}`;
        case 'mr-IN': return `रात्री घ्या (${mealLabel}) • ${timeLabel}`;
        case 'en': return `Take tonight ${mealLabel} • ${timeLabel}`;
        case 'hi-IN':
        default: return `रात में लें (${mealLabel}) • ${timeLabel}`;
      }
    case 'DUE_NOW':
      switch (language) {
        case 'or-IN': return `ଏବେ ନେବାର ଅଛି • ${timeLabel}`;
        case 'te-IN': return `ఇప్పుడు వేసుకోవాలి • ${timeLabel}`;
        case 'ml-IN': return `ഇപ്പോൾ കഴിക്കണം • ${timeLabel}`;
        case 'ta-IN': return `இப்போது சாப்பிடவும் • ${timeLabel}`;
        case 'bn-IN': return `এখনই খেতে হবে • ${timeLabel}`;
        case 'mr-IN': return `आत्ता घ्यायची वेळ • ${timeLabel}`;
        case 'en': return `Due now • ${timeLabel}`;
        case 'hi-IN':
        default: return `अभी लेने का समय • ${timeLabel}`;
      }
    case 'TAKEN':
      switch (language) {
        case 'or-IN': return '✓ ଆଜି ନେଇ ସାରିଛନ୍ତି';
        case 'te-IN': return '✓ ఈరోజు వేసుకున్నారు';
        case 'ml-IN': return '✓ ഇന്ന് കഴിച്ചു';
        case 'ta-IN': return '✓ இன்று எடுத்தாயிற்று';
        case 'bn-IN': return '✓ আজ খেয়েছেন';
        case 'mr-IN': return '✓ आज घेतली आहे';
        case 'en': return '✓ Taken today';
        case 'hi-IN':
        default: return '✓ आज ले चुके हैं';
      }
    case 'NOT_NEEDED_TONIGHT':
      switch (language) {
        case 'or-IN': return 'କେବଳ ସକାଳ • ରାତିରେ ଦରକାର ନାହିଁ';
        case 'te-IN': return 'ఉదయం మాత్రమే • రాత్రి అవసరం లేదు';
        case 'ml-IN': return 'രാവിലെ മാത്രം • രാത്രി വേണ്ട';
        case 'ta-IN': return 'காலையில் மட்டும் • இரவு தேவையில்லை';
        case 'bn-IN': return 'শুধু সকালে • রাতে দরকার নেই';
        case 'mr-IN': return 'फक्त सकाळी • रात्री नको';
        case 'en': return 'Morning only • Not needed tonight';
        case 'hi-IN':
        default: return 'सिर्फ सुबह • रात में नहीं';
      }
    case 'UPCOMING':
    default:
      switch (language) {
        case 'or-IN': return `ପରବର୍ତ୍ତୀ • ${timeLabel}`;
        case 'te-IN': return `తర్వాత • ${timeLabel}`;
        case 'ml-IN': return `അടുത്തത് • ${timeLabel}`;
        case 'ta-IN': return `அடுத்தது • ${timeLabel}`;
        case 'bn-IN': return `পরের ডোজ • ${timeLabel}`;
        case 'mr-IN': return `पुढचा डोस • ${timeLabel}`;
        case 'en': return `Next • ${timeLabel}`;
        case 'hi-IN':
        default: return `अगली खुराक • ${timeLabel}`;
      }
  }
}

/**
 * Evaluate every active prescription rule against today's logs for bedtime or full-day queries.
 * Returns per-medicine statuses and a warm, localized spoken summary across all 7 languages + English.
 */
export function evaluateFullPrescriptionSchedule(
  rules: PrescriptionRule[],
  todayLogs: MedicineDoseLog[],
  queryMode: 'bedtime' | 'all_today' = 'bedtime',
  now: Date = new Date(),
  language: LanguageCode | 'en' = 'hi-IN'
): FullPrescriptionScheduleEvaluation {
  const effectiveLang: LanguageCode = language === 'en' ? 'hi-IN' : language;
  const tonightCutoff = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    17,
    0,
    0,
    0
  ).getTime();

  const items: FullScheduleItem[] = rules.map((rule) => {
    const localizedName = getMedicineLocalizedShortName(
      rule.medicineKey,
      rule.medicineName,
      effectiveLang
    );

    if (queryMode === 'bedtime') {
      const nightSlot = ruleHasNightSlot(rule);
      if (!nightSlot) {
        return {
          rule,
          localizedName,
          status: 'NOT_NEEDED_TONIGHT',
          statusPill: formatFullScheduleStatusPill('NOT_NEEDED_TONIGHT', '', '', language)
        };
      }

      const takenTonight = todayLogs.some(
        (log) =>
          (log.medicineKey === rule.medicineKey || log.medicineKey === 'general_medicine') &&
          log.takenAt >= tonightCutoff
      );
      const timeLabel = formatSlotClock(nightSlot.hour, nightSlot.minute);
      const mealLabel = formatLocalizedMealTimingShort(nightSlot.mealTiming, language);
      const status: FullScheduleItemStatus = takenTonight ? 'TAKEN' : 'TAKE_TONIGHT';

      return {
        rule,
        localizedName,
        status,
        statusPill: formatFullScheduleStatusPill(status, timeLabel, mealLabel, language),
        nightSlotTimeLabel: timeLabel
      };
    }

    const comp = computeNextDose(rule, todayLogs, now);
    const timeLabel = formatSlotClock(comp.nextSlot.hour, comp.nextSlot.minute);
    const mealLabel = formatLocalizedMealTimingShort(comp.nextSlot.mealTiming, language);
    let status: FullScheduleItemStatus = 'UPCOMING';
    if (comp.status === 'completed_today') {
      status = 'TAKEN';
    } else if (comp.status === 'due_now') {
      status = comp.nextSlot.hour >= 18 ? 'TAKE_TONIGHT' : 'DUE_NOW';
    }
    return {
      rule,
      localizedName,
      status,
      statusPill: formatFullScheduleStatusPill(status, timeLabel, mealLabel, language),
      nightSlotTimeLabel: timeLabel
    };
  });

  const takeList = items.filter((i) => i.status === 'TAKE_TONIGHT' || i.status === 'DUE_NOW');
  const takenList = items.filter((i) => i.status === 'TAKEN');
  const notNeededList = items.filter((i) => i.status === 'NOT_NEEDED_TONIGHT');
  const upcomingList = items.filter((i) => i.status === 'UPCOMING');

  const joinNames = (arr: FullScheduleItem[]) => arr.map((i) => i.localizedName).join(', ');
  const takeNames = joinNames(takeList);
  const takenNames = joinNames(takenList);
  const notNeededNames = joinNames(notNeededList);
  const upcomingNames = joinNames(upcomingList);

  const spokenText = (() => {
    if (items.length === 0) {
      switch (language) {
        case 'or-IN': return 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ ସେଭ୍ ହୋଇନାହିଁ।';
        case 'te-IN': return 'ఇంకా డాక్టర్ ప్రిస్క్రిప్షన్ సేవ్ కాలేదు.';
        case 'ml-IN': return 'ഡോക്ടറുടെ കുറിപ്പടി ഇതുവരെ ചേർത്തിട്ടില്ല.';
        case 'ta-IN': return 'டாக்டர் சீட்டு இன்னும் சேமிக்கப்படவில்லை.';
        case 'bn-IN': return 'এখনও কোনো ডাক্তারের প্রেসক্রিপশন সেভ করা হয়নি।';
        case 'mr-IN': return 'अजून डॉक्टरांची चिठ्ठी सेव्ह केलेली नाही.';
        case 'en': return 'No doctor prescription is saved yet.';
        case 'hi-IN':
        default: return 'अभी तक डॉक्टर का कोई पर्चा सेव नहीं है।';
      }
    }

    switch (language) {
      case 'or-IN': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`ରାତିରେ ଖାଇବା ପରେ ${takeNames} ନେବାର ଅଛି।`);
        if (takenList.length) parts.push(`${takenNames} ଆଜି ନେଇସାରିଛନ୍ତି।`);
        if (notNeededList.length) parts.push(`${notNeededNames} କେବଳ ସକାଳ ପାଇଁ, ରାତିରେ ନେବା ଦରକାର ନାହିଁ।`);
        if (upcomingList.length && !takeList.length) parts.push(`ପରବର୍ତ୍ତୀ ଔଷଧ: ${upcomingNames}।`);
        return parts.join(' ');
      }
      case 'te-IN': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`రాత్రి భోజనం తర్వాత ${takeNames} వేసుకోవాలి.`);
        if (takenList.length) parts.push(`${takenNames} ఈరోజు ఇప్పటికే వేసుకున్నారు.`);
        if (notNeededList.length) parts.push(`${notNeededNames} ఉదయం మాత్రమే, రాత్రికి అవసరం లేదు.`);
        if (upcomingList.length && !takeList.length) parts.push(`తదుపరి మందు: ${upcomingNames}.`);
        return parts.join(' ');
      }
      case 'ml-IN': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`രാത്രി ഭക്ഷണത്തിന് ശേഷം ${takeNames} കഴിക്കണം.`);
        if (takenList.length) parts.push(`${takenNames} ഇന്ന് ഇതിനകം കഴിച്ചു.`);
        if (notNeededList.length) parts.push(`${notNeededNames} രാവിലെ മാത്രം, രാത്രി വേണ്ട.`);
        if (upcomingList.length && !takeList.length) parts.push(`അടുത്ത മരുന്ന്: ${upcomingNames}.`);
        return parts.join(' ');
      }
      case 'ta-IN': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`இரவு சாப்பிட்ட பிறகு ${takeNames} சாப்பிட வேண்டும்.`);
        if (takenList.length) parts.push(`${takenNames} இன்று எடுத்தாயிற்று.`);
        if (notNeededList.length) parts.push(`${notNeededNames} காலையில் மட்டும், இரவு தேவையில்லை.`);
        if (upcomingList.length && !takeList.length) parts.push(`அடுத்த மருந்து: ${upcomingNames}.`);
        return parts.join(' ');
      }
      case 'bn-IN': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`রাতের খাবারের পর ${takeNames} খেতে হবে।`);
        if (takenList.length) parts.push(`${takenNames} আজ ইতিমধ্যে খেয়েছেন।`);
        if (notNeededList.length) parts.push(`${notNeededNames} শুধু সকালে, রাতে দরকার নেই।`);
        if (upcomingList.length && !takeList.length) parts.push(`পরের ওষুধ: ${upcomingNames}।`);
        return parts.join(' ');
      }
      case 'mr-IN': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`रात्री जेवणानंतर ${takeNames} घ्यायची आहे.`);
        if (takenList.length) parts.push(`${takenNames} आज घेतली आहे.`);
        if (notNeededList.length) parts.push(`${notNeededNames} फक्त सकाळसाठी, रात्री नको.`);
        if (upcomingList.length && !takeList.length) parts.push(`पुढचे औषध: ${upcomingNames}.`);
        return parts.join(' ');
      }
      case 'en': {
        const parts: string[] = [];
        if (takeList.length) parts.push(`Please take ${takeNames} tonight after food.`);
        if (takenList.length) parts.push(`You have already taken ${takenNames} today.`);
        if (notNeededList.length) parts.push(`${notNeededNames} is morning-only and not needed tonight.`);
        if (upcomingList.length && !takeList.length) parts.push(`Upcoming: ${upcomingNames}.`);
        return parts.join(' ');
      }
      case 'hi-IN':
      default: {
        const parts: string[] = [];
        if (takeList.length) parts.push(`रात के खाने के बाद ${takeNames} लेनी है।`);
        if (takenList.length) parts.push(`${takenNames} आज ले चुके हैं।`);
        if (notNeededList.length) parts.push(`${notNeededNames} सिर्फ सुबह के लिए है, रात में नहीं चाहिए।`);
        if (upcomingList.length && !takeList.length) parts.push(`अगली दवाई: ${upcomingNames}।`);
        return parts.join(' ');
      }
    }
  })();

  return {
    queryMode,
    items,
    hasTakeTonight: items.some((i) => i.status === 'TAKE_TONIGHT'),
    hasDueNow: items.some((i) => i.status === 'DUE_NOW'),
    dueMedicineRule: takeList[0]?.rule || null,
    spokenText
  };
}
