/**
 * After a paid advance modify, the original row is updated with `modifiedOrderId`
 * (replacement external id). That superseded row must not be loaded for edit again.
 */
export function isOrderSupersededByPaidModify(order: unknown): boolean {
  if (!order || typeof order !== 'object') return false;
  const raw = (order as { modifiedOrderId?: unknown }).modifiedOrderId;
  if (raw == null) return false;
  return String(raw).trim() !== '';
}

/**
 * Replacement row after paid advance modify has `refundedOrderId` → original order id.
 * Do not offer the Modify action again for that row.
 */
export function isPaidAdvanceReplacementOrder(row: unknown): boolean {
  if (!row || typeof row !== 'object') return false;
  const r = (row as { refundedOrderId?: unknown }).refundedOrderId;
  if (r == null || r === '') return false;
  const n = Number(r);
  return Number.isFinite(n) && n > 0;
}
