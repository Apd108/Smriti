export interface ServerPrescriptionSlot {
  label: 'morning' | 'afternoon' | 'evening' | 'night' | 'bedtime';
  hour: number;
  minute: number;
  mealTiming: 'before_food' | 'after_food' | 'empty_stomach' | 'bedtime' | 'any';
}

export interface ServerPrescriptionRule {
  medicineKey: string;
  medicineName: string;
  doctorName: string;
  patternCode: string;
  slots: ServerPrescriptionSlot[];
  sourceDocId: string;
  notes?: string;
  updatedAt: number;
}

/**
 * Matches Demo Prescription & Medicine Strip artwork verbatim.
 */
export const DEFAULT_SERVER_DEMO_PRESCRIPTIONS: ServerPrescriptionRule[] = [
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

function inferMealTiming(text: string): ServerPrescriptionSlot['mealTiming'] {
  const lower = text.toLowerCase();
  if (/empty\s*stomach|early morning|before breakfast|\bbbf\b/i.test(lower)) {
    return 'empty_stomach';
  }
  if (/before\s*(food|meal|meals|dinner|lunch|breakfast)|\bac\b/i.test(lower)) {
    return 'before_food';
  }
  if (/bedtime|\bhs\b|\bqhs\b|at\s*night before sleep/i.test(lower)) {
    return 'bedtime';
  }
  if (/after\s*(food|meal|meals|breakfast|dinner|lunch)|\bpc\b/i.test(lower)) {
    return 'after_food';
  }
  return 'after_food';
}

export function resolveRxMedicineKey(rawText: string): string {
  const lower = rawText.toLowerCase();
  if (/amlodipine|amlong|telmisartan|atenolol|losartan|\bbp\b|blood pressure/i.test(lower)) {
    return 'bp_tablet';
  }
  if (/metformin|glimepiride|glycomet|sugar|diabet|insulin/i.test(lower)) {
    return 'sugar_tablet';
  }
  if (/thyronorm|eltroxin|levothyroxine|thyroid/i.test(lower)) {
    return 'thyroid_tablet';
  }
  if (/ecosprin|aspirin|atorvastatin|clopidogrel|heart|cardiac/i.test(lower)) {
    return 'heart_tablet';
  }
  return 'general_medicine';
}

export function parseIndianRxNotation(
  patternInput: string,
  instructionInput = ''
): { patternCode: string; slots: ServerPrescriptionSlot[] } {
  const combined = `${patternInput} ${instructionInput}`.trim();
  const mealTiming = inferMealTiming(combined);
  const dashMatch = combined.match(/\b([01])\s*-\s*([01])\s*-\s*([01])\b/);

  if (dashMatch) {
    const [, mStr, aStr, nStr] = dashMatch;
    const m = mStr === '1';
    const a = aStr === '1';
    const n = nStr === '1';
    const slots: ServerPrescriptionSlot[] = [];
    if (m) slots.push({ label: 'morning', hour: 8, minute: 0, mealTiming });
    if (a) slots.push({ label: 'afternoon', hour: 13, minute: 0, mealTiming });
    if (n) {
      slots.push({
        label: mealTiming === 'bedtime' ? 'bedtime' : 'night',
        hour: mealTiming === 'bedtime' ? 22 : 20,
        minute: 0,
        mealTiming
      });
    }
    const freqCount = (m ? 1 : 0) + (a ? 1 : 0) + (n ? 1 : 0);
    const abbrev =
      freqCount === 3
        ? 'TDS'
        : freqCount === 2
        ? 'BD'
        : n && !m && !a
        ? mealTiming === 'bedtime'
          ? 'HS'
          : 'OD (Night)'
        : 'OD';
    if (slots.length > 0) {
      return {
        patternCode: `${mStr}-${aStr}-${nStr} (${abbrev})`,
        slots
      };
    }
  }

  const lower = combined.toLowerCase();
  if (/\btds\b|\btid\b|thrice|three times/i.test(lower)) {
    return {
      patternCode: '1-1-1 (TDS)',
      slots: [
        { label: 'morning', hour: 8, minute: 0, mealTiming },
        { label: 'afternoon', hour: 13, minute: 0, mealTiming },
        { label: 'night', hour: 20, minute: 0, mealTiming }
      ]
    };
  }
  if (/\bbd\b|\bbid\b|twice|two times|morning and night/i.test(lower)) {
    return {
      patternCode: '1-0-1 (BD)',
      slots: [
        { label: 'morning', hour: 8, minute: 0, mealTiming },
        { label: 'night', hour: 20, minute: 0, mealTiming }
      ]
    };
  }
  if (/\bhs\b|\bqhs\b|bedtime|night only|at night/i.test(lower)) {
    return {
      patternCode: '0-0-1 (HS)',
      slots: [
        {
          label: 'bedtime',
          hour: 22,
          minute: 0,
          mealTiming: mealTiming === 'after_food' ? 'bedtime' : mealTiming
        }
      ]
    };
  }

  const defaultMorningHour = mealTiming === 'empty_stomach' ? 7 : 8;
  return {
    patternCode: '1-0-0 (OD)',
    slots: [{ label: 'morning', hour: defaultMorningHour, minute: 0, mealTiming }]
  };
}

export function normalizeExtractedSchedules(
  rawSchedules: any,
  sourceDocId: string,
  fallbackDoctor = 'Doctor Prescription'
): ServerPrescriptionRule[] {
  if (!Array.isArray(rawSchedules)) return [];
  const now = Date.now();
  const normalized: ServerPrescriptionRule[] = [];

  for (const item of rawSchedules) {
    if (!item || typeof item !== 'object') continue;
    const medicineName = String(item.medicineName || item.name || '').trim();
    if (!medicineName) continue;

    const rawKey = String(item.medicineKey || '').trim();
    const validKeys = new Set([
      'bp_tablet',
      'sugar_tablet',
      'thyroid_tablet',
      'heart_tablet',
      'general_medicine'
    ]);
    const medicineKey = validKeys.has(rawKey)
      ? rawKey
      : resolveRxMedicineKey(`${medicineName} ${item.notes || ''}`);

    const parsedPattern = parseIndianRxNotation(
      String(item.patternCode || ''),
      `${item.mealTiming || ''} ${item.notes || ''}`
    );

    const rawSlots = Array.isArray(item.slots) ? item.slots : [];
    const validSlots: ServerPrescriptionSlot[] = [];
    for (const s of rawSlots) {
      if (!s || typeof s !== 'object') continue;
      const hour = typeof s.hour === 'number' && s.hour >= 0 && s.hour <= 23 ? Math.round(s.hour) : -1;
      const minute =
        typeof s.minute === 'number' && s.minute >= 0 && s.minute <= 59 ? Math.round(s.minute) : 0;
      const label =
        s.label === 'morning' ||
        s.label === 'afternoon' ||
        s.label === 'evening' ||
        s.label === 'night' ||
        s.label === 'bedtime'
          ? s.label
          : hour >= 17
          ? 'night'
          : hour >= 12
          ? 'afternoon'
          : 'morning';
      const mealTiming =
        s.mealTiming === 'before_food' ||
        s.mealTiming === 'after_food' ||
        s.mealTiming === 'empty_stomach' ||
        s.mealTiming === 'bedtime' ||
        s.mealTiming === 'any'
          ? s.mealTiming
          : parsedPattern.slots[0]?.mealTiming || 'after_food';
      if (hour >= 0) {
        validSlots.push({ label, hour, minute, mealTiming });
      }
    }

    const finalSlots = (validSlots.length > 0 ? validSlots : parsedPattern.slots).sort(
      (a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)
    );

    normalized.push({
      medicineKey,
      medicineName,
      doctorName: String(item.doctorName || fallbackDoctor).trim() || fallbackDoctor,
      patternCode: parsedPattern.patternCode || String(item.patternCode || '1-0-0 (OD)'),
      slots: finalSlots,
      sourceDocId,
      notes: item.notes ? String(item.notes).trim() : undefined,
      updatedAt: now
    });
  }

  return normalized;
}
