/**
 * Operational category colors for menu: category cards and product tiles.
 */

const MODIFIER_FALLBACK_PALETTE = [
  '#f5c6cb',
  '#f8d7da',
  '#d1ecf1',
  '#d4edda',
  '#fff3cd',
  '#fce8b2',
  '#d6d8d9',
  '#c3e6cb',
  '#ffe5b4',
  '#e2d6f5',
  '#ffd6e7',
  '#b8f2e6',
];

export function pickModifierGroupFallbackColor(modifierId: number): string {
  return MODIFIER_FALLBACK_PALETTE[
    Math.abs(Number(modifierId || 0)) % MODIFIER_FALLBACK_PALETTE.length
  ];
}

export type CategoryColorTheme = {
  bg: string;
  fg: string;
  /** True when no named category rule matched (UI may use palette fallback for modifiers). */
  isDefault: boolean;
};

const DEFAULT_UI: CategoryColorTheme = {
  bg: '#ffffff',
  fg: '#1f1f1f',
  isDefault: true,
};

/** Resolve background + foreground for category labels. */
export function getCategoryColorTheme(_name: string): CategoryColorTheme {
  // Color theming disabled — all tiles use default white background.
  return { ...DEFAULT_UI };
}

/** Resolve background + foreground for modifier labels only. */
export function getModifierColorTheme(name: string): CategoryColorTheme {
  const n = String(name ?? '').toLowerCase();

  const rules: ReadonlyArray<{
    test: (s: string) => boolean;
    bg: string;
    fg: string;
  }> = [
    // ── 6ixBurgers modifier groups (specific rules first) ──────────────────
    { test: (s) => s.includes('additional') && s.includes('patt'), bg: '#7F1D1D', fg: '#FFFFFF' },
    { test: (s) => s.includes('upgrade') && s.includes('combo'), bg: '#1D4ED8', fg: '#FFFFFF' },
    { test: (s) => s.includes('upgrade') && (s.includes('drink') || s.includes('option')), bg: '#0284C7', fg: '#FFFFFF' },
    { test: (s) => s.includes('make it') && s.includes('combo'), bg: '#059669', fg: '#FFFFFF' },
    { test: (s) => s.includes('premium') && s.includes('topping'), bg: '#B45309', fg: '#FFFFFF' },
    { test: (s) => s.includes('topping'), bg: '#15803D', fg: '#FFFFFF' },
    { test: (s) => s.includes('bottled') || (s.includes('juice') && s.includes('drink')), bg: '#EA580C', fg: '#FFFFFF' },
    { test: (s) => s.includes('funnel cake') && s.includes('add'), bg: '#9D174D', fg: '#FFFFFF' },
    { test: (s) => s.includes('funnel cake'), bg: '#BE185D', fg: '#FFFFFF' },
    { test: (s) => s.includes('shake') && s.includes('add'), bg: '#6D28D9', fg: '#FFFFFF' },
    { test: (s) => s.includes('shake'), bg: '#7C3AED', fg: '#FFFFFF' },
    // ── Generic rules ──────────────────────────────────────────────────────
    { test: (s) => /\bplant\s*[-]?\s*based\b/.test(s) || s.includes('plantbased'), bg: '#4CAF50', fg: '#FFFFFF' },
    { test: (s) => s.includes('cheese'), bg: '#FBC02D', fg: '#1f1f1f' },
    { test: (s) => s.includes('sauce'), bg: '#D32F2F', fg: '#FEFEFE' },
    { test: (s) => s.includes('veggie') || s.includes('vegetable') || s.includes('vegetables'), bg: '#2E7D32', fg: '#FEFEFE' },
    { test: (s) => s.includes('meat'), bg: '#8D0404', fg: '#FEFEFE' },
  ];

  for (const r of rules) {
    if (r.test(n)) return { bg: r.bg, fg: r.fg, isDefault: false };
  }
  return { ...DEFAULT_UI };
}

/** Modifier chips: use modifier-specific theme; otherwise palette by modifier id. */
export function getModifierChipColors(modifier: {
  name?: string;
  id?: number;
}): { bg: string; fg: string } {
  const t = getModifierColorTheme(modifier?.name ?? '');
  if (!t.isDefault) {
    return { bg: t.bg, fg: t.fg };
  }
  return {
    bg: pickModifierGroupFallbackColor(Number(modifier?.id ?? 0)),
    fg: '#1f1f1f',
  };
}
