/**
 * Variant step tokens (Size = blue, Crust = amber, Crust style = green).
 * Matches API `variant.title` (e.g. "Size", "Crust", "Crust Style").
 */
export type VariantSectionTheme = {
  bg: string;
  border: string;
  text: string;
  selectedBg: string;
  selectedText: string;
};

const SIZE: VariantSectionTheme = {
  bg: '#DBEAFE',
  border: '#2563EB',
  text: '#1E3A8A',
  selectedBg: '#2563EB',
  selectedText: '#FFFFFF',
};

const CRUST: VariantSectionTheme = {
  bg: '#FEF3C7',
  border: '#D97706',
  text: '#92400E',
  selectedBg: '#D97706',
  selectedText: '#FFFFFF',
};

const STYLE: VariantSectionTheme = {
  bg: '#DCFCE7',
  border: '#16A34A',
  text: '#166534',
  selectedBg: '#16A34A',
  selectedText: '#FFFFFF',
};

export function getVariantSectionTheme(title: string): VariantSectionTheme {
  const t = String(title ?? '').toLowerCase();
  if (t.includes('size')) return SIZE;
  // "Crust Style" / "Style" before plain "Crust"
  if (t.includes('style')) return STYLE;
  if (t.includes('crust')) return CRUST;
  return SIZE;
}
