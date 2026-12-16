export interface Quality {
  tier: 'High' | 'Medium' | 'Low';
  particles: number;
  maxDpr: number;
  shadowMap: number;
}

const tiers: Record<Quality['tier'], Quality> = {
  High: { tier: 'High', particles: 46000, maxDpr: 2, shadowMap: 2048 },
  Medium: { tier: 'Medium', particles: 24000, maxDpr: 1.6, shadowMap: 1024 },
  Low: { tier: 'Low', particles: 11000, maxDpr: 1.25, shadowMap: 512 },
};

/** First guess from what the device says about itself. The frame governor corrects it later. */
export function pickQuality(): Quality {
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 900;
  if (cores <= 4 || memory <= 3) return tiers.Low;
  return phone || cores < 8 ? tiers.Medium : tiers.High;
}
