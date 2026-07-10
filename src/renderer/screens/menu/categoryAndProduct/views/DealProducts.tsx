import SectionHeading from 'renderer/components/SectionHeading';
import { STRINGS } from 'utils/language/en';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useCallback, useContext, useEffect, useMemo } from 'react';
import { PRODUCT_WITH_DISCOUNT } from 'utils/types';
import { useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { calculateModifierPrice, DecoratedPrice } from 'utils/helper';
import { ScrollProductContext } from 'renderer/lib/context/ScrollProductContext';
import DealBtn from 'renderer/components/DealsButton';
import { useLazyFetchProductVariantsOptionsQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';

import {
  ProductState,
  addProductToDeal,
  decrementDealProductCard,
  resetModifierState,
  resetVariantState,
  seedDeal,
  seedDefaultModifiers,
  setEditingDeal,
  setModifierAndModalViewVisible,
  setProduct,
  setProductConfigStep,
  setSuppressModifierApiAutoSeed,
  setVariantAndModalViewVisible,
  setVariantValueSelection,
} from '../../menu.slice';
import DealsContainer from '../component/DealsContainer';
import { CartItemState } from 'renderer/screens/cart/types';
import { useFetchProductsByCategoryOrderSourceItemsQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  findHighestCountProduct,
  getDealOptionKeyRequirements,
  getDealUnitsForCard,
  getDealUnitsInOptionGroup,
  getVariant,
  isDealSelectionCompleteForCart,
} from '../../menu.helper';
import Button from 'renderer/components/Button';
import {
  addToCart,
  removeDealFromCart,
} from 'renderer/screens/cart/cart.slice';
import store from 'renderer/lib/store';

function dealOptionKeyStr(p: { optionKey?: number | null }) {
  return typeof p.optionKey === 'number' ? String(p.optionKey) : '0';
}

function dealOptionLabelStr(p: { optionLabel?: string | null }) {
  return String(p.optionLabel ?? '').trim();
}

function dealGroupKey(p: {
  optionKey?: number | null;
  optionLabel?: string | null;
}) {
  return `${dealOptionKeyStr(p)}::${dealOptionLabelStr(p)}`;
}

type ProductCardProps = {
  product: PRODUCT_WITH_DISCOUNT;
  uniqueIdentifier: number;
  dealAllowedVariantIds: number[];
  dealVariantPriceMap: Record<number, number>;
};

function ProdcutCard({
  product,
  uniqueIdentifier,
  dealAllowedVariantIds,
  dealVariantPriceMap,
}: ProductCardProps) {
  const dispatch = useAppDispatch();
  const currentSelected = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );
  const orderType = useAppSelector((state) => state.cart.orderType);

  const [fetchVariant, { data: thisData }] =
    useLazyFetchProductVariantsOptionsQuery();
  const deal = useAppSelector((state) => state.menu.deal);
  const navigate = useNavigate();
  const { data } = thisData || {};
  useEffect(() => {
    // fetchVariant(product?.id, 0, product?.variantId);
    fetchVariant({
      productId: product?.id,
      variantId: product?.variantId,
      orderType: orderType === 0 ? 2 : orderType,
    } as any);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasModifiers =
    data?.length && data[0]
      ? (data[0] as { hasModifiers?: boolean }).hasModifiers
      : product?.hasModifiers;

  const showStepper = !hasModifiers;

  const cardMatchKey = useMemo(
    () => ({
      id: product.id,
      optionKey: product.optionKey,
      variantName: product.variantName || '',
      variantId:
        product.variantId != null && product.variantId > 0
          ? product.variantId
          : null,
    }),
    [product.id, product.optionKey, product.variantName, product.variantId],
  );

  const unitsForCard = useMemo(
    () => getDealUnitsForCard(deal.products ?? [], cardMatchKey),
    [deal.products, cardMatchKey],
  );

  const optKeyNum = Number(product.optionKey ?? 0);
  const maxSlots =
    typeof product.requiredQuantity === 'number' && product.requiredQuantity > 0
      ? product.requiredQuantity
      : 1;

  const unitsInGroup = useMemo(
    () => getDealUnitsInOptionGroup(deal.products ?? [], optKeyNum),
    [deal.products, optKeyNum],
  );

  const canIncrement = unitsInGroup < maxSlots;

  const getProduct = useCallback((): ProductState => {
    return {
      id: product.id,
      name: product.name,
      salePrice: product?.salePrice,
      taxId: product?.taxId,
      hasModifiers: product.hasModifiers,
      hasVariants: product.hasVariants,
      productDiscount: null,
      quantity: product.quantity,
      dealSalePrice: product.dealPrice,
      dealCount: 1,
      isDealProduct: true,
      dealName: deal.name,
      dealId: deal.id,
      index: uniqueIdentifier,
      variantName: product.variantName || '',
      categoryName: product.categoryName,
      itemGroupName: product.itemGroupName,
      categoryId: product.categoryId,
      itemGroupId: product.itemGroupId,
      optionKey: product.optionKey,
      optionLabel: product.optionLabel,
      requiredQuantity: product.requiredQuantity,
      dealAllowedVariantIds:
        dealAllowedVariantIds.length > 0 ? dealAllowedVariantIds : undefined,
      dealVariantPriceMap:
        Object.keys(dealVariantPriceMap).length > 0
          ? dealVariantPriceMap
          : undefined,
    };
  }, [deal.id, deal.name, dealAllowedVariantIds, product, uniqueIdentifier]);

  const onIncrementDeal = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!canIncrement) return;
      const base = { ...getProduct() };
      if (product.hasVariants && !hasModifiers && data) {
        const variant: any = getVariant(data, product, dealAllowedVariantIds);
        if (variant && 'id' in variant) {
          dispatch(
            addProductToDeal({
              ...base,
              variant,
            } as ProductState),
          );
          return;
        }
      }
      dispatch(addProductToDeal(base));
    },
    [
      canIncrement,
      data,
      dealAllowedVariantIds,
      dispatch,
      getProduct,
      hasModifiers,
      product,
    ],
  );

  const onDecrementDeal = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (unitsForCard <= 0) return;
      dispatch(
        decrementDealProductCard({
          optionKey: optKeyNum,
          productId: product.id,
          variantName: product.variantName || '',
          variantId:
            product.variantId != null && product.variantId > 0
              ? product.variantId
              : null,
        }),
      );
    },
    [
      dispatch,
      optKeyNum,
      product.id,
      product.variantId,
      product.variantName,
      unitsForCard,
    ],
  );

  const onSelectProduct = () => {
    if (!product.hasVariants && !product.hasModifiers) {
      dispatch(addProductToDeal(getProduct()));
      return;
    }
    dispatch(resetModifierState());
    dispatch(resetVariantState());
    dispatch(setProduct(getProduct()));
    dispatch(setProductConfigStep('variant'));

    const variant: any = getVariant(data, product, dealAllowedVariantIds);
    if (variant && 'id' in variant) {
      dispatch(setVariantValueSelection(variant));
    }

    // If this deal slot already has modifiers for the same variant, pre-fill
    // them so the modifier screen opens with the previous selection.
    // Guard: only seed when the variant matches — changing variant should
    // always show fresh API defaults, not stale ones from the old variant.
    const existingDealEntry = deal.products?.find(
      (p: any) =>
        Number(p.id) === Number(product.id) &&
        Number(p.optionKey ?? 0) === Number(product.optionKey ?? 0),
    );
    const preSelectedVariantId =
      variant && 'id' in variant ? Number((variant as any).id) : 0;
    const existingVariantId = Number(
      (existingDealEntry as any)?.variant?.id ??
        (existingDealEntry as any)?.variantId ??
        0,
    );
    const variantMatches =
      preSelectedVariantId > 0 &&
      existingVariantId > 0 &&
      preSelectedVariantId === existingVariantId;

    if (variantMatches && existingDealEntry?.modifiers) {
      // ModifiersModal stores modifiers as an array; convert to the keyed
      // object format that Redux / seedDefaultModifiers expects.
      const rawMods = (existingDealEntry as any).modifiers;
      const modifiersObj: Record<string, any> = Array.isArray(rawMods)
        ? rawMods.reduce((acc: Record<string, any>, mod: any) => {
            const key = String(mod?.modifierId ?? mod?.id ?? '');
            if (key) acc[key] = mod;
            return acc;
          }, {})
        : rawMods;

      if (Object.keys(modifiersObj).length > 0) {
        dispatch(setSuppressModifierApiAutoSeed(true));
        dispatch(seedDefaultModifiers(modifiersObj));
      }
    }

    if (product.hasVariants) {
      dispatch(setVariantAndModalViewVisible());
    } else if (product.hasModifiers) {
      dispatch(setModifierAndModalViewVisible());
    }
    navigate(APP_ROUTES.variantAndModiferFullProtected);
  };

  let additionalProps = {};

  const getDiscountedString = () => {
    if (product?.salePrice === 0 || product?.productDiscount === null)
      return '';
    return product?.productDiscount?.discountNature === 1
      ? ` (${product?.productDiscount?.natureValue}% Off)`
      : ` (${DecoratedPrice(
          product?.productDiscount?.natureValue as string,
        )} Off)`;
  };

  if (!product.hasVariants && product?.discountApplicable) {
    additionalProps = {
      ...additionalProps,
      discountStr: getDiscountedString(),
    };
  }

  if (!product.hasVariants) {
    additionalProps = {
      ...additionalProps,
      price: product?.discountApplicable
        ? product?.productDiscount?.discountedPrice
        : product?.salePrice,
    };
  }

  return (
    <>
      <DealBtn
        name={product?.name}
        /** Tick / stepper count: same option group + product + variant as `cardMatchKey` (not global by product id). */
        isSelected={unitsForCard > 0}
        quantity={unitsForCard}
        showStepper={showStepper}
        canIncrement={canIncrement}
        onIncrement={showStepper ? onIncrementDeal : undefined}
        onDecrement={showStepper ? onDecrementDeal : undefined}
        selected={
          currentSelected?.id === product?.id &&
          Number(currentSelected?.optionKey ?? 0) === optKeyNum
        }
        onClick={onSelectProduct}
        hasModifiers={!!hasModifiers}
        categoryName={product.categoryName || ''}
        variantName={product.variantName || ''}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...additionalProps}
      />
    </>
  );
}

function DealProducts() {
  const productRef = useContext(ScrollProductContext);
  const dispatch = useAppDispatch();
  const category = useAppSelector(
    (state) => state.menu.currentSelection.category,
  );
  const deal = useAppSelector((state) => state.menu.deal);
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const editingDeal = useAppSelector((state) => state.menu.editingDeal);
  const isEditing = editingDeal !== null && editingDeal.dealId === deal.id;

  const { data: productsRaw = [], isLoading } =
    useFetchProductsByCategoryOrderSourceItemsQuery(
      itemGroup?.id === 0 && category?.id !== 0
        ? { categoryId: category?.id, type: 'deals' }
        : skipToken,
      { refetchOnMountOrArgChange: true },
    );

  /** One card per (optionKey, product id); API may list one row per variant. Same product in two option groups stays two cards. */
  const products = useMemo(() => {
    if (!productsRaw) return [];
    const seen = new Set<string>();

    // Create a copy first, then sort
    return [...productsRaw]
      .sort((a, b) => a.salePrice - b.salePrice)
      .filter((p) => {
        const k = `${dealGroupKey(p)}:${p.id}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  }, [productsRaw]);

  /** Variant ids allowed for this product within this deal option group (not merged across option keys). */
  const dealVariantIdsByOptionKeyAndProductId = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const p of productsRaw) {
      const vid = p.variantId;
      if (vid == null || Number(vid) <= 0) continue;
      const n = Number(vid);
      const key = `${dealGroupKey(p)}:${p.id}`;
      const list = map.get(key) ?? [];
      if (!list.includes(n)) list.push(n);
      map.set(key, list);
    }
    return map;
  }, [productsRaw]);

  /** Per-variant sale price for each deal product (variantId → salePrice). */
  const dealVariantPricesByOptionKeyAndProductId = useMemo(() => {
    const map = new Map<string, Record<number, number>>();
    for (const p of productsRaw) {
      const vid = p.variantId;
      if (vid == null || Number(vid) <= 0) continue;
      const key = `${dealGroupKey(p)}:${p.id}`;
      const prices = map.get(key) ?? {};
      prices[Number(vid)] = Number(p.salePrice ?? 0);
      map.set(key, prices);
    }
    return map;
  }, [productsRaw]);

  const optionKeyRequirements = useMemo(
    () => getDealOptionKeyRequirements(productsRaw),
    [productsRaw],
  );
  useEffect(() => {
    // THIS CODE IS USED TO SEE IF THERE IS JUST ONE PRODUCT IN THE DEAL, AND IF SO, PRE-SEED THE REQUIRED PROD COUNT FOR QUICK ADD TO CART. CAN BE REMOVED ONCE WE HAVE BETTER UI TO GUIDE USERS TO CONFIGURE DEALS PROPERLY.
    if (productsRaw.length !== 0) {
      const totalRequired = Array.from(
        new Map(
          [...productsRaw].reverse().map((item) => [item.category, item]),
        ).values(),
      )
        .reverse()
        .reduce((acc, item) => {
          const newItem = { ...item, discount: item.price * 0.2 };
          acc += newItem.requiredQuantity;
          return acc;
        }, 0);

      dispatch(seedDeal({ ...deal, requiredProd: totalRequired }));
    }
  }, [productsRaw]);
  const canAddDealToCart = useMemo(() => {
    if (!deal?.id || deal.id !== category?.id) return false;
    if (!deal.products?.length) return false;
    return isDealSelectionCompleteForCart(deal.products, optionKeyRequirements);
  }, [deal, deal.products, deal.id, category?.id, optionKeyRequirements]);

  const onAddDealToCart = () => {
    if (!canAddDealToCart) return;
    if (isEditing && editingDeal) {
      dispatch(
        removeDealFromCart({
          id: editingDeal.dealInternalId,
          count: editingDeal.dealCount,
          exclusiveTax: priceExclusiveTax,
          storeTaxes,
        }),
      );
      dispatch(setEditingDeal(null));
    }
    const state = store.getState();
    const d = state.menu.deal;
    const items = state.cart.cartItems;
    const dealsProducts = [...d.products];
    const sortedDeal = dealsProducts.sort((a, b) => a.id - b.id);
    const concatenatedIds = `deal_${d.id}_${sortedDeal
      .map((sortedProduct: CartItemState) => sortedProduct.internalId)
      .join('_')}`;
    const prevDealItem = findHighestCountProduct(items, concatenatedIds);
    const dealPrice =
      d.products?.reduce((acc: number, product: CartItemState) => {
        const unitPrice =
          product.salePrice + calculateModifierPrice(product.modifiers || {}) ||
          0;
        const lineQty = Number(product.quantity) || 1;
        return acc + unitPrice * lineQty;
      }, 0) ?? 0;

    d.products?.forEach((productItem: CartItemState) => {
      const qty = productItem.quantity ?? 1;
      Array.from({ length: qty }).forEach(() => {
        dispatch(
          addToCart({
            cartItem: {
              ...productItem,
              /** One cart row per unit; mergedArr uses quantity per row. */
              quantity: 1,
              modifiers: productItem.modifiers ?? {},
              dealCount: (prevDealItem?.dealCount ?? 0) + 1,
              dealSalePrice: dealPrice,
              dealInternalId: `${concatenatedIds}`,
            },
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      });
    });
    dispatch(seedDeal({ id: 0, name: '', requiredProd: 0, products: [] }));
  };

  if (category?.id === 0 || isLoading) {
    return <div />;
  }

  // Group products by (optionKey + optionLabel) so same key with different labels renders separately.
  const groupedByOptionKey: Record<string, PRODUCT_WITH_DISCOUNT[]> =
    products.reduce(
      (acc: Record<string, PRODUCT_WITH_DISCOUNT[]>, prod: any) => {
        const groupKey = dealGroupKey(prod);
        if (!acc[groupKey]) acc[groupKey] = [];
        acc[groupKey].push(prod);
        return acc;
      },
      {},
    );

  const optionKeys = Object.keys(groupedByOptionKey).sort((a, b) => {
    const [keyA, labelA = ''] = a.split('::');
    const [keyB, labelB = ''] = b.split('::');
    const n = Number(keyA) - Number(keyB);
    if (n !== 0) return n;
    return labelA.localeCompare(labelB);
  });

  return (
    <div ref={productRef} className="px-4 pb-2">
      <SectionHeading text={STRINGS.products} />
      <div className="flex flex-col gap-4">
        {optionKeys.map((key) => {
          const group = groupedByOptionKey[key];
          const sample = group[0];
          const groupLabel = dealOptionLabelStr(sample);
          const label =
            groupLabel ||
            (sample?.requiredQuantity
              ? `Choose ${sample.requiredQuantity}`
              : `Option ${dealOptionKeyStr(sample)}`);

          return (
            <div key={key} className="flex flex-col gap-2">
              <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide px-1">
                {label}
              </div>
              <DealsContainer>
                {group.map((prod: PRODUCT_WITH_DISCOUNT, index: number) => (
                  <ProdcutCard
                    key={`${key}-${prod?.id}-${index}`}
                    product={prod}
                    uniqueIdentifier={index}
                    dealAllowedVariantIds={
                      dealVariantIdsByOptionKeyAndProductId.get(
                        `${dealGroupKey(prod)}:${prod.id}`,
                      ) ?? []
                    }
                    dealVariantPriceMap={
                      dealVariantPricesByOptionKeyAndProductId.get(
                        `${dealGroupKey(prod)}:${prod.id}`,
                      ) ?? {}
                    }
                  />
                ))}
              </DealsContainer>
            </div>
          );
        })}
      </div>
      <div className="sticky bottom-0 z-[5] mt-4 flex justify-end px-2 py-2">
        <Button
          label={isEditing ? 'Update Deal' : STRINGS.addDealToCart}
          onClick={onAddDealToCart}
          disabled={!canAddDealToCart}
          customClass="!w-auto !min-w-0 !max-w-none !min-h-0 !shrink-0 !px-4 !py-2 !text-sm !font-semibold !normal-case !inline-flex !items-center !justify-center !rounded-md"
        />
      </div>
    </div>
  );
}

export default DealProducts;
