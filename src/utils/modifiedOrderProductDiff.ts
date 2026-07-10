/**
 * Line identity for comparing cart/order products across original vs replacement order.
 */
function productLineKey(p: any): string {
  const price = Number(p.discountedPrice ?? p.price ?? 0);
  return [
    p.dealId ?? 0,
    p.productId ?? 0,
    String(p.productName ?? '').trim(),
    String(p.category?.name ?? '').trim(),
    String(p.variant?.name ?? '').trim(),
    price.toFixed(4),
  ].join('|');
}

function formatProductLine(p: any): string {
  const name = p.productName ?? 'Item';
  const variant = p.variant?.name ? ` (${p.variant.name})` : '';
  const deal = p.dealId ? ' · Deal' : '';
  return `${name}${variant}${deal}`;
}

function aggregateLines(products: any[] | undefined): Map<string, { p: any; qty: number }> {
  const m = new Map<string, { p: any; qty: number }>();
  for (const p of products || []) {
    const k = productLineKey(p);
    const q = Number(p.quantity) || 0;
    if (q <= 0) continue;
    const cur = m.get(k);
    if (cur) cur.qty += q;
    else m.set(k, { p, qty: q });
  }
  return m;
}

export type OrderLineDiff = { label: string; qty: number };

/**
 * Items net-removed (red) vs net-added (green) between original and replacement orders.
 */
export function diffOrderProducts(
  oldProducts: any[] | undefined,
  newProducts: any[] | undefined,
): { removed: OrderLineDiff[]; added: OrderLineDiff[] } {
  const oldM = aggregateLines(oldProducts);
  const newM = aggregateLines(newProducts);
  const removed: OrderLineDiff[] = [];
  const added: OrderLineDiff[] = [];

  for (const [k, { p, qty }] of oldM) {
    const n = newM.get(k);
    const nq = n?.qty ?? 0;
    if (qty > nq) {
      removed.push({ label: formatProductLine(p), qty: qty - nq });
    }
  }
  for (const [k, { p, qty }] of newM) {
    const o = oldM.get(k);
    const oq = o?.qty ?? 0;
    if (qty > oq) {
      added.push({ label: formatProductLine(p), qty: qty - oq });
    }
  }

  return { removed, added };
}
