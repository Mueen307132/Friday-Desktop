/**
 * Modifier groups in UI display order:
 * Sauce → Cheese → Meat → Vegetables → Herbs/Plant-based → everything else A–Z
 */
export function sortModifiersForListing<T extends { name?: string }>(
  items: T[],
): T[] {
  if (!items?.length) return items ?? [];
  const bucket = (name: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('sauce')) return 0;
    if (n.includes('cheese')) return 1;
    if (n.includes('meat')) return 2;
    if (n.includes('veg')) return 3;
    if (n.includes('herb') || n.includes('plant')) return 4;
    return 5;
  };
  return [...items].sort((a, b) => {
    const ba = bucket(a.name || '');
    const bb = bucket(b.name || '');
    if (ba !== bb) return ba - bb;
    return (a.name || '').localeCompare(b.name || '', undefined, {
      sensitivity: 'base',
    });
  });
}
