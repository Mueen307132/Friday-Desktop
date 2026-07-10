import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { VARIANT_VALUE, VARIANT_WITH_VALUES } from 'utils/types';
import VariantCard from './VariantCard';
import {
  setVariantData,
  setVariantOptions,
  setSuppressModifierApiAutoSeed,
  setVariantValueSelection,
  VariantState,
} from '../../menu.slice';
import { useFetchProductVariantsOptionsQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { segregateDataByVariantName } from 'renderer/hooks/useFetchVariants';
import { getVariantSectionTheme } from 'renderer/utils/variantSectionTheme';

const PRIORITY_VARIANT_ORDER = ['small', 'medium', 'large', 'xlarge', 'party'];

function normalizeVariantName(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/-/g, '')
    .replace(/^xl/, 'xlarge')
    .replace(/^xlarge/, 'xlarge')
    .replace(/^paty/, 'party');
}

function getPriorityIndex(name: string): number {
  const n = normalizeVariantName(name);
  return PRIORITY_VARIANT_ORDER.findIndex((token) => n.startsWith(token));
}

function sortVariantValues(values: VARIANT_VALUE[]): VARIANT_VALUE[] {
  return [...values].sort((a, b) => {
    const aIdx = getPriorityIndex(a?.name || '');
    const bIdx = getPriorityIndex(b?.name || '');

    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;

    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });
}

function splitVariantValuesByPriority(values: VARIANT_VALUE[]): {
  preferred: VARIANT_VALUE[];
  others: VARIANT_VALUE[];
} {
  const sorted = sortVariantValues(values);
  const preferred: VARIANT_VALUE[] = [];
  const others: VARIANT_VALUE[] = [];

  sorted.forEach((item) => {
    if (getPriorityIndex(item?.name || '') !== -1) {
      preferred.push(item);
    } else {
      others.push(item);
    }
  });

  return { preferred, others };
}

function VariantSection({
  variant,
  totalSelectionRequired,
  data,
  variantOptions,
}: {
  variant: {
    title: string;
    data: VARIANT_VALUE[][];
  };
  totalSelectionRequired: number;
  data: VARIANT_WITH_VALUES[];
  variantOptions: any;
}) {
  const sectionTheme = getVariantSectionTheme(variant.title);
  const { preferred, others } = splitVariantValuesByPriority(
    variant.data?.[0] || [],
  );

  return (
    <div className="p-0.5">
      <div
        className="mb-1.5 text-xs font-bold uppercase tracking-wide min-[1800px]:text-sm"
        style={{ color: sectionTheme.text }}
      >
        {variant.title}
      </div>
      <div className="container mx-auto">
        {preferred.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 min-[1800px]:gap-4">
            {preferred.map((variantItem: VARIANT_VALUE) => (
              <VariantCard
                key={variantItem.id}
                variant={variantItem}
                totalSelectionRequired={totalSelectionRequired}
                variantsList={data}
                variantOptions={variantOptions}
                title={variant.title}
              />
            ))}
          </div>
        ) : null}
        {others.length > 0 ? (
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 min-[1800px]:gap-4">
            {others.map((variantItem: VARIANT_VALUE) => (
              <VariantCard
                key={variantItem.id}
                variant={variantItem}
                totalSelectionRequired={totalSelectionRequired}
                variantsList={data}
                variantOptions={variantOptions}
                title={variant.title}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function VariantSelectionView() {
  const dispatch = useAppDispatch();
  const orderSoruceId = useAppSelector((state) => state.cart.orderSoruceId);
  const { variantOptions } = useAppSelector((state) => state.menu);
  const currentVariant = useAppSelector(
    (state) => state.menu.currentSelection.variant,
  );
  const product = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const isDealFlow = Number(itemGroup?.id) === 0;
  const orderType = useAppSelector((state) => state.cart.orderType);
  const orderSourceType = useAppSelector((state) => state.cart.orderSourceType);
  const productId = useAppSelector(
    (state) => state.menu.currentSelection.product.id,
  );

  const { data: thisData, isFetching: isFetchingVariants } =
    useFetchProductVariantsOptionsQuery({
      productId,
      orderSourceId: 0,
    });

  const { data, variants } = thisData || {};

  /** Deals: only ProductVariant rows linked on DealProduct for this product. */
  const { filteredData, filteredVariants } = useMemo(() => {
    const raw = data;
    const vars = variants;
    if (!Array.isArray(raw) || raw.length === 0) {
      return {
        filteredData: raw ?? null,
        filteredVariants: Array.isArray(vars) ? vars : [],
      };
    }
    const isDeal = Number(itemGroup?.id) === 0;
    const allowed = product?.dealAllowedVariantIds;
    if (!isDeal || !allowed?.length) {
      return {
        filteredData: raw,
        filteredVariants: Array.isArray(vars) ? vars : [],
      };
    }
    const allow = new Set(allowed.map(Number));
    const fd = raw.filter((row: any) => allow.has(Number(row.id)));
    const finalData = fd.length > 0 ? fd : raw;
    return {
      filteredData: finalData,
      filteredVariants: segregateDataByVariantName(finalData),
    };
  }, [data, variants, itemGroup?.id, product?.dealAllowedVariantIds]);

  // Drop stale variant API shape when switching product so auto-select + cards use the right list.
  useEffect(() => {
    if (!productId) return;
    dispatch(setVariantOptions([]));
    dispatch(setVariantData(null));
  }, [productId, dispatch]);

  useEffect(() => {
    if (isFetchingVariants) return;
    dispatch(setVariantOptions(filteredVariants ?? []));
    dispatch(setVariantData(filteredData ?? null));
  }, [filteredVariants, filteredData, dispatch, isFetchingVariants]);

  useEffect(() => {
    if (!Array.isArray(filteredData) || filteredData.length === 0) return;
    if (!Array.isArray(filteredVariants) || filteredVariants.length === 0)
      return;
    if (Object.keys(currentVariant.selection || {}).length > 0) return;

    const startsWithLarge = (value?: string) =>
      String(value || '')
        .trim()
        .toLowerCase()
        .startsWith('large');
    const selectedRow: any = isDealFlow
      ? filteredData[0]
      : filteredData.find(
          (row: any) =>
            startsWithLarge(row?.name) ||
            row?.variantValues?.some(
              (v: any) =>
                startsWithLarge(v?.name) ||
                startsWithLarge(v?.originalValueName) ||
                startsWithLarge(v?.variantName) ||
                startsWithLarge(v?.title),
            ),
        ) || filteredData[0];
    if (!selectedRow?.variantValues?.length) return;

    const selection: Record<
      number,
      {
        id: number;
        name: string;
        originalValueId: number;
        variantValueId: number;
        originalValueName?: string;
      }
    > = {};

    selectedRow.variantValues.forEach((variantValue: any) => {
      selection[variantValue.variantValueId] = {
        id: variantValue.id,
        name: variantValue.name,
        originalValueId: variantValue.originalValueId,
        variantValueId: variantValue.variantValueId,
        originalValueName:
          variantValue.originalValueName ??
          variantValue.variantName ??
          variantValue.title,
      };
    });

    const dealVariantPrice = isDealFlow
      ? product.dealVariantPriceMap?.[Number(selectedRow.id)]
      : undefined;
    const updatedVariant: VariantState = {
      ...currentVariant,
      selection,
      salePrice: product.customQty
        ? 0
        : isDealFlow
          ? typeof dealVariantPrice === 'number'
            ? dealVariantPrice
            : Number(product?.salePrice ?? 0)
          : selectedRow.discount?.[0]?.discountedPrice || selectedRow.salePrice,
      id: selectedRow.id,
      productDiscount: isDealFlow
        ? product?.productDiscount ?? null
        : selectedRow.discount?.[0] || null,
      hasModifiers: selectedRow.hasModifiers,
      name: selectedRow.name || '',
    };

    dispatch(setSuppressModifierApiAutoSeed(false));
    dispatch(setVariantValueSelection(updatedVariant));
  }, [
    filteredData,
    filteredVariants,
    currentVariant,
    dispatch,
    product.customQty,
    product.id,
    product.salePrice,
    product.productDiscount,
    isDealFlow,
  ]);

  const isCalzone = String(product?.name ?? '')
    .toLowerCase()
    .includes('calzone');

  const visibleVariantOptions = isCalzone
    ? (variantOptions ?? []).filter((section: any) => {
        const values: any[] = section?.data?.[0] ?? [];
        return (
          !values.every((v: any) => getPriorityIndex(v?.name || '') !== -1) &&
          values.length > 0
        );
      })
    : variantOptions;

  return (
    <div className="space-y-1 min-h-[64px]">
      {visibleVariantOptions?.length ? (
        visibleVariantOptions.map((variant: any) => {
          return (
            <VariantSection
              key={variant.title}
              variant={variant}
              variantOptions={[...variantOptions]}
              totalSelectionRequired={filteredData?.length ?? variants?.length}
              data={filteredData ?? data}
            />
          );
        })
      ) : (
        <div className="p-1">
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-gray-500">
            Loading variants...
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 min-[1800px]:gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="min-h-[88px] min-[1800px]:min-h-[118px] rounded-lg bg-gray-200"
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default VariantSelectionView;
