/** Virtual category id for unified Slice entry (carousel + quick access). */
export const SLICE_HUB_ID = -2;

/** Carousel-only tile: opens Quick Access (clears category / item group). */
export const QUICK_ACCESS_CAROUSEL_ID = -3;

/** Virtual category id for the Catering quick-access tab. */
export const CATERING_HUB_ID = -4;

export function norm(s: string) {
  return String(s || '')
    .toLowerCase()
    .trim();
}

export function findSliceWithPop(categories: any[]): any | null {
  const list = (categories || []).filter(
    (c) => !(c?.isDealHub && Number(c?.id) === 0),
  );
  return (
    list.find((c) => {
      const n = norm(c.name);
      return (
        n.includes('slice') &&
        n.includes('pop') &&
        !/without|no\s*pop|no pop/.test(n)
      );
    }) ?? null
  );
}

export function findSliceWithoutPop(categories: any[]): any | null {
  const list = (categories || []).filter(
    (c) => !(c?.isDealHub && Number(c?.id) === 0),
  );
  return (
    list.find((c) => {
      const n = norm(c.name);
      return (
        n.includes('slice') &&
        (/without/.test(n) || /no\s*pop/.test(n) || n.includes('no pop'))
      );
    }) ?? null
  );
}

export function canShowSliceHub(categories: any[]) {
  return !!(findSliceWithPop(categories) || findSliceWithoutPop(categories));
}

export function buildSliceHubEntry(categories: any[]) {
  const withPop = findSliceWithPop(categories);
  const withoutPop = findSliceWithoutPop(categories);
  const base = withPop || withoutPop;
  if (!base) return null;
  return {
    id: SLICE_HUB_ID,
    name: 'Slice',
    itemGroupId: base.itemGroupId,
    itemGroupName: base.itemGroupName,
    isSliceHub: true,
    isDeal: false,
  };
}

export function filterSliceLeafCategoriesForHub(
  categories: any[],
  withPop: any | null,
  withoutPop: any | null,
) {
  return (categories || []).filter((c) => {
    if (withPop && Number(c.id) === Number(withPop.id)) return false;
    if (withoutPop && Number(c.id) === Number(withoutPop.id)) return false;
    return true;
  });
}
