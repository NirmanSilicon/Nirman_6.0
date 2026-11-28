import { CROPS_DATA } from '../data/cropsData';

export const CROP_STAGES = {
  rice: [
    {
      key: 'nursery',
      label: { en: 'Nursery', hi: 'नर्सरी', or: 'ତଳି ଘରା' },
      note: {
        en: 'Keep nursery beds moist (not waterlogged) and shield seedlings from heavy rain or harsh midday heat.',
        hi: 'नर्सरी की क्यारी में हल्की नमी रखें (जलभराव नहीं) और पौधों को तेज धूप या भारी बारिश से बचाएं।',
        or: 'ତଳି ଘରାରେ ହାଲୁକା ଆର୍ଦ୍ରତା ରଖନ୍ତୁ (ପାଣି ଜମିବାକୁ ଦିଅନ୍ତୁ ନାହିଁ) ଏବଂ ଚାରାକୁ ପ୍ରଖର ଖରା ବା ବର୍ଷାରୁ ରକ୍ଷା କରନ୍ତୁ।'
      }
    },
    {
      key: 'transplanting',
      label: { en: 'Transplanting', hi: 'रोपाई', or: 'ରୋଇବା' },
      note: {
        en: 'Transplant healthy 21–25 day seedlings at shallow 2–3 cm depth and maintain thin standing water.',
        hi: '21–25 दिन के स्वस्थ पौधों की 2–3 सेमी गहराई पर रोपाई करें और खेत में हल्का पानी रखें।',
        or: '୨୧–୨୫ ଦିନର ସୁସ୍ଥ ତଳିକୁ ୨–୩ ସେ.ମି. ଗଭୀରତାରେ ରୁଅନ୍ତୁ ଏବଂ କ୍ଷେତରେ ହାଲୁକା ପାଣି ରଖନ୍ତୁ।'
      }
    },
    {
      key: 'vegetative',
      label: { en: 'Vegetative', hi: 'वानस्पतिक', or: 'ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟ' },
      note: {
        en: 'Support active tillering with timely weeding, split nitrogen, and leaf checks for stem borer or leaf folder.',
        hi: 'कल्ले निकलते समय निराई-गुड़ाई करें, बांटकर यूरिया दें और तना छेदक व पत्ता लपेटक की जांच करें।',
        or: 'ପିଲ ବାହାରିବା ସମୟରେ ଘାସ ବାଛନ୍ତୁ, ଭାଗ କରି ୟୁରିଆ ଦିଅନ୍ତୁ ଏବଂ ମଞ୍ଜୀ ଓ ପତ୍ରମୋଡ଼ା ପୋକ ଯାଞ୍ଚ କରନ୍ତୁ।'
      }
    },
    {
      key: 'flowering',
      label: { en: 'Flowering', hi: 'फूल अवस्था', or: 'ଫୁଲ ପର୍ଯ୍ୟାୟ' },
      note: {
        en: 'Prevent moisture stress during panicle emergence and flowering; avoid midday spraying.',
        hi: 'बाली और फूल आने के समय पानी की कमी न होने दें; दोपहर में छिड़काव से बचें।',
        or: 'ଥୋଡ଼ ଓ ଫୁଲ ଆସିବା ସମୟରେ ପାଣି ଅଭାବ ହେବାକୁ ଦିଅନ୍ତୁ ନାହିଁ; ମଧ୍ୟାହ୍ନରେ ଔଷଧ ସିଞ୍ଚନ କରନ୍ତୁ ନାହିଁ।'
      }
    },
    {
      key: 'grainFilling',
      label: { en: 'Grain Filling', hi: 'दाना भरना', or: 'ଦାନା ଭରିବା' },
      note: {
        en: 'Keep fields lightly moist without deep flooding and watch for brown planthopper at plant bases.',
        hi: 'खेत में हल्की नमी रखें, गहरा पानी न भरें और पौधों के निचले हिस्से में भूरा माहू जांचें।',
        or: 'କ୍ଷେତରେ ହାଲୁକା ଆର୍ଦ୍ରତା ରଖନ୍ତୁ ଏବଂ ଗଛ ମୂଳରେ ମାଟିଆ ଗୁଣ୍ଡି ପୋକ (BPH) ଅଛି କି ନାହିଁ ଦେଖନ୍ତୁ।'
      }
    },
    {
      key: 'harvest',
      label: { en: 'Harvest', hi: 'कटाई', or: 'ଅମଳ' },
      note: {
        en: 'Drain the paddy field 10–15 days before harvest and dry grains to 13–14% moisture before storage.',
        hi: 'कटाई से 10–15 दिन पहले खेत से पानी निकालें और भंडारण से पहले दानों को 13–14% नमी तक सुखाएं।',
        or: 'ଅମଳର ୧୦–୧୫ ଦିନ ପୂର୍ବରୁ କ୍ଷେତରୁ ପାଣି କାଟି ଦିଅନ୍ତୁ ଏବଂ ସାଇତିବା ପୂର୍ବରୁ ଧାନକୁ ଭଲ ଭାବେ ଶୁଖାନ୍ତୁ।'
      }
    }
  ],
  potato: [
    {
      key: 'planting',
      label: { en: 'Planting', hi: 'बुवाई', or: 'ଲଗାଇବା' },
      note: {
        en: 'Plant certified seed tubers on well-drained raised ridges and keep light soil moisture for sprouting.',
        hi: 'अच्छी जल-निकासी वाली मेड़ों पर प्रमाणित बीज कंद लगाएं और अंकुरण के लिए हल्की नमी बनाए रखें।',
        or: 'ଭଲ ଜଳ ନିଷ୍କାସନ ଥିବା ଶିଆରରେ ପ୍ରମାଣିତ ବିହନ ଆଳୁ ଲଗାନ୍ତୁ ଏବଂ ଗଜା ପାଇଁ ହାଲୁକା ଆର୍ଦ୍ରତା ରଖନ୍ତୁ।'
      }
    },
    {
      key: 'vegetative',
      label: { en: 'Vegetative', hi: 'वानस्पतिक', or: 'ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟ' },
      note: {
        en: 'Do timely weeding and earthing-up around 25–30 days to support strong stem and canopy growth.',
        hi: '25–30 दिन पर निराई और मिट्टी चढ़ाने (अर्थिंग-अप) का काम समय पर पूरा करें।',
        or: '୨୫–୩୦ ଦିନରେ ଘାସ ବାଛିବା ଏବଂ ଗଛ ମୂଳରେ ମାଟି ଟେକିବା (ଆର୍ଥିଙ୍ଗ୍-ଅପ୍) କାମ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।'
      }
    },
    {
      key: 'tuberInitiation',
      label: { en: 'Tuber Initiation', hi: 'कंद बनना', or: 'ଆଳୁ ଆରମ୍ଭ' },
      note: {
        en: 'Maintain steady furrow moisture (without waterlogging) so stolons set uniform tubers.',
        hi: 'नाली में समान हल्की नमी रखें (जलभराव नहीं) ताकि कंद एक समान बनें।',
        or: 'ଶିଆରରେ ସମାନ ହାଲୁକା ଆର୍ଦ୍ରତା ରଖନ୍ତୁ (ପାଣି ଜମିବାକୁ ଦିଅନ୍ତୁ ନାହିଁ) ଯେପରି ଆଳୁ ସମାନ ଭାବେ ଗଠନ ହେବ।'
      }
    },
    {
      key: 'tuberDevelopment',
      label: { en: 'Tuber Development', hi: 'कंद विकास', or: 'ଆଳୁ ଗଠନ' },
      note: {
        en: 'Inspect lower leaves early for Late Blight spots during humid mornings and keep ridges intact.',
        hi: 'नमी वाली सुबह में निचली पत्तियों पर झुलसा रोग के धब्बे जांचें और मेड़ें मजबूत रखें।',
        or: 'ଆର୍ଦ୍ର ସକାଳେ ତଳ ପତ୍ରରେ ପତ୍ରପୋଡ଼ା (ବ୍ଲାଇଟ୍) ଦାଗ ଯାଞ୍ଚ କରନ୍ତୁ ଏବଂ ଶିଆର ଠିକ୍ ରଖନ୍ତୁ।'
      }
    },
    {
      key: 'maturity',
      label: { en: 'Maturity', hi: 'पकना', or: 'ପାଚିବା' },
      note: {
        en: 'Stop irrigation 10 days before digging, cure harvested tubers in shade, and store in a cool ventilated place.',
        hi: 'खुदाई से 10 दिन पहले सिंचाई बंद करें, आलू को छाया में सुखाएं और हवादार ठंडी जगह रखें।',
        or: 'ଖୋଳିବାର ୧୦ ଦିନ ପୂର୍ବରୁ ପାଣି ବନ୍ଦ କରନ୍ତୁ, ଛାଇରେ ଶୁଖାଇ ଥଣ୍ଡା ଓ ବାୟୁ ଚଳାଚଳ ଥିବା ସ୍ଥାନରେ ସାଇତନ୍ତୁ।'
      }
    }
  ],
  ladyfinger: [
    {
      key: 'seedling',
      label: { en: 'Seedling', hi: 'पौध', or: 'ଚାରା' },
      note: {
        en: 'Keep beds lightly moist without crusting and check young leaves for early aphids or whiteflies.',
        hi: 'क्यारी में हल्की नमी रखें और छोटे पौधों की पत्तियों पर शुरुआती माहू या सफेद मक्खी जांचें।',
        or: 'କିଆରିରେ ହାଲୁକା ଆର୍ଦ୍ରତା ରଖନ୍ତୁ ଏବଂ କଅଁଳ ପତ୍ରରେ ଜଉପୋକ ବା ଧଳା ମାଛି ଯାଞ୍ଚ କରନ୍ତୁ।'
      }
    },
    {
      key: 'vegetative',
      label: { en: 'Vegetative', hi: 'वानस्पतिक', or: 'ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟ' },
      note: {
        en: 'Clear weeds early, apply straw mulching, and set yellow sticky traps to monitor whiteflies.',
        hi: 'समय पर निराई करें, पुआल मल्चिंग अपनाएं और सफेद मक्खी की निगरानी के लिए पीले चिपचिपे कार्ड लगाएं।',
        or: 'ସମୟାନୁସାରେ ଘାସ ବାଛନ୍ତୁ, ନଡ଼ା ମଲ୍‌ଚିଂ କରନ୍ତୁ ଏବଂ ଧଳା ମାଛି ପାଇଁ ହଳଦିଆ ଅଠାଳିଆ କାର୍ଡ ଲଗାନ୍ତୁ।'
      }
    },
    {
      key: 'flowering',
      label: { en: 'Flowering', hi: 'फूल अवस्था', or: 'ଫୁଲ ପର୍ଯ୍ୟାୟ' },
      note: {
        en: 'Maintain even soil moisture to prevent flower drop and avoid harsh spraying when pollinators visit.',
        hi: 'फूल झड़ने से रोकने के लिए समान नमी बनाए रखें और मधुमक्खियों के समय तेज छिड़काव टालें।',
        or: 'ଫୁଲ ଝଡ଼ିବା ରୋକିବା ପାଇଁ ସମାନ ଆର୍ଦ୍ରତା ରଖନ୍ତୁ ଏବଂ ମହୁମାଛି ଥିବା ସମୟରେ କଠୋର ସିଞ୍ଚନ କରନ୍ତୁ ନାହିଁ।'
      }
    },
    {
      key: 'fruiting',
      label: { en: 'Fruiting', hi: 'फलन', or: 'ଫଳ ଧରିବା' },
      note: {
        en: 'Watch developing pods for shoot & fruit borer holes and remove damaged pods promptly.',
        hi: 'बनती फलियों में तना-फल छेदक के छेद देखें और प्रभावित फलियों को तुरंत हटाएं।',
        or: 'କଷି ଭେଣ୍ଡିରେ ଫଳ ବିନ୍ଧା ପୋକର କଣା ଦେଖନ୍ତୁ ଏବଂ କ୍ଷତିଗ୍ରସ୍ତ ଭେଣ୍ଡିକୁ ତୁରନ୍ତ ବାହାର କରନ୍ତୁ।'
      }
    },
    {
      key: 'harvest',
      label: { en: 'Harvest', hi: 'तुड़ाई', or: 'ତୋଳିବା' },
      note: {
        en: 'Harvest tender 7–10 cm pods every 2–3 days in cool morning hours to keep plants producing.',
        hi: 'हर 2–3 दिन में सुबह के समय 7–10 सेमी लंबी मुलायम भिंडी तोड़ें ताकि नए फूल आते रहें।',
        or: 'ପ୍ରତି ୨–୩ ଦିନରେ ସକାଳେ ୭–୧୦ ସେ.ମି. କୋମଳ ଭେଣ୍ଡି ତୋଳନ୍ତୁ ଯେପରି ନୂଆ ଫୁଲ ଆସିବା ଜାରି ରହିବ।'
      }
    }
  ]
};

export const DEFAULT_CROP_STAGE_KEY = {
  rice: 'vegetative',
  potato: 'tuberDevelopment',
  ladyfinger: 'flowering'
};

export function getStagesForCrop(cropId) {
  return CROP_STAGES[cropId] || CROP_STAGES.rice;
}

function pickPrimaryCrop(selectedCrops = ['rice'], weatherCurrent) {
  const list = Array.isArray(selectedCrops) && selectedCrops.length > 0 ? selectedCrops : ['rice'];
  const rainProb = weatherCurrent?.rainProbability ?? 0;
  const temp = weatherCurrent?.temperature ?? 28;
  const humidity = weatherCurrent?.humidity ?? 65;

  if (rainProb >= 60 && list.includes('potato')) return 'potato';
  if (humidity >= 75 && list.includes('potato')) return 'potato';
  if (temp >= 34 && list.includes('ladyfinger')) return 'ladyfinger';
  if (rainProb >= 55 && list.includes('rice')) return 'rice';
  return list[0];
}

/**
 * Generates ONE clear, actionable recommendation combining weather + farmer's selected crop and growth stage.
 */
export function generateTodaysFarmAdvice({
  weather,
  selectedCrops = ['rice'],
  language = 'en',
  focusedCropId = null,
  growthStage = null
}) {
  const current = weather?.current || {
    temperature: 30,
    humidity: 75,
    rainProbability: 60,
    windSpeed: 12
  };
  const isDemoData = weather?.source !== 'live';
  const cropId =
    focusedCropId && CROPS_DATA[focusedCropId]
      ? focusedCropId
      : pickPrimaryCrop(selectedCrops, current);
  const crop = CROPS_DATA[cropId] || CROPS_DATA.rice;
  const cropName = crop.shortName[language] || crop.shortName.en;

  const cropStages = getStagesForCrop(cropId);
  const defaultKey = DEFAULT_CROP_STAGE_KEY[cropId] || cropStages[0].key;
  const activeStageObj =
    cropStages.find((s) => s.key === growthStage) ||
    cropStages.find((s) => s.key === defaultKey) ||
    cropStages[0];
  const stageKey = activeStageObj.key;
  const stageName = activeStageObj.label[language] || activeStageObj.label.en;

  const rain = current.rainProbability ?? 0;
  const temp = current.temperature ?? 28;
  const humidity = current.humidity ?? 65;
  const wind = current.windSpeed ?? 10;

  let ruleKey = 'balanced';
  if (wind >= 25) {
    ruleKey = 'wind';
  } else if (rain >= 60) {
    ruleKey = 'rain';
  } else if (temp >= 34) {
    ruleKey = 'heat';
  } else if (humidity >= 75) {
    ruleKey = 'humidity';
  }

  const messages = {
    rain: {
      en: {
        headline: `Rain is expected (${rain}% chance). Postpone irrigation for your ${cropName} and check field drainage.`,
        explanation: `Your ${cropName} (${stageName}) does not need extra watering ahead of rainfall. Keeping drainage channels clear prevents waterlogging and root stress.`
      },
      hi: {
        headline: `बारिश की संभावना (${rain}%) है। अपनी ${cropName} फसल में सिंचाई टालें और जल निकासी जांचें।`,
        explanation: `आपकी ${cropName} (${stageName}) को बारिश से पहले अतिरिक्त पानी की जरूरत नहीं है। नालियां साफ रखने से जलभराव और जड़ सड़न से बचाव होगा।`
      },
      or: {
        headline: `ବର୍ଷାର ସମ୍ଭାବନା (${rain}%) ଅଛି। ଆପଣଙ୍କ ${cropName} ଫସଲରେ ଜଳସେଚନ ସ୍ଥଗିତ ରଖନ୍ତୁ ଏବଂ ଜଳ ନିଷ୍କାସନ ଯାଞ୍ଚ କରନ୍ତୁ।`,
        explanation: `ଆପଣଙ୍କ ${cropName} (${stageName}) କୁ ବର୍ଷା ପୂର୍ବରୁ ଅଧିକ ପାଣି ଦରକାର ନାହିଁ। ନାଳ ସଫା ରଖିଲେ ପାଣି ଜମିବା ଓ ଚେର ସଢ଼ିବା ରୋକାଯାଇପାରିବ।`
      }
    },
    heat: {
      en: {
        headline: `High temperature (${temp}°C) expected. Check soil moisture in your ${cropName} field and irrigate in the evening.`,
        explanation: `Warm conditions increase evaporation during ${stageName}. Evening or early-morning watering keeps roots cool and saves water.`
      },
      hi: {
        headline: `तापमान अधिक (${temp}°C) रहने की संभावना है। ${cropName} खेत की नमी जांचें और शाम को सिंचाई करें।`,
        explanation: `${stageName} के दौरान तेज गर्मी से नमी जल्दी सूखती है। शाम या सुबह सिंचाई करने से पौधों को राहत मिलती है और पानी बचता है।`
      },
      or: {
        headline: `ଅଧିକ ତାପମାତ୍ରା (${temp}°C) ସମ୍ଭାବନା ଅଛି। ${cropName} କ୍ଷେତର ମାଟି ଆର୍ଦ୍ରତା ଦେଖି ସନ୍ଧ୍ୟାରେ ପାଣି ଦିଅନ୍ତୁ।`,
        explanation: `${stageName} ସମୟରେ ଅଧିକ ଖରା ଯୋଗୁଁ ମାଟି ଶୀଘ୍ର ଶୁଖିଯାଏ। ସନ୍ଧ୍ୟା ବା ସକାଳେ ଜଳସେଚନ କଲେ ଚେର ଥଣ୍ଡା ରହେ ଓ ପାଣି ସଞ୍ଚୟ ହୁଏ।`
      }
    },
    humidity: {
      en: {
        headline: `High humidity (${humidity}%) increases fungal disease risk. Inspect ${cropName} leaves closely today.`,
        explanation: `Moist air favors leaf spots and blight during ${stageName}. Check the undersides of leaves early and avoid excessive nitrogen or overhead watering.`
      },
      hi: {
        headline: `अधिक नमी (${humidity}%) से फफूंद रोग का खतरा बढ़ सकता है। आज ${cropName} की पत्तियों की जांच करें।`,
        explanation: `${stageName} में अधिक उमस से पत्तों पर धब्बे या झुलसा रोग आ सकता है। पत्तियों के नीचे देखें और अधिक यूरिया देने से बचें।`
      },
      or: {
        headline: `ଅଧିକ ଆର୍ଦ୍ରତା (${humidity}%) ଯୋଗୁଁ ଫିମ୍ପି ରୋଗର ଆଶଙ୍କା ବଢ଼ିପାରେ। ଆଜି ${cropName} ପତ୍ରଗୁଡ଼ିକୁ ଭଲ ଭାବେ ପରୀକ୍ଷା କରନ୍ତୁ।`,
        explanation: `${stageName} ରେ ଅଧିକ ଗୁଳୁଗୁଳିଆ ପାଗ ପତ୍ରପୋଡ଼ା ବା ଦାଗ ରୋଗ ବଢ଼ାଇପାରେ। ପତ୍ରର ତଳ ପାଖ ଦେଖନ୍ତୁ ଏବଂ ଅତିରିକ୍ତ ଯବକ୍ଷାରଜାନ ଦିଅନ୍ତୁ ନାହିଁ।`
      }
    },
    wind: {
      en: {
        headline: `Strong winds (${wind} km/h) expected. Avoid spraying today and support vulnerable ${cropName} plants.`,
        explanation: `High winds cause spray drift and can lodge standing crops during ${stageName}. Wait for calmer morning hours before any foliar application.`
      },
      hi: {
        headline: `तेज हवा (${wind} किमी/घंटा) की संभावना है। आज छिड़काव न करें और ${cropName} फसल का ध्यान रखें।`,
        explanation: `तेज हवा में छिड़काव बह जाता है और ${stageName} वाली फसल झुक सकती है। किसी भी छिड़काव के लिए शांत सुबह का इंतजार करें।`
      },
      or: {
        headline: `ପ୍ରବଳ ପବନ (${wind} କି.ମି./ଘଣ୍ଟା) ସମ୍ଭାବନା ଅଛି। ଆଜି ଔଷଧ ସିଞ୍ଚନ କରନ୍ତୁ ନାହିଁ ଏବଂ ${cropName} ଗଛର ସୁରକ୍ଷା କରନ୍ତୁ।`,
        explanation: `ତେଜ ପବନରେ ସିଞ୍ଚନ ଉଡ଼ିଯାଏ ଏବଂ ${stageName} ଥିବା ଗଛ ନଇଁପଡ଼ିପାରେ। ପତ୍ରରେ ସିଞ୍ଚନ ପାଇଁ ଶାନ୍ତ ସକାଳ ସମୟକୁ ଅପେକ୍ଷା କରନ୍ତୁ।`
      }
    },
    balanced: {
      en: {
        headline: `Favorable weather (${temp}°C) for your ${cropName}. Continue routine weeding and moisture checks.`,
        explanation: `Current humidity (${humidity}%) and moderate winds (${wind} km/h) suit ${stageName}. Keeping bunds clean supports healthy crop growth.`
      },
      hi: {
        headline: `आपकी ${cropName} फसल के लिए मौसम अनुकूल (${temp}°C) है। नियमित निराई और नमी जांच जारी रखें।`,
        explanation: `वर्तमान नमी (${humidity}%) और सामान्य हवा (${wind} किमी/घंटा) ${stageName} के लिए उपयुक्त है। खेत की मेड़ साफ रखें।`
      },
      or: {
        headline: `ଆପଣଙ୍କ ${cropName} ଫସଲ ପାଇଁ ପାଗ ଅନୁକୂଳ (${temp}°C) ଅଛି। ନିୟମିତ ଘାସ ବାଛିବା ଓ ଆର୍ଦ୍ରତା ଯାଞ୍ଚ ଜାରି ରଖନ୍ତୁ।`,
        explanation: `ବର୍ତ୍ତମାନର ଆର୍ଦ୍ରତା (${humidity}%) ଏବଂ ସାଧାରଣ ପବନ (${wind} କି.ମି./ଘଣ୍ଟା) ${stageName} ପାଇଁ ଭଲ। ହିଡ଼ ସଫା ରଖନ୍ତୁ।`
      }
    }
  };

  const localized = messages[ruleKey][language] || messages[ruleKey].en;
  const stageExtra = activeStageObj.note[language] || activeStageObj.note.en;

  return {
    ruleKey,
    cropId,
    cropName,
    stageKey,
    stageName,
    headline: localized.headline,
    explanation: `${localized.explanation} ${stageExtra}`,
    isDemoData
  };
}

/**
 * Generates simple agricultural weather advisories for the dedicated Weather page.
 */
export function generateWeatherAdvisories(weather, language = 'en') {
  const c = weather?.current || {
    temperature: 30,
    humidity: 75,
    rainProbability: 50,
    windSpeed: 12
  };

  const advisories = [];

  if (c.rainProbability >= 55) {
    advisories.push({
      id: 'rain',
      level: 'warning',
      title: {
        en: 'Rain Expected — Adjust Irrigation',
        hi: 'बारिश की संभावना — सिंचाई रोकें',
        or: 'ବର୍ଷା ସମ୍ଭାବନା — ଜଳସେଚନ ସଜାଡ଼ନ୍ତୁ'
      }[language],
      detail: {
        en: 'Pause scheduled watering and ensure drainage outlets in potato and vegetable beds are open.',
        hi: 'तय सिंचाई टालें और आलू व सब्जी की क्यारियों में जल निकासी का रास्ता खुला रखें।',
        or: 'ନିର୍ଦ୍ଧାରିତ ଜଳସେଚନ ବନ୍ଦ ରଖନ୍ତୁ ଏବଂ ଆଳୁ ଓ ପରିବା କ୍ଷେତର ପାଣି ନିଷ୍କାସନ ବାଟ ଖୋଲା ରଖନ୍ତୁ।'
      }[language]
    });
  }

  if (c.temperature >= 33) {
    advisories.push({
      id: 'heat',
      level: 'caution',
      title: {
        en: 'Warm Conditions — Check Soil Moisture',
        hi: 'गर्म मौसम — मिट्टी की नमी जांचें',
        or: 'ଅଧିକ ଖରା — ମାଟିର ଆର୍ଦ୍ରତା ଦେଖନ୍ତୁ'
      }[language],
      detail: {
        en: 'Irrigate early morning or evening and use straw mulching around vegetable crops to retain moisture.',
        hi: 'सुबह जल्दी या शाम को सिंचाई करें और सब्जियों के चारों ओर पुआल से मल्चिंग करें।',
        or: 'ସକାଳୁ କିମ୍ବା ସନ୍ଧ୍ୟାରେ ପାଣି ଦିଅନ୍ତୁ ଏବଂ ପରିବା ମୂଳରେ ନଡ଼ା ମଲ୍‌ଚିଂ କରନ୍ତୁ।'
      }[language]
    });
  }

  if (c.humidity >= 75) {
    advisories.push({
      id: 'humidity',
      level: 'caution',
      title: {
        en: 'High Humidity — Watch for Fungal Spots',
        hi: 'अधिक नमी — फफूंद रोग पर नजर रखें',
        or: 'ଅଧିକ ଆର୍ଦ୍ରତା — ଫିମ୍ପି ରୋଗ ପ୍ରତି ସତର୍କ ରୁହନ୍ତୁ'
      }[language],
      detail: {
        en: 'Inspect rice and potato leaves for early blight or blast symptoms and avoid excess nitrogen.',
        hi: 'धान और आलू की पत्तियों पर झुलसा या ब्लास्ट के शुरुआती लक्षण देखें और अधिक यूरिया न दें।',
        or: 'ଧାନ ଓ ଆଳୁ ପତ୍ରରେ ବ୍ଲାଇଟ୍ ବା ବ୍ଲାଷ୍ଟ ଲକ୍ଷଣ ଦେଖନ୍ତୁ ଏବଂ ଅତିରିକ୍ତ ଯବକ୍ଷାରଜାନ ଦିଅନ୍ତୁ ନାହିଁ।'
      }[language]
    });
  }

  if (c.windSpeed >= 22) {
    advisories.push({
      id: 'wind',
      level: 'warning',
      title: {
        en: 'Strong Winds — Delay Spraying',
        hi: 'तेज हवा — छिड़काव टालें',
        or: 'ପ୍ରବଳ ପବନ — ସିଞ୍ଚନ ସ୍ଥଗିତ ରଖନ୍ତୁ'
      }[language],
      detail: {
        en: 'Avoid foliar sprays during windy hours and check stakes or support for standing crops.',
        hi: 'तेज हवा के दौरान पत्तियों पर छिड़काव न करें और खड़ी फसल को सहारा दें।',
        or: 'ପବନ ସମୟରେ ପତ୍ରରେ ଔଷଧ ସିଞ୍ଚନ କରନ୍ତୁ ନାହିଁ ଏବଂ ଠିଆ ଫସଲର ସୁରକ୍ଷା କରନ୍ତୁ।'
      }[language]
    });
  }

  if (advisories.length === 0) {
    advisories.push({
      id: 'good',
      level: 'good',
      title: {
        en: 'Favorable Field Conditions',
        hi: 'खेत कार्य के लिए अनुकूल मौसम',
        or: 'କ୍ଷେତ କାମ ପାଇଁ ଅନୁକୂଳ ପାଗ'
      }[language],
      detail: {
        en: 'Good window for weeding, fertilizer top-dressing, and routine crop scouting.',
        hi: 'निराई-गुड़ाई, खाद देने और फसल निरीक्षण के लिए आज अच्छा समय है।',
        or: 'ଘାସ ବାଛିବା, ସାର ପ୍ରୟୋଗ ଏବଂ ନିୟମିତ ଫସଲ ପରୀକ୍ଷା ପାଇଁ ଭଲ ସମୟ।'
      }[language]
    });
  }

  return advisories;
}
