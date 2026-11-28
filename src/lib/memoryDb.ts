import { LanguageCode, MedicineDoseLog, MedicineKey, MemoryItem } from '../types';

const DB_NAME = 'smriti_memories_db';
const DB_VERSION = 2;
const STORE_NAME = 'memories';
const MEDICINE_STORE_NAME = 'medicine_logs';

// Canonical synonym dictionary across all 7 Indian languages & English code-mix
export const SYNONYM_MAP: Record<string, string[]> = {
  keys: [
    'keys', 'key', 'chaabi', 'chabi', 'chaavi', 'chavi', 'kunji', 'chawi', 'saavi',
    'taalam', 'chabi-kathi', 'killi', 'thaakkol', 'thakkol', 'chavi',
    'छपी', 'चबी', 'चाबी', 'चावी', 'சாவி', 'తాళం', 'చావి', 'ଚାବି', 'ଛାବି', 'ଚାଭି', 'চাবি', 'किल्ली',
    'താക്കോൽ', 'താക്കോല്', 'താക്കോലു', 'ചാവി'
  ],
  glasses: [
    'glasses', 'specs', 'spectacles', 'chashma', 'chasma', 'ainak', 'kannadi', 'kannada',
    'kalladdalu', 'choshma', 'चश्मा', 'ऐनक', 'கண்ணாடி', 'కళ్ళద్దాలు', 'চশমা', 'चष्मा', 'ଚଷମା',
    'കണ്ണട'
  ],
  'BP tablet': [
    'bp_tablet', 'bptablet', 'bp', 'blood pressure', 'amlong', 'amlodipine', 'telmisartan',
    'bp tablet', 'bp pill', 'bp medicine', 'bp ki dawai', 'bp dawai', 'ବିପି', 'ബിപി', 'ബി.പി',
    'बीपी', 'बी.पी', 'रक्तचाप', 'பிபி', 'బీపీ', 'বিপি'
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
    'marunthu', 'mandu', 'oushadh', 'aushadh', 'ausadha', 'gulika', 'marunnu', 'batika',
    'दवाई', 'दवा', 'गोली', 'गोलियाँ', 'மருந்து', 'மாத்திரை', 'మందు', 'మాత్ర',
    'ওষুধ', 'औषध', 'गोळी', 'ଔଷଧ', 'ବଟିକା', 'ഗുളിക', 'മരുന്ന്'
  ],
  wallet: [
    'wallet', 'purse', 'batua', 'batwa', 'paisa', 'money', 'cash',
    'बटुआ', 'பணப்பை', 'పర్సు', 'মানিব্যাগ', 'पाकीट', 'ମନିବ୍ୟାଗ', 'പേഴ്സ്', 'പണം', 'ബാഗ്'
  ],
  phone: [
    'phone', 'mobile', 'charger', 'smartphone',
    'फ़ोन', 'मोबाइल', 'போன்', 'ఫోన్', 'ফোন', 'फोन', 'ଫୋନ୍', 'ഫോൺ', 'മൊബൈൽ'
  ],
  remote: [
    'remote', 'tv remote', 'रिमोट', 'ரிமோட்', 'రిమోట్', 'রিমোট', 'ରିମୋଟ୍', 'റിമോട്ട്'
  ],
  documents: [
    'documents', 'passbook', 'aadhaar', 'aadhar', 'card', 'paper', 'papers', 'diary', 'bank book',
    'आधार', 'पासबुक', 'कागज़', 'ஆதார்', 'పుస్తకం', 'পাসবই', 'कागदपत्रे', 'ଆଧାର', 'രേഖകൾ', 'ആധാർ', 'പാസ്ബുക്ക്'
  ]
};

export const MEDICINE_DISPLAY_NAMES: Record<LanguageCode, Record<MedicineKey, string>> = {
  'hi-IN': {
    bp_tablet: 'बीपी की दवाई',
    sugar_tablet: 'शुगर की दवाई',
    thyroid_tablet: 'थायराइड की दवाई',
    heart_tablet: 'दिल की दवाई',
    general_medicine: 'दवाई'
  },
  'or-IN': {
    bp_tablet: 'ବିପି ବଟିକା',
    sugar_tablet: 'ସୁଗାର ଔଷଧ',
    thyroid_tablet: 'ଥାଇରଏଡ୍ ବଟିକା',
    heart_tablet: 'ହାର୍ଟ ଔଷଧ',
    general_medicine: 'ଔଷଧ'
  },
  'ml-IN': {
    bp_tablet: 'ബി.പി ഗുളിക',
    sugar_tablet: 'ഷുഗർ ഗുളിക',
    thyroid_tablet: 'തൈറോയ്ഡ് ഗുളിക',
    heart_tablet: 'ഹൃദയ ഗുളിക',
    general_medicine: 'മരുന്ന്'
  },
  'ta-IN': {
    bp_tablet: 'பிபி மாத்திரை',
    sugar_tablet: 'சர்க்கரை மாத்திரை',
    thyroid_tablet: 'தைராய்டு மாத்திரை',
    heart_tablet: 'இதய மாத்திரை',
    general_medicine: 'மருந்து'
  },
  'te-IN': {
    bp_tablet: 'బీపీ మందు',
    sugar_tablet: 'షుగర్ మందు',
    thyroid_tablet: 'థైరాయిడ్ మందు',
    heart_tablet: 'గుండె మందు',
    general_medicine: 'మందు'
  },
  'bn-IN': {
    bp_tablet: 'বিপি ওষুধ',
    sugar_tablet: 'সুগারের ওষুধ',
    thyroid_tablet: 'থাইরয়েড ওষুধ',
    heart_tablet: 'হার্টের ওষুধ',
    general_medicine: 'ওষুধ'
  },
  'mr-IN': {
    bp_tablet: 'बीपीची गोळी',
    sugar_tablet: 'शुगरची गोळी',
    thyroid_tablet: 'थायरॉईड गोळी',
    heart_tablet: 'हृदयाची गोळी',
    general_medicine: 'औषध'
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

// ---------- MEMORIES STORE ----------

export async function saveMemory(
  memory: Omit<MemoryItem, 'id' | 'timestamp'> & { id?: string; timestamp?: number }
): Promise<MemoryItem> {
  const db = await openDb();
  const canonicalSource = getCanonicalItem(memory.itemKey || memory.item);
  const resolvedItemKey = canonicalToItemKey(memory.itemKey || canonicalSource);

  const existingMemories = await getAllMemories();
  const existingMatch = existingMemories.find((m) => {
    const existingCanonical = normalizeWord(getCanonicalItem(m.itemKey || m.item));
    return (
      existingCanonical === normalizeWord(canonicalSource) ||
      (m.itemKey && normalizeWord(m.itemKey) === normalizeWord(resolvedItemKey))
    );
  });

  const finalItem: MemoryItem = {
    id:
      memory.id ||
      existingMatch?.id ||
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
      items.sort((a, b) => b.timestamp - a.timestamp);
      resolve(items);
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
    return { matches: exactMatches, exact: true };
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

  return { matches: fuzzyMatches, exact: false };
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
