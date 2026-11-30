import { LanguageCode, MusicActionPayload, MusicLanguageCode } from '../types';

export const CLIENT_MUSIC_GENERIC_REGEX =
  /bhajan|bhakti|song|songs|gaana|music|devotional|kirtan|aarti|lagao|chalao|sunao|sunna|suno|ଭଜନ|ଗୀତ|ସଙ୍ଗୀତ|ଶୁଣାଅ|ଶୁଣିବାକୁ|ଲଗାଅ|ଚଲାଅ|गाना|भजन|संगीत|सुनाओ|सुनना|चलाओ|लगाओ|പാട്ട്|paattu|ഗാനം|ഭജന|ഭജൻ|ഭക്തിഗാനം|കേൾക്കണം|കേൾപ്പിക്കൂ|വെയ്ക്കൂ|വെക്കൂ/i;

export const CLIENT_MUSIC_ANYTHING_REGEX =
  /\b(anything|any bhajan|any song|you choose|you pick|whatever|surprise me|koi bhi|kuch bhi|tum chuno|aap chuno|ethekilum|ethum mathi|jekounasi|tume bachha)\b|ଯେକୌଣସି|ତୁମେ ବାଛ|ଆପଣ ବାଛନ୍ତୁ|ଯାହା ବି|ഏതെങ്കിലും|നിങ്ങൾ തിരഞ്ഞെടുക്കൂ|कोई भी|तुम चुनो|अपनी पसंद|कुछ भी/i;

const CLIENT_BHAJAN_CATALOG: Array<{ pattern: RegExp; action: MusicActionPayload }> = [
  {
    pattern: /ahe nila saila|nila saila|ଆହେ ନୀଳ ଶୈଳ|ନୀଳ ଶୈଳ|bhikhari bal|ଭିକାରୀ ବଳ|jagannath|ଜଗନ୍ନାଥ/i,
    action: {
      title: 'Ahe Nila Saila',
      artist: 'Bhikhari Bal',
      language: 'or',
      searchQuery: 'Ahe Nila Saila Bhikhari Bal Odia Jagannath Bhajan'
    }
  },
  {
    pattern: /harivarasanam|ഹരിവരാസനം|ayyappa|അയ്യപ്പ|yesudas|യേശുദാസ്/i,
    action: {
      title: 'Harivarasanam',
      artist: 'K. J. Yesudas',
      language: 'ml',
      searchQuery: 'Harivarasanam K J Yesudas Malayalam Devotional'
    }
  },
  {
    pattern: /hanuman chalisa|हनुमान चालीसा|ହନୁମାନ ଚାଳିଶା|ഹനുമാൻ ചാലീസ|hariharan|gulshan kumar/i,
    action: {
      title: 'Shri Hanuman Chalisa',
      artist: 'Hariharan',
      language: 'hi',
      searchQuery: 'Shri Hanuman Chalisa Hariharan Hindi'
    }
  },
  {
    pattern: /krishna|କୃଷ୍ଣ|कृष्ण|കൃഷ്ണ|achyutam|achutam|keshavam|govind/i,
    action: {
      title: 'Achyutam Keshavam',
      artist: 'Traditional Bhajan',
      language: 'hi',
      searchQuery: 'Achyutam Keshavam Krishna Bhajan'
    }
  },
  {
    pattern: /om jai jagdish|ओम जय जगदीश|ଓମ୍ ଜୟ ଜଗଦୀଶ|aarti/i,
    action: {
      title: 'Om Jai Jagdish Hare',
      artist: 'Anuradha Paudwal',
      language: 'hi',
      searchQuery: 'Om Jai Jagdish Hare Aarti Hindi'
    }
  },
  {
    pattern: /suprabhatam|venkateswara|subbulakshmi|സുപ്രഭാതം/i,
    action: {
      title: 'Venkateswara Suprabhatam',
      artist: 'M. S. Subbulakshmi',
      language: 'en',
      searchQuery: 'Venkateswara Suprabhatam M S Subbulakshmi'
    }
  },
  {
    pattern: /shiva|mahadev|om namah shivaya|ଶିବ|शिव|ശിവ|gayatri/i,
    action: {
      title: 'Om Namah Shivaya',
      artist: 'Devotional Chant',
      language: 'hi',
      searchQuery: 'Om Namah Shivaya Peaceful Chant'
    }
  },
  {
    pattern: /rama|ram|ରାମ|राम|രാമ|raghupati|kabhi ram banke/i,
    action: {
      title: 'Raghupati Raghav Raja Ram',
      artist: 'Traditional Bhajan',
      language: 'hi',
      searchQuery: 'Raghupati Raghav Raja Ram Bhajan'
    }
  },
  {
    pattern: /flute|instrumental|meditation|peaceful/i,
    action: {
      title: 'Peaceful Instrumental Bhajan',
      artist: 'Spiritual Melodies',
      language: 'en',
      searchQuery: 'Peaceful Indian Flute Instrumental Meditation'
    }
  }
];

export function toMusicLanguageCode(
  uiLanguage: LanguageCode,
  transcript = ''
): MusicLanguageCode {
  if (uiLanguage === 'or-IN') return 'or';
  if (uiLanguage === 'ml-IN') return 'ml';
  if (uiLanguage === 'hi-IN') return 'hi';
  if (/^[a-zA-Z0-9\s.,!?'"-]+$/.test(transcript.trim()) && transcript.trim().length > 0) {
    return 'en';
  }
  return 'hi';
}

export function getClientMusicClarification(lang: MusicLanguageCode): string {
  switch (lang) {
    case 'or':
      return "ଆପଣ କେଉଁ ଭଜନ ବା ଗୀତ ଶୁଣିବାକୁ ଚାହୁଁଛନ୍ତି? ଯେପରିକି ଜଗନ୍ନାଥ ଭଜନ ('ଆହେ ନୀଳ ଶୈଳ'), ହନୁମାନ ଚାଳିଶା, ନା ଅନ୍ୟ କିଛି?";
    case 'ml':
      return 'ഏത് ഭജനയോ പാട്ടോ ആണ് കേൾക്കാൻ ആഗ്രഹിക്കുന്നത്? ഉദാഹരണത്തിന് ഹരിവരാസനം, കൃഷ്ണ ഭജന, അതോ മറ്റെന്തെങ്കിലും?';
    case 'hi':
      return 'आप कौन सा भजन या गाना सुनना चाहेंगे? जैसे हनुमान चालीसा, कृष्ण भजन, या कोई और?';
    case 'en':
    default:
      return 'Which bhajan or song would you like to listen to? For example, Hanuman Chalisa, Ahe Nila Saila, or something else?';
  }
}

export function getClientClassicMusicAction(lang: MusicLanguageCode): MusicActionPayload {
  switch (lang) {
    case 'or':
      return {
        title: 'Ahe Nila Saila',
        artist: 'Bhikhari Bal',
        language: 'or',
        searchQuery: 'Ahe Nila Saila Bhikhari Bal Odia Jagannath Bhajan'
      };
    case 'ml':
      return {
        title: 'Harivarasanam',
        artist: 'K. J. Yesudas',
        language: 'ml',
        searchQuery: 'Harivarasanam K J Yesudas Malayalam Devotional'
      };
    case 'hi':
      return {
        title: 'Shri Hanuman Chalisa',
        artist: 'Hariharan',
        language: 'hi',
        searchQuery: 'Shri Hanuman Chalisa Hariharan Hindi'
      };
    case 'en':
    default:
      return {
        title: 'Peaceful Instrumental Bhajan',
        artist: 'Spiritual Melodies',
        language: 'en',
        searchQuery: 'Peaceful Indian Flute Instrumental Meditation'
      };
  }
}

export function formatClientMusicConfirm(title: string, lang: MusicLanguageCode): string {
  switch (lang) {
    case 'or':
      return `ଠିକ୍ ଅଛି, '${title}' ଚଲାଉଛି।`;
    case 'ml':
      return `ശരി, '${title}' വെയ്ക്കുകയാണ്.`;
    case 'hi':
      return `ठीक है, '${title}' चला रही हूँ।`;
    case 'en':
    default:
      return `Sure, playing ${title} for you.`;
  }
}

export function resolveClientMusicTurn(
  transcript: string,
  uiLanguage: LanguageCode,
  awaitingMusicChoice = false
): {
  mode: 'clarify' | 'play';
  reply: string;
  musicAction?: MusicActionPayload;
} | null {
  const trimmed = transcript.trim();
  if (!trimmed) return null;
  const shortLang =
    /^[a-zA-Z0-9\s.,!?'"-]+$/.test(trimmed) && !['or-IN', 'ml-IN', 'hi-IN'].includes(uiLanguage)
      ? 'en'
      : toMusicLanguageCode(uiLanguage, trimmed);

  if (CLIENT_MUSIC_ANYTHING_REGEX.test(trimmed)) {
    const classic = getClientClassicMusicAction(shortLang);
    return {
      mode: 'play',
      musicAction: classic,
      reply: formatClientMusicConfirm(classic.title, shortLang)
    };
  }

  for (const entry of CLIENT_BHAJAN_CATALOG) {
    if (entry.pattern.test(trimmed)) {
      return {
        mode: 'play',
        musicAction: entry.action,
        reply: formatClientMusicConfirm(entry.action.title, shortLang)
      };
    }
  }

  if (awaitingMusicChoice) {
    const cleanTitle =
      trimmed.replace(/^(play|listen to|put on|chala do|lagao|sunao)\s+/i, '').trim() || trimmed;
    const langTag =
      shortLang === 'or' ? 'Odia' : shortLang === 'ml' ? 'Malayalam' : shortLang === 'hi' ? 'Hindi' : '';
    const custom: MusicActionPayload = {
      title: cleanTitle,
      artist: langTag ? `${langTag} Devotional` : 'Devotional Music',
      language: shortLang,
      searchQuery: `${cleanTitle} ${langTag} bhajan song`.trim()
    };
    return {
      mode: 'play',
      musicAction: custom,
      reply: formatClientMusicConfirm(custom.title, shortLang)
    };
  }

  if (CLIENT_MUSIC_GENERIC_REGEX.test(trimmed)) {
    return {
      mode: 'clarify',
      reply: getClientMusicClarification(shortLang)
    };
  }

  return null;
}

export interface MusicCardUiLabels {
  statusPill: string;
  openYouTubeBtn: string;
  closeBtn: string;
}

/**
 * Exact 4-language localized UI labels for the Now Playing Music Card.
 */
export function getMusicCardUiLabels(
  uiLanguage: LanguageCode,
  trackLanguage?: MusicLanguageCode
): MusicCardUiLabels {
  const effective: MusicLanguageCode =
    uiLanguage === 'or-IN'
      ? 'or'
      : uiLanguage === 'ml-IN'
      ? 'ml'
      : uiLanguage === 'hi-IN'
      ? 'hi'
      : trackLanguage || 'en';

  switch (effective) {
    case 'or':
      return {
        statusPill: 'ଏବେ ଚାଲୁଛି',
        openYouTubeBtn: 'YouTube ରେ ଖୋଲନ୍ତୁ',
        closeBtn: 'ବନ୍ଦ କରନ୍ତୁ'
      };
    case 'ml':
      return {
        statusPill: 'ഇപ്പോൾ കേൾക്കുന്നത്',
        openYouTubeBtn: 'YouTube-ൽ തുറക്കുക',
        closeBtn: 'അടയ്ക്കുക'
      };
    case 'hi':
      return {
        statusPill: 'अभी चल रहा है',
        openYouTubeBtn: 'YouTube में खोलें',
        closeBtn: 'बंद करें'
      };
    case 'en':
    default:
      return {
        statusPill: 'Now Playing',
        openYouTubeBtn: 'Open in YouTube',
        closeBtn: 'Close'
      };
  }
}
