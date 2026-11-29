// Shared domain types for OuroBoros

export type L10n = { en: string; hi: string }
export type Text = string | L10n
export type Range = [number, number]

export type Condition = 'good' | 'fair' | 'poor'
export type Action = 'resell' | 'test' | 'recycle'
export type ScanStatus = 'scanned' | 'sold' | 'recycled'
export type PlaceType = 'recycler' | 'reseller' | 'repair'

export interface Region { class: string; confidence: number; boxes: [number, number, number, number][] }
export interface Box { x: number; y: number; w: number; h: number }

export interface Metals { massG: number; auMg: number; agMg: number; pdMg: number; cuG: number }

/** Minimal shape needed to price a part */
export interface PriceablePart { qty: number; newUsd: Range; condition: Condition }

export interface Part extends PriceablePart {
  id: string
  kind: string
  name: Text
  model: string
  maker?: string
  src?: 'distributor' | 'estimate'
  confidence: number
  notes: Text[]
  box: Box
  corrected?: boolean
}

export interface Analysis {
  scanId: string
  scannedAt: string
  boardId: string
  boardType: Text
  confidence: number
  parts: Part[]
  metals: Metals
  demo: boolean
  regions?: Region[]
}

export interface ScanPart extends PriceablePart {
  id: string
  kind: string
  name: Text
  model: string
  corrected?: boolean
}

export interface Scan {
  id: string
  at: string
  boardId: string
  boardType: Text
  confidence: number
  thumb: string
  status: ScanStatus
  demo: boolean
  parts: ScanPart[]
  metals: Metals
  valueAtScan: Range
  soldPrice?: number
  soldAt?: string
  soldAtMarket?: boolean
  recycledAt?: string
}

export interface PointEvent { id: string; type: string; pts: number; at: string; scanId: string }
export interface UserData { scans: Scan[]; events: PointEvent[] }

export interface User { id: string; name: string; email: string; createdAt?: string }

export interface LiveFlags { fx: boolean; gold: boolean; silver: boolean; pd: boolean }
export interface RawMarket { fx: number; xauUsd: number; xagUsd: number; pdUsd: number; cuUsdKg: number }
export interface Market extends RawMarket {
  live: LiveFlags
  updatedAt: number | null
  goldInrPerG: number
  silverInrPerG: number
  pdInrPerG: number
  cuInrPerG: number
}

export interface Loc { label: string; state: string; city: string; lat: number; lng: number }

export interface Place {
  id: string
  name: string
  type: PlaceType
  lat: number
  lng: number
  address: string
  phone: string
  hours: string
  website: string
  km: number
}

export interface LevelInfo { level: number; inLevel: number; toNext: number; done: boolean; title: L10n; points: number }

export type Page = 'home' | 'map' | 'impact' | 'about'
