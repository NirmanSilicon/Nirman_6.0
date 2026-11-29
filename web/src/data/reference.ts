import type { Condition, Range, RawMarket } from '../types'

// Fallback market values, used only when a live source cannot be reached.
// Anchored to rates seen in Nov 2026 (USD/INR ≈ 93.5, gold ≈ US$4,000/oz). Edit freely.
export const REFERENCE: RawMarket = {
  fx: 93.4,        // USD → INR
  xauUsd: 4000,    // gold, US$ per troy oz
  xagUsd: 50,      // silver, US$ per troy oz   (reference estimate)
  pdUsd: 1500,     // palladium, US$ per troy oz (reference estimate)
  cuUsdKg: 12,     // copper, US$ per kg         (reference estimate)
}

export const OZ_G = 31.1035

// What share of a part's NEW distributor price a pulled, tested chip fetches on the resale market.
export const CONDITION_FACTOR: Record<Condition, number> = { good: 0.45, fair: 0.25, poor: 0.08 }

// A recycler pays only a share of the metal's market value (refining and handling costs).
export const METAL_PAYOUT: Range = [0.25, 0.45]

export const CHIP_PRICES_REVIEWED = 'Nov 2026'
