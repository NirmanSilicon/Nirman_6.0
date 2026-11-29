import type { ChannelType, Language } from '../types/fraud.ts';

export type FraudPatternKey =
  | 'kyc-sms'
  | 'upi-qr'
  | 'phishing-links'
  | 'digital-arrest'
  | 'apk-jobs';

export interface FraudPatternGuide {
  id: FraudPatternKey;
  number: string;
  tabLabel: string;
  channelMeta: string;
  riskMeta: string;
  title: string;
  overview: string;
  exampleLabel: string;
  scamExample: string;
  redFlags: string[];
  safeAction: string;
  targetChannel: Exclude<ChannelType, 'auto'>;
  tryCheckerLabel: string;
  quickCheck: {
    prompt: string;
    correctAnswer: 'fraud' | 'safe';
    explanation: string;
  };
}

export interface EducationHubContent {
  sectionTitle: string;
  sectionSubtitle: string;
  redFlagsHeading: string;
  safeActionHeading: string;
  prevTip: string;
  nextTip: string;
  quickCheckTitle: string;
  quickCheckSubtitle: string;
  btnLikelyFraud: string;
  btnSafe: string;
  correctLabel: string;
  reviewLabel: string;
  progressLabel: string;
  goldenRulesTitle: string;
  goldenRules: string[];
  patterns: FraudPatternGuide[];
}

export const EDUCATION_HUB_CONTENT: Record<Language, EducationHubContent> = {
  en: {
    sectionTitle: 'Education Hub',
    sectionSubtitle:
      'Learn how to recognize real-world cyber fraud patterns before tapping a link, scanning a QR code, or answering a pressure call.',
    redFlagsHeading: 'Warning Signs to Spot',
    safeActionHeading: 'What to Do Safely',
    prevTip: 'Previous',
    nextTip: 'Next Tip',
    quickCheckTitle: 'Spot the Pattern',
    quickCheckSubtitle: 'Test your instinct on a real citizen scenario for this category.',
    btnLikelyFraud: 'Likely Fraud',
    btnSafe: 'Safe to Proceed',
    correctLabel: 'Spot on',
    reviewLabel: 'Watch closely',
    progressLabel: 'Completed',
    goldenRulesTitle: 'Three Everyday Rules to Remember',
    goldenRules: [
      'You never need to enter a UPI PIN or scan a QR code to receive money.',
      'Real banks and government offices never demand urgent OTPs or KYC updates over unknown links.',
      'If money is debited fraudulently, call 1930 immediately within the first hour.',
    ],
    patterns: [
      {
        id: 'kyc-sms',
        number: '01.',
        tabLabel: 'Fake KYC & SMS',
        channelMeta: 'SMS / WhatsApp',
        riskMeta: 'High Frequency',
        title: 'Urgent Account-Block & PAN KYC Threats',
        overview:
          'Scammers send panic-inducing messages claiming your bank account, SIM card, or electricity connection will be disconnected within hours unless you update KYC through an external link.',
        exampleLabel: 'Typical Scam Lure',
        scamExample:
          '"Dear Customer, your bank account will be frozen at 6 PM today due to incomplete PAN KYC. Click http://bank-kyc-fast.xyz now."',
        redFlags: [
          'Uses artificial urgency ("blocked today", "within 2 hours") to rush you into tapping.',
          'Arrives from a regular 10-digit mobile number instead of an official bank sender ID.',
          'Includes a lookalike or shortened web link (.xyz, .top, bit.ly) asking for net banking or OTP.',
        ],
        safeAction:
          'Ignore the link completely. Open your bank’s official mobile app directly or visit your home branch to confirm whether any KYC update is actually pending.',
        targetChannel: 'sms',
        tryCheckerLabel: 'Check an SMS in Fraud Checker',
        quickCheck: {
          prompt:
            'An SMS from +91-98112XXXXX says your electricity meter will be cut tonight unless you pay ₹12 through a link.',
          correctAnswer: 'fraud',
          explanation:
            'Classic urgency trap. Utility boards never ask for ₹12 reactivation fees via personal mobile numbers or unofficial links—paying exposes your card or UPI details.',
        },
      },
      {
        id: 'upi-qr',
        number: '02.',
        tabLabel: 'UPI & QR Traps',
        channelMeta: 'UPI Payment Apps',
        riskMeta: 'Direct Financial Loss',
        title: 'Collect Requests & "Scan to Receive" Scams',
        overview:
          'Fraudsters posing as online buyers, cashback agents, or refund executives send a UPI Collect request or QR code claiming you must approve it with your PIN to receive money.',
        exampleLabel: 'Typical Scam Lure',
        scamExample:
          '"I have sent ₹4,500 cashback to your UPI ID. Just open the request from cashback-claim@okaxis and enter your UPI PIN to credit it."',
        redFlags: [
          'Asks you to enter your 4- or 6-digit UPI PIN to "receive" a refund, prize, or marketplace payment.',
          'Uses deceptive handles containing words like "prize", "refund", "cashback", or "support".',
          'Pressures you to approve a collect notification while keeping you talking on a live call.',
        ],
        safeAction:
          'Decline the collect request immediately. Remember: entering your UPI PIN always sends money OUT of your account, never INTO it.',
        targetChannel: 'upi',
        tryCheckerLabel: 'Verify a UPI ID Now',
        quickCheck: {
          prompt:
            'A buyer on an online classifieds site asks you to scan a QR code and type your UPI PIN to receive ₹2,000 for an old bicycle.',
          correctAnswer: 'fraud',
          explanation:
            'Scanning a QR code and entering your UPI PIN debits your account. To receive money, you only share your UPI ID or show your own QR code—never enter a PIN.',
        },
      },
      {
        id: 'phishing-links',
        number: '03.',
        tabLabel: 'Phishing Links',
        channelMeta: 'Web Links / URLs',
        riskMeta: 'Credential Theft',
        title: 'Lookalike Bank, Courier & Government Portals',
        overview:
          'Attackers register domains that closely imitate trusted brands—adding hyphens, extra words, or cheap extensions—to capture debit card numbers, CVVs, and OTPs.',
        exampleLabel: 'Typical Scam Lure',
        scamExample:
          '"India Post: Your parcel could not be delivered due to incomplete address. Update details at http://indiapost-parcel-track.top"',
        redFlags: [
          'Domain ends in suspicious extensions like .top, .xyz, .click, or .buzz instead of .gov.in or official bank domains.',
          'Uses insecure http:// instead of https:// or shows a raw IP address like http://198.51.100.4/login.',
          'Misspells brand names subtly (e.g., "onlinesb1" or "hdfc-verify-kyc") to pass quick glances.',
        ],
        safeAction:
          'Inspect the exact root domain before typing anything. Type official portals such as cybercrime.gov.in or your bank’s known web address manually in the browser.',
        targetChannel: 'link',
        tryCheckerLabel: 'Inspect a Suspicious Link',
        quickCheck: {
          prompt:
            'You verify an official cyber complaint status directly by typing https://cybercrime.gov.in in your browser.',
          correctAnswer: 'safe',
          explanation:
            'Typing an authentic .gov.in HTTPS address directly into your browser is safe. Always verify the exact domain spelling before entering personal details.',
        },
      },
      {
        id: 'digital-arrest',
        number: '04.',
        tabLabel: 'Digital Arrest',
        channelMeta: 'Video / Voice Calls',
        riskMeta: 'High-Value Extortion',
        title: 'Fake Police, CBI, Customs & Courier Calls',
        overview:
          'Impersonators dressed in uniform call on WhatsApp or Skype claiming an illegal parcel or Aadhaar misuse was found in your name, demanding you stay on camera and transfer money for "verification".',
        exampleLabel: 'Typical Scam Lure',
        scamExample:
          '"This is Crime Branch Mumbai. Your Aadhaar is linked to an illegal courier. Stay on this video call under Digital Arrest and transfer funds to a safe RBI verification account."',
        redFlags: [
          'Claims there is a "Digital Arrest" warrant—Indian law has no concept of online or video-call arrest.',
          'Forbids you from hanging up or speaking to family members while demanding secrecy.',
          'Demands transferring savings to a "government verification" or "RBI safe custody" bank account.',
        ],
        safeAction:
          'Disconnect the call immediately. Do not transfer a single rupee. Verify calmly with your local police station or report the caller number on 1930 and Chakshu (sancharsaathi.gov.in).',
        targetChannel: 'sms',
        tryCheckerLabel: 'Check a Threat Message',
        quickCheck: {
          prompt:
            'A caller in police uniform on WhatsApp video says you are under "digital arrest" and must move ₹50,000 to an RBI verification account to prove innocence.',
          correctAnswer: 'fraud',
          explanation:
            'There is no such thing as "digital arrest" or "RBI verification transfers." Hang up immediately, inform your family, and report the number to 1930.',
        },
      },
      {
        id: 'apk-jobs',
        number: '05.',
        tabLabel: 'APK & Job Scams',
        channelMeta: 'Files & Task Offers',
        riskMeta: 'Device Takeover',
        title: 'Malicious .apk Files & Prepaid Task Scams',
        overview:
          'Scammers circulate fake wedding invitations, traffic challans, or bank support apps as ".apk" files that silently read your OTP SMS messages—or lure victims with easy daily YouTube-like task payouts.',
        exampleLabel: 'Typical Scam Lure',
        scamExample:
          '"Traffic e-Challan pending for your vehicle. Download eChallan_Verify.apk to view receipt" or "Earn ₹3,000/day liking videos—deposit ₹2,000 to unlock VIP tasks."',
        redFlags: [
          'Sends an installable .apk file over WhatsApp or Telegram disguised as a PDF, wedding card, or challan.',
          'Requests screen-sharing apps (AnyDesk, TeamViewer) or SMS/Accessibility permissions.',
          'Pays a small initial bonus (₹150–₹500) on Telegram tasks, then asks you to deposit larger amounts to withdraw.',
        ],
        safeAction:
          'Never install .apk files received in chats—download apps only from Google Play Store or Apple App Store. Never pay upfront deposits to earn part-time task income.',
        targetChannel: 'link',
        tryCheckerLabel: 'Check a Job or File Link',
        quickCheck: {
          prompt:
            'An unknown number sends "Shubh_Vivah_Card.apk" on WhatsApp and asks you to install it to view a wedding invitation.',
          correctAnswer: 'fraud',
          explanation:
            'Real invitations are images or PDFs, never .apk Android installer files. Installing unknown .apk files lets scammers silently read your banking OTPs.',
        },
      },
    ],
  },

  hi: {
    sectionTitle: 'शिक्षा केंद्र (Education Hub)',
    sectionSubtitle:
      'किसी भी लिंक पर क्लिक करने, QR कोड स्कैन करने या डर दिखाने वाली कॉल पर भरोसा करने से पहले आम साइबर ठगी के पैटर्न पहचानना सीखें।',
    redFlagsHeading: 'पहचानने के मुख्य संकेत',
    safeActionHeading: 'सुरक्षित कदम क्या उठाएं',
    prevTip: 'पिछला',
    nextTip: 'अगला सुझाव',
    quickCheckTitle: 'ठगी पहचानें (त्वरित जांच)',
    quickCheckSubtitle: 'इस श्रेणी के एक वास्तविक उदाहरण पर अपनी सतर्कता परखें।',
    btnLikelyFraud: 'संभावित धोखाधड़ी',
    btnSafe: 'सुरक्षित है',
    correctLabel: 'बिल्कुल सही',
    reviewLabel: 'सावधान रहें',
    progressLabel: 'पूर्ण',
    goldenRulesTitle: 'हर रोज़ याद रखने योग्य तीन नियम',
    goldenRules: [
      'पैसे प्राप्त करने के लिए कभी भी UPI पिन नहीं डालना होता और न ही QR कोड स्कैन करना होता है।',
      'असली बैंक या सरकारी दफ्तर अनजान लिंक के ज़रिए तुरंत OTP या KYC अपडेट नहीं मांगते।',
      'यदि धोखे से पैसे कट जाएं, तो पहले एक घंटे के भीतर तुरंत 1930 पर कॉल करें।',
    ],
    patterns: [
      {
        id: 'kyc-sms',
        number: '01.',
        tabLabel: 'फर्जी KYC व SMS',
        channelMeta: 'SMS / व्हाट्सएप',
        riskMeta: 'अत्यधिक प्रचलित',
        title: 'खाता बंद होने और पैन KYC अपडेट की झूठी धमकी',
        overview:
          'ठग घबराहट पैदा करने वाले संदेश भेजते हैं कि आपका बैंक खाता, सिम या बिजली कनेक्शन कुछ घंटों में बंद हो जाएगा और तुरंत किसी बाहरी लिंक पर KYC अपडेट करने को कहते हैं।',
        exampleLabel: 'आम ठगी संदेश का उदाहरण',
        scamExample:
          '"प्रिय ग्राहक, अधूरे PAN KYC के कारण आपका बैंक खाता आज शाम 6 बजे बंद हो जाएगा। तुरंत http://bank-kyc-fast.xyz पर अपडेट करें।"',
        redFlags: [
          'जल्दबाज़ी और डर पैदा करना ("आज बंद होगा", "2 घंटे में ब्लॉक") ताकि आप बिना सोचे क्लिक करें।',
          'आधिकारिक बैंक सेंडर आईडी की जगह सामान्य 10-अंकों के मोबाइल नंबर से संदेश आना।',
          '.xyz, .top या bit.ly जैसे अनजान लिंक भेजकर नेट बैंकिंग या OTP मांगना।',
        ],
        safeAction:
          'ऐसे लिंक पर बिल्कुल क्लिक न करें। अपने बैंक का आधिकारिक मोबाइल ऐप खोलें या सीधे अपनी शाखा में जाकर KYC की स्थिति जांचें।',
        targetChannel: 'sms',
        tryCheckerLabel: 'धोखाधड़ी जांच में SMS परखें',
        quickCheck: {
          prompt:
            '+91-98112XXXXX से आए SMS में कहा गया है कि आज रात बिजली कट जाएगी, बचाने के लिए लिंक से ₹12 का भुगतान करें।',
          correctAnswer: 'fraud',
          explanation:
            'यह जल्दबाज़ी दिखाने वाला जाल है। बिजली विभाग व्यक्तिगत मोबाइल नंबर या अनजान लिंक से ₹12 शुल्क नहीं मांगता—भुगतान करते ही आपका कार्ड या UPI विवरण चोरी हो सकता है।',
        },
      },
      {
        id: 'upi-qr',
        number: '02.',
        tabLabel: 'UPI व QR जाल',
        channelMeta: 'UPI पेमेंट ऐप्स',
        riskMeta: 'सीधा आर्थिक नुकसान',
        title: 'UPI कलेक्ट रिक्वेस्ट और "पैसे पाने के लिए स्कैन करें" ठगी',
        overview:
          'ऑनलाइन खरीदार, कैशबैक एजेंट या रिफंड अधिकारी बनकर ठग आपको UPI कलेक्ट रिक्वेस्ट या QR कोड भेजते हैं और पैसे लेने के नाम पर UPI पिन डालने को कहते हैं।',
        exampleLabel: 'आम ठगी संदेश का उदाहरण',
        scamExample:
          '"मैंने आपको ₹4,500 का कैशबैक भेजा है। cashback-claim@okaxis की रिक्वेस्ट खोलें और खाते में पैसे पाने के लिए अपना UPI पिन डालें।"',
        redFlags: [
          'रिफंड, इनाम या सामान बेचने के पैसे "पाने" के लिए 4 या 6 अंकों का UPI पिन डालने को कहना।',
          'हैंडल में "prize", "refund", "cashback" या "support" जैसे भ्रामक शब्दों का इस्तेमाल।',
          'फ़ोन कॉल पर लगातार बात करते हुए तुरंत रिक्वेस्ट स्वीकार करने का दबाव बनाना।',
        ],
        safeAction:
          'कलेक्ट रिक्वेस्ट तुरंत अस्वीकार (Decline) करें। याद रखें: UPI पिन डालने से पैसे हमेशा आपके खाते से कटते हैं, कभी आते नहीं।',
        targetChannel: 'upi',
        tryCheckerLabel: 'अभी UPI आईडी जांचें',
        quickCheck: {
          prompt:
            'ऑनलाइन सेकंड-हैंड सामान खरीदने वाला व्यक्ति आपको ₹2,000 भेजने के लिए QR कोड स्कैन करके UPI पिन डालने को कहता है।',
          correctAnswer: 'fraud',
          explanation:
            'QR स्कैन करके UPI पिन डालने से आपके खाते से पैसे कट जाएंगे। पैसे प्राप्त करने के लिए केवल अपनी UPI आईडी बताएं—कभी पिन न डालें।',
        },
      },
      {
        id: 'phishing-links',
        number: '03.',
        tabLabel: 'फ़िशिंग लिंक',
        channelMeta: 'वेब लिंक / URL',
        riskMeta: 'डेटा व पासवर्ड चोरी',
        title: 'असली बैंक, कूरियर और सरकारी पोर्टल जैसी नकली वेबसाइट',
        overview:
          'ठग भरोसेमंद बैंकों या इंडिया पोस्ट के नाम से मिलते-जुलते डोमेन बनाते हैं—जिनमें गलत स्पेलिंग, हाइफ़न या सस्ते एक्सटेंशन होते हैं—ताकि आपका कार्ड नंबर, CVV और OTP चुरा सकें।',
        exampleLabel: 'आम ठगी संदेश का उदाहरण',
        scamExample:
          '"India Post: अधूरे पते के कारण आपका पार्सल अटक गया है। http://indiapost-parcel-track.top पर पता अपडेट करें।"',
        redFlags: [
          '.gov.in या आधिकारिक बैंक डोमेन की जगह .top, .xyz, .click या .buzz जैसे संदिग्ध एक्सटेंशन।',
          'सुरक्षित https:// की जगह असुरक्षित http:// या सीधा IP पता (http://198.51.100.4) दिखना।',
          'ब्रांड नाम की हल्की गलत स्पेलिंग (जैसे "onlinesb1" या "hdfc-verify-kyc")।',
        ],
        safeAction:
          'कोई भी जानकारी भरने से पहले मुख्य डोमेन ध्यान से पढ़ें। सरकारी पोर्टल (cybercrime.gov.in) या बैंक की वेबसाइट ब्राउज़र में खुद टाइप करके खोलें।',
        targetChannel: 'link',
        tryCheckerLabel: 'संदिग्ध लिंक की जांच करें',
        quickCheck: {
          prompt:
            'आप अपने ब्राउज़र में खुद https://cybercrime.gov.in टाइप करके अपनी साइबर शिकायत की स्थिति जांचते हैं।',
          correctAnswer: 'safe',
          explanation:
            'ब्राउज़र में खुद आधिकारिक .gov.in HTTPS पता टाइप करना सुरक्षित है। व्यक्तिगत जानकारी देने से पहले हमेशा डोमेन की सही स्पेलिंग जांचें।',
        },
      },
      {
        id: 'digital-arrest',
        number: '04.',
        tabLabel: 'डिजिटल अरेस्ट',
        channelMeta: 'वीडियो / वॉइस कॉल',
        riskMeta: 'बड़ी रकम की वसूली',
        title: 'नकली पुलिस, CBI, कस्टम्स और कूरियर वीडियो कॉल',
        overview:
          'वर्दी पहने ठग व्हाट्सएप या स्काइप वीडियो कॉल पर आपके नाम से अवैध पार्सल या आधार दुरुपयोग का डर दिखाते हैं और "जांच" के नाम पर पैसे ट्रांसफर करने का दबाव डालते हैं।',
        exampleLabel: 'आम ठगी संदेश का उदाहरण',
        scamExample:
          '"मैं मुंबई क्राइम ब्रांच से बोल रहा हूँ। आपके आधार से अवैध पार्सल जुड़ा है। आप डिजिटल अरेस्ट में हैं, जांच के लिए पैसे RBI वेरिफिकेशन खाते में भेजें।"',
        redFlags: [
          '"डिजिटल अरेस्ट" वारंट का दावा—भारतीय कानून में वीडियो कॉल या ऑनलाइन गिरफ्तारी जैसी कोई प्रक्रिया नहीं है।',
          'कॉल काटने या परिवार के किसी सदस्य से बात करने से मना करना।',
          'सत्यापन या सुरक्षित कस्टडी के नाम पर किसी खाते में पैसे ट्रांसफर करवाना।',
        ],
        safeAction:
          'तुरंत कॉल काट दें और एक भी रुपया ट्रांसफर न करें। शांत रहकर नजदीकी पुलिस थाने से पुष्टि करें और 1930 या चक्षु पोर्टल (sancharsaathi.gov.in) पर रिपोर्ट करें।',
        targetChannel: 'sms',
        tryCheckerLabel: 'धमकी भरा संदेश जांचें',
        quickCheck: {
          prompt:
            'व्हाट्सएप वीडियो कॉल पर पुलिस वर्दी में एक व्यक्ति कहता है कि आप "डिजिटल अरेस्ट" में हैं और बेगुनाही साबित करने के लिए ₹50,000 भेजें।',
          correctAnswer: 'fraud',
          explanation:
            '"डिजिटल अरेस्ट" या "RBI वेरिफिकेशन ट्रांसफर" जैसी कोई चीज़ नहीं होती। तुरंत कॉल काटें, परिवार को बताएं और 1930 पर शिकायत करें।',
        },
      },
      {
        id: 'apk-jobs',
        number: '05.',
        tabLabel: 'APK व जॉब स्कैम',
        channelMeta: 'फ़ाइलें व टास्क ऑफ़र',
        riskMeta: 'फ़ोन नियंत्रण खतरा',
        title: 'खतरनाक .apk फ़ाइलें और प्रीपेड टास्क जॉब ठगी',
        overview:
          'ठग शादी के कार्ड, ट्रैफिक चालान या बैंक सपोर्ट ऐप के नाम पर ".apk" फ़ाइलें भेजते हैं जो चुपचाप आपके OTP पढ़ लेती हैं—या वीडियो लाइक करके रोज़ कमाने का लालच देकर पैसे जमा करवाते हैं।',
        exampleLabel: 'आम ठगी संदेश का उदाहरण',
        scamExample:
          '"आपके वाहन का ई-चालान बकाया है, रसीद देखने के लिए eChallan_Verify.apk डाउनलोड करें" या "वीडियो लाइक कर ₹3,000/दिन कमाएं—VIP टास्क के लिए ₹2,000 जमा करें।"',
        redFlags: [
          'व्हाट्सएप या टेलीग्राम पर PDF या शादी कार्ड बताकर इंस्टॉल होने वाली .apk फ़ाइल भेजना।',
          'स्क्रीन-शेयरिंग ऐप (AnyDesk, TeamViewer) या SMS/Accessibility अनुमति मांगना।',
          'शुरुआत में ₹150–₹500 का छोटा बोनस देकर बाद में निकासी के लिए बड़ी रकम जमा करने को कहना।',
        ],
        safeAction:
          'चैट में आई किसी भी .apk फ़ाइल को कभी इंस्टॉल न करें—ऐप केवल Google Play Store या Apple App Store से ही लें। पार्ट-टाइम काम के लिए कभी एडवांस पैसे न दें।',
        targetChannel: 'link',
        tryCheckerLabel: 'जॉब या फ़ाइल लिंक जांचें',
        quickCheck: {
          prompt:
            'एक अनजान नंबर व्हाट्सएप पर "Shubh_Vivah_Card.apk" भेजकर शादी का निमंत्रण देखने के लिए उसे इंस्टॉल करने को कहता है।',
          correctAnswer: 'fraud',
          explanation:
            'असली निमंत्रण फोटो या PDF होता है, कभी .apk एंड्रॉइड इंस्टॉलर फ़ाइल नहीं। अनजान .apk इंस्टॉल करने से ठग आपके बैंक के OTP चुपचाप पढ़ सकते हैं।',
        },
      },
    ],
  },

  or: {
    sectionTitle: 'ଶିକ୍ଷା କେନ୍ଦ୍ର (Education Hub)',
    sectionSubtitle:
      'କୌଣସି ଲିଙ୍କ୍‌ରେ କ୍ଲିକ୍ କରିବା, QR କୋଡ୍ ସ୍କାନ୍ କରିବା କିମ୍ବା ଚାପ ପକାଉଥିବା କଲ୍‌ରେ ବିଶ୍ୱାସ କରିବା ପୂର୍ବରୁ ସାଧାରଣ ସାଇବର ଠକେଇର ଧାରା ଚିହ୍ନିବା ଶିଖନ୍ତୁ।',
    redFlagsHeading: 'ଚିହ୍ନିବାର ମୁଖ୍ୟ ସତର୍କ ସଙ୍କେତ',
    safeActionHeading: 'ସୁରକ୍ଷିତ ପଦକ୍ଷେପ କ’ଣ ନେବେ',
    prevTip: 'ପୂର୍ବବର୍ତ୍ତୀ',
    nextTip: 'ପରବର୍ତ୍ତୀ ଟିପ୍',
    quickCheckTitle: 'ଠକେଇ ଚିହ୍ନନ୍ତୁ (ତୁରନ୍ତ ପରୀକ୍ଷା)',
    quickCheckSubtitle: 'ଏହି ବିଭାଗର ଏକ ବାସ୍ତବ ଉଦାହରଣରେ ଆପଣଙ୍କ ସତର୍କତା ପରୀକ୍ଷା କରନ୍ତୁ।',
    btnLikelyFraud: 'ସମ୍ଭାବ୍ୟ ଠକେଇ',
    btnSafe: 'ସୁରକ୍ଷିତ ଅଟେ',
    correctLabel: 'ସଠିକ୍ ଉତ୍ତର',
    reviewLabel: 'ସତର୍କ ରୁହନ୍ତୁ',
    progressLabel: 'ସମ୍ପୂର୍ଣ୍ଣ',
    goldenRulesTitle: 'ପ୍ରତିଦିନ ମନେ ରଖିବା ପାଇଁ ତିନୋଟି ନିୟମ',
    goldenRules: [
      'ଟଙ୍କା ପାଇବା ପାଇଁ କେବେ ବି UPI ପିନ୍ ଦେବାକୁ କିମ୍ବା QR କୋଡ୍ ସ୍କାନ୍ କରିବାକୁ ପଡ଼େ ନାହିଁ।',
      'ପ୍ରକୃତ ବ୍ୟାଙ୍କ କିମ୍ବା ସରକାରୀ କାର୍ଯ୍ୟାଳୟ ଅଜଣା ଲିଙ୍କ୍ ମାଧ୍ୟମରେ ଜରୁରୀ OTP କିମ୍ବା KYC ମାଗନ୍ତି ନାହିଁ।',
      'ଯଦି ଠକେଇରେ ଟଙ୍କା କଟିଯାଏ, ପ୍ରଥମ ଘଣ୍ଟା ମଧ୍ୟରେ ତୁରନ୍ତ 1930 କୁ କଲ୍ କରନ୍ତୁ।',
    ],
    patterns: [
      {
        id: 'kyc-sms',
        number: '01.',
        tabLabel: 'ନକଲି KYC ଓ SMS',
        channelMeta: 'SMS / ହ୍ୱାଟ୍ସଆପ୍',
        riskMeta: 'ଅତ୍ୟଧିକ ସାଧାରଣ',
        title: 'ଆକାଉଣ୍ଟ୍ ବନ୍ଦ ଓ ପ୍ୟାନ୍ KYC ଅପଡେଟ୍‌ର ମିଛ ଧମକ',
        overview:
          'ଠକମାନେ ଭୟ ସୃଷ୍ଟି କରୁଥିବା ବାର୍ତ୍ତା ପଠାଇ କୁହନ୍ତି ଯେ ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଆକାଉଣ୍ଟ୍, ସିମ୍ କିମ୍ବା ବିଜୁଳି ସଂଯୋଗ କିଛି ଘଣ୍ଟା ମଧ୍ୟରେ ବନ୍ଦ ହୋଇଯିବ ଏବଂ ତୁରନ୍ତ ଏକ ବାହ୍ୟ ଲିଙ୍କ୍‌ରେ KYC ଅପଡେଟ୍ କରିବାକୁ କୁହନ୍ତି।',
        exampleLabel: 'ସାଧାରଣ ଠକେଇ ବାର୍ତ୍ତାର ଉଦାହରଣ',
        scamExample:
          '"ପ୍ରିୟ ଗ୍ରାହକ, ଅଧା PAN KYC ଯୋଗୁଁ ଆଜି ସନ୍ଧ୍ୟା 6ଟାରେ ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଆକାଉଣ୍ଟ୍ ବନ୍ଦ ହେବ। ତୁରନ୍ତ http://bank-kyc-fast.xyz ରେ ଅପଡେଟ୍ କରନ୍ତୁ।"',
        redFlags: [
          'ତରବର ଓ ଭୟ ସୃଷ୍ଟି କରିବା ("ଆଜି ବନ୍ଦ ହେବ", "2 ଘଣ୍ଟା ମଧ୍ୟରେ ବ୍ଲକ୍") ଯାହାଦ୍ୱାରା ଆପଣ ନ ଭାବି କ୍ଲିକ୍ କରନ୍ତି।',
          'ସରକାରୀ ବ୍ୟାଙ୍କ ସେଣ୍ଡର୍ ଆଇଡି ବଦଳରେ ସାଧାରଣ 10-ଅଙ୍କ ମୋବାଇଲ୍ ନମ୍ବରରୁ ମେସେଜ୍ ଆସିବା।',
          '.xyz, .top କିମ୍ବା bit.ly ଭଳି ଅଜଣା ଲିଙ୍କ୍ ଦେଇ ନେଟ୍ ବ୍ୟାଙ୍କିଂ କିମ୍ବା OTP ମାଗିବା।',
        ],
        safeAction:
          'ଏଭଳି ଲିଙ୍କ୍‌ରେ ଆଦୌ କ୍ଲିକ୍ କରନ୍ତୁ ନାହିଁ। ଆପଣଙ୍କ ବ୍ୟାଙ୍କର ସରକାରୀ ମୋବାଇଲ୍ ଆପ୍ ଖୋଲନ୍ତୁ କିମ୍ବା ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଶାଖାରେ KYC ସ୍ଥିତି ଯାଞ୍ଚ କରନ୍ତୁ।',
        targetChannel: 'sms',
        tryCheckerLabel: 'ଠକେଇ ଯାଞ୍ଚରେ SMS ପରୀକ୍ଷା କରନ୍ତୁ',
        quickCheck: {
          prompt:
            '+91-98112XXXXX ରୁ ଆସିଥିବା SMS ରେ କୁହାଯାଇଛି ଯେ ଆଜି ରାତିରେ ବିଜୁଳି କଟିଯିବ, ବଞ୍ଚାଇବା ପାଇଁ ଲିଙ୍କ୍‌ରେ ₹12 ପେମେଣ୍ଟ୍ କରନ୍ତୁ।',
          correctAnswer: 'fraud',
          explanation:
            'ଏହା ଭୟ ଦେଖାଇବା ଜାଲ। ବିଜୁଳି ବିଭାଗ ବ୍ୟକ୍ତିଗତ ମୋବାଇଲ୍ ନମ୍ବର କିମ୍ବା ଅଜଣା ଲିଙ୍କ୍‌ରେ ₹12 ମାଗେ ନାହିଁ—ପେମେଣ୍ଟ୍ କଲେ ଆପଣଙ୍କ କାର୍ଡ କିମ୍ବା UPI ତଥ୍ୟ ଚୋରି ହୋଇପାରେ।',
        },
      },
      {
        id: 'upi-qr',
        number: '02.',
        tabLabel: 'UPI ଓ QR ଜାଲ',
        channelMeta: 'UPI ପେମେଣ୍ଟ୍ ଆପ୍',
        riskMeta: 'ସିଧାସଳଖ ଆର୍ଥିକ କ୍ଷତି',
        title: 'UPI କଲେକ୍ଟ୍ ରିକ୍ୱେଷ୍ଟ୍ ଓ "ଟଙ୍କା ପାଇବାକୁ ସ୍କାନ୍ କରନ୍ତୁ" ଠକେଇ',
        overview:
          'ଅନଲାଇନ୍ କ୍ରେତା, କ୍ୟାସବ୍ୟାକ୍ ଏଜେଣ୍ଟ୍ କିମ୍ବା ରିଫଣ୍ଡ୍ ଅଧିକାରୀ ସାଜି ଠକମାନେ UPI କଲେକ୍ଟ୍ ରିକ୍ୱେଷ୍ଟ୍ କିମ୍ବା QR କୋଡ୍ ପଠାନ୍ତି ଏବଂ ଟଙ୍କା ପାଇବା ନାଁରେ UPI ପିନ୍ ଦେବାକୁ କୁହନ୍ତି।',
        exampleLabel: 'ସାଧାରଣ ଠକେଇ ବାର୍ତ୍ତାର ଉଦାହରଣ',
        scamExample:
          '"ମୁଁ ଆପଣଙ୍କୁ ₹4,500 କ୍ୟାସବ୍ୟାକ୍ ପଠାଇଛି। cashback-claim@okaxis ର ରିକ୍ୱେଷ୍ଟ୍ ଖୋଲନ୍ତୁ ଏବଂ ଟଙ୍କା ପାଇବା ପାଇଁ UPI ପିନ୍ ଦିଅନ୍ତୁ।"',
        redFlags: [
          'ରିଫଣ୍ଡ୍, ପୁରସ୍କାର କିମ୍ବା ଜିନିଷ ବିକ୍ରି ଟଙ୍କା "ପାଇବା" ପାଇଁ 4 କିମ୍ବା 6 ଅଙ୍କର UPI ପିନ୍ ଦେବାକୁ କହିବା।',
          'ହ୍ୟାଣ୍ଡେଲ୍‌ରେ "prize", "refund", "cashback" କିମ୍ବା "support" ଭଳି ଭ୍ରାମକ ଶବ୍ଦ ବ୍ୟବହାର।',
          'ଫୋନ୍ କଲ୍‌ରେ କଥା ହୋଇ ତୁରନ୍ତ ରିକ୍ୱେଷ୍ଟ୍ ମଞ୍ଜୁର କରିବାକୁ ଚାପ ପକାଇବା।',
        ],
        safeAction:
          'କଲେକ୍ଟ୍ ରିକ୍ୱେଷ୍ଟ୍ ତୁରନ୍ତ ପ୍ରତ୍ୟାଖ୍ୟାନ (Decline) କରନ୍ତୁ। ମନେରଖନ୍ତୁ: UPI ପିନ୍ ଦେଲେ ଟଙ୍କା ସବୁବେଳେ ଆପଣଙ୍କ ଖାତାରୁ କଟେ, କେବେ ଆସେ ନାହିଁ।',
        targetChannel: 'upi',
        tryCheckerLabel: 'ଏବେ UPI ଆଇଡି ଯାଞ୍ଚ କରନ୍ତୁ',
        quickCheck: {
          prompt:
            'ଅନଲାଇନ୍ ପୁରୁଣା ଜିନିଷ କିଣୁଥିବା ଜଣେ ବ୍ୟକ୍ତି ଆପଣଙ୍କୁ ₹2,000 ପଠାଇବା ପାଇଁ QR କୋଡ୍ ସ୍କାନ୍ କରି UPI ପିନ୍ ଦେବାକୁ କହୁଛନ୍ତି।',
          correctAnswer: 'fraud',
          explanation:
            'QR ସ୍କାନ୍ କରି UPI ପିନ୍ ଦେଲେ ଆପଣଙ୍କ ଖାତାରୁ ଟଙ୍କା କଟିଯିବ। ଟଙ୍କା ପାଇବା ପାଇଁ କେବଳ ନିଜ UPI ଆଇଡି ଦିଅନ୍ତୁ—କେବେ ପିନ୍ ଦିଅନ୍ତୁ ନାହିଁ।',
        },
      },
      {
        id: 'phishing-links',
        number: '03.',
        tabLabel: 'ଫିସିଂ ଲିଙ୍କ୍',
        channelMeta: 'ୱେବ୍ ଲିଙ୍କ୍ / URL',
        riskMeta: 'ତଥ୍ୟ ଓ ପାସୱାର୍ଡ ଚୋରି',
        title: 'ପ୍ରକୃତ ବ୍ୟାଙ୍କ, କୋରିଅର୍ ଓ ସରକାରୀ ପୋର୍ଟାଲ୍ ଭଳି ନକଲି ୱେବସାଇଟ୍',
        overview:
          'ଠକମାନେ ବିଶ୍ୱସ୍ତ ବ୍ୟାଙ୍କ କିମ୍ବା ଇଣ୍ଡିଆ ପୋଷ୍ଟ୍ ନାଁ ସହିତ ମିଶିଯାଉଥିବା ଡୋମେନ୍ ତିଆରି କରନ୍ତି—ଭୁଲ୍ ବନାନ, ହାଇଫେନ୍ କିମ୍ବା ଶସ୍ତା ଏକ୍ସଟେନସନ୍ ବ୍ୟବହାର କରି କାର୍ଡ ନମ୍ବର, CVV ଓ OTP ଚୋରି କରନ୍ତି।',
        exampleLabel: 'ସାଧାରଣ ଠକେଇ ବାର୍ତ୍ତାର ଉଦାହରଣ',
        scamExample:
          '"India Post: ଅଧା ଠିକଣା ଯୋଗୁଁ ଆପଣଙ୍କ ପାର୍ସଲ୍ ଅଟକିଛି। http://indiapost-parcel-track.top ରେ ଠିକଣା ଅପଡେଟ୍ କରନ୍ତୁ।"',
        redFlags: [
          '.gov.in କିମ୍ବା ସରକାରୀ ବ୍ୟାଙ୍କ ଡୋମେନ୍ ବଦଳରେ .top, .xyz, .click କିମ୍ବା .buzz ଭଳି ସନ୍ଦେହଜନକ ଏକ୍ସଟେନସନ୍।',
          'ସୁରକ୍ଷିତ https:// ବଦଳରେ http:// କିମ୍ବା ସିଧା IP ଠିକଣା (http://198.51.100.4) ଦେଖାଯିବା।',
          'ବ୍ରାଣ୍ଡ୍ ନାଁରେ ସୂକ୍ଷ୍ମ ଭୁଲ୍ ବନାନ (ଯଥା "onlinesb1" କିମ୍ବା "hdfc-verify-kyc")।',
        ],
        safeAction:
          'କୌଣସି ତଥ୍ୟ ଦେବା ପୂର୍ବରୁ ମୂଳ ଡୋମେନ୍ ଭଲଭାବେ ପଢ଼ନ୍ତୁ। ସରକାରୀ ପୋର୍ଟାଲ୍ (cybercrime.gov.in) କିମ୍ବା ବ୍ୟାଙ୍କ ୱେବସାଇଟ୍ ବ୍ରାଉଜର୍‌ରେ ନିଜେ ଟାଇପ୍ କରି ଖୋଲନ୍ତୁ।',
        targetChannel: 'link',
        tryCheckerLabel: 'ସନ୍ଦେହଜନକ ଲିଙ୍କ୍ ଯାଞ୍ଚ କରନ୍ତୁ',
        quickCheck: {
          prompt:
            'ଆପଣ ନିଜ ବ୍ରାଉଜର୍‌ରେ ସିଧାସଳଖ https://cybercrime.gov.in ଟାଇପ୍ କରି ଆପଣଙ୍କ ସାଇବର ଅଭିଯୋଗର ସ୍ଥିତି ଦେଖୁଛନ୍ତି।',
          correctAnswer: 'safe',
          explanation:
            'ବ୍ରାଉଜର୍‌ରେ ନିଜେ ପ୍ରକୃତ .gov.in HTTPS ଠିକଣା ଟାଇପ୍ କରିବା ସୁରକ୍ଷିତ। ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ଦେବା ପୂର୍ବରୁ ସବୁବେଳେ ଡୋମେନ୍‌ର ସଠିକ୍ ବନାନ ଯାଞ୍ଚ କରନ୍ତୁ।',
        },
      },
      {
        id: 'digital-arrest',
        number: '04.',
        tabLabel: 'ଡିଜିଟାଲ୍ ଆରେଷ୍ଟ୍',
        channelMeta: 'ଭିଡିଓ / ଭଏସ୍ କଲ୍',
        riskMeta: 'ବଡ଼ ରକମର ଠକେଇ',
        title: 'ନକଲି ପୋଲିସ୍, CBI, କଷ୍ଟମ୍ସ୍ ଓ କୋରିଅର୍ ଭିଡିଓ କଲ୍',
        overview:
          'ପୋଲିସ୍ ପୋଷାକ ପିନ୍ଧି ଠକମାନେ ହ୍ୱାଟ୍ସଆପ୍ କିମ୍ବା ସ୍କାଇପ୍ ଭିଡିଓ କଲ୍ କରି ଆପଣଙ୍କ ନାଁରେ ବେଆଇନ ପାର୍ସଲ୍ କିମ୍ବା ଆଧାର ଅପବ୍ୟବହାର ଭୟ ଦେଖାନ୍ତି ଏବଂ "ଯାଞ୍ଚ" ନାଁରେ ଟଙ୍କା ପଠାଇବାକୁ ଚାପ ପକାନ୍ତି।',
        exampleLabel: 'ସାଧାରଣ ଠକେଇ ବାର୍ତ୍ତାର ଉଦାହରଣ',
        scamExample:
          '"ମୁଁ ମୁମ୍ବାଇ କ୍ରାଇମ୍ ବ୍ରାଞ୍ଚ୍‌ରୁ କହୁଛି। ଆପଣଙ୍କ ଆଧାର ସହିତ ବେଆଇନ ପାର୍ସଲ୍ ଜଡ଼ିତ ଅଛି। ଆପଣ ଡିଜିଟାଲ୍ ଆରେଷ୍ଟ୍‌ରେ ଅଛନ୍ତି, ଯାଞ୍ଚ ପାଇଁ RBI ଖାତାକୁ ଟଙ୍କା ପଠାନ୍ତୁ।"',
        redFlags: [
          '"ଡିଜିଟାଲ୍ ଆରେଷ୍ଟ୍" ୱାରେଣ୍ଟ୍ ଦାବି—ଭାରତୀୟ ଆଇନରେ ଭିଡିଓ କଲ୍ କିମ୍ବା ଅନଲାଇନ୍ ଗିରଫଦାରୀ ଭଳି କୌଣସି ବ୍ୟବସ୍ଥା ନାହିଁ।',
          'କଲ୍ କାଟିବାକୁ କିମ୍ବା ପରିବାର ଲୋକଙ୍କୁ ଜଣାଇବାକୁ ବାରଣ କରିବା।',
          'ସତ୍ୟାପନ କିମ୍ବା ସୁରକ୍ଷିତ କଷ୍ଟଡି ନାଁରେ କୌଣସି ବ୍ୟାଙ୍କ ଖାତାକୁ ଟଙ୍କା ପଠାଇବାକୁ କହିବା।',
        ],
        safeAction:
          'ତୁରନ୍ତ କଲ୍ କାଟି ଦିଅନ୍ତୁ ଏବଂ ଗୋଟିଏ ଟଙ୍କା ବି ପଠାନ୍ତୁ ନାହିଁ। ଶାନ୍ତ ରହି ନିକଟସ୍ଥ ଥାନାରେ ଯୋଗାଯୋଗ କରନ୍ତୁ ଏବଂ 1930 କିମ୍ବା ଚକ୍ଷୁ ପୋର୍ଟାଲ୍ (sancharsaathi.gov.in) ରେ ଅଭିଯୋଗ କରନ୍ତୁ।',
        targetChannel: 'sms',
        tryCheckerLabel: 'ଧମକ ବାର୍ତ୍ତା ଯାଞ୍ଚ କରନ୍ତୁ',
        quickCheck: {
          prompt:
            'ହ୍ୱାଟ୍ସଆପ୍ ଭିଡିଓ କଲ୍‌ରେ ପୋଲିସ୍ ପୋଷାକ ପିନ୍ଧା ଜଣେ ବ୍ୟକ୍ତି କହୁଛନ୍ତି ଆପଣ "ଡିଜିଟାଲ୍ ଆରେଷ୍ଟ୍" ରେ ଅଛନ୍ତି ଏବଂ ନିର୍ଦ୍ଦୋଷ ପ୍ରମାଣ ପାଇଁ ₹50,000 ପଠାନ୍ତୁ।',
          correctAnswer: 'fraud',
          explanation:
            '"ଡିଜିଟାଲ୍ ଆରେଷ୍ଟ୍" କିମ୍ବା "RBI ସତ୍ୟାପନ ଟ୍ରାନ୍ସଫର୍" ବୋଲି କିଛି ନାହିଁ। ତୁରନ୍ତ କଲ୍ କାଟନ୍ତୁ, ପରିବାରକୁ ଜଣାନ୍ତୁ ଏବଂ 1930 ରେ ଅଭିଯୋଗ କରନ୍ତୁ।',
        },
      },
      {
        id: 'apk-jobs',
        number: '05.',
        tabLabel: 'APK ଓ ଜବ୍ ଠକେଇ',
        channelMeta: 'ଫାଇଲ୍ ଓ ଟାସ୍କ୍ ଅଫର୍',
        riskMeta: 'ଫୋନ୍ ନିୟନ୍ତ୍ରଣ ବିପଦ',
        title: 'ବିପଦଜନକ .apk ଫାଇଲ୍ ଓ ପ୍ରିପେଡ୍ ଟାସ୍କ୍ ଜବ୍ ଠକେଇ',
        overview:
          'ଠକମାନେ ବିବାହ ନିମନ୍ତ୍ରଣ, ଟ୍ରାଫିକ୍ ଚାଲାଣ କିମ୍ବା ବ୍ୟାଙ୍କ ସପୋର୍ଟ୍ ଆପ୍ ନାଁରେ ".apk" ଫାଇଲ୍ ପଠାନ୍ତି ଯାହା ଚୁପ୍‌ଚାପ୍ ଆପଣଙ୍କ OTP ପଢ଼ିନିଏ—କିମ୍ବା ଭିଡିଓ ଲାଇକ୍ କରି ଦୈନିକ ଆୟ ଲୋଭ ଦେଖାଇ ଟଙ୍କା ଜମା କରାନ୍ତି।',
        exampleLabel: 'ସାଧାରଣ ଠକେଇ ବାର୍ତ୍ତାର ଉଦାହରଣ',
        scamExample:
          '"ଆପଣଙ୍କ ଗାଡ଼ିର ଇ-ଚାଲାଣ ବାକି ଅଛି, ରସିଦ୍ ଦେଖିବାକୁ eChallan_Verify.apk ଡାଉନଲୋଡ୍ କରନ୍ତୁ" କିମ୍ବା "ଭିଡିଓ ଲାଇକ୍ କରି ₹3,000/ଦିନ କମାନ୍ତୁ—VIP ଟାସ୍କ୍ ପାଇଁ ₹2,000 ଜମା କରନ୍ତୁ।"',
        redFlags: [
          'ହ୍ୱାଟ୍ସଆପ୍ କିମ୍ବା ଟେଲିଗ୍ରାମ୍‌ରେ PDF କିମ୍ବା ବିବାହ କାର୍ଡ କହି ଇନଷ୍ଟଲ୍ ହେଉଥିବା .apk ଫାଇଲ୍ ପଠାଇବା।',
          'ସ୍କ୍ରିନ୍-ସେୟାରିଂ ଆପ୍ (AnyDesk, TeamViewer) କିମ୍ବା SMS/Accessibility ଅନୁମତି ମାଗିବା।',
          'ପ୍ରଥମେ ₹150–₹500 ଛୋଟ ବୋନସ୍ ଦେଇ ପରେ ଟଙ୍କା ଉଠାଇବା ପାଇଁ ବଡ଼ ରକମ ଜମା କରିବାକୁ କହିବା।',
        ],
        safeAction:
          'ଚାଟ୍‌ରେ ଆସିଥିବା କୌଣସି .apk ଫାଇଲ୍ କେବେ ଇନଷ୍ଟଲ୍ କରନ୍ତୁ ନାହିଁ—ଆପ୍ କେବଳ Google Play Store କିମ୍ବା Apple App Store ରୁ ଡାଉନଲୋଡ୍ କରନ୍ତୁ। ପାର୍ଟ୍-ଟାଇମ୍ କାମ ପାଇଁ କେବେ ଅଗ୍ରିମ ଟଙ୍କା ଦିଅନ୍ତୁ ନାହିଁ।',
        targetChannel: 'link',
        tryCheckerLabel: 'ଜବ୍ କିମ୍ବା ଫାଇଲ୍ ଲିଙ୍କ୍ ଯାଞ୍ଚ କରନ୍ତୁ',
        quickCheck: {
          prompt:
            'ଏକ ଅଜଣା ନମ୍ବର ହ୍ୱାଟ୍ସଆପ୍‌ରେ "Shubh_Vivah_Card.apk" ପଠାଇ ବିବାହ ନିମନ୍ତ୍ରଣ ଦେଖିବାକୁ ଏହାକୁ ଇନଷ୍ଟଲ୍ କରିବାକୁ କହୁଛି।',
          correctAnswer: 'fraud',
          explanation:
            'ପ୍ରକୃତ ନିମନ୍ତ୍ରଣ ଫଟୋ କିମ୍ବା PDF ହୋଇଥାଏ, କେବେ .apk ଆଣ୍ଡ୍ରଏଡ୍ ଇନଷ୍ଟଲର୍ ଫାଇଲ୍ ନୁହେଁ। ଅଜଣା .apk ଇନଷ୍ଟଲ୍ କଲେ ଠକମାନେ ଚୁପ୍‌ଚାପ୍ ଆପଣଙ୍କ ବ୍ୟାଙ୍କ OTP ପଢ଼ିପାରିବେ।',
        },
      },
    ],
  },
};
