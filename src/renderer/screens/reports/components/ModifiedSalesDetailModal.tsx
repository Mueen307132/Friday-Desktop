import moment from 'moment';
import { Fragment, useState } from 'react';
import { showAlert } from 'renderer/utils/alert';
import { useLazyOrderByIdQuery } from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { useModifiedSalesListQuery } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';
import { DecoratedPrice } from 'utils/helper';
import { btnClose, viewIcon } from 'utils/icons';
import { diffOrderProducts } from 'utils/modifiedOrderProductDiff';
import { STRINGS } from 'utils/language/en';
import STORE_SHIFT from 'utils/types/StoreShift';

type Pair = {
  newOrderId: number;
  newCode: string;
  newDate: string;
  oldOrderId: number;
  oldCode: string;
  oldDate: string;
  newTotal: number;
  oldTotal: number;
  newDeliveryCharges?: number;
  oldDeliveryCharges?: number;
};

type DiffCache = Record<
  number,
  {
    removed: { label: string; qty: number }[];
    added: { label: string; qty: number }[];
    oldLines: { label: string; qty: number; price?: number }[];
    newLines: { label: string; qty: number; price?: number }[];
    oldDeliveryCharges?: number;
    newDeliveryCharges?: number;
  }
>;

const toOrderLines = (products: any[] | undefined) => {
  const map = new Map<string, { qty: number; price: number }>();
  for (const p of products || []) {
    const qty = Number(p?.quantity) || 0;
    if (qty <= 0) continue;
    const variant = p?.variant?.name ? ` (${p.variant.name})` : '';
    const deal = p?.dealId ? ' · Deal' : '';
    const label = `${p?.productName || 'Item'}${variant}${deal}`;
    const price = Number(p?.price) || 0;
    const existing = map.get(label);
    if (existing) {
      existing.qty += qty;
      existing.price += price * qty;
    } else {
      map.set(label, { qty, price: price * qty });
    }
  }
  return [...map.entries()].map(([label, { qty, price }]) => ({
    label,
    qty,
    price,
  }));
};

function ModifiedSalesDetailModal({
  opening,
  onClose,
}: {
  opening: STORE_SHIFT;
  onClose: () => void;
}) {
  const { data: pairs = [], isFetching } = useModifiedSalesListQuery(opening, {
    refetchOnMountOrArgChange: true,
  });
  const [fetchOrder] = useLazyOrderByIdQuery();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [diffByNewId, setDiffByNewId] = useState<DiffCache>({});

  const togglePreview = async (row: Pair) => {
    if (expandedId === row.newOrderId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(row.newOrderId);

    if (diffByNewId[row.newOrderId]) {
      return;
    }

    setLoadingId(row.newOrderId);
    try {
      const [oldOrder, newOrder] = await Promise.all([
        fetchOrder({ orderId: row.oldOrderId }).unwrap(),
        fetchOrder({ orderId: row.newOrderId }).unwrap(),
      ]);

      const diff = diffOrderProducts(
        (oldOrder as any)?.orderProducts,
        (newOrder as any)?.orderProducts,
      );

      setDiffByNewId((prev) => ({
        ...prev,
        [row.newOrderId]: {
          ...diff,
          oldLines: toOrderLines((oldOrder as any)?.orderProducts),
          newLines: toOrderLines((newOrder as any)?.orderProducts),
          oldDeliveryCharges:
            (oldOrder as any)?.deliveryCharges || row.oldDeliveryCharges || 0,
          newDeliveryCharges:
            (newOrder as any)?.deliveryCharges || row.newDeliveryCharges || 0,
        },
      }));
    } catch {
      showAlert('Could not load order details for comparison.');
      setDiffByNewId((prev) => ({
        ...prev,
        [row.newOrderId]: {
          removed: [],
          added: [],
          oldLines: [],
          newLines: [],
          oldDeliveryCharges: 0,
          newDeliveryCharges: 0,
        },
      }));
    } finally {
      setLoadingId(null);
    }
  };

  const formatWhen = (iso: string) => {
    const m = moment.utc(iso);
    return m.isValid() ? m.local().format('MMM D, YYYY h:mm A') : iso;
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2
            id="modified-sales-detail-title"
            className="text-lg font-semibold text-gray-900"
          >
            {STRINGS.modifiedSalesDetailTitle}
          </h2>
          <button
            type="button"
            className="rounded-md p-2 hover:bg-gray-100"
            onClick={onClose}
            aria-label="Close"
          >
            <img src={btnClose} alt="" className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-auto px-4 py-3">
          {isFetching ? (
            <p className="text-center text-gray-500">Loading…</p>
          ) : (pairs as Pair[]).length === 0 ? (
            <p className="text-center text-gray-500">
              No modified orders in this shift.
            </p>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold uppercase text-gray-600">
                  <th className="py-2 pr-2">Original Order (Old)</th>
                  <th className="py-2 pr-2">Replacement Order (New)</th>
                  <th className="py-2 pr-2">Old Total</th>
                  <th className="py-2 pr-2">New Total</th>
                  <th className="py-2 pr-2">Difference</th>
                  <th className="w-12 py-2 text-center" aria-label="Preview" />
                </tr>
              </thead>
              <tbody>
                {(pairs as Pair[]).map((row) => {
                  const diffAmount = row.newTotal - row.oldTotal;
                  return (
                    <Fragment key={row.newOrderId}>
                      <tr className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 pr-2 align-top">
                          <div className="font-semibold text-gray-900">
                            #{row.oldCode}
                          </div>
                          <div className="text-xs text-gray-500">
                            {formatWhen(row.oldDate)}
                          </div>
                        </td>
                        <td className="py-3 pr-2 align-top">
                          <div className="font-semibold text-gray-900">
                            #{row.newCode}
                          </div>
                          <div className="text-xs text-gray-500">
                            {formatWhen(row.newDate)}
                          </div>
                        </td>
                        <td className="py-3 pr-2 align-top tabular-nums">
                          <div>{DecoratedPrice(row.oldTotal)}</div>
                          {row.oldDeliveryCharges ? (
                            <div className="text-xs text-gray-500">
                              (incl. delivery:{' '}
                              {DecoratedPrice(row.oldDeliveryCharges)})
                            </div>
                          ) : null}
                        </td>
                        <td className="py-3 pr-2 align-top tabular-nums">
                          <div>{DecoratedPrice(row.newTotal)}</div>
                          {row.newDeliveryCharges ? (
                            <div className="text-xs text-gray-500">
                              (incl. delivery:{' '}
                              {DecoratedPrice(row.newDeliveryCharges)})
                            </div>
                          ) : null}
                        </td>
                        <td className="py-3 pr-2 align-top tabular-nums">
                          <span
                            className={
                              diffAmount >= 0
                                ? 'text-green-600'
                                : 'text-red-600'
                            }
                          >
                            {diffAmount >= 0 ? '+' : ''}
                            {DecoratedPrice(diffAmount)}
                          </span>
                        </td>
                        <td className="py-3 text-center align-top">
                          <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
                            onClick={() => togglePreview(row)}
                            title={STRINGS.compareLineItems}
                            aria-expanded={expandedId === row.newOrderId}
                          >
                            {loadingId === row.newOrderId ? (
                              <span className="text-xs text-gray-500">…</span>
                            ) : (
                              <img src={viewIcon} alt="" className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {expandedId === row.newOrderId && (
                        <tr className="bg-gray-50/80">
                          <td colSpan={6} className="px-2 py-4">
                            {loadingId === row.newOrderId ? (
                              <p className="text-center text-sm text-gray-500">
                                Loading line items…
                              </p>
                            ) : diffByNewId[row.newOrderId] ? (
                              <div className="space-y-4">
                                <div className="grid gap-4 md:grid-cols-2">
                                  {/* Original Order Products */}
                                  <div>
                                    <div className="mb-2 text-xs font-semibold uppercase text-gray-700">
                                      Old Order Products
                                    </div>
                                    <ul className="max-h-56 space-y-1 overflow-auto rounded-lg border border-gray-200 bg-white p-3">
                                      {diffByNewId[row.newOrderId].oldLines
                                        .length === 0 ? (
                                        <li className="text-sm text-gray-500">
                                          —
                                        </li>
                                      ) : (
                                        diffByNewId[
                                          row.newOrderId
                                        ].oldLines.map((line, i) => (
                                          <li
                                            key={`old-${i}`}
                                            className="rounded px-2 py-1.5 text-sm text-gray-900"
                                          >
                                            <div className="flex justify-between">
                                              <span>
                                                {line.label} ×{line.qty}
                                              </span>
                                              <span className="tabular-nums text-gray-700">
                                                {DecoratedPrice(
                                                  line.price || 0,
                                                )}
                                              </span>
                                            </div>
                                          </li>
                                        ))
                                      )}
                                    </ul>
                                    <div className="mt-2 text-right text-sm font-semibold">
                                      Subtotal: {DecoratedPrice(row.oldTotal)}
                                    </div>
                                    {diffByNewId[row.newOrderId]
                                      .oldDeliveryCharges ? (
                                      <div className="mt-1 text-right text-sm">
                                        <span className="text-gray-600">
                                          Delivery:{' '}
                                        </span>
                                        <span className="font-semibold">
                                          {DecoratedPrice(
                                            diffByNewId[row.newOrderId]
                                              .oldDeliveryCharges || 0,
                                          )}
                                        </span>
                                      </div>
                                    ) : null}
                                  </div>

                                  {/* Replacement Order Products */}
                                  <div>
                                    <div className="mb-2 text-xs font-semibold uppercase text-gray-700">
                                      New Order Products
                                    </div>
                                    <ul className="max-h-56 space-y-1 overflow-auto rounded-lg border border-gray-200 bg-white p-3">
                                      {diffByNewId[row.newOrderId].newLines
                                        .length === 0 ? (
                                        <li className="text-sm text-gray-500">
                                          —
                                        </li>
                                      ) : (
                                        diffByNewId[
                                          row.newOrderId
                                        ].newLines.map((line, i) => (
                                          <li
                                            key={`new-${i}`}
                                            className="rounded px-2 py-1.5 text-sm text-gray-900"
                                          >
                                            <div className="flex justify-between">
                                              <span>
                                                {line.label} ×{line.qty}
                                              </span>
                                              <span className="tabular-nums text-gray-700">
                                                {DecoratedPrice(
                                                  line.price || 0,
                                                )}
                                              </span>
                                            </div>
                                          </li>
                                        ))
                                      )}
                                    </ul>
                                    <div className="mt-2 text-right text-sm font-semibold">
                                      Subtotal: {DecoratedPrice(row.newTotal)}
                                    </div>
                                    {diffByNewId[row.newOrderId]
                                      .newDeliveryCharges ? (
                                      <div className="mt-1 text-right text-sm">
                                        <span className="text-gray-600">
                                          Delivery:{' '}
                                        </span>
                                        <span className="font-semibold">
                                          {DecoratedPrice(
                                            diffByNewId[row.newOrderId]
                                              .newDeliveryCharges || 0,
                                          )}
                                        </span>
                                      </div>
                                    ) : null}
                                  </div>
                                </div>

                                {/* Removed and Added Items */}
                                <div className="grid gap-4 md:grid-cols-2">
                                  <div>
                                    <div className="mb-2 text-xs font-semibold uppercase text-red-800">
                                      {STRINGS.itemsRemovedDiff}
                                    </div>
                                    <ul className="max-h-48 space-y-1 overflow-auto rounded-lg border border-red-200 bg-red-50 p-3">
                                      {diffByNewId[row.newOrderId].removed
                                        .length === 0 ? (
                                        <li className="text-sm text-red-700/80">
                                          —
                                        </li>
                                      ) : (
                                        diffByNewId[row.newOrderId].removed.map(
                                          (line, i) => (
                                            <li
                                              key={`r-${i}`}
                                              className="rounded px-2 py-1.5 text-sm text-red-900"
                                            >
                                              {line.label} ×{line.qty}
                                            </li>
                                          ),
                                        )
                                      )}
                                    </ul>
                                  </div>
                                  <div>
                                    <div className="mb-2 text-xs font-semibold uppercase text-green-800">
                                      {STRINGS.itemsAddedDiff}
                                    </div>
                                    <ul className="max-h-48 space-y-1 overflow-auto rounded-lg border border-green-200 bg-green-50 p-3">
                                      {diffByNewId[row.newOrderId].added
                                        .length === 0 ? (
                                        <li className="text-sm text-green-700/80">
                                          —
                                        </li>
                                      ) : (
                                        diffByNewId[row.newOrderId].added.map(
                                          (line, i) => (
                                            <li
                                              key={`a-${i}`}
                                              className="rounded px-2 py-1.5 text-sm text-green-900"
                                            >
                                              {line.label} ×{line.qty}
                                            </li>
                                          ),
                                        )
                                      )}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default ModifiedSalesDetailModal;
