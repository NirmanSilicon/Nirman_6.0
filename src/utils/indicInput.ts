import type { Language } from '../types/fraud.ts';

export type KeyboardLanguage = Language;
export type KeyboardLayoutMode = 'phonetic' | 'inscript';

export interface VirtualKeyDef {
  code: string;
  latin: string;
  latinShift: string;
  normal: string;
  shift: string;
}

export interface TransliterationResult {
  primary: string;
  candidates: string[];
}

interface ScriptConfig {
  virama: string;
  anusvara: string;
  chandrabindu: string;
  visarga: string;
  danda: string;
  vowels: Record<string, string>;
  matras: Record<string, string>;
  consonants: Record<string, string>;
  digits: string[];
}

const HINDI_CONFIG: ScriptConfig = {
  virama: '्',
  anusvara: 'ं',
  chandrabindu: 'ँ',
  visarga: 'ः',
  danda: '।',
  vowels: {
    aa: 'आ',
    A: 'आ',
    ai: 'ऐ',
    E: 'ऐ',
    au: 'औ',
    ou: 'औ',
    O: 'औ',
    ii: 'ई',
    ee: 'ई',
    I: 'ई',
    uu: 'ऊ',
    oo: 'ऊ',
    U: 'ऊ',
    Ri: 'ऋ',
    rri: 'ऋ',
    a: 'अ',
    i: 'इ',
    u: 'उ',
    e: 'ए',
    o: 'ओ',
  },
  matras: {
    aa: 'ा',
    A: 'ा',
    ai: 'ै',
    E: 'ै',
    au: 'ौ',
    ou: 'ौ',
    O: 'ौ',
    ii: 'ी',
    ee: 'ी',
    I: 'ी',
    uu: 'ू',
    oo: 'ू',
    U: 'ू',
    Ri: 'ृ',
    rri: 'ृ',
    a: '',
    i: 'ि',
    u: 'ु',
    e: 'े',
    o: 'ो',
  },
  consonants: {
    ksh: 'क्ष',
    shr: 'श्र',
    chh: 'छ',
    shh: 'ष',
    kh: 'ख',
    gh: 'घ',
    ng: 'ङ',
    ch: 'च',
    jh: 'झ',
    ny: 'ञ',
    Th: 'ठ',
    Dh: 'ढ',
    th: 'थ',
    dh: 'ध',
    ph: 'फ',
    bh: 'भ',
    sh: 'श',
    tr: 'त्र',
    gy: 'ज्ञ',
    jn: 'ज्ञ',
    Rh: 'ढ़',
    k: 'क',
    K: 'ख',
    g: 'ग',
    G: 'घ',
    c: 'च',
    C: 'छ',
    j: 'ज',
    J: 'झ',
    T: 'ट',
    D: 'ड',
    N: 'ण',
    t: 'त',
    d: 'द',
    n: 'न',
    p: 'प',
    P: 'फ',
    f: 'फ़',
    F: 'फ़',
    b: 'ब',
    B: 'भ',
    m: 'म',
    y: 'य',
    Y: 'य',
    r: 'र',
    R: 'ड़',
    l: 'ल',
    L: 'ळ',
    v: 'व',
    V: 'व',
    w: 'व',
    W: 'व',
    s: 'स',
    S: 'ष',
    h: 'ह',
    q: 'क़',
    Q: 'क़',
    z: 'ज़',
    Z: 'ज़',
    x: 'क्ष',
    X: 'क्ष',
  },
  digits: ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'],
};

const ODIA_CONFIG: ScriptConfig = {
  virama: '୍',
  anusvara: 'ଂ',
  chandrabindu: 'ଁ',
  visarga: 'ଃ',
  danda: '।',
  vowels: {
    aa: 'ଆ',
    A: 'ଆ',
    ai: 'ଐ',
    E: 'ଐ',
    au: 'ଔ',
    ou: 'ଔ',
    O: 'ଔ',
    ii: 'ଈ',
    ee: 'ଈ',
    I: 'ଈ',
    uu: 'ଊ',
    oo: 'ଊ',
    U: 'ଊ',
    Ri: 'ଋ',
    rri: 'ଋ',
    a: 'ଅ',
    i: 'ଇ',
    u: 'ଉ',
    e: 'ଏ',
    o: 'ଓ',
  },
  matras: {
    aa: 'ା',
    A: 'ା',
    ai: 'ୈ',
    E: 'ୈ',
    au: 'ୌ',
    ou: 'ୌ',
    O: 'ୌ',
    ii: 'ୀ',
    ee: 'ୀ',
    I: 'ୀ',
    uu: 'ୂ',
    oo: 'ୂ',
    U: 'ୂ',
    Ri: 'ୃ',
    rri: 'ୃ',
    a: '',
    i: 'ି',
    u: 'ୁ',
    e: 'େ',
    o: 'ୋ',
  },
  consonants: {
    ksh: 'କ୍ଷ',
    shr: 'ଶ୍ର',
    chh: 'ଛ',
    shh: 'ଷ',
    kh: 'ଖ',
    gh: 'ଘ',
    ng: 'ଙ',
    ch: 'ଚ',
    jh: 'ଝ',
    ny: 'ଞ',
    Th: 'ଠ',
    Dh: 'ଢ',
    th: 'ଥ',
    dh: 'ଧ',
    ph: 'ଫ',
    bh: 'ଭ',
    sh: 'ଶ',
    tr: 'ତ୍ର',
    gy: 'ଜ୍ଞ',
    jn: 'ଜ୍ଞ',
    Rh: 'ଢ଼',
    k: 'କ',
    K: 'ଖ',
    g: 'ଗ',
    G: 'ଘ',
    c: 'ଚ',
    C: 'ଛ',
    j: 'ଜ',
    J: 'ଝ',
    T: 'ଟ',
    D: 'ଡ',
    N: 'ଣ',
    t: 'ତ',
    d: 'ଦ',
    n: 'ନ',
    p: 'ପ',
    P: 'ଫ',
    f: 'ଫ',
    F: 'ଫ',
    b: 'ବ',
    B: 'ଭ',
    m: 'ମ',
    y: 'ଯ',
    Y: 'ୟ',
    r: 'ର',
    R: 'ଡ଼',
    l: 'ଲ',
    L: 'ଳ',
    v: 'ୱ',
    V: 'ୱ',
    w: 'ୱ',
    W: 'ୱ',
    s: 'ସ',
    S: 'ଷ',
    h: 'ହ',
    q: 'କ',
    Q: 'କ',
    z: 'ଜ',
    Z: 'ଜ',
    x: 'କ୍ଷ',
    X: 'କ୍ଷ',
  },
  digits: ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'],
};

// High-frequency everyday & cyber-safety words for natural Romanized typing
const HINDI_DICTIONARY: Record<string, string[]> = {
  namaste: ['नमस्ते'],
  namaskar: ['नमस्कार'],
  dhanyawad: ['धन्यवाद'],
  dhanyabad: ['धन्यवाद'],
  kripya: ['कृपया'],
  kripaya: ['कृपया'],
  aap: ['आप'],
  aapka: ['आपका'],
  aapki: ['आपकी'],
  aapke: ['आपके'],
  mera: ['मेरा'],
  meri: ['मेरी'],
  mere: ['मेरे'],
  hum: ['हम'],
  hamara: ['हमारा'],
  tum: ['तुम'],
  yeh: ['यह'],
  ye: ['ये', 'यह'],
  woh: ['वह'],
  wo: ['वो', 'वह'],
  kya: ['क्या'],
  kyun: ['क्यों'],
  kaise: ['कैसे'],
  kab: ['कब'],
  kahan: ['कहां', 'कहाँ'],
  hai: ['है'],
  hain: ['हैं'],
  tha: ['था'],
  thi: ['थी'],
  the: ['थे'],
  hoga: ['होगा'],
  hogi: ['होगी'],
  nahi: ['नहीं'],
  nahin: ['नहीं'],
  mat: ['मत'],
  haan: ['हाँ', 'हां'],
  ji: ['जी'],
  aur: ['और'],
  ya: ['या'],
  par: ['पर'],
  mein: ['में'],
  me: ['में', 'मे'],
  se: ['से'],
  ko: ['को'],
  ka: ['का', 'क'],
  ki: ['की', 'कि'],
  ke: ['के'],
  khata: ['खाता', 'खता'],
  bank: ['बैंक'],
  paisa: ['पैसा'],
  paise: ['पैसे'],
  rupaye: ['रुपये', 'रुपए'],
  rupya: ['रुपया'],
  dhokha: ['धोखा'],
  dhokhadhadi: ['धोखाधड़ी'],
  thagi: ['ठगी'],
  fraud: ['फ्रॉड', 'धोखाधड़ी'],
  scam: ['स्कैम', 'ठगी'],
  safe: ['सुरक्षित', 'सेफ'],
  surakshit: ['सुरक्षित'],
  suraksha: ['सुरक्षा'],
  satark: ['सतर्क'],
  setu: ['सेतु'],
  savdhan: ['सावधान'],
  sandeh: ['संदेह'],
  sandigdh: ['संदिग्ध'],
  sandesh: ['संदेश'],
  message: ['मैसेज', 'संदेश'],
  sms: ['एसएमएस'],
  link: ['लिंक'],
  url: ['यूआरएल'],
  click: ['क्लिक'],
  otp: ['ओटीपी'],
  pin: ['पिन'],
  upi: ['यूपीआई'],
  kyc: ['केवाईसी'],
  pan: ['पैन'],
  aadhar: ['आधार'],
  aadhaar: ['आधार'],
  account: ['अकाउंट', 'खाता'],
  band: ['बंद'],
  block: ['ब्लॉक'],
  turant: ['तुरंत'],
  abhi: ['अभी'],
  aaj: ['आज'],
  kal: ['कल'],
  call: ['कॉल'],
  phone: ['फोन'],
  number: ['नंबर'],
  police: ['पुलिस'],
  inaam: ['इनाम'],
  inam: ['इनाम'],
  lottery: ['लॉटरी'],
  cashback: ['कैशबैक'],
  refund: ['रिफंड'],
  update: ['अपडेट'],
  verify: ['वेरिफाई'],
  jaanch: ['जांच', 'जाँच'],
  janch: ['जांच', 'जाँच'],
  karein: ['करें'],
  karo: ['करो'],
  karna: ['करना'],
  bhejein: ['भेजें'],
  bhejo: ['भेजो'],
  batao: ['बताओ'],
  batayein: ['बताएं'],
  share: ['शेयर'],
  bharat: ['भारत'],
  hindi: ['हिंदी', 'हिन्दी'],
  odia: ['उड़िया'],
  odisha: ['ओडिशा'],
  helpline: ['हेल्पलाइन'],
  cyber: ['साइबर'],
  shikayat: ['शिकायत'],
  gaya: ['गया'],
  gayi: ['गई'],
  ho: ['हो'],
  raha: ['रहा'],
  rahi: ['रही'],
  rahe: ['रहे'],
  mila: ['मिला'],
  mili: ['मिली'],
  paayein: ['पाएं'],
  payein: ['पाएं'],
  jeeta: ['जीता'],
  jita: ['जीता'],
  jeete: ['जीते'],
};

const ODIA_DICTIONARY: Record<string, string[]> = {
  namaskar: ['ନମସ୍କାର'],
  namaskara: ['ନମସ୍କାର'],
  namaste: ['ନମସ୍ତେ'],
  dhanyabad: ['ଧନ୍ୟବାଦ'],
  dhanyawad: ['ଧନ୍ୟବାଦ'],
  dayakari: ['ଦୟାକରି'],
  mu: ['ମୁଁ'],
  mun: ['ମୁଁ'],
  mora: ['ମୋର'],
  mo: ['ମୋ'],
  ama: ['ଆମ'],
  amara: ['ଆମର'],
  tume: ['ତୁମେ'],
  tumara: ['ତୁମର'],
  apana: ['ଆପଣ'],
  apananka: ['ଆପଣଙ୍କ'],
  apanankara: ['ଆପଣଙ୍କର'],
  se: ['ସେ'],
  eha: ['ଏହା'],
  eita: ['ଏଇଟା'],
  kana: ['କଣ', 'କ’ଣ'],
  kahinki: ['କାହିଁକି'],
  kemiti: ['କେମିତି'],
  kebe: ['କେବେ'],
  keunthi: ['କେଉଁଠି'],
  achi: ['ଅଛି'],
  achhi: ['ଅଛି'],
  nahi: ['ନାହିଁ'],
  nahin: ['ନାହିଁ'],
  han: ['ହଁ'],
  na: ['ନା', 'ନ'],
  ebam: ['ଏବଂ'],
  au: ['ଆଉ'],
  kimba: ['କିମ୍ବା'],
  kintu: ['କିନ୍ତୁ'],
  pain: ['ପାଇଁ'],
  tharu: ['ଠାରୁ'],
  re: ['ରେ'],
  ku: ['କୁ'],
  ra: ['ର'],
  khata: ['ଖାତା'],
  bank: ['ବ୍ୟାଙ୍କ', 'ବାଙ୍କ'],
  tanka: ['ଟଙ୍କା'],
  paisa: ['ପଇସା'],
  thakei: ['ଠକେଇ'],
  dhoka: ['ଧୋକା'],
  fraud: ['ଠକେଇ', 'ଫ୍ରଡ୍'],
  scam: ['ସ୍କାମ୍', 'ଠକେଇ'],
  safe: ['ସୁରକ୍ଷିତ', 'ସେଫ୍'],
  surakhya: ['ସୁରକ୍ଷା'],
  surakshya: ['ସୁରକ୍ଷା'],
  surakshita: ['ସୁରକ୍ଷିତ'],
  satarka: ['ସତର୍କ'],
  satark: ['ସତର୍କ'],
  setu: ['ସେତୁ'],
  sabadhan: ['ସାବଧାନ'],
  sabadhana: ['ସାବଧାନ'],
  sandeha: ['ସନ୍ଦେହ'],
  sandehajanaka: ['ସନ୍ଦେହଜନକ'],
  barta: ['ବାର୍ତ୍ତା'],
  message: ['ମେସେଜ୍', 'ବାର୍ତ୍ତା'],
  sms: ['ଏସଏମଏସ'],
  link: ['ଲିଙ୍କ୍'],
  click: ['କ୍ଲିକ୍'],
  otp: ['ଓଟିପି'],
  pin: ['ପିନ୍'],
  upi: ['ୟୁପିଆଇ'],
  kyc: ['କେୱାଇସି'],
  pan: ['ପ୍ୟାନ୍'],
  aadhar: ['ଆଧାର'],
  aadhaar: ['ଆଧାର'],
  account: ['ଆକାଉଣ୍ଟ'],
  band: ['ବନ୍ଦ'],
  banda: ['ବନ୍ଦ'],
  block: ['ବ୍ଲକ୍'],
  turanta: ['ତୁରନ୍ତ'],
  ebe: ['ଏବେ'],
  aji: ['ଆଜି'],
  kali: ['କାଲି'],
  call: ['କଲ୍'],
  phone: ['ଫୋନ୍'],
  number: ['ନମ୍ବର'],
  police: ['ପୋଲିସ୍'],
  puraskar: ['ପୁରସ୍କାର'],
  puraskara: ['ପୁରସ୍କାର'],
  lottery: ['ଲଟେରୀ'],
  cashback: ['କ୍ୟାସବ୍ୟାକ୍'],
  refund: ['ରିଫଣ୍ଡ୍'],
  update: ['ଅପଡେଟ୍'],
  verify: ['ଯାଞ୍ଚ'],
  jancha: ['ଯାଞ୍ଚ'],
  janch: ['ଯାଞ୍ଚ'],
  karantu: ['କରନ୍ତୁ'],
  kara: ['କର'],
  kariba: ['କରିବା'],
  pathantu: ['ପଠାନ୍ତୁ'],
  diantu: ['ଦିଅନ୍ତୁ'],
  kuhantu: ['କୁହନ୍ତୁ'],
  share: ['ସେୟାର୍'],
  bharat: ['ଭାରତ'],
  bharata: ['ଭାରତ'],
  odia: ['ଓଡ଼ିଆ'],
  odiya: ['ଓଡ଼ିଆ'],
  odisha: ['ଓଡ଼ିଶା'],
  hindi: ['ହିନ୍ଦୀ'],
  helpline: ['ହେଲ୍ପଲାଇନ୍'],
  cyber: ['ସାଇବର'],
  abhijoga: ['ଅଭିଯୋଗ'],
  heba: ['ହେବ'],
  heichi: ['ହୋଇଛି'],
  hoichi: ['ହୋଇଛି'],
  heijiba: ['ହୋଇଯିବ'],
  hoijiba: ['ହୋଇଯିବ'],
  milichi: ['ମିଳିଛି'],
  jitichanti: ['ଜିତିଛନ୍ତି'],
  nakali: ['ନକଲି'],
  asali: ['ଅସଲି'],
  bhalo: ['ଭଲ'],
  bhala: ['ଭଲ'],
  subha: ['ଶୁଭ'],
};

const VOWEL_KEYS_BY_LEN = [
  'rri',
  'Ri',
  'aa',
  'ai',
  'au',
  'ou',
  'ii',
  'ee',
  'uu',
  'oo',
  'A',
  'I',
  'U',
  'E',
  'O',
  'a',
  'i',
  'u',
  'e',
  'o',
];

const CONSONANT_KEYS_BY_LEN = [
  'ksh',
  'shr',
  'chh',
  'shh',
  'kh',
  'gh',
  'ng',
  'ch',
  'jh',
  'ny',
  'Th',
  'Dh',
  'th',
  'dh',
  'ph',
  'bh',
  'sh',
  'tr',
  'gy',
  'jn',
  'Rh',
  'k',
  'K',
  'g',
  'G',
  'c',
  'C',
  'j',
  'J',
  'T',
  'D',
  'N',
  't',
  'd',
  'n',
  'p',
  'P',
  'f',
  'F',
  'b',
  'B',
  'm',
  'y',
  'Y',
  'r',
  'R',
  'l',
  'L',
  'v',
  'V',
  'w',
  'W',
  's',
  'S',
  'h',
  'q',
  'Q',
  'z',
  'Z',
  'x',
  'X',
];

function matchPrefix(str: string, index: number, keys: string[]): string | null {
  for (const key of keys) {
    if (str.startsWith(key, index)) {
      return key;
    }
  }
  return null;
}

/**
 * Checks whether the Latin token looks like a URL, domain, or UPI handle
 * so we avoid scrambling technical strings typed mid-sentence.
 */
export function shouldBypassTransliteration(token: string): boolean {
  const lower = token.toLowerCase();
  return (
    lower.startsWith('http:') ||
    lower.startsWith('https:') ||
    lower.startsWith('www.') ||
    token.includes('@') ||
    token.includes('/') ||
    /\.(com|in|org|net|gov|xyz|top|co|io|sbi|nic)$/i.test(lower)
  );
}

function transliteratePhoneticCore(
  latin: string,
  config: ScriptConfig,
  options?: { nasalAsAnusvara?: boolean; finalLongA?: boolean }
): string {
  const nasalAsAnusvara = options?.nasalAsAnusvara ?? false;
  const finalLongA = options?.finalLongA ?? false;
  let out = '';
  let i = 0;

  while (i < latin.length) {
    const ch = latin[i];

    // Special modifiers
    if (latin.startsWith('~n', i) || latin.startsWith('^n', i)) {
      out += config.chandrabindu;
      i += 2;
      continue;
    }
    if (ch === 'M') {
      out += config.anusvara;
      i += 1;
      continue;
    }
    if (ch === 'H') {
      out += config.visarga;
      i += 1;
      continue;
    }
    if (ch === '~') {
      out += config.virama;
      i += 1;
      continue;
    }

    // Nasal 'n' or 'm' before a stop consonant optionally as anusvara
    if (
      nasalAsAnusvara &&
      (ch === 'n' || ch === 'm') &&
      i > 0 &&
      i + 1 < latin.length
    ) {
      const nextCons = matchPrefix(latin, i + 1, CONSONANT_KEYS_BY_LEN);
      if (nextCons && !['n', 'm', 'y', 'r', 'l', 'v', 'w', 'h'].includes(nextCons)) {
        out += config.anusvara;
        i += 1;
        continue;
      }
    }

    // Check consonant first (except 'Ri' which is vowel)
    if (!latin.startsWith('Ri', i) && !latin.startsWith('rri', i)) {
      const consKey = matchPrefix(latin, i, CONSONANT_KEYS_BY_LEN);
      if (consKey) {
        const consChar = config.consonants[consKey];
        i += consKey.length;

        // Check following vowel
        const vowelKey = matchPrefix(latin, i, VOWEL_KEYS_BY_LEN);
        if (vowelKey) {
          i += vowelKey.length;
          // If final 'a' and finalLongA option is active, turn into 'aa' matra
          if (finalLongA && vowelKey === 'a' && i === latin.length) {
            out += consChar + config.matras.aa;
          } else {
            out += consChar + config.matras[vowelKey];
          }
          continue;
        }

        // Check if followed by another consonant (conjunct cluster)
        if (i < latin.length) {
          const nextIsCons =
            !latin.startsWith('Ri', i) &&
            !latin.startsWith('rri', i) &&
            matchPrefix(latin, i, CONSONANT_KEYS_BY_LEN) !== null;
          if (nextIsCons) {
            out += consChar + config.virama;
            continue;
          }
        }

        // End of word or followed by non-consonant sign
        out += consChar;
        continue;
      }
    }

    // Check independent vowel
    const vowelKey = matchPrefix(latin, i, VOWEL_KEYS_BY_LEN);
    if (vowelKey) {
      out += config.vowels[vowelKey];
      i += vowelKey.length;
      continue;
    }

    // Pass through digits / symbols unchanged
    out += ch;
    i += 1;
  }

  return out;
}

export function transliterateWord(
  latin: string,
  lang: 'hi' | 'or'
): TransliterationResult {
  if (!latin) {
    return { primary: '', candidates: [] };
  }

  if (shouldBypassTransliteration(latin)) {
    return { primary: latin, candidates: [latin] };
  }

  const config = lang === 'hi' ? HINDI_CONFIG : ODIA_CONFIG;
  const dict = lang === 'hi' ? HINDI_DICTIONARY : ODIA_DICTIONARY;
  const lower = latin.toLowerCase();

  const seen = new Set<string>();
  const candidates: string[] = [];
  const push = (val: string) => {
    if (val && !seen.has(val)) {
      seen.add(val);
      candidates.push(val);
    }
  };

  // 1. Dictionary matches (only if user didn't force case-sensitive retroflex letters like T/D/N/S/L/R)
  const hasCaseSensitiveMarker = /[TDNSLRMHAIEUO]/.test(latin);
  if (!hasCaseSensitiveMarker && dict[lower]) {
    for (const entry of dict[lower]) {
      push(entry);
    }
  }

  // 2. Primary algorithmic transliteration
  const base = transliteratePhoneticCore(latin, config, {
    nasalAsAnusvara: lang === 'hi',
  });
  push(base);

  // 3. Alternate conjunct vs anusvara variant
  const altNasal = transliteratePhoneticCore(latin, config, {
    nasalAsAnusvara: lang !== 'hi',
  });
  push(altNasal);

  // 4. Alternate trailing long 'aa' variant (very common in Indian Romanization e.g., mera -> मेरा)
  if (latin.length >= 2 && latin.endsWith('a') && !latin.endsWith('aa')) {
    const longEnd = transliteratePhoneticCore(latin, config, {
      nasalAsAnusvara: lang === 'hi',
      finalLongA: true,
    });
    push(longEnd);
  }

  // 5. Keep original Latin token as final option for English acronyms / names
  push(latin);

  return {
    primary: candidates[0] ?? latin,
    candidates: candidates.slice(0, 5),
  };
}

// ============================================================================
// Standard Indian InScript Direct Key-Map Layouts (Hindi & Odia)
// ============================================================================

export const HINDI_INSCRIPT_ROWS: VirtualKeyDef[][] = [
  [
    { code: 'Backquote', latin: '`', latinShift: '~', normal: '़', shift: 'ऒ' },
    { code: 'Digit1', latin: '1', latinShift: '!', normal: '१', shift: 'ऍ' },
    { code: 'Digit2', latin: '2', latinShift: '@', normal: '२', shift: 'ॅ' },
    { code: 'Digit3', latin: '3', latinShift: '#', normal: '३', shift: '्र' },
    { code: 'Digit4', latin: '4', latinShift: '$', normal: '४', shift: 'र्' },
    { code: 'Digit5', latin: '5', latinShift: '%', normal: '५', shift: 'ज्ञ' },
    { code: 'Digit6', latin: '6', latinShift: '^', normal: '६', shift: 'त्र' },
    { code: 'Digit7', latin: '7', latinShift: '&', normal: '७', shift: 'क्ष' },
    { code: 'Digit8', latin: '8', latinShift: '*', normal: '८', shift: 'श्र' },
    { code: 'Digit9', latin: '9', latinShift: '(', normal: '९', shift: '(' },
    { code: 'Digit0', latin: '0', latinShift: ')', normal: '०', shift: ')' },
    { code: 'Minus', latin: '-', latinShift: '_', normal: '-', shift: 'ः' },
    { code: 'Equal', latin: '=', latinShift: '+', normal: 'ृ', shift: 'ऋ' },
  ],
  [
    { code: 'KeyQ', latin: 'q', latinShift: 'Q', normal: 'ौ', shift: 'औ' },
    { code: 'KeyW', latin: 'w', latinShift: 'W', normal: 'ै', shift: 'ऐ' },
    { code: 'KeyE', latin: 'e', latinShift: 'E', normal: 'ा', shift: 'आ' },
    { code: 'KeyR', latin: 'r', latinShift: 'R', normal: 'ी', shift: 'ई' },
    { code: 'KeyT', latin: 't', latinShift: 'T', normal: 'ू', shift: 'ऊ' },
    { code: 'KeyY', latin: 'y', latinShift: 'Y', normal: 'ब', shift: 'भ' },
    { code: 'KeyU', latin: 'u', latinShift: 'U', normal: 'ह', shift: 'ङ' },
    { code: 'KeyI', latin: 'i', latinShift: 'I', normal: 'ग', shift: 'घ' },
    { code: 'KeyO', latin: 'o', latinShift: 'O', normal: 'द', shift: 'ध' },
    { code: 'KeyP', latin: 'p', latinShift: 'P', normal: 'ज', shift: 'झ' },
    { code: 'BracketLeft', latin: '[', latinShift: '{', normal: 'ड', shift: 'ढ' },
    { code: 'BracketRight', latin: ']', latinShift: '}', normal: '़', shift: 'ञ' },
  ],
  [
    { code: 'KeyA', latin: 'a', latinShift: 'A', normal: 'ो', shift: 'ओ' },
    { code: 'KeyS', latin: 's', latinShift: 'S', normal: 'े', shift: 'ए' },
    { code: 'KeyD', latin: 'd', latinShift: 'D', normal: '्', shift: 'अ' },
    { code: 'KeyF', latin: 'f', latinShift: 'F', normal: 'ि', shift: 'इ' },
    { code: 'KeyG', latin: 'g', latinShift: 'G', normal: 'ु', shift: 'उ' },
    { code: 'KeyH', latin: 'h', latinShift: 'H', normal: 'प', shift: 'फ' },
    { code: 'KeyJ', latin: 'j', latinShift: 'J', normal: 'र', shift: 'ऱ' },
    { code: 'KeyK', latin: 'k', latinShift: 'K', normal: 'क', shift: 'ख' },
    { code: 'KeyL', latin: 'l', latinShift: 'L', normal: 'त', shift: 'थ' },
    { code: 'Semicolon', latin: ';', latinShift: ':', normal: 'च', shift: 'छ' },
    { code: 'Quote', latin: "'", latinShift: '"', normal: 'ट', shift: 'ठ' },
  ],
  [
    { code: 'KeyZ', latin: 'z', latinShift: 'Z', normal: 'ॆ', shift: 'ऎ' },
    { code: 'KeyX', latin: 'x', latinShift: 'X', normal: 'ं', shift: 'ँ' },
    { code: 'KeyC', latin: 'c', latinShift: 'C', normal: 'म', shift: 'ण' },
    { code: 'KeyV', latin: 'v', latinShift: 'V', normal: 'न', shift: 'ऩ' },
    { code: 'KeyB', latin: 'b', latinShift: 'B', normal: 'व', shift: 'ऴ' },
    { code: 'KeyN', latin: 'n', latinShift: 'N', normal: 'ल', shift: 'ळ' },
    { code: 'KeyM', latin: 'm', latinShift: 'M', normal: 'स', shift: 'श' },
    { code: 'Comma', latin: ',', latinShift: '<', normal: ',', shift: 'ष' },
    { code: 'Period', latin: '.', latinShift: '>', normal: '.', shift: '।' },
    { code: 'Slash', latin: '/', latinShift: '?', normal: 'य', shift: '?' },
  ],
];

export const ODIA_INSCRIPT_ROWS: VirtualKeyDef[][] = [
  [
    { code: 'Backquote', latin: '`', latinShift: '~', normal: '଼', shift: 'ଓ' },
    { code: 'Digit1', latin: '1', latinShift: '!', normal: '୧', shift: '!' },
    { code: 'Digit2', latin: '2', latinShift: '@', normal: '୨', shift: '@' },
    { code: 'Digit3', latin: '3', latinShift: '#', normal: '୩', shift: '୍ର' },
    { code: 'Digit4', latin: '4', latinShift: '$', normal: '୪', shift: 'ର୍' },
    { code: 'Digit5', latin: '5', latinShift: '%', normal: '୫', shift: 'ଜ୍ଞ' },
    { code: 'Digit6', latin: '6', latinShift: '^', normal: '୬', shift: 'ତ୍ର' },
    { code: 'Digit7', latin: '7', latinShift: '&', normal: '୭', shift: 'କ୍ଷ' },
    { code: 'Digit8', latin: '8', latinShift: '*', normal: '୮', shift: 'ଶ୍ର' },
    { code: 'Digit9', latin: '9', latinShift: '(', normal: '୯', shift: '(' },
    { code: 'Digit0', latin: '0', latinShift: ')', normal: '୦', shift: ')' },
    { code: 'Minus', latin: '-', latinShift: '_', normal: '-', shift: 'ଃ' },
    { code: 'Equal', latin: '=', latinShift: '+', normal: 'ୃ', shift: 'ଋ' },
  ],
  [
    { code: 'KeyQ', latin: 'q', latinShift: 'Q', normal: 'ୌ', shift: 'ଔ' },
    { code: 'KeyW', latin: 'w', latinShift: 'W', normal: 'ୈ', shift: 'ଐ' },
    { code: 'KeyE', latin: 'e', latinShift: 'E', normal: 'ା', shift: 'ଆ' },
    { code: 'KeyR', latin: 'r', latinShift: 'R', normal: 'ୀ', shift: 'ଈ' },
    { code: 'KeyT', latin: 't', latinShift: 'T', normal: 'ୂ', shift: 'ଊ' },
    { code: 'KeyY', latin: 'y', latinShift: 'Y', normal: 'ବ', shift: 'ଭ' },
    { code: 'KeyU', latin: 'u', latinShift: 'U', normal: 'ହ', shift: 'ଙ' },
    { code: 'KeyI', latin: 'i', latinShift: 'I', normal: 'ଗ', shift: 'ଘ' },
    { code: 'KeyO', latin: 'o', latinShift: 'O', normal: 'ଦ', shift: 'ଧ' },
    { code: 'KeyP', latin: 'p', latinShift: 'P', normal: 'ଜ', shift: 'ଝ' },
    { code: 'BracketLeft', latin: '[', latinShift: '{', normal: 'ଡ', shift: 'ଢ' },
    { code: 'BracketRight', latin: ']', latinShift: '}', normal: 'ଡ଼', shift: 'ଞ' },
  ],
  [
    { code: 'KeyA', latin: 'a', latinShift: 'A', normal: 'ୋ', shift: 'ଓ' },
    { code: 'KeyS', latin: 's', latinShift: 'S', normal: 'େ', shift: 'ଏ' },
    { code: 'KeyD', latin: 'd', latinShift: 'D', normal: '୍', shift: 'ଅ' },
    { code: 'KeyF', latin: 'f', latinShift: 'F', normal: 'ି', shift: 'ଇ' },
    { code: 'KeyG', latin: 'g', latinShift: 'G', normal: 'ୁ', shift: 'ଉ' },
    { code: 'KeyH', latin: 'h', latinShift: 'H', normal: 'ପ', shift: 'ଫ' },
    { code: 'KeyJ', latin: 'j', latinShift: 'J', normal: 'ର', shift: 'ଢ଼' },
    { code: 'KeyK', latin: 'k', latinShift: 'K', normal: 'କ', shift: 'ଖ' },
    { code: 'KeyL', latin: 'l', latinShift: 'L', normal: 'ତ', shift: 'ଥ' },
    { code: 'Semicolon', latin: ';', latinShift: ':', normal: 'ଚ', shift: 'ଛ' },
    { code: 'Quote', latin: "'", latinShift: '"', normal: 'ଟ', shift: 'ଠ' },
  ],
  [
    { code: 'KeyZ', latin: 'z', latinShift: 'Z', normal: 'ୱ', shift: 'ୟ' },
    { code: 'KeyX', latin: 'x', latinShift: 'X', normal: 'ଂ', shift: 'ଁ' },
    { code: 'KeyC', latin: 'c', latinShift: 'C', normal: 'ମ', shift: 'ଣ' },
    { code: 'KeyV', latin: 'v', latinShift: 'V', normal: 'ନ', shift: 'ନ' },
    { code: 'KeyB', latin: 'b', latinShift: 'B', normal: 'ବ', shift: 'ୱ' },
    { code: 'KeyN', latin: 'n', latinShift: 'N', normal: 'ଲ', shift: 'ଳ' },
    { code: 'KeyM', latin: 'm', latinShift: 'M', normal: 'ସ', shift: 'ଶ' },
    { code: 'Comma', latin: ',', latinShift: '<', normal: ',', shift: 'ଷ' },
    { code: 'Period', latin: '.', latinShift: '>', normal: '.', shift: '।' },
    { code: 'Slash', latin: '/', latinShift: '?', normal: 'ଯ', shift: '?' },
  ],
];

// ============================================================================
// Phonetic QWERTY Visual Reference Layouts (Hindi & Odia)
// ============================================================================

export const HINDI_PHONETIC_ROWS: VirtualKeyDef[][] = [
  [
    { code: 'Digit1', latin: '1', latinShift: '!', normal: '1', shift: '१' },
    { code: 'Digit2', latin: '2', latinShift: '@', normal: '2', shift: '२' },
    { code: 'Digit3', latin: '3', latinShift: '#', normal: '3', shift: '३' },
    { code: 'Digit4', latin: '4', latinShift: '$', normal: '4', shift: '४' },
    { code: 'Digit5', latin: '5', latinShift: '%', normal: '5', shift: '५' },
    { code: 'Digit6', latin: '6', latinShift: '^', normal: '6', shift: '६' },
    { code: 'Digit7', latin: '7', latinShift: '&', normal: '7', shift: '७' },
    { code: 'Digit8', latin: '8', latinShift: '*', normal: '8', shift: '८' },
    { code: 'Digit9', latin: '9', latinShift: '(', normal: '9', shift: '९' },
    { code: 'Digit0', latin: '0', latinShift: ')', normal: '0', shift: '०' },
  ],
  [
    { code: 'KeyQ', latin: 'q', latinShift: 'Q', normal: 'क़', shift: 'क़' },
    { code: 'KeyW', latin: 'w', latinShift: 'W', normal: 'व', shift: 'व' },
    { code: 'KeyE', latin: 'e', latinShift: 'E', normal: 'ए', shift: 'ऐ' },
    { code: 'KeyR', latin: 'r', latinShift: 'R', normal: 'र', shift: 'ड़' },
    { code: 'KeyT', latin: 't', latinShift: 'T', normal: 'त', shift: 'ट' },
    { code: 'KeyY', latin: 'y', latinShift: 'Y', normal: 'य', shift: 'य' },
    { code: 'KeyU', latin: 'u', latinShift: 'U', normal: 'उ', shift: 'ऊ' },
    { code: 'KeyI', latin: 'i', latinShift: 'I', normal: 'इ', shift: 'ई' },
    { code: 'KeyO', latin: 'o', latinShift: 'O', normal: 'ओ', shift: 'औ' },
    { code: 'KeyP', latin: 'p', latinShift: 'P', normal: 'प', shift: 'फ' },
  ],
  [
    { code: 'KeyA', latin: 'a', latinShift: 'A', normal: 'अ', shift: 'आ' },
    { code: 'KeyS', latin: 's', latinShift: 'S', normal: 'स', shift: 'ष' },
    { code: 'KeyD', latin: 'd', latinShift: 'D', normal: 'द', shift: 'ड' },
    { code: 'KeyF', latin: 'f', latinShift: 'F', normal: 'फ़', shift: 'फ़' },
    { code: 'KeyG', latin: 'g', latinShift: 'G', normal: 'ग', shift: 'घ' },
    { code: 'KeyH', latin: 'h', latinShift: 'H', normal: 'ह', shift: 'ः' },
    { code: 'KeyJ', latin: 'j', latinShift: 'J', normal: 'ज', shift: 'झ' },
    { code: 'KeyK', latin: 'k', latinShift: 'K', normal: 'क', shift: 'ख' },
    { code: 'KeyL', latin: 'l', latinShift: 'L', normal: 'ल', shift: 'ळ' },
  ],
  [
    { code: 'KeyZ', latin: 'z', latinShift: 'Z', normal: 'ज़', shift: 'ज़' },
    { code: 'KeyX', latin: 'x', latinShift: 'X', normal: 'क्ष', shift: 'क्ष' },
    { code: 'KeyC', latin: 'c', latinShift: 'C', normal: 'च', shift: 'छ' },
    { code: 'KeyV', latin: 'v', latinShift: 'V', normal: 'व', shift: 'व' },
    { code: 'KeyB', latin: 'b', latinShift: 'B', normal: 'ब', shift: 'भ' },
    { code: 'KeyN', latin: 'n', latinShift: 'N', normal: 'न', shift: 'ण' },
    { code: 'KeyM', latin: 'm', latinShift: 'M', normal: 'म', shift: 'ं' },
  ],
];

export const ODIA_PHONETIC_ROWS: VirtualKeyDef[][] = [
  [
    { code: 'Digit1', latin: '1', latinShift: '!', normal: '1', shift: '୧' },
    { code: 'Digit2', latin: '2', latinShift: '@', normal: '2', shift: '୨' },
    { code: 'Digit3', latin: '3', latinShift: '#', normal: '3', shift: '୩' },
    { code: 'Digit4', latin: '4', latinShift: '$', normal: '4', shift: '୪' },
    { code: 'Digit5', latin: '5', latinShift: '%', normal: '5', shift: '୫' },
    { code: 'Digit6', latin: '6', latinShift: '^', normal: '6', shift: '୬' },
    { code: 'Digit7', latin: '7', latinShift: '&', normal: '7', shift: '୭' },
    { code: 'Digit8', latin: '8', latinShift: '*', normal: '8', shift: '୮' },
    { code: 'Digit9', latin: '9', latinShift: '(', normal: '9', shift: '୯' },
    { code: 'Digit0', latin: '0', latinShift: ')', normal: '0', shift: '୦' },
  ],
  [
    { code: 'KeyQ', latin: 'q', latinShift: 'Q', normal: 'କ', shift: 'କ' },
    { code: 'KeyW', latin: 'w', latinShift: 'W', normal: 'ୱ', shift: 'ୱ' },
    { code: 'KeyE', latin: 'e', latinShift: 'E', normal: 'ଏ', shift: 'ଐ' },
    { code: 'KeyR', latin: 'r', latinShift: 'R', normal: 'ର', shift: 'ଡ଼' },
    { code: 'KeyT', latin: 't', latinShift: 'T', normal: 'ତ', shift: 'ଟ' },
    { code: 'KeyY', latin: 'y', latinShift: 'Y', normal: 'ଯ', shift: 'ୟ' },
    { code: 'KeyU', latin: 'u', latinShift: 'U', normal: 'ଉ', shift: 'ଊ' },
    { code: 'KeyI', latin: 'i', latinShift: 'I', normal: 'ଇ', shift: 'ଈ' },
    { code: 'KeyO', latin: 'o', latinShift: 'O', normal: 'ଓ', shift: 'ଔ' },
    { code: 'KeyP', latin: 'p', latinShift: 'P', normal: 'ପ', shift: 'ଫ' },
  ],
  [
    { code: 'KeyA', latin: 'a', latinShift: 'A', normal: 'ଅ', shift: 'ଆ' },
    { code: 'KeyS', latin: 's', latinShift: 'S', normal: 'ସ', shift: 'ଷ' },
    { code: 'KeyD', latin: 'd', latinShift: 'D', normal: 'ଦ', shift: 'ଡ' },
    { code: 'KeyF', latin: 'f', latinShift: 'F', normal: 'ଫ', shift: 'ଫ' },
    { code: 'KeyG', latin: 'g', latinShift: 'G', normal: 'ଗ', shift: 'ଘ' },
    { code: 'KeyH', latin: 'h', latinShift: 'H', normal: 'ହ', shift: 'ଃ' },
    { code: 'KeyJ', latin: 'j', latinShift: 'J', normal: 'ଜ', shift: 'ଝ' },
    { code: 'KeyK', latin: 'k', latinShift: 'K', normal: 'କ', shift: 'ଖ' },
    { code: 'KeyL', latin: 'l', latinShift: 'L', normal: 'ଲ', shift: 'ଳ' },
  ],
  [
    { code: 'KeyZ', latin: 'z', latinShift: 'Z', normal: 'ଜ', shift: 'ଜ' },
    { code: 'KeyX', latin: 'x', latinShift: 'X', normal: 'କ୍ଷ', shift: 'କ୍ଷ' },
    { code: 'KeyC', latin: 'c', latinShift: 'C', normal: 'ଚ', shift: 'ଛ' },
    { code: 'KeyV', latin: 'v', latinShift: 'V', normal: 'ୱ', shift: 'ୱ' },
    { code: 'KeyB', latin: 'b', latinShift: 'B', normal: 'ବ', shift: 'ଭ' },
    { code: 'KeyN', latin: 'n', latinShift: 'N', normal: 'ନ', shift: 'ଣ' },
    { code: 'KeyM', latin: 'm', latinShift: 'M', normal: 'ମ', shift: 'ଂ' },
  ],
];

export const QUICK_MATRAS: Record<'hi' | 'or', string[]> = {
  hi: ['ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', 'ं', 'ँ', 'ः', '्', '।'],
  or: ['ା', 'ି', 'ୀ', 'ୁ', 'ୂ', 'େ', 'ୈ', 'ୋ', 'ୌ', 'ଂ', 'ଁ', 'ଃ', '୍', '।'],
};

function buildInscriptLookup(rows: VirtualKeyDef[][]): Map<string, VirtualKeyDef> {
  const map = new Map<string, VirtualKeyDef>();
  for (const row of rows) {
    for (const def of row) {
      map.set(def.code, def);
    }
  }
  return map;
}

const HINDI_INSCRIPT_BY_CODE = buildInscriptLookup(HINDI_INSCRIPT_ROWS);
const ODIA_INSCRIPT_BY_CODE = buildInscriptLookup(ODIA_INSCRIPT_ROWS);

export function getInscriptCharForKey(
  lang: 'hi' | 'or',
  code: string,
  shiftKey: boolean
): string | null {
  const map = lang === 'hi' ? HINDI_INSCRIPT_BY_CODE : ODIA_INSCRIPT_BY_CODE;
  const def = map.get(code);
  if (!def) return null;
  return shiftKey ? def.shift : def.normal;
}

export function getKeyboardRows(
  lang: 'hi' | 'or',
  mode: KeyboardLayoutMode
): VirtualKeyDef[][] {
  if (mode === 'inscript') {
    return lang === 'hi' ? HINDI_INSCRIPT_ROWS : ODIA_INSCRIPT_ROWS;
  }
  return lang === 'hi' ? HINDI_PHONETIC_ROWS : ODIA_PHONETIC_ROWS;
}
