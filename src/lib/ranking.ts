export const FREE_BOOST_COOLDOWN_HOURS = 72;
export const FREE_BOOST_COOLDOWN_MS = FREE_BOOST_COOLDOWN_HOURS * 60 * 60 * 1000;

export function isActiveBoosted(
  boostedUntil?: Date | string | null,
  now = Date.now()
): boolean {
  if (!boostedUntil) return false;
  const ts = new Date(boostedUntil).getTime();
  return !Number.isNaN(ts) && ts > now;
}

export function getEffectiveBumpTime(item: {
  bumpedAt?: Date | string | null;
  createdAt?: Date | string | null;
}): number {
  const bumped = item.bumpedAt ? new Date(item.bumpedAt).getTime() : 0;
  const created = item.createdAt ? new Date(item.createdAt).getTime() : 0;
  return Math.max(
    Number.isNaN(bumped) ? 0 : bumped,
    Number.isNaN(created) ? 0 : created
  );
}

export function getNextFreeBoostAt(
  lastFreeBoostAt?: Date | string | null
): Date | null {
  if (!lastFreeBoostAt) return null;
  const ts = new Date(lastFreeBoostAt).getTime();
  if (Number.isNaN(ts)) return null;
  return new Date(ts + FREE_BOOST_COOLDOWN_MS);
}

export function formatBoostRemaining(
  nextBoostAt: Date | string,
  now = Date.now()
): string {
  const diffMs = new Date(nextBoostAt).getTime() - now;
  if (diffMs <= 0) return "доступно сейчас";

  const totalMinutes = Math.ceil(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return hours > 0 ? `${days} д. ${hours} ч.` : `${days} д.`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} ч. ${minutes} мин.` : `${hours} ч.`;
  }
  return `${Math.max(1, minutes)} мин.`;
}

type RankableItem = {
  id: string;
  storeId?: string | null;
  userId?: string | null;
  bumpedAt?: Date | string | null;
  createdAt?: Date | string | null;
  boostedUntil?: Date | string | null;
  store?: { slug?: string | null; instagram?: string | null } | null;
  user?: {
    instagram?: string | null;
    store?: { slug?: string | null; instagram?: string | null } | null;
  } | null;
};

function resolveStoreDiversityKey(item: RankableItem): string {
  return (
    item.storeId ||
    item.store?.slug ||
    item.user?.store?.slug ||
    item.store?.instagram ||
    item.user?.instagram ||
    item.userId ||
    item.id
  );
}

/**
 * Помещает активные ТОП-товары (boostedUntil > now) в верхние слоты ленты
 * с соблюдением правила разнообразия (не более maxPerStore от одного магазина в топе).
 */
export function applyTopBoostRanking<T extends RankableItem>(
  items: T[],
  options?: { maxTopTotal?: number; maxPerStore?: number; now?: number }
): T[] {
  const maxTopTotal = options?.maxTopTotal ?? 4;
  const maxPerStore = options?.maxPerStore ?? 1;
  const now = options?.now ?? Date.now();

  const activeTop = items
    .filter((item) => isActiveBoosted(item.boostedUntil, now))
    .sort((a, b) => getEffectiveBumpTime(b) - getEffectiveBumpTime(a));

  if (activeTop.length === 0) {
    return items;
  }

  const pinnedTop: T[] = [];
  const storeCounts = new Map<string, number>();

  for (const item of activeTop) {
    if (pinnedTop.length >= maxTopTotal) break;
    const key = resolveStoreDiversityKey(item);
    const count = storeCounts.get(key) ?? 0;
    if (count < maxPerStore) {
      pinnedTop.push(item);
      storeCounts.set(key, count + 1);
    }
  }

  if (pinnedTop.length === 0) {
    return items;
  }

  const pinnedIds = new Set(pinnedTop.map((p) => p.id));
  const rest = items.filter((item) => !pinnedIds.has(item.id));
  return [...pinnedTop, ...rest];
}

/**
 * Возвращает подборку «Товары недели»: сначала товары с личным boostedUntil,
 * затем товары магазинов с активным boostedUntil (с учётом лимита на магазин).
 */
export function getWeeklyTopProducts<
  T extends RankableItem & {
    store?: { boostedUntil?: Date | string | null } | null;
    user?: { store?: { boostedUntil?: Date | string | null } | null } | null;
  }
>(
  items: T[],
  options?: { maxTotal?: number; maxPerStore?: number; now?: number }
): T[] {
  const maxTotal = options?.maxTotal ?? 4;
  const maxPerStore = options?.maxPerStore ?? 1;
  const now = options?.now ?? Date.now();

  const productBoosted = items
    .filter((item) => isActiveBoosted(item.boostedUntil, now))
    .sort((a, b) => getEffectiveBumpTime(b) - getEffectiveBumpTime(a));

  const storeBoosted = items
    .filter(
      (item) =>
        !isActiveBoosted(item.boostedUntil, now) &&
        isActiveBoosted(
          item.store?.boostedUntil || item.user?.store?.boostedUntil,
          now
        )
    )
    .sort((a, b) => getEffectiveBumpTime(b) - getEffectiveBumpTime(a));

  const candidates = [...productBoosted, ...storeBoosted];
  const result: T[] = [];
  const storeCounts = new Map<string, number>();

  for (const item of candidates) {
    if (result.length >= maxTotal) break;
    const key = resolveStoreDiversityKey(item);
    const count = storeCounts.get(key) ?? 0;
    if (count < maxPerStore) {
      result.push(item);
      storeCounts.set(key, count + 1);
    }
  }

  return result;
}
