import type { L10n, Metals, Part } from '../types'

// Sample boards used while the detection model is not connected.
// newUsd = new-part distributor price range per piece (US$).
//   src 'distributor' → taken from public distributor listings (LCSC / Octopart / RS / Findchips, reviewed Nov 2026)
//   src 'estimate'    → rough market estimate, no public listing found; shown with an "Est." badge
// metals = approximate recoverable content of the bare board (literature averages, see About page).

const L = (en: string, hi: string): L10n => ({ en, hi })

export interface Board { id: string; name: L10n; metals: Metals; parts: Part[] }
export interface RouteDef { id: string; name: L10n; desc: L10n; scores: Record<'value' | 'cost' | 'energy' | 'co2', number> }

export const BOARDS: Board[] = [
  {
    id: 'laptop',
    name: L('Laptop motherboard (DDR3 era)', 'लैपटॉप मदरबोर्ड (DDR3 दौर का)'),
    metals: { massG: 350, auMg: 52, agMg: 175, pdMg: 14, cuG: 70 },
    parts: [
      { id: 'p1', kind: 'RAM', name: L('DDR3 memory chips', 'DDR3 मेमोरी चिप'), model: 'K4B2G1646F-BYK0', maker: 'Samsung', qty: 4, newUsd: [1.4, 2.1], src: 'distributor', condition: 'good', confidence: 94,
        notes: [L('Pins clean and bright', 'पिन साफ़ और चमकदार'), L('No cracks on the chip body', 'चिप की बॉडी पर दरार नहीं'), L('All four chips match', 'चारों चिप एक जैसी हैं')],
        box: { x: 8, y: 14, w: 30, h: 20 } },
      { id: 'p2', kind: 'IC', name: L('BIOS flash chip', 'BIOS फ़्लैश चिप'), model: 'W25Q64JVSSIQ', maker: 'Winbond', qty: 1, newUsd: [0.9, 1.5], src: 'distributor', condition: 'good', confidence: 89,
        notes: [L('Clear markings, easy to read', 'निशान साफ़, आसानी से पढ़े जाते हैं'), L('No corrosion on pins', 'पिन पर जंग नहीं')],
        box: { x: 12, y: 58, w: 18, h: 12 } },
      { id: 'p3', kind: 'IC', name: L('Audio codec chip', 'ऑडियो कोडेक चिप'), model: 'ALC269Q-VC3-GR', maker: 'Realtek', qty: 1, newUsd: [1.0, 1.8], src: 'distributor', condition: 'fair', confidence: 81,
        notes: [L('Light oxidation on two pins', 'दो पिन पर हल्का ऑक्सीडेशन'), L('Clean with alcohol and re-test', 'अल्कोहल से साफ़ करें और दोबारा जाँचें')],
        box: { x: 62, y: 68, w: 20, h: 14 } },
      { id: 'p4', kind: 'IC', name: L('Ethernet (LAN) chip', 'ईथरनेट (LAN) चिप'), model: 'RTL8111H', maker: 'Realtek', qty: 1, newUsd: [0.7, 1.2], src: 'estimate', condition: 'good', confidence: 86,
        notes: [L('Solder joints look original', 'सोल्डर जोड़ मूल जैसे दिखते हैं'), L('No burn marks', 'जलने के निशान नहीं')],
        box: { x: 70, y: 16, w: 18, h: 14 } },
      { id: 'p5', kind: 'IC', name: L('Embedded controller', 'एम्बेडेड कंट्रोलर'), model: 'IT8586E', maker: 'ITE', qty: 1, newUsd: [1.5, 3.0], src: 'estimate', condition: 'fair', confidence: 72,
        notes: [L('Label partly worn – please verify', 'लेबल कुछ घिसा है – कृपया जाँचें'), L('Needs a quick power test before selling', 'बेचने से पहले पावर टेस्ट ज़रूरी')],
        box: { x: 44, y: 34, w: 22, h: 22 } },
    ],
  },
  {
    id: 'phone',
    name: L('Budget Android mainboard', 'बजट एंड्रॉइड मेनबोर्ड'),
    metals: { massG: 20, auMg: 12, agMg: 150, pdMg: 5, cuG: 5 },
    parts: [
      { id: 'p1', kind: 'IC', name: L('eMMC storage (16 GB)', 'eMMC स्टोरेज (16 GB)'), model: 'KLMAG1JETD-B041', maker: 'Samsung', qty: 1, newUsd: [3.5, 5.5], src: 'estimate', condition: 'good', confidence: 88,
        notes: [L('Balls intact, no lifted pads', 'बॉल सही हैं, पैड उखड़े नहीं'), L('Popular with repair shops', 'रिपेयर दुकानों में माँग रहती है')],
        box: { x: 14, y: 20, w: 28, h: 24 } },
      { id: 'p2', kind: 'IC', name: L('Main processor (SoC)', 'मुख्य प्रोसेसर (SoC)'), model: 'MT6580A', maker: 'MediaTek', qty: 1, newUsd: [2.0, 3.5], src: 'estimate', condition: 'fair', confidence: 72,
        notes: [L('Slight heat marks near one corner', 'एक कोने के पास हल्के गर्मी के निशान'), L('Label partly worn – please verify', 'लेबल कुछ घिसा है – कृपया जाँचें')],
        box: { x: 46, y: 36, w: 26, h: 26 } },
      { id: 'p3', kind: 'IC', name: L('Power management chip', 'पावर मैनेजमेंट चिप'), model: 'MT6323GA', maker: 'MediaTek', qty: 1, newUsd: [0.6, 1.2], src: 'estimate', condition: 'good', confidence: 80,
        notes: [L('Clean pads, no corrosion', 'पैड साफ़, जंग नहीं')],
        box: { x: 62, y: 12, w: 20, h: 16 } },
    ],
  },
  {
    id: 'router',
    name: L('Wi-Fi router board', 'वाई-फ़ाई राउटर बोर्ड'),
    metals: { massG: 120, auMg: 6, agMg: 18, pdMg: 1, cuG: 21 },
    parts: [
      { id: 'p1', kind: 'IC', name: L('Router processor (SoC)', 'राउटर प्रोसेसर (SoC)'), model: 'RTL8197F', maker: 'Realtek', qty: 1, newUsd: [2.0, 3.0], src: 'estimate', condition: 'good', confidence: 84,
        notes: [L('Markings readable', 'निशान पढ़े जा सकते हैं'), L('No board flex marks nearby', 'आसपास बोर्ड मुड़ने के निशान नहीं')],
        box: { x: 38, y: 30, w: 26, h: 26 } },
      { id: 'p2', kind: 'RAM', name: L('DDR2 memory chip', 'DDR2 मेमोरी चिप'), model: 'W9751G6KB-25', maker: 'Winbond', qty: 1, newUsd: [1.0, 1.6], src: 'estimate', condition: 'good', confidence: 90,
        notes: [L('Clean pins', 'साफ़ पिन'), L('Common, easy to resell', 'आम चिप, आसानी से बिकती है')],
        box: { x: 10, y: 16, w: 22, h: 18 } },
      { id: 'p3', kind: 'IC', name: L('SPI flash chip', 'SPI फ़्लैश चिप'), model: 'MX25L12835F', maker: 'Macronix', qty: 1, newUsd: [1.2, 1.8], src: 'estimate', condition: 'good', confidence: 91,
        notes: [L('Clear markings', 'निशान साफ़')],
        box: { x: 66, y: 66, w: 18, h: 12 } },
    ],
  },
  {
    id: 'ram',
    name: L('DDR4 memory module', 'DDR4 मेमोरी मॉड्यूल'),
    metals: { massG: 9, auMg: 14, agMg: 6, pdMg: 2, cuG: 2 },
    parts: [
      { id: 'p1', kind: 'RAM', name: L('DDR4 memory chips', 'DDR4 मेमोरी चिप'), model: 'K4A8G085WC-BCTD', maker: 'Samsung', qty: 8, newUsd: [2.2, 3.4], src: 'distributor', condition: 'good', confidence: 93,
        notes: [L('Eight matching chips', 'आठों चिप एक जैसी हैं'), L('Pins clean, no cracks', 'पिन साफ़, दरार नहीं')],
        box: { x: 14, y: 30, w: 72, h: 34 } },
      { id: 'p2', kind: 'IC', name: L('SPD / thermal chip', 'SPD / थर्मल चिप'), model: 'SPD5118', maker: 'Renesas', qty: 1, newUsd: [0.5, 0.9], src: 'distributor', condition: 'good', confidence: 85,
        notes: [L('Markings readable', 'निशान पढ़े जा सकते हैं')],
        box: { x: 8, y: 66, w: 14, h: 12 } },
      { id: 'p3', kind: 'IC', name: L('Voltage regulator', 'वोल्टेज रेगुलेटर'), model: 'PMIC-DDR4-1V2', maker: 'Richtek', qty: 1, newUsd: [0.4, 0.8], src: 'estimate', condition: 'fair', confidence: 76,
        notes: [L('Light discolouration near the edge', 'किनारे के पास हल्का रंग बदलाव')],
        box: { x: 74, y: 68, w: 16, h: 12 } },
    ],
  },
]

export const NEXT_STEPS: { t: L10n; d: L10n }[] = [
  { t: L('Remove the chips carefully', 'चिप सावधानी से निकालें'), d: L('Use a hot-air station or take the board to a refurbisher. Do not burn the board.', 'हॉट-एयर स्टेशन इस्तेमाल करें या बोर्ड को रिफर्बिशर के पास ले जाएँ। बोर्ड को जलाएँ नहीं।') },
  { t: L('Test the “Test first” parts', '“पहले जाँचें” वाले पार्ट्स टेस्ट करें'), d: L('A quick power or read test confirms they still work and keeps your price high.', 'छोटा पावर या रीड टेस्ट बताता है कि पार्ट चालू है और आपका दाम ऊँचा रखता है।') },
  { t: L('Sell the working chips', 'चालू चिप बेचें'), d: L('Sell to a refurbisher or parts buyer. Show them the price range from this scan.', 'रिफर्बिशर या पार्ट्स खरीदार को बेचें। उन्हें इस स्कैन की कीमत सीमा दिखाएँ।') },
  { t: L('Send the bare board to an authorised recycler', 'खाली बोर्ड अधिकृत रीसाइक्लर को दें'), d: L('Never acid-soak or burn it. Authorised recyclers recover the metal safely.', 'इसे कभी तेज़ाब में न डालें और न जलाएँ। अधिकृत रीसाइक्लर धातु सुरक्षित रूप से निकालते हैं।') },
]

export const ROUTES: RouteDef[] = [
  { id: 'reuse', name: L('Reuse', 'दोबारा उपयोग'), desc: L('Take working chips out and sell them as they are', 'चालू चिप निकालकर जस की तस बेचें'), scores: { value: 5, cost: 4, energy: 5, co2: 5 } },
  { id: 'desolder', name: L('Desolder', 'डिसोल्डर'), desc: L('Melt solder to remove parts carefully', 'सोल्डर पिघलाकर पार्ट्स सावधानी से निकालें'), scores: { value: 4, cost: 3, energy: 4, co2: 4 } },
  { id: 'hydromet', name: L('Hydromet', 'हाइड्रोमेट'), desc: L('Dissolve the board in chemicals to pull out metals', 'बोर्ड को रसायनों में घोलकर धातु निकालें'), scores: { value: 3, cost: 3, energy: 2, co2: 3 } },
  { id: 'pyromet', name: L('Pyromet', 'पायरोमेट'), desc: L('Melt or burn the board at high heat', 'बोर्ड को तेज़ गर्मी पर पिघलाएँ या जलाएँ'), scores: { value: 2, cost: 2, energy: 1, co2: 1 } },
]
