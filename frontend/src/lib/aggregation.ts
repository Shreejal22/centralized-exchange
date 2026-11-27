export type BookSide = 'bid' | 'ask';
export type Aggregation = 0.1 | 1 | 10 | 100;
export const AGGREGATIONS: Aggregation[] = [0.1, 1, 10, 100];

export interface RawLevel {
  price: number;
  size: number;
}

export interface AggregatedLevel extends RawLevel {
  total: number;
  depthPct: number; // 0..1 for the depth bar
}

export interface SpreadInfo {
  absolute: number | null;
  bps: number | null;
  mid: number | null;
}

/**
 * Bucket a price into its aggregation bucket.
 * - bids round DOWN (conservative for buyers)
 * - asks round UP (conservative for buyers)
 * This guarantees displayed spread >= actual spread.
 */
function bucketPrice(price: number, aggregation: Aggregation, side: BookSide): number {
  const quotient = price / aggregation;
  const rounded =
    side === 'bid'
      ? Math.floor(quotient + 1e-6)
      : Math.ceil(quotient - 1e-6);
  return Number((rounded * aggregation).toFixed(8));
}

export function aggregateLevels(
  raw: RawLevel[],
  aggregation: Aggregation,
  side: BookSide
): AggregatedLevel[] {
  if (raw.length === 0) return [];

  const grouped = new Map<number, number>();

  for (const { price, size } of raw) {
    if (!Number.isFinite(price) || !Number.isFinite(size) || size <= 0) continue;
    const bucket = bucketPrice(price, aggregation, side);
    grouped.set(bucket, (grouped.get(bucket) ?? 0) + size);
  }

  const sorted = Array.from(grouped.entries())
    .map(([price, size]) => ({ price, size }))
    .sort((a, b) =>
      side === 'bid' ? b.price - a.price : a.price - b.price
    );

  let cumulative = 0;
  const withTotals = sorted.map((level) => {
    cumulative += level.size;
    return { ...level, total: cumulative };
  });

  const maxTotal = cumulative;

  return withTotals.map((level) => ({
    ...level,
    depthPct: maxTotal === 0 ? 0 : level.total / maxTotal,
  }));
}

/** Spread uses the RAW book, not the aggregated view. */
export function calculateSpread(bids: RawLevel[], asks: RawLevel[]): SpreadInfo {
  const bestBid = bids.length ? Math.max(...bids.map((l) => l.price)) : null;
  const bestAsk = asks.length ? Math.min(...asks.map((l) => l.price)) : null;

  if (bestBid === null || bestAsk === null) {
    return { absolute: null, bps: null, mid: null };
  }

  const absolute = bestAsk - bestBid;
  const mid = (bestAsk + bestBid) / 2;
  const bps = mid === 0 ? null : (absolute / mid) * 10_000;

  return { absolute, bps, mid };
}