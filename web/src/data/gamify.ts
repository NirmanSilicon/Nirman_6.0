import type { L10n, LevelInfo } from '../types'

const L = (en: string, hi: string): L10n => ({ en, hi })

export const POINTS_PER_LEVEL = 100
export const MAX_LEVEL = 10

export const RULES: { key: string; pts: number; label: L10n }[] = [
  { key: 'scan', pts: 10, label: L('Scan a board', 'बोर्ड स्कैन करें') },
  { key: 'clear', pts: 5, label: L('Clear scan (85%+ confidence)', 'साफ़ स्कैन (85%+ भरोसा)') },
  { key: 'fix', pts: 3, label: L('Fix a wrong label', 'ग़लत लेबल सुधारें') },
  { key: 'sold', pts: 20, label: L('Sell a board or its parts', 'बोर्ड या उसके पार्ट बेचें') },
  { key: 'soldMarket', pts: 10, label: L('Sell at or above today’s market price', 'आज के बाज़ार भाव या उससे ऊपर बेचें') },
  { key: 'recycled', pts: 15, label: L('Send the rest to a recycler', 'बाकी रीसाइक्लर को भेजें') },
]

export const LEVEL_TITLES: L10n[] = [
  L('Sorter', 'छँटाईकार'), L('Spotter', 'पारखी'), L('Collector', 'संग्राहक'), L('Salvager', 'बचावकर्ता'), L('Reuser', 'पुनः-उपयोगकर्ता'),
  L('Refurbisher', 'रिफर्बिशर'), L('Recoverer', 'रिकवरर'), L('Circular Pro', 'सर्कुलर प्रो'), L('Loop Keeper', 'लूप कीपर'), L('Ouroboros', 'ओरोबोरोस'),
]

export function levelInfo(points: number): LevelInfo {
  const done = points >= POINTS_PER_LEVEL * MAX_LEVEL
  const level = done ? MAX_LEVEL : Math.floor(points / POINTS_PER_LEVEL) + 1
  const inLevel = done ? POINTS_PER_LEVEL : points % POINTS_PER_LEVEL
  return { level, inLevel, toNext: done ? 0 : POINTS_PER_LEVEL - inLevel, done, title: LEVEL_TITLES[level - 1], points }
}
