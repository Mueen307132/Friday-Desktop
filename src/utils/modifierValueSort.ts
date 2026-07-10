/**
 * Sort modifier values for display within a single modifier group:
 * Pizzaiolo / Pizziolo first, Mozzarella/Mozarella first for cheese modifiers, then A–Z by label.
 */

function isPizzaioloLike(k: string): boolean {
  return k.includes('pizzaiolo') || k.includes('pizziolo');
}

function displayKey(v: { name?: string; showName?: string }): string {
  return String(v?.showName ?? v?.name ?? '')
    .toLowerCase()
    .trim();
}

function isMozzarellaLike(k: string): boolean {
  return /\bmozzarella\b/.test(k) || k.includes('mozarella');
}

/**
 * @param values Modifier values belonging to one modifier
 * @param modifierName Parent modifier name (used to detect cheese groups for mozzarella-first)
 */
export function sortModifierValuesForDisplay<
  T extends { name?: string; showName?: string; id?: number },
>(values: T[], modifierName?: string): T[] {
  if (!values?.length) return values ?? [];
  const modN = String(modifierName ?? '').toLowerCase();
  const isCheeseModifier = modN.includes('cheese');

  const rank = (v: T): number => {
    const k = displayKey(v);
    if (isPizzaioloLike(k)) return 0;
    if (isCheeseModifier && isMozzarellaLike(k)) return 1;
    return 2;
  };

  return [...values].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    return displayKey(a).localeCompare(displayKey(b), undefined, {
      sensitivity: 'base',
    });
  });
}
