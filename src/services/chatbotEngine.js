import { CROPS_DATA } from '../data/cropsData.js';

/**
 * FarmSaathi AI client:
 * - Calls backend POST /api/assistant (streaming SSE via @google/genai, no API key in frontend)
 * - Falls back cleanly to the local rule-based Indian agriculture knowledge base when offline or on API errors
 */

export const DEFAULT_ATTACHMENT_PROMPT =
  'Analyze this uploaded crop image or farm document and give practical farming advice.';

const ASSISTANT_ENDPOINT = '/api/assistant';
const HEALTH_ENDPOINT = '/api/health';

const CROP_KEYWORDS = {
  rice: [
    'rice', 'paddy', 'dhan', 'dhaan', 'chawal', 'धान', 'चावल', 'ଧାନ', 'ଚାଉଳ'
  ],
  potato: [
    'potato', 'aloo', 'alu', 'tuber', 'आलू', 'ଆଳୁ'
  ],
  ladyfinger: [
    'ladyfinger', 'lady finger', 'okra', 'bhindi', 'bhendi', 'भिंडी', 'ଭେଣ୍ଡି'
  ]
};

const TOPIC_KEYWORDS = {
  irrigation: [
    'irrigat', 'water', 'moisture', 'flood', 'drought', 'dry', 'watering',
    'सिंचाई', 'पानी', 'नमी', 'ଜଳସେଚନ', 'ପାଣି', 'ଆର୍ଦ୍ରତା'
  ],
  fertilizer: [
    'fertiliz', 'urea', 'npk', 'manure', 'compost', 'nutrient', 'dap', 'potash', 'nitrogen',
    'खाद', 'उर्वरक', 'यूरिया', 'कम्पोस्ट', 'गोबर', 'ସାର', 'ୟୁରିଆ', 'ଖତ', 'ଗୋବର'
  ],
  pest_disease: [
    'pest', 'insect', 'disease', 'blight', 'blast', 'borer', 'whitefly', 'fungus', 'spot', 'yellow', 'rot', 'bug', 'protect', 'identify', 'aphid', 'virus',
    'कीट', 'रोग', 'बीमारी', 'झुलसा', 'फफूंद', 'बचा', 'पहचान', 'सफेद मक्खी',
    'ପୋକ', 'ରୋଗ', 'ବ୍ଲାଇଟ୍', 'ବ୍ଲାଷ୍ଟ', 'ରକ୍ଷା', 'ଚିହ୍ନି', 'ଧଳା ମାଛି'
  ],
  soil: [
    'soil', 'ph', 'loam', 'clay', 'sand', 'land', 'bed', 'ridge', 'preparation',
    'मिट्टी', 'भूमि', 'जुताई', 'मेड़', 'ମାଟି', 'ଜମି', 'ଶିଆର'
  ],
  harvest: [
    'harvest', 'pick', 'cut', 'dig', 'store', 'storage', 'dry', 'maturity', 'ready',
    'कटाई', 'तुड़ाई', 'खुदाई', 'भंडारण', 'ଅମଳ', 'ତୋଳି', 'ଖୋଳି', 'ସାଇତି'
  ],
  stages: [
    'stage', 'growth', 'seedling', 'nursery', 'flower', 'tiller', 'cultivat', 'grow', 'sow', 'plant',
    'चरण', 'बुवाई', 'रोपाई', 'अवस्था', 'फूल', 'खेती', 'ପର୍ଯ୍ୟାୟ', 'ଚାଷ', 'ତଳି', 'ଫୁଲ'
  ],
  weather_rain: [
    'rain', 'heavy rainfall', 'monsoon', 'storm', 'wind', 'heat', 'temperature', 'weather', 'waterlog', 'flood',
    'बारिश', 'वर्षा', 'मानसून', 'आंधी', 'हवा', 'गर्मी', 'मौसम', 'जलभराव',
    'ବର୍ଷା', 'ମୌସୁମୀ', 'ଝଡ଼', 'ପବନ', 'ଖରା', 'ପାଣିପାଗ'
  ],
  sustainable: [
    'organic', 'mulch', 'sustainable', 'rotation', 'vermicompost', 'natural', 'neem',
    'जैविक', 'मल्चिंग', 'फसल चक्र', 'नीम', 'ଟିକାଉ', 'ଜୈବିକ', 'ନିମ୍ବ'
  ]
};

const GREETING_KEYWORDS = [
  'hello', 'hi', 'hey', 'namaskar', 'namaste', 'good morning', 'good evening',
  'नमस्कार', 'नमस्ते', 'हेलो', 'ନମସ୍କାର', 'ହେଲୋ'
];

function detectCrop(text, fallbackCropId = null) {
  const lower = text.toLowerCase();
  for (const [cropId, words] of Object.entries(CROP_KEYWORDS)) {
    if (words.some((w) => lower.includes(w))) {
      return cropId;
    }
  }
  return fallbackCropId;
}

function detectTopic(text) {
  const lower = text.toLowerCase();
  for (const [topic, words] of Object.entries(TOPIC_KEYWORDS)) {
    if (words.some((w) => lower.includes(w))) {
      return topic;
    }
  }
  if (GREETING_KEYWORDS.some((w) => lower.includes(w))) {
    return 'greeting';
  }
  return null;
}

function buildCropTopicAnswer(cropId, topic, language) {
  const crop = CROPS_DATA[cropId];
  if (!crop) return null;
  const name = crop.name[language] || crop.name.en;

  const sectionMap = {
    irrigation: 'irrigation',
    fertilizer: 'fertilizer',
    pest_disease: 'pests',
    soil: 'soil',
    harvest: 'harvesting',
    stages: 'cultivation'
  };

  if (topic && sectionMap[topic]) {
    const field = sectionMap[topic];
    const body = crop[field][language] || crop[field].en;
    const prefix = {
      en: `Here is guidance for **${name}**:\n\n`,
      hi: `**${name}** के लिए यह मार्गदर्शन देखें:\n\n`,
      or: `**${name}** ପାଇଁ ଏହି ପରାମର୍ଶ ଦେଖନ୍ତୁ:\n\n`
    }[language];

    const stageList =
      topic === 'stages'
        ? `\n\n${(crop.stages[language] || crop.stages.en).map((s) => `• ${s}`).join('\n')}`
        : '';

    return `${prefix}${body}${stageList}`;
  }

  const overview = crop.cultivation[language] || crop.cultivation.en;
  const irrigation = crop.irrigation[language] || crop.irrigation.en;
  const followUp = {
    en: `\n\nTip: You can also ask about **${crop.shortName.en}** fertilizer, pests, soil, or harvesting.`,
    hi: `\n\nसुझाव: आप मुझसे **${crop.shortName.hi}** की खाद, कीट-रोग, मिट्टी या कटाई के बारे में भी पूछ सकते हैं।`,
    or: `\n\nପରାମର୍ଶ: ଆପଣ ମୋତେ **${crop.shortName.or}** ର ସାର, ପୋକ-ରୋଗ, ମାଟି କିମ୍ବା ଅମଳ ବିଷୟରେ ମଧ୍ୟ ପଚାରିପାରିବେ।`
  }[language];

  return `**${name}**\n${overview}\n\n${irrigation}${followUp}`;
}

function buildWeatherGuidance(language) {
  return {
    en: `**Weather & Heavy Rainfall Precautions:**\n• Clear field drainage channels immediately so rainwater does not stagnate, especially in Potato and Ladyfinger ridges.\n• Postpone irrigation and avoid spraying fertilizers or pesticides just before rain.\n• In Rice fields, maintain bund height to hold 2–5 cm water safely while draining excess water.\n• After rain stops, inspect leaves for fungal spots due to high humidity.`,
    hi: `**मौसम और भारी बारिश से बचाव के उपाय:**\n• खेत की जल-निकासी नालियां तुरंत साफ करें ताकि पानी न भरे, खासकर आलू और भिंडी की मेड़ों में।\n• बारिश से ठीक पहले सिंचाई और खाद या कीटनाशक का छिड़काव टाल दें।\n• धान के खेत में मेड़ मजबूत रखें ताकि 2–5 सेमी पानी रहे और अतिरिक्त पानी बाहर निकल सके।\n• बारिश रुकने के बाद अधिक नमी के कारण पत्तियों पर फफूंद रोग की जांच करें।`,
    or: `**ପାଣିପାଗ ଏବଂ ପ୍ରବଳ ବର୍ଷା ସମୟରେ ସତର୍କତା:**\n• କ୍ଷେତର ପାଣି ନିଷ୍କାସନ ନାଳଗୁଡ଼ିକୁ ତୁରନ୍ତ ସଫା କରନ୍ତୁ ଯେପରି ପାଣି ଜମି ନ ରହେ (ବିଶେଷକରି ଆଳୁ ଓ ଭେଣ୍ଡି କ୍ଷେତରେ)।\n• ବର୍ଷା ପୂର୍ବରୁ ଜଳସେଚନ ଏବଂ ସାର ବା ଔଷଧ ସିଞ୍ଚନ ବନ୍ଦ ରଖନ୍ତୁ।\n• ଧାନ କ୍ଷେତରେ ୨–୫ ସେ.ମି. ପାଣି ରଖି ଅତିରିକ୍ତ ପାଣି ବାହାର କରିଦେବା ପାଇଁ ହିଡ଼ ଠିକ୍ ରଖନ୍ତୁ।\n• ବର୍ଷା ଛାଡ଼ିବା ପରେ ଆର୍ଦ୍ରତା ଯୋଗୁଁ ପତ୍ରରେ ଫିମ୍ପି ରୋଗ ହୋଇଛି କି ନାହିଁ ଯାଞ୍ଚ କରନ୍ତୁ।`
  }[language];
}

function buildSustainableGuidance(language) {
  return {
    en: `**Soil Health & Sustainable Farming Tips:**\n• Mix well-decomposed farmyard manure or vermicompost before sowing.\n• Use dry paddy straw mulching in Potato and Ladyfinger to retain soil moisture and suppress weeds.\n• Rotate Kharif paddy with pulses (moong/urid) or vegetables to break pest cycles naturally.\n• Start pest control with pheromone traps, yellow sticky cards, and neem-based sprays.`,
    hi: `**मिट्टी स्वास्थ्य और टिकाऊ खेती के सुझाव:**\n• बुवाई से पहले अच्छी सड़ी गोबर खाद या वर्मीकम्पोस्ट मिलाएं।\n• आलू और भिंडी में नमी बचाने व खरपतवार रोकने के लिए धान के पुआल की मल्चिंग करें।\n• खरीफ धान के बाद मूंग, उड़द या सब्जियां लगाकर फसल चक्र अपनाएं।\n• कीट नियंत्रण की शुरुआत फेरोमोन जाल, पीले चिपचिपे कार्ड और नीम आधारित स्प्रे से करें।`,
    or: `**ମାଟି ସ୍ୱାସ୍ଥ୍ୟ ଓ ସ୍ଥାୟୀ ଚାଷ ପରାମର୍ଶ:**\n• ବୁଣିବା ପୂର୍ବରୁ ପଚା ଗୋବର ଖତ କିମ୍ବା ଜିଆଖତ ମାଟିରେ ମିଶାନ୍ତୁ।\n• ଆଳୁ ଓ ଭେଣ୍ଡିରେ ଆର୍ଦ୍ରତା ରଖିବା ପାଇଁ ଧାନ ନଡ଼ା ମଲ୍‌ଚିଂ ବ୍ୟବହାର କରନ୍ତୁ।\n• ଖରିଫ ଧାନ ପରେ ମୁଗ, ବିରି କିମ୍ବା ପରିବା ଚାଷ କରି ଫସଲ ପର୍ଯ୍ୟାୟ ଅନୁସରଣ କରନ୍ତୁ।\n• ପୋକ ନିୟନ୍ତ୍ରଣ ପାଇଁ ପ୍ରଥମେ ଫେରୋମୋନ୍ ଯନ୍ତା, ହଳଦିଆ କାର୍ଡ ଓ ନିମ୍ବ ତେଲ ବ୍ୟବହାର କରନ୍ତୁ।`
  }[language];
}

function buildOfflineAttachmentFallback({ attachments, cropId, language }) {
  const crop = CROPS_DATA[cropId] || CROPS_DATA.rice;
  const cropName = crop.name[language] || crop.name.en;
  const pestsText = crop.pests[language] || crop.pests.en;
  const fileNames = attachments.map((a) => a.name).filter(Boolean).join(', ');
  const hasImages = attachments.some((a) => (a.mimeType || '').startsWith('image/'));

  const intro = {
    en: `I received your uploaded ${hasImages ? 'photo/file' : 'document'} (${fileNames}). Live Gemini AI vision/document analysis is currently in offline mode, so here is a practical **${cropName}** diagnostic checklist to inspect right away:`,
    hi: `आपकी अपलोड की गई फ़ाइल (${fileNames}) प्राप्त हुई। लाइव Gemini AI जांच अभी ऑफ़लाइन मोड में है, इसलिए अपनी **${cropName}** फसल के लिए यह जांच सूची देखें:`,
    or: `ଆପଣଙ୍କ ଅପଲୋଡ୍ ହୋଇଥିବା ଫାଇଲ୍ (${fileNames}) ମିଳିଛି। ଲାଇଭ୍ Gemini AI ପରୀକ୍ଷା ବର୍ତ୍ତମାନ ଅଫଲାଇନ୍ ମୋଡ୍‌ରେ ଥିବାରୁ, ଆପଣଙ୍କ **${cropName}** ଫସଲ ପାଇଁ ଏହି ଯାଞ୍ଚ ତାଲିକା ଦେଖନ୍ତୁ:`
  }[language];

  const checklist = {
    en: [
      '• **Check leaf & stem symptoms:** Look for yellowing from tips, concentric brown spots, white powdery patches, or chewed edges on both sides of leaves.',
      '• **Inspect soil & root zone:** Gently check 5 cm below the surface for waterlogging, foul smell (root rot), or dry cracking.',
      '• **Review key numbers (for documents/soil cards):** Note soil pH (ideal 5.5–7.0), Nitrogen/Phosphorus/Potash status, and organic carbon before applying urea or DAP.',
      `• **Crop-specific focus (${cropName}):** ${pestsText}`,
      '• **Next safe step:** Share a clear daylight photo with your local Krishi Vigyan Kendra (KVK) or retry once connected to Gemini AI.'
    ].join('\n'),
    hi: [
      '• **पत्तियों और तने की जांच करें:** पत्तियों के दोनों ओर पीलापन, भूरे धब्बे, सफेद चूर्ण या कीड़ों के कुतरने के निशान देखें।',
      '• **मिट्टी और जड़ क्षेत्र देखें:** 5 सेमी गहराई में देखें कि कहीं जलभराव, जड़ सड़न की बदबू या अत्यधिक सूखापन तो नहीं है।',
      '• **रिपोर्ट/मृदा कार्ड जांच:** यूरिया या DAP डालने से पहले मिट्टी का pH (5.5–7.0 आदर्श), NPK स्तर और जैविक कार्बन जांचें।',
      `• **फसल विशेष ध्यान (${cropName}):** ${pestsText}`,
      '• **सुरक्षित अगला कदम:** सटीक सलाह के लिए दिन की रोशनी में स्पष्ट फोटो नजदीकी KVK को दिखाएं या इंटरनेट जुड़ने पर पुनः प्रयास करें।'
    ].join('\n'),
    or: [
      '• **ପତ୍ର ଓ କାଣ୍ଡ ପରୀକ୍ଷା କରନ୍ତୁ:** ପତ୍ରର ଉଭୟ ପାର୍ଶ୍ୱରେ ହଳଦିଆ ପଡ଼ିବା, ବାଦାମୀ ଦାଗ, ଧଳା ପାଉଡର କିମ୍ବା ପୋକ ଖାଇଥିବା ଚିହ୍ନ ଦେଖନ୍ତୁ।',
      '• **ମାଟି ଓ ଚେର ଯାଞ୍ଚ କରନ୍ତୁ:** ୫ ସେ.ମି. ତଳେ ପାଣି ଜମି ରହିଛି କି, ଚେର ସଢ଼ିବା ଗନ୍ଧ ଅଛି କି ମାଟି ଫାଟି ଶୁଖିଯାଇଛି ଦେଖନ୍ତୁ।',
      '• **ଦସ୍ତାବେଜ/ମୃତ୍ତିକା କାର୍ଡ ଯାଞ୍ଚ:** ୟୁରିଆ ବା DAP ଦେବା ପୂର୍ବରୁ ମାଟିର pH (ଆଦର୍ଶ ୫.୫–୭.୦), NPK ଏବଂ ଜୈବିକ ଅଙ୍ଗାରକ ପରିମାଣ ଦେଖନ୍ତୁ।',
      `• **ଫସଲ ବିଶେଷ ସତର୍କତା (${cropName}):** ${pestsText}`,
      '• **ପରବର୍ତ୍ତୀ ସୁରକ୍ଷିତ ପଦକ୍ଷେପ:** ସଠିକ୍ ପରୀକ୍ଷା ପାଇଁ ସ୍ପଷ୍ଟ ଫଟୋ ନିକଟସ୍ଥ KVK କୁ ଦେଖାନ୍ତୁ କିମ୍ବା ଅନଲାଇନ୍ ହେଲେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।'
    ].join('\n')
  }[language];

  return `${intro}\n\n${checklist}`;
}

export function getOfflineFallbackReply({
  message,
  language = 'en',
  contextCropId = null,
  farmerContext = null,
  attachments = []
}) {
  const trimmed = (message || '').trim();
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
  const effectiveMessage = trimmed || (hasAttachments ? DEFAULT_ATTACHMENT_PROMPT : '');

  const fallbackCrop = contextCropId || farmerContext?.crops?.[0] || null;
  const detectedCrop = detectCrop(effectiveMessage, fallbackCrop);
  const topic = detectTopic(effectiveMessage);

  if (hasAttachments) {
    return {
      text: buildOfflineAttachmentFallback({
        attachments,
        cropId: detectedCrop || 'rice',
        language
      }),
      detectedCrop: detectedCrop || 'rice',
      source: 'local'
    };
  }

  if (topic === 'greeting' && !detectCrop(effectiveMessage, null)) {
    return {
      text: {
        en: 'Namaskar! Happy to help you today. Which crop would you like guidance on — Rice (Paddy), Potato, or Ladyfinger?',
        hi: 'नमस्कार! आज आपकी मदद करके खुशी होगी। आप किस फसल के बारे में जानना चाहते हैं — धान, आलू या भिंडी?',
        or: 'ନମସ୍କାର! ଆଜି ଆପଣଙ୍କୁ ସାହାଯ୍ୟ କରି ଖୁସି ଲାଗୁଛି। ଆପଣ କେଉଁ ଫସଲ ବିଷୟରେ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି — ଧାନ, ଆଳୁ ନା ଭେଣ୍ଡି?'
      }[language],
      detectedCrop: null,
      source: 'local'
    };
  }

  if (topic === 'weather_rain') {
    const weatherText = buildWeatherGuidance(language);
    if (detectedCrop && CROPS_DATA[detectedCrop]) {
      const cropTip = buildCropTopicAnswer(detectedCrop, 'irrigation', language);
      return {
        text: `${weatherText}\n\n${cropTip}`,
        detectedCrop,
        source: 'local'
      };
    }
    return { text: weatherText, detectedCrop: null, source: 'local' };
  }

  if (topic === 'sustainable') {
    return {
      text: buildSustainableGuidance(language),
      detectedCrop,
      source: 'local'
    };
  }

  if (detectedCrop && CROPS_DATA[detectedCrop]) {
    return {
      text: buildCropTopicAnswer(detectedCrop, topic, language),
      detectedCrop,
      source: 'local'
    };
  }

  if (
    topic === 'irrigation' ||
    topic === 'fertilizer' ||
    topic === 'pest_disease' ||
    topic === 'soil' ||
    topic === 'harvest'
  ) {
    const riceNote = buildCropTopicAnswer('rice', topic, language);
    const askWhich = {
      en: `\n\nIf you want guidance specifically for **Potato** or **Ladyfinger**, mention the crop name in your question.`,
      hi: `\n\nयदि आप विशेष रूप से **आलू** या **भिंडी** के बारे में जानना चाहते हैं, तो अपने सवाल में फसल का नाम लिखें।`,
      or: `\n\nଯଦି ଆପଣ ବିଶେଷକରି **ଆଳୁ** କିମ୍ବା **ଭେଣ୍ଡି** ବିଷୟରେ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି, ତେବେ ପ୍ରଶ୍ନରେ ଫସଲର ନାମ ଲେଖନ୍ତୁ।`
    }[language];
    return {
      text: `${riceNote}${askWhich}`,
      detectedCrop: 'rice',
      source: 'local'
    };
  }

  return {
    text: {
      en: `I am currently in **Offline mode**, so I can best help with **Rice (Paddy)**, **Potato**, **Ladyfinger**, **irrigation**, **fertilizers**, **pest management**, **soil health**, and **weather decisions**.\n\nTry asking:\n• "When should I irrigate my paddy field?"\n• "Which fertilizer is suitable for ladyfinger?"\n• "How can I identify potato plant diseases?"`,
      hi: `अभी मैं **ऑफ़लाइन मोड** में हूँ, इसलिए मैं **धान**, **आलू**, **भिंडी**, **सिंचाई**, **खाद**, **कीट नियंत्रण**, **मिट्टी स्वास्थ्य** और **मौसम आधारित खेती** में मदद कर सकता हूँ।\n\nआप ये सवाल पूछकर देख सकते हैं:\n• "धान के खेत में सिंचाई कब करनी चाहिए?"\n• "भिंडी के लिए कौन सी खाद उपयुक्त है?"\n• "आलू के पौधों के रोगों की पहचान कैसे करें?"`,
      or: `ବର୍ତ୍ତମାନ ମୁଁ **ଅଫଲାଇନ୍ ମୋଡ୍** ରେ ଅଛି, ତେଣୁ ମୁଁ **ଧାନ**, **ଆଳୁ**, **ଭେଣ୍ଡି**, **ଜଳସେଚନ**, **ସାର**, **ପୋକ ନିୟନ୍ତ୍ରଣ**, **ମାଟି ସ୍ୱାସ୍ଥ୍ୟ** ଏବଂ **ପାଣିପାଗ ଆଧାରିତ ଚାଷ** ରେ ସାହାଯ୍ୟ କରିପାରିବି।\n\nଆପଣ ଏହି ପ୍ରଶ୍ନଗୁଡ଼ିକ ପଚାରିପାରିବେ:\n• "ଧାନ କ୍ଷେତରେ ଜଳସେଚନ କେବେ କରିବା ଉଚିତ?"\n• "ଭେଣ୍ଡି ପାଇଁ କେଉଁ ସାର ଉପଯୁକ୍ତ?"\n• "ଆଳୁ ଗଛର ରୋଗ କିପରି ଚିହ୍ନିବି?"`
    }[language],
    detectedCrop: null,
    source: 'local'
  };
}

export async function checkAssistantHealth() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { connected: false, geminiKeyLoaded: false, model: null, reason: 'offline' };
  }
  try {
    const res = await fetch(HEALTH_ENDPOINT, { method: 'GET' });
    if (!res.ok) {
      console.error('[FarmSaathi Health Check Error]', {
        endpoint: HEALTH_ENDPOINT,
        status: res.status
      });
      return { connected: false, geminiKeyLoaded: false, model: null, reason: 'unreachable' };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      console.error('[FarmSaathi Health Check Error]', {
        endpoint: HEALTH_ENDPOINT,
        reason: 'non-json-response',
        contentType
      });
      return { connected: false, geminiKeyLoaded: false, model: null, reason: 'unreachable' };
    }
    const data = await res.json();
    const geminiKeyLoaded = Boolean(data?.geminiKeyLoaded ?? data?.configured);
    return {
      connected: Boolean(data?.ok) && geminiKeyLoaded,
      geminiKeyLoaded,
      model: data?.model || null,
      reason: geminiKeyLoaded ? null : 'missing_key'
    };
  } catch (err) {
    console.error('[FarmSaathi Health Check Error]', err);
    return { connected: false, geminiKeyLoaded: false, model: null, reason: 'unreachable' };
  }
}

export async function checkAssistantStatus() {
  return checkAssistantHealth();
}

/**
 * Streams a live response from POST /api/assistant (SSE) and falls back to offline KB on failure.
 */
export async function streamFarmSaathiReply({
  message,
  history = [],
  language = 'en',
  contextCropId = null,
  farmerContext = null,
  weatherContext = null,
  activeCropStage = null,
  attachments = [],
  signal = null,
  onToken
}) {
  const trimmed = (message || '').trim();
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
  const effectiveMessage = trimmed || (hasAttachments ? DEFAULT_ATTACHMENT_PROMPT : '');

  if (!effectiveMessage) {
    return {
      text: {
        en: 'Please type a farming question about crops, weather, or soil care.',
        hi: 'कृपया फसल, मौसम या मिट्टी से जुड़ा कोई प्रश्न लिखें।',
        or: 'ଦୟାକରି ଫସଲ, ପାଣିପାଗ କିମ୍ବା ମାଟି ବିଷୟରେ ଏକ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ।'
      }[language],
      source: 'local'
    };
  }

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!isOnline) {
    const offline = getOfflineFallbackReply({
      message: effectiveMessage,
      language,
      contextCropId,
      farmerContext,
      attachments
    });
    return {
      ...offline,
      fallbackReason: 'offline'
    };
  }

  let streamedText = '';

  try {
    const response = await fetch(ASSISTANT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        message: effectiveMessage,
        history: Array.isArray(history) ? history.slice(-10) : [],
        language,
        contextCropId: contextCropId || null,
        farmerContext,
        weatherContext,
        activeCropStage,
        attachments: attachments.map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
          data: a.data
        })),
        stream: true
      })
    });

    if (!response.ok) {
      let errData = {};
      try {
        errData = await response.json();
      } catch {
        // Ignore non-JSON body
      }
      const err = new Error(errData?.message || errData?.error || `Assistant API error (${response.status})`);
      err.status = response.status;
      err.code = errData?.code || null;
      throw err;
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/event-stream') || !response.body) {
      const json = await response.json();
      const text = (json?.text || '').trim();
      if (!text) throw new Error('Empty response');
      if (onToken) onToken(text);
      return { text, source: 'gemini', model: json?.model };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;

        let evt;
        try {
          evt = JSON.parse(jsonStr);
        } catch {
          continue;
        }

        if (evt.error || evt.code) {
          const err = new Error(evt.message || evt.error || 'Gemini streaming error');
          err.status = evt.status || 502;
          err.code = evt.code || null;
          throw err;
        }

        if (evt.chunk) {
          streamedText += evt.chunk;
          if (onToken) onToken(streamedText);
        }
      }
    }

    if (!streamedText.trim()) {
      const emptyErr = new Error('Empty streamed response from Gemini AI');
      emptyErr.code = 'EMPTY_RESPONSE';
      emptyErr.status = 502;
      throw emptyErr;
    }

    return {
      text: streamedText.trim(),
      source: 'gemini'
    };
  } catch (err) {
    if (signal?.aborted || err?.name === 'AbortError') {
      return {
        text: streamedText.trim(),
        source: 'gemini',
        aborted: true
      };
    }

    const status = Number(err?.status) || 0;
    const errorCode = String(err?.code || '').toUpperCase();
    const errorMessage = err?.message || 'Unknown error';

    console.error('[FarmSaathi AI Error]', {
      endpoint: ASSISTANT_ENDPOINT,
      status,
      code: errorCode || 'FETCH_ERROR',
      message: errorMessage,
      err
    });

    let fallbackReason = 'network';
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      fallbackReason = 'offline';
    } else if (errorCode === 'MISSING_KEY' || (status === 503 && /missing|not configured/i.test(errorMessage))) {
      fallbackReason = 'missing_key';
    } else if (errorCode === 'INVALID_KEY' || status === 400 || status === 403) {
      fallbackReason = 'invalid_key';
    } else if (errorCode === 'MODEL_NOT_FOUND' || status === 404) {
      fallbackReason = 'model_not_found';
    } else if (errorCode === 'QUOTA_EXCEEDED' || errorCode === 'RATE_LIMITED' || status === 429) {
      fallbackReason = 'quota';
    } else if (errorCode === 'TIMEOUT' || status === 408 || status === 504) {
      fallbackReason = 'timeout';
    } else if (errorCode === 'PAYLOAD_TOO_LARGE' || status === 413) {
      fallbackReason = 'payload_too_large';
    }

    const offline = getOfflineFallbackReply({
      message: effectiveMessage,
      language,
      contextCropId,
      farmerContext,
      attachments
    });

    return {
      ...offline,
      fallbackReason,
      errorCode: errorCode || (status ? `HTTP_${status}` : 'NETWORK_ERROR'),
      errorMessage
    };
  }
}
