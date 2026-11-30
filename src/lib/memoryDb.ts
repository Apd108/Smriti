import {
  HydrationSettings,
  HydrationSummary,
  LanguageCode,
  MedicineDoseLog,
  MedicineKey,
  MemoryItem,
  PrescriptionRule
} from '../types';
import { DEFAULT_DEMO_PRESCRIPTIONS } from './prescriptionSchedule';

const DB_NAME = 'smriti_memories_db';
const DB_VERSION = 4;
const STORE_NAME = 'memories';
const MEDICINE_STORE_NAME = 'medicine_logs';
const PRESCRIPTION_STORE_NAME = 'prescription_rules';
const HYDRATION_STORE_NAME = 'hydration_logs';
const HYDRATION_SETTINGS_KEY = 'smriti_hydration_settings';
const DEFAULT_WATER_TARGET = 8;
const RX_CLEARED_FLAG = 'smriti_rx_cleared';

// Canonical synonym dictionary across all 7 Indian languages & English code-mix
export const SYNONYM_MAP: Record<string, string[]> = {
  keys: [
    'keys', 'key', 'chaabi', 'chabi', 'chaavi', 'chavi', 'kunji', 'chawi', 'saavi',
    'taalam', 'killi', 'thaakkol', 'thakkol', 'chavi', 'chabi-kathi', 'house keys',
    'छपी', 'चबी', 'चाबी', 'चावी', 'சாவி', 'తాళం', 'తాళాలు', 'చావి', 'ଚାବି', 'ଛାବି', 'ଚାଭି', 'চাবি', 'किल्ली',
    'താക്കോൽ', 'താക്കോല്', 'താക്കോലു', 'ചാവി'
  ],
  glasses: [
    'glasses', 'specs', 'spectacles', 'chashma', 'chasma', 'ainak', 'kannadi', 'kannada',
    'kalladdalu', 'kallajodu', 'choshma', 'चश्मा', 'ऐनक', 'கண்ணாடி', 'కళ్ళద్దాలు', 'চশমা', 'चष्मा', 'ଚଷମା',
    'കണ്ണട'
  ],
  'BP tablet': [
    'bp_tablet', 'bptablet', 'bp', 'blood pressure', 'amlong', 'amlodipine', 'telmisartan',
    'bp tablet', 'bp pill', 'bp medicine', 'bp ki dawai', 'bp dawai', 'bp gulika', 'bp maathirai', 'bp mandu',
    'ବିପି', 'ବି.ପି', 'ബിപി', 'ബി.പി', 'बीपी', 'बी.पी', 'रक्तचाप', 'பிபி', 'బీపీ', 'বিপি'
  ],
  sugar_tablet: [
    'sugar_tablet', 'sugartablet', 'sugar', 'diabetes', 'metformin', 'sugar tablet',
    'sugar pill', 'sugar medicine', 'sugar ki dawai', 'शुगर', 'मधुमेह', 'ସୁଗାର', 'ମଧୁମେହ',
    'ഷുഗർ', 'പ്രമേഹം', 'சர்க்கரை', 'షుగర్', 'সুগার', 'साखर'
  ],
  thyroid_tablet: [
    'thyroid_tablet', 'thyroidtablet', 'thyroid', 'thyronorm', 'eltroxin', 'थायराइड',
    'ଥାଇରଏଡ୍', 'തൈറോയ്ഡ്', 'தைராய்டு', 'థైరాయిడ్', 'থাইরয়েড'
  ],
  heart_tablet: [
    'heart_tablet', 'hearttablet', 'heart', 'ecosprin', 'aspirin', 'cardiac',
    'दिल', 'हृदय', 'ହାର୍ଟ', 'ହୃଦୟ', 'ഹൃദയം', 'ഇതയം', 'இதயம்', 'గుండె', 'হার্ট'
  ],
  general_medicine: [
    'general_medicine', 'tablet', 'medicine', 'dawai', 'dawa', 'goli', 'pill', 'meds',
    'marunthu', 'maathirai', 'mandu', 'oushadh', 'aushadh', 'ausadha', 'gulika', 'marunnu', 'batika',
    'दवाई', 'दवा', 'गोली', 'गोलियाँ', 'टैबलेट', 'மருந்து', 'மாத்திரை', 'டேப்லெட்', 'మందు', 'మాత్ర', 'టాబ్లెట్',
    'ওষুধ', 'ট্যাবলেট', 'औषध', 'गोळी', 'ଔଷଧ', 'ବଟିକା', 'ଟାବଲେଟ୍', 'ଟାବଲେଟ', 'ପିଲ୍',
    'ഗുളിക', 'മരുന്ന്', 'ടാബ്‌ലെറ്റ്', 'ടാബ്ലറ്റ്'
  ],
  wallet: [
    'wallet', 'purse', 'batua', 'batwa', 'paisa', 'money', 'cash',
    'बटुआ', 'पर्स', 'பணப்பை', 'పర్సు', 'పర్స్', 'মানিব্যাগ', 'पाकीट', 'ମନିବ୍ୟାଗ', 'ପର୍ସ', 'പേഴ്സ്', 'പണം', 'ബാഗ്'
  ],
  phone: [
    'phone', 'mobile', 'charger', 'smartphone',
    'फ़ोन', 'मोबाइल', 'चार्जर', 'போன்', 'ఫోన్', 'ఛార్జర్', 'ফোন', 'फोन', 'ଫୋନ୍', 'ଚାର୍ଜର', 'ഫോൺ', 'മൊബൈൽ'
  ],
  remote: [
    'remote', 'tv remote', 'रिमोट', 'ரிமோட்', 'రిమోట్', 'রিমোট', 'ରିମୋଟ୍', 'റിമോട്ട്'
  ],
  documents: [
    'documents', 'passbook', 'aadhaar', 'aadhar', 'card', 'paper', 'papers', 'diary', 'bank book',
    'आधार', 'पासबुक', 'कागज़', 'ஆதார்', 'పాస్బుక్', 'పుస్తకం', 'পাসবই', 'कागदपत्रे', 'ଆଧାର', 'ପାସବୁକ୍', 'രേഖകൾ', 'ആധാർ', 'പാസ്ബുക്ക്'
  ]
};

export const MEDICINE_DISPLAY_NAMES: Record<LanguageCode, Record<MedicineKey, string>> = {
  'hi-IN': {
    bp_tablet: 'बीपी की दवाई',
    sugar_tablet: 'शुगर की दवाई',
    thyroid_tablet: 'थायराइड की दवाई',
    heart_tablet: 'दिल की दवाई',
    general_medicine: 'दवाई',
    all_medicines: 'सभी दवाइयाँ'
  },
  'or-IN': {
    bp_tablet: 'ବିପି ବଟିକା',
    sugar_tablet: 'ସୁଗାର ଔଷଧ',
    thyroid_tablet: 'ଥାଇରଏଡ୍ ବଟିକା',
    heart_tablet: 'ହାର୍ଟ ଔଷଧ',
    general_medicine: 'ଔଷଧ',
    all_medicines: 'ସବୁ ଔଷଧ'
  },
  'ml-IN': {
    bp_tablet: 'ബി.പി ഗുളിക',
    sugar_tablet: 'ഷുഗർ ഗുളിക',
    thyroid_tablet: 'തൈറോയ്ഡ് ഗുളിക',
    heart_tablet: 'ഹൃദയ ഗുളിക',
    general_medicine: 'മരുന്ന്',
    all_medicines: 'എല്ലാ മരുന്നുകളും'
  },
  'ta-IN': {
    bp_tablet: 'பிபி மாத்திரை',
    sugar_tablet: 'சர்க்கரை மாத்திரை',
    thyroid_tablet: 'தைராய்டு மாத்திரை',
    heart_tablet: 'இதய மாத்திரை',
    general_medicine: 'மருந்து',
    all_medicines: 'எல்லா மருந்துகளும்'
  },
  'te-IN': {
    bp_tablet: 'బీపీ మందు',
    sugar_tablet: 'షుగర్ మందు',
    thyroid_tablet: 'థైరాయిడ్ మందు',
    heart_tablet: 'గుండె మందు',
    general_medicine: 'మందు',
    all_medicines: 'అన్ని మందులు'
  },
  'bn-IN': {
    bp_tablet: 'বিপি ওষুধ',
    sugar_tablet: 'সুগারের ওষুধ',
    thyroid_tablet: 'থাইরয়েড ওষুধ',
    heart_tablet: 'হার্টের ওষুধ',
    general_medicine: 'ওষুধ',
    all_medicines: 'সব ওষুধ'
  },
  'mr-IN': {
    bp_tablet: 'बीपीची गोळी',
    sugar_tablet: 'शुगरची गोळी',
    thyroid_tablet: 'थायरॉईड गोळी',
    heart_tablet: 'हृदयाची गोळी',
    general_medicine: 'औषध',
    all_medicines: 'सर्व औषधे'
  },
  'en-IN': {
    bp_tablet: 'BP Tablet',
    sugar_tablet: 'Sugar Tablet',
    thyroid_tablet: 'Thyroid Tablet',
    heart_tablet: 'Heart Tablet',
    general_medicine: 'Medicine',
    all_medicines: 'All Medicines'
  }
};

export function getMedicineDisplayName(medicineKey: MedicineKey, language: LanguageCode): string {
  const map = MEDICINE_DISPLAY_NAMES[language] || MEDICINE_DISPLAY_NAMES['hi-IN'];
  return map[medicineKey] || map.general_medicine;
}

export function normalizeWord(str: string): string {
  return str.toLowerCase().replace(/[^a-zA-Z0-9\u0900-\u0D7F]/g, '').trim();
}

export function resolveMedicineKey(text: string): MedicineKey | null {
  const lower = text.toLowerCase();
  const specificKeys: Array<{ key: MedicineKey; terms: string[] }> = [
    { key: 'bp_tablet', terms: SYNONYM_MAP['BP tablet'] },
    { key: 'sugar_tablet', terms: SYNONYM_MAP.sugar_tablet },
    { key: 'thyroid_tablet', terms: SYNONYM_MAP.thyroid_tablet },
    { key: 'heart_tablet', terms: SYNONYM_MAP.heart_tablet }
  ];

  for (const { key, terms } of specificKeys) {
    for (const term of terms) {
      if (lower.includes(term.toLowerCase())) {
        return key;
      }
    }
  }

  for (const term of SYNONYM_MAP.general_medicine) {
    if (lower.includes(term.toLowerCase())) {
      return 'general_medicine';
    }
  }

  return null;
}

export function getCanonicalItem(query: string): string {
  const normQuery = normalizeWord(query);
  if (!normQuery) return query;

  for (const [canonical, synonyms] of Object.entries(SYNONYM_MAP)) {
    if (normalizeWord(canonical) === normQuery) {
      return canonical;
    }
    for (const syn of synonyms) {
      const normSyn = normalizeWord(syn);
      if (normQuery === normSyn || normQuery.includes(normSyn) || normSyn.includes(normQuery)) {
        return canonical;
      }
    }
  }
  return query;
}

export function canonicalToItemKey(canonical: string): string {
  const norm = normalizeWord(canonical);
  if (norm === 'bptablet') return 'bp_tablet';
  return canonical.toLowerCase().replace(/\s+/g, '_');
}

function levenshteinDistance(a: string, b: string): number {
  const an = a ? a.length : 0;
  const bn = b ? b.length : 0;
  if (an === 0) return bn;
  if (bn === 0) return an;
  const matrix = Array.from({ length: bn + 1 }, (_, i) => [i]);
  for (let j = 0; j <= an; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= bn; i++) {
    for (let j = 1; j <= an; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
        );
      }
    }
  }
  return matrix[bn][an];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(MEDICINE_STORE_NAME)) {
        db.createObjectStore(MEDICINE_STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(PRESCRIPTION_STORE_NAME)) {
        db.createObjectStore(PRESCRIPTION_STORE_NAME, { keyPath: 'medicineKey' });
      }
      if (!db.objectStoreNames.contains(HYDRATION_STORE_NAME)) {
        db.createObjectStore(HYDRATION_STORE_NAME, { keyPath: 'dateKey' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

const audioCache = new Map<string, Blob>();

async function serializeAudioForStore<
  T extends { id: string; audioBlob: Blob | null; audioBuffer?: ArrayBuffer; audioMimeType?: string }
>(record: T): Promise<Omit<T, 'audioBlob'> & { audioBlob?: undefined; audioBuffer?: ArrayBuffer; audioMimeType?: string }> {
  const blob = record.audioBlob;
  if (blob instanceof Blob && blob.size > 0) {
    audioCache.set(record.id, blob);
    const audioBuffer = await blob.arrayBuffer();
    return {
      ...record,
      audioBuffer,
      audioMimeType: blob.type || 'audio/webm',
      audioBlob: undefined
    };
  }
  audioCache.delete(record.id);
  return {
    ...record,
    audioBuffer: undefined,
    audioMimeType: undefined,
    audioBlob: undefined
  };
}

function hydrateAudioRecord<
  T extends { id: string; audioBlob?: Blob | null; audioBuffer?: ArrayBuffer; audioMimeType?: string }
>(record: T): T & { audioBlob: Blob | null } {
  const cached = audioCache.get(record.id);
  if (cached instanceof Blob && cached.size > 0) {
    return { ...record, audioBlob: cached };
  }

  if (record.audioBuffer instanceof ArrayBuffer && record.audioBuffer.byteLength > 0) {
    const reconstructed = new Blob([record.audioBuffer], {
      type: record.audioMimeType || 'audio/webm'
    });
    audioCache.set(record.id, reconstructed);
    return { ...record, audioBlob: reconstructed };
  }

  if (ArrayBuffer.isView(record.audioBuffer) && record.audioBuffer.byteLength > 0) {
    const view = record.audioBuffer;
    const copy = new Uint8Array(view.byteLength);
    copy.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
    const reconstructed = new Blob([copy], {
      type: record.audioMimeType || 'audio/webm'
    });
    audioCache.set(record.id, reconstructed);
    return { ...record, audioBlob: reconstructed };
  }

  if (record.audioBlob instanceof Blob && record.audioBlob.size > 0) {
    audioCache.set(record.id, record.audioBlob);
    return { ...record, audioBlob: record.audioBlob };
  }

  return { ...record, audioBlob: null };
}

export function sortMemoriesByPriority(items: MemoryItem[]): MemoryItem[] {
  return [...items].sort((a, b) => {
    const aDemo = Boolean(a.isDemo);
    const bDemo = Boolean(b.isDemo);
    if (aDemo !== bDemo) {
      return aDemo ? 1 : -1;
    }
    return (b.timestamp || 0) - (a.timestamp || 0);
  });
}

// ---------- MEMORIES STORE ----------

export async function saveMemory(
  memory: Omit<MemoryItem, 'id' | 'timestamp'> & { id?: string; timestamp?: number }
): Promise<MemoryItem> {
  const db = await openDb();
  const canonicalSource = getCanonicalItem(memory.itemKey || memory.item);
  const resolvedItemKey = canonicalToItemKey(canonicalSource);
  const normResolvedKey = normalizeWord(resolvedItemKey);
  const normCanonical = normalizeWord(canonicalSource);

  const existingMemories = await getAllMemories();
  const matchingMemories = existingMemories.filter((m) => {
    const existingCanonical = normalizeWord(getCanonicalItem(m.itemKey || m.item));
    const existingKeyNorm = m.itemKey ? normalizeWord(m.itemKey) : '';
    const existingItemNorm = normalizeWord(m.item);
    return (
      (normCanonical && existingCanonical === normCanonical) ||
      (normResolvedKey && existingKeyNorm === normResolvedKey) ||
      (normCanonical && existingItemNorm === normCanonical)
    );
  });

  const finalItem: MemoryItem = {
    id:
      memory.id ||
      'mem_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    itemKey: resolvedItemKey,
    item: memory.item,
    place: memory.place,
    transcript: memory.transcript,
    audioBlob: memory.audioBlob instanceof Blob && memory.audioBlob.size > 0 ? memory.audioBlob : null,
    timestamp: memory.timestamp || Date.now(),
    language: memory.language,
    isDemo: memory.isDemo || false
  };

  const storableRecord = await serializeAudioForStore(finalItem);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const old of matchingMemories) {
      if (old.id !== finalItem.id) {
        store.delete(old.id);
        audioCache.delete(old.id);
      }
    }
    const putRequest = store.put(storableRecord);

    putRequest.onsuccess = () => resolve(hydrateAudioRecord(storableRecord));
    putRequest.onerror = () => reject(putRequest.error);
  });
}

export async function getAllMemories(): Promise<MemoryItem[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const getRequest = store.getAll();

    getRequest.onsuccess = () => {
      const rawItems: MemoryItem[] = getRequest.result || [];
      const items = rawItems.map((item) => hydrateAudioRecord(item));
      resolve(sortMemoriesByPriority(items));
    };

    getRequest.onerror = () => reject(getRequest.error);
  });
}

export async function getTodayMemories(): Promise<MemoryItem[]> {
  const all = await getAllMemories();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const cutoff = startOfDay.getTime();
  return all.filter((m) => m.timestamp >= cutoff);
}

export async function findMemory(
  queryItem: string,
  queryItemKey?: string
): Promise<{ matches: MemoryItem[]; exact: boolean }> {
  const all = await getAllMemories();
  if (all.length === 0) {
    return { matches: [], exact: false };
  }

  const keyInput = queryItemKey || queryItem;
  const queryCanonical = normalizeWord(getCanonicalItem(keyInput));
  const queryNorm = normalizeWord(queryItem || keyInput);
  const queryKeyNorm = queryItemKey ? normalizeWord(queryItemKey) : '';

  const exactMatches = all.filter((m) => {
    const storedKeyNorm = m.itemKey ? normalizeWord(m.itemKey) : '';
    const storedCanonical = normalizeWord(getCanonicalItem(m.itemKey || m.item));

    if (queryKeyNorm && storedKeyNorm && storedKeyNorm === queryKeyNorm) return true;
    if (queryCanonical && storedCanonical && storedCanonical === queryCanonical) return true;
    if (queryNorm && storedCanonical === queryNorm) return true;
    return false;
  });

  if (exactMatches.length > 0) {
    return { matches: sortMemoriesByPriority(exactMatches), exact: true };
  }

  const fuzzyMatches: MemoryItem[] = [];
  const seenIds = new Set<string>();

  for (const item of all) {
    const normStored = normalizeWord(item.item);
    const normKey = item.itemKey ? normalizeWord(item.itemKey) : '';
    const normTrans = normalizeWord(item.transcript);

    const isSub =
      (queryNorm &&
        (normStored.includes(queryNorm) ||
          queryNorm.includes(normStored) ||
          normTrans.includes(queryNorm))) ||
      (queryKeyNorm && (normKey.includes(queryKeyNorm) || queryKeyNorm.includes(normKey)));

    const dist = queryNorm
      ? Math.min(
          levenshteinDistance(queryNorm, normStored),
          levenshteinDistance(queryCanonical, normalizeWord(getCanonicalItem(item.item)))
        )
      : 99;

    if (isSub || dist <= 2) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        fuzzyMatches.push(item);
      }
    }
  }

  return { matches: sortMemoriesByPriority(fuzzyMatches), exact: false };
}

export async function seedDemoMemories(items: MemoryItem[]): Promise<void> {
  const db = await openDb();
  const storableItems = await Promise.all(items.map((item) => serializeAudioForStore(item)));
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const item of storableItems) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllMemories(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const keysReq = store.getAllKeys();
    keysReq.onsuccess = () => {
      for (const k of keysReq.result || []) {
        audioCache.delete(String(k));
      }
    };
    const clearRequest = store.clear();
    clearRequest.onsuccess = () => resolve();
    clearRequest.onerror = () => reject(clearRequest.error);
  });
}

// ---------- MEDICINE LOGS STORE ----------

export async function logMedicineDose(
  dose: Omit<MedicineDoseLog, 'id' | 'takenAt'> & { id?: string; takenAt?: number }
): Promise<MedicineDoseLog> {
  const db = await openDb();
  const entry: MedicineDoseLog = {
    id:
      dose.id ||
      'med_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    medicineKey: dose.medicineKey,
    displayName: dose.displayName,
    transcript: dose.transcript,
    audioBlob: dose.audioBlob instanceof Blob && dose.audioBlob.size > 0 ? dose.audioBlob : null,
    takenAt: dose.takenAt || Date.now(),
    language: dose.language,
    isDemo: dose.isDemo || false
  };

  const storableEntry = await serializeAudioForStore(entry);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDICINE_STORE_NAME, 'readwrite');
    const store = tx.objectStore(MEDICINE_STORE_NAME);
    const req = store.put(storableEntry);
    req.onsuccess = () => resolve(hydrateAudioRecord(storableEntry));
    req.onerror = () => reject(req.error);
  });
}

export async function getAllMedicineLogs(): Promise<MedicineDoseLog[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDICINE_STORE_NAME, 'readonly');
    const store = tx.objectStore(MEDICINE_STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const rawLogs: MedicineDoseLog[] = req.result || [];
      const logs = rawLogs.map((log) => hydrateAudioRecord(log));
      logs.sort((a, b) => b.takenAt - a.takenAt);
      resolve(logs);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getTodayMedicineLogs(): Promise<MedicineDoseLog[]> {
  const all = await getAllMedicineLogs();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const cutoff = startOfDay.getTime();
  return all.filter((log) => log.takenAt >= cutoff);
}

export async function getRecentMedicineDose(
  medicineKey: MedicineKey,
  windowHours = 6
): Promise<MedicineDoseLog | null> {
  const all = await getAllMedicineLogs();
  const cutoff = Date.now() - windowHours * 3600 * 1000;
  const match = all.find((log) => {
    if (log.takenAt < cutoff) return false;
    if (medicineKey === 'general_medicine') return true;
    return log.medicineKey === medicineKey;
  });
  return match || null;
}

export async function getLastMedicineDose(
  medicineKey?: MedicineKey
): Promise<MedicineDoseLog | null> {
  const today = await getTodayMedicineLogs();
  if (today.length === 0) return null;
  if (!medicineKey || medicineKey === 'general_medicine') {
    return today[0] || null;
  }
  return today.find((log) => log.medicineKey === medicineKey) || null;
}

export async function clearMedicineLogs(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDICINE_STORE_NAME, 'readwrite');
    const store = tx.objectStore(MEDICINE_STORE_NAME);
    const keysReq = store.getAllKeys();
    keysReq.onsuccess = () => {
      for (const k of keysReq.result || []) {
        audioCache.delete(String(k));
      }
    };
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function seedDemoMedicineLogs(language: LanguageCode): Promise<MedicineDoseLog[]> {
  const displayName = getMedicineDisplayName('bp_tablet', language);
  const twoHoursAgo = Date.now() - 2 * 3600 * 1000;
  const demoEntry: MedicineDoseLog = {
    id: 'demo_med_bp_morning',
    medicineKey: 'bp_tablet',
    displayName,
    transcript: `${displayName} (morning)`,
    audioBlob: null,
    takenAt: twoHoursAgo,
    language,
    isDemo: true
  };

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDICINE_STORE_NAME, 'readwrite');
    const store = tx.objectStore(MEDICINE_STORE_NAME);
    store.put(demoEntry);
    tx.oncomplete = () => resolve([demoEntry]);
    tx.onerror = () => reject(tx.error);
  });
}

function setRxClearedFlag(cleared: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (cleared) {
      localStorage.setItem(RX_CLEARED_FLAG, 'true');
    } else {
      localStorage.removeItem(RX_CLEARED_FLAG);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function isRxExplicitlyCleared(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(RX_CLEARED_FLAG) === 'true';
  } catch {
    return false;
  }
}

export async function savePrescriptionRule(rule: PrescriptionRule): Promise<void> {
  setRxClearedFlag(false);
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PRESCRIPTION_STORE_NAME, 'readwrite');
    tx.objectStore(PRESCRIPTION_STORE_NAME).put(rule);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savePrescriptionRules(rules: PrescriptionRule[]): Promise<void> {
  if (!rules || rules.length === 0) return;
  setRxClearedFlag(false);
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PRESCRIPTION_STORE_NAME, 'readwrite');
    const store = tx.objectStore(PRESCRIPTION_STORE_NAME);
    for (const rule of rules) {
      store.put(rule);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function seedDemoPrescriptions(): Promise<PrescriptionRule[]> {
  const seeded = DEFAULT_DEMO_PRESCRIPTIONS.map((rule) => ({ ...rule, slots: [...rule.slots] }));
  await savePrescriptionRules(seeded);
  return seeded;
}

export async function getAllPrescriptionRules(): Promise<PrescriptionRule[]> {
  const db = await openDb();
  const rows: PrescriptionRule[] = await new Promise((resolve, reject) => {
    const tx = db.transaction(PRESCRIPTION_STORE_NAME, 'readonly');
    const req = tx.objectStore(PRESCRIPTION_STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as PrescriptionRule[]) || []);
    req.onerror = () => reject(req.error);
  });

  if (rows.length === 0 && !isRxExplicitlyCleared()) {
    return seedDemoPrescriptions();
  }
  return rows;
}

export async function getPrescriptionRule(medicineKey: MedicineKey): Promise<PrescriptionRule | null> {
  const all = await getAllPrescriptionRules();
  if (all.length === 0) return null;
  return all.find((r) => r.medicineKey === medicineKey) || null;
}

export async function clearPrescriptionRules(): Promise<void> {
  setRxClearedFlag(true);
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PRESCRIPTION_STORE_NAME, 'readwrite');
    const req = tx.objectStore(PRESCRIPTION_STORE_NAME).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

interface DailyHydrationRow {
  dateKey: string;
  count: number;
  lastDrankAt: number | null;
}

const hydrationMemFallback = new Map<string, DailyHydrationRow>();

function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getHydrationSettings(): HydrationSettings {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(HYDRATION_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const interval = Number(parsed?.intervalMinutes);
        return {
          enabled: typeof parsed?.enabled === 'boolean' ? parsed.enabled : true,
          intervalMinutes:
            interval === 60 || interval === 120 || interval === 180 ? interval : 120
        };
      }
    }
  } catch {
    // Ignore storage read error
  }
  return { enabled: true, intervalMinutes: 120 };
}

export function saveHydrationSettings(settings: HydrationSettings): void {
  const normalized: HydrationSettings = {
    enabled: Boolean(settings.enabled),
    intervalMinutes:
      settings.intervalMinutes === 60 ||
      settings.intervalMinutes === 120 ||
      settings.intervalMinutes === 180
        ? settings.intervalMinutes
        : 120
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HYDRATION_SETTINGS_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Ignore storage write error
  }
}

export async function getTodayHydration(): Promise<HydrationSummary> {
  const dateKey = getLocalDateKey();
  try {
    const db = await openDb();
    const row: DailyHydrationRow | undefined = await new Promise((resolve, reject) => {
      const tx = db.transaction(HYDRATION_STORE_NAME, 'readonly');
      const req = tx.objectStore(HYDRATION_STORE_NAME).get(dateKey);
      req.onsuccess = () => resolve(req.result as DailyHydrationRow | undefined);
      req.onerror = () => reject(req.error);
    });
    if (row) {
      hydrationMemFallback.set(dateKey, row);
      return {
        todayCount: row.count || 0,
        lastDrankAt: row.lastDrankAt ?? null,
        targetGlasses: DEFAULT_WATER_TARGET
      };
    }
    return {
      todayCount: 0,
      lastDrankAt: null,
      targetGlasses: DEFAULT_WATER_TARGET
    };
  } catch {
    const mem = hydrationMemFallback.get(dateKey);
    return {
      todayCount: mem?.count || 0,
      lastDrankAt: mem?.lastDrankAt ?? null,
      targetGlasses: DEFAULT_WATER_TARGET
    };
  }
}

export async function logWaterGlass(
  glasses = 1
): Promise<{ todayCount: number; lastDrankAt: number }> {
  const dateKey = getLocalDateKey();
  const current = await getTodayHydration();
  const increment = Number.isFinite(glasses) ? glasses : 1;
  const nextCount = Math.max(0, current.todayCount + increment);
  const now = Date.now();
  const row: DailyHydrationRow = { dateKey, count: nextCount, lastDrankAt: now };
  hydrationMemFallback.set(dateKey, row);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HYDRATION_STORE_NAME, 'readwrite');
      tx.objectStore(HYDRATION_STORE_NAME).put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // In-memory cache already updated
  }

  return { todayCount: nextCount, lastDrankAt: now };
}

export async function seedDemoHydration(): Promise<{ todayCount: number; lastDrankAt: number }> {
  const dateKey = getLocalDateKey();
  const twoHoursAgo = Date.now() - 2 * 3600 * 1000;
  const row: DailyHydrationRow = { dateKey, count: 2, lastDrankAt: twoHoursAgo };
  hydrationMemFallback.set(dateKey, row);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HYDRATION_STORE_NAME, 'readwrite');
      tx.objectStore(HYDRATION_STORE_NAME).put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IDB fallback error
  }

  return { todayCount: 2, lastDrankAt: twoHoursAgo };
}

export async function clearHydrationLogs(): Promise<void> {
  hydrationMemFallback.clear();
  saveHydrationSettings({ enabled: true, intervalMinutes: 120 });
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HYDRATION_STORE_NAME, 'readwrite');
      const req = tx.objectStore(HYDRATION_STORE_NAME).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore IDB clear error
  }
}
