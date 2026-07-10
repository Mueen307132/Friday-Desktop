import ItemBtn from 'renderer/components/ItemBtn';

import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useStore } from 'react-redux';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ORDER_TYPE, PRODUCT_WITH_DISCOUNT } from 'utils/types';

import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import { Link } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { DecoratedPrice } from 'utils/helper';
import { ScrollProductContext } from 'renderer/lib/context/ScrollProductContext';
import CardsCotnainer from '../component/CardsContainer';
import {
  ProductState,
  seedDefaultModifiers,
  setModifierAndModalViewVisible,
  setProduct,
  setVariantAndModalViewVisible,
} from '../../menu.slice';
import {
  clearCartItemSelection,
  setEditedProductId,
} from 'renderer/screens/cart/cart.slice';
import { clearMultiEditValues } from '../../menu.slice';
import { addToCart } from 'renderer/screens/cart/cart.slice';
import {
  useLazyFetchModifiersForSeedingQuery,
  useLazyFetchProductForSliceQuery,
  useLazyFetchProductsByCategoryOrderSourceItemsQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import OpenProductModal from 'renderer/screens/cart/component/OpenProductModal';
import useSetProfForSlice from 'renderer/hooks/useSetProfForSlice';
import { STRINGS } from 'utils/language/en';
import { getCategoryColorTheme } from 'renderer/utils/categoryColorTheme';
import { norm } from '../sliceCategoryHelpers';
import { getUniqueId } from 'renderer/utils/helper';

/**
 * Match `CardsContainer` column breakpoints (`grid-cols-1` / `md:4` / `xl:5` / `2xl:6`).
 * Tailwind uses viewport width, not the product panel width — pagination must use the same.
 */
function getGridColsFromViewport(): number {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  if (vw < 768) return 4;
  if (vw < 1024) return 6;
  return 8;
}

/** Salad group display order: Caesar → Garden → Greco. */
const SALAD_GROUP_ORDER = ['caesar', 'garden', 'greco'] as const;

function getSaladGroupIndex(name: string): number {
  const n = norm(name);
  const idx = SALAD_GROUP_ORDER.findIndex((k) => n.includes(k));
  return idx === -1 ? SALAD_GROUP_ORDER.length : idx;
}

/** Within a salad group: medium first (0), large second (1). */
function getSaladSizeIndex(name: string): number {
  const n = norm(name);
  if (n.includes('large') || n.includes(' lg') || n.endsWith('lg')) return 1;
  if (n.includes('medium') || n.includes(' med') || n.endsWith('med')) return 0;
  return 0;
}

/** Always paginate in full rows: 4 rows × current column count. */
const ROWS_PER_PAGE = 5;

function computeProductPage(
  products: PRODUCT_WITH_DISCOUNT[],
  startOffset: number,
): {
  pageSlice: PRODUCT_WITH_DISCOUNT[];
  showPrev: boolean;
  showNext: boolean;
} {
  const total = products.length;
  if (total === 0) {
    return { pageSlice: [], showPrev: false, showNext: false };
  }

  const cols = getGridColsFromViewport();
  const gridCapacity = Math.max(1, cols * ROWS_PER_PAGE);

  const remaining = total - startOffset;
  const navPrev = startOffset > 0 ? 1 : 0;
  const spaceAfterPrev = gridCapacity - navPrev;

  if (remaining <= 0) {
    return { pageSlice: [], showPrev: navPrev > 0, showNext: false };
  }

  if (remaining <= spaceAfterPrev) {
    return {
      pageSlice: products.slice(startOffset, startOffset + remaining),
      showPrev: navPrev > 0,
      showNext: false,
    };
  }

  // Reserve one slot for "Next" when there are more products.
  let productCount = spaceAfterPrev - 1;
  if (productCount < 1) {
    productCount = 1;
  }

  return {
    pageSlice: products.slice(startOffset, startOffset + productCount),
    showPrev: navPrev > 0,
    showNext: true,
  };
}

// Module-level cache so each product image is only read from disk once per session.
const localImageCache = new Map<number, string>();
const EMPTY_PRODUCTS: never[] = [];

type ProductCardProps = {
  product: PRODUCT_WITH_DISCOUNT;
  sliceProd: PRODUCT_WITH_DISCOUNT;
};

function ProdcutCard({ product, sliceProd }: ProductCardProps) {
  const dispatch = useAppDispatch();
  const [showOpenModal, setOpenModal] = useState(false);
  const [localImgUrl, setLocalImgUrl] = useState<string>(
    () => localImageCache.get(product.id) ?? '',
  );
  const [imgRetry, setImgRetry] = useState(0);

  useEffect(() => {
    if (localImageCache.has(product.id)) return;
    window.app
      .getLocalURL({ type: 'product', id: product.id })
      .then((url: string) => {
        if (url) {
          localImageCache.set(product.id, url);
          setLocalImgUrl(url);
        } })
    
  }, [product.id, imgRetry]);
  const currentSelected = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );
    const categoryName = useAppSelector((state) => state.menu.currentSelection.category?.name ?? '');
  const currentSelectedId = useAppSelector((state) => state.menu.currentSelection.product?.id ?? 0);

  const {
    currentSelection: { modifiers, category, itemGroup, variant },
  } = useAppSelector((state) => state.menu);
  const useImagesForCategory = useAppSelector(
    (state) => state.store.internalSetting.useImagesForCategory,
  );
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);

  // Read handler-only state at click time — no subscription, no re-renders
  const store = useStore() as any;
  const [fetchCompulsoryMods] = useLazyFetchModifiersForSeedingQuery();

  const { setProfForSlice } = useSetProfForSlice();
  const onSelectProduct = async () => {
    const { modifiers, category, itemGroup, variant } = store.getState().menu.currentSelection;
    const currentProd: ProductState = {
      id: product.id,
      name: product.name,
      salePrice: product?.salePrice,
      taxId: product?.taxId,
      hasModifiers: product.hasModifiers,
      hasVariants: product.hasVariants,
      productDiscount: product?.productDiscount,
      discountApplicable: product?.discountApplicable,
      categoryName: (product as any)?.categoryName,
      itemGroupName: (product as any)?.itemGroupName,
      categoryId: product?.categoryId,
      itemGroupId: product?.itemGroupId,
    };
 
    if (sliceProd && category.name.toLowerCase().includes('slice')) {
      await setProfForSlice({ prod: product, sliceProd });
    } else if (!product?.isOpenPriceProduct) {
      if (!product.hasVariants && !product.hasModifiers) {
        dispatch(setProduct(currentProd));
        const internalId = product.hasVariants
          ? `custom${getUniqueId(modifiers)}_${variant?.id}${Date.now()}`
          : `custom${getUniqueId(modifiers)}_${product?.id}${Date.now()}`;
        const productCustom = {
          internalId,
          ...currentProd,
          hasModifiers: false,
          modifiers: modifiers,
          variant,
          itemGroup,
          category,
        };

        const isUtensils = norm(category?.name ?? '').includes('utensil');
        const addTimes = isUtensils ? 5 : 1;
        for (let i = 0; i < addTimes; i++) {
          dispatch(
            addToCart({
              cartItem: productCustom,
              storeTaxes,
              exclusiveTax: priceExclusiveTax,
            }),
          );
        }
      } else {
        dispatch(setProduct(currentProd));
      }
      if (product.hasVariants) {
        dispatch(setVariantAndModalViewVisible());
      } else if (product.hasModifiers) {
        dispatch(setModifierAndModalViewVisible());
      }
    } else {
      setOpenModal(true);
    }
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
      // discountStr: getDiscountedString(),
    };
  }

  if (!product.hasVariants) {
    additionalProps = {
      ...additionalProps,
      price: product?.salePrice,
    };
  }

  const isSliceCat = category?.name?.toLowerCase().includes('slice');
  const themeSourceName = isSliceCat
    ? String((product as any)?.categoryName ?? '')
    : categoryName;
  const catTheme = getCategoryColorTheme(themeSourceName);
  const categoryBtnColors = !catTheme.isDefault
    ? { categoryBg: catTheme.bg, categoryFg: catTheme.fg }
    : {};
  const productImgURL = localImgUrl;
  const useProductImageBackground =
    useImagesForCategory && productImgURL.length > 0;

  const isSliceCatLocal = isSliceCat;

  // Products with VARIANTS → direct navigation (unchanged).
  if (product?.hasVariants && !isSliceCatLocal) {
    return (
      <Link to={APP_ROUTES.variantAndModiferFullProtected}>
        <ItemBtn
          name={product?.name}
          selected={currentSelectedId === product?.id}
          onClick={onSelectProduct}
          {...additionalProps}
          {...categoryBtnColors}
          categoryImgURL={productImgURL}
          useImageBackground={useProductImageBackground}
          isOpen={product.isOpenPriceProduct}
        />
      </Link>
    );
  }

  // Products with MODIFIERS only → add to cart with compulsory mods, then open inline editor.
  if (product?.hasModifiers && !isSliceCatLocal) {
    const currentProd: ProductState = {
      id: product.id,
      name: product.name,
      salePrice: product?.salePrice,
      taxId: product?.taxId,
      hasModifiers: product.hasModifiers,
      hasVariants: product.hasVariants,
      productDiscount: product?.productDiscount,
      discountApplicable: product?.discountApplicable,
      categoryName: (product as any)?.categoryName,
      itemGroupName: (product as any)?.itemGroupName,
      categoryId: product?.categoryId,
      itemGroupId: product?.itemGroupId,
    };

    const onClickModifierProduct = async () => {
      const { category, itemGroup } = store.getState().menu.currentSelection;
      let cartModifiers: any[] = [];
      try {
        const result = await fetchCompulsoryMods({
          productId: product.id,
          variantId: 0,
          compulsory: false,
        }).unwrap();
        const seedData = Array.isArray(result) ? result : [];
        cartModifiers = seedData
          .filter((mod: any) => mod?.modifierValues?.length > 0)
          .map((mod: any) => {
            const modifersValues: any[] = [];
            (mod.modifierValues as any[]).forEach((val: any) => {
              const valIsCompulsory = Number(val.isCompulsory) === 1;
              const compulsorySub = (val.subValues ?? []).find(
                (s: any) => Number(s.isCompulsory) === 1,
              );
              if (!valIsCompulsory && !compulsorySub) return;
              // All compulsory values are free.
              modifersValues.push({
                id: val.modifierValueId,
                name: val.name,
                parentId: 0,
                salePrice: 0,
              });
              if (compulsorySub)
                modifersValues.push({
                  id: compulsorySub.modifierValueId,
                  name: compulsorySub.name,
                  parentId: val.modifierValueId,
                  salePrice: 0,
                });
            });
            if (modifersValues.length === 0) return null;
            return {
              id: mod.id,
              modifierId: mod.id,
              name: mod.name,
              compulsory: mod.compulsory,
              allowedSelection: mod.maxSelectionAllowed,
              selectedCount: modifersValues.filter((v: any) => v.parentId === 0)
                .length,
              modifersValues,
            };
          })
          .filter(Boolean);
      } catch {
        /* proceed without compulsory mods on error */
      }

      const internalId =
        cartModifiers.length > 0
          ? `custom${getUniqueId(cartModifiers)}_${product.id}${Date.now()}`
          : `product_${product.id}${Date.now()}`;

      // Add to cart immediately with compulsory modifiers.
      dispatch(
        addToCart({
          cartItem: {
            internalId,
            ...currentProd,
            hasModifiers: product.hasModifiers,
            modifiers: cartModifiers,
            variant: {
              id: 0,
              name: '',
              salePrice: 0,
              taxId: 0,
              productDiscount: null,
              selection: {},
            },
            itemGroup,
            category,
          },
          storeTaxes,
          exclusiveTax: priceExclusiveTax,
        }),
      );

      // Clear any active multi-select before opening single-item editor.
      dispatch(clearCartItemSelection());
      dispatch(clearMultiEditValues());

      // Open inline modifier section pre-filled so user can adjust.
      const modsAsObject = cartModifiers.reduce((acc: any, m: any) => {
        acc[m.id] = m;
        return acc;
      }, {});
      dispatch(setProduct(currentProd));
      dispatch(seedDefaultModifiers(modsAsObject));
      dispatch(setEditedProductId(internalId));
    };

    const isEditing = currentSelectedId === product?.id;
    return (
      <div
        className="rounded-lg transition-all duration-200"
        style={
          isEditing
            ? {
                transform: 'scale(1.12)',
                boxShadow:
                  '0 8px 40px rgba(0,0,0,0.55), 0 3px 12px rgba(0,0,0,0.35)',
                zIndex: 10,
                position: 'relative',
              }
            : undefined
        }
      >
        <ItemBtn
          name={product?.name}
          selected={isEditing}
          onClick={onClickModifierProduct}
          {...additionalProps}
          {...categoryBtnColors}
          categoryImgURL={productImgURL}
          useImageBackground={useProductImageBackground}
          isOpen={product.isOpenPriceProduct}
        />
      </div>
    );
  }

  // Plain products (no modifiers, no variants).
  return (
    <>
      <ItemBtn
        name={product?.name}
        selected={currentSelectedId === product?.id}
        onClick={onSelectProduct}
        {...additionalProps}
        {...categoryBtnColors}
        categoryImgURL={productImgURL}
        useImageBackground={useProductImageBackground}
        isOpen={product.isOpenPriceProduct}
      />
      {showOpenModal && (
        <OpenProductModal
          onCloseModal={() => setOpenModal(false)}
          product={product}
          getUniqueId={() => getUniqueId(store.getState().menu.currentSelection.modifiers)}
        />
      )}
    </>
  );
}

function ProductView() {
  const productRef = useContext(ScrollProductContext);
  const orderSoruceId = useAppSelector((state) => state.cart.orderSoruceId);
  const orderType = useAppSelector((state) => state.cart.orderType);
  const orderSourceType = useAppSelector((state) => state.cart.orderSourceType);
  const categoryId = useAppSelector((state) => state.menu.currentSelection.category?.id ?? 0);
  const categoryName = useAppSelector((state) => state.menu.currentSelection.category?.name ?? '');
  const itemGroupId = useAppSelector((state) => state.menu.currentSelection.itemGroup?.id ?? 0);

  /** Re-run pagination when viewport crosses Tailwind breakpoints (cols change). */
  const [viewportResizeTick, setViewportResizeTick] = useState(0);
  useEffect(() => {
    const onResize = () => setViewportResizeTick((n) => n + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const setProductLayoutRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (productRef) {
        productRef.current = node;
      }
    },
    [productRef],
  );
  /** Stack of start indices; current page starts at last entry. */
  const [pageStarts, setPageStarts] = useState<number[]>([0]);

  const [callback, { data: products = EMPTY_PRODUCTS, isLoading }] =
    useLazyFetchProductsByCategoryOrderSourceItemsQuery({});
  const [
    fetchProductsForSlice,
    { data: productsForSlice, isLoading: isLoadingSlice },
  ] = useLazyFetchProductForSliceQuery();

  // Check if we should use slice products
  const isSliceCategory = categoryName.toLowerCase().includes('slice');

  useEffect(() => {
    if (isSliceCategory) return;
    if (itemGroupId > 0 && categoryId > 0) {
      if (orderType === ORDER_TYPE.Delivery && orderSourceType === ORDER_SOURCE_TYPE.OTHER) {
        callback({ categoryId, itemGroupId, orderSourceId: orderSoruceId });
      } else {
        callback({ categoryId, itemGroupId, orderType: orderType === ORDER_TYPE.Collection ? 2 : orderType });
      }
    }
  }, [categoryId, categoryName, itemGroupId, orderType, isSliceCategory, callback, orderSoruceId, orderSourceType]);

  // Fetch products for slice only if category name includes "slice"
  useEffect(() => {
    if (isSliceCategory) {
      fetchProductsForSlice({});
    }
  }, [isSliceCategory, fetchProductsForSlice]);

  // Use slice products if category name includes "slice", otherwise use regular products.
  // Slice view must respect category ordering from API (with safe product-level tie-breakers).
  const productsToDisplay = useMemo(() => {
    if (!isSliceCategory) return products;
    const rows = Array.isArray(productsForSlice) ? [...productsForSlice] : [];
    const categoryOrder = new Map<string, number>();
    rows.forEach((r: any) => {
      const key = norm(String(r?.categoryName ?? ''));
      if (!categoryOrder.has(key)) {
        categoryOrder.set(key, categoryOrder.size);
      }
    });
    rows.sort((a: any, b: any) => {
      const catPosA = Number(a?.categoryPosition ?? 0);
      const catPosB = Number(b?.categoryPosition ?? 0);
      if (catPosA !== catPosB) return catPosA - catPosB;
      const catA = norm(String(a?.categoryName ?? ''));
      const catB = norm(String(b?.categoryName ?? ''));
      const groupA = categoryOrder.get(catA) ?? 0;
      const groupB = categoryOrder.get(catB) ?? 0;
      if (groupA !== groupB) return groupA - groupB;
      const pa = Number((a as any)?.position ?? 9999);
      const pb = Number((b as any)?.position ?? 9999);
      if (pa !== pb) return pa - pb;
      return String(a?.name ?? '').localeCompare(String(b?.name ?? ''));
    });
    return rows;
  }, [isSliceCategory, productsForSlice, products]);

  // Filter: hide slice placeholder products. Optionally narrow to selected slice
  // category when the API rows actually match (id or name); otherwise keep full
  // list so we never show an empty grid when DB uses a different linkage.
  const filteredProducts = useMemo(() => {
    const stripSliceNamed = (product: PRODUCT_WITH_DISCOUNT) =>
      !product.name.toLowerCase().includes('slice');

    // Hide baked products and calzone from Meat category — surfaced via carousel/Quick Access instead.
    const isMeatCategory = norm(categoryName).includes('meat');
    const stripBakedFromMeat = (product: PRODUCT_WITH_DISCOUNT) =>
      !isMeatCategory ||
      (!norm(product.name).startsWith('baked') &&
        !norm(product.name).includes('calzone'));

    let list = productsToDisplay
      .filter(stripSliceNamed)
      .filter(stripBakedFromMeat)
      .filter(
        (product: PRODUCT_WITH_DISCOUNT) =>
          !norm(product.name).includes('calzone'),
      );

    if (!isSliceCategory) {
      list = [...list].sort((a, b) => {
        const pa = Number((a as any).position ?? 9999);
        const pb = Number((b as any).position ?? 9999);
        if (pa !== pb) return pa - pb;
        return String(a.name ?? '').localeCompare(String(b.name ?? ''));
      });
    }

    if (isSliceCategory && categoryId) {
      const narrowed = list.filter((product: PRODUCT_WITH_DISCOUNT) => {
        const sameId = Number((product as any).categoryId) === Number(categoryId);
        const sameName = norm((product as any).categoryName) === norm(categoryName);
        return sameId || sameName;
      });
      if (narrowed.length > 0) list = narrowed;
    }

    return list;
  }, [productsToDisplay, isSliceCategory, categoryId, categoryName]);



  useEffect(() => {
    setPageStarts([0]);
  }, [categoryId, itemGroupId, isSliceCategory]);

  useEffect(() => {
    setPageStarts((prev) => {
      if (filteredProducts.length === 0) return [0];
      const start = prev[prev.length - 1] ?? 0;
      if (start >= filteredProducts.length) return [0];
      return prev;
    });
  }, [filteredProducts.length]);

  const { pageSlice, showPrev, showNext } = useMemo(() => {
    const startOffset = pageStarts[pageStarts.length - 1] ?? 0;
    return computeProductPage(filteredProducts, startOffset);
  }, [filteredProducts, pageStarts, viewportResizeTick]);

  const goNextPage = useCallback(() => {
    setPageStarts((prev) => {
      const start = prev[prev.length - 1] ?? 0;
      const { pageSlice: slice } = computeProductPage(filteredProducts, start);
      return [...prev, start + slice.length];
    });
  }, [filteredProducts]);

  const goPrevPage = useCallback(() => {
    setPageStarts((prev) => (prev.length <= 1 ? prev : prev.slice(0, -1)));
  }, []);

  // Show loading state for regular products or slice products
  const isCurrentlyLoading = isSliceCategory ? isLoadingSlice : isLoading;

  const isSaladCategory = norm(categoryName).includes('salad');

  /** For salad categories: pad each group (Caesar/Garden/Greco) to a full row with null slots. */
  const displaySlice = useMemo((): (PRODUCT_WITH_DISCOUNT | null)[] => {
    if (!isSaladCategory || pageSlice.length === 0) return pageSlice;

    const cols = getGridColsFromViewport();

    const groups = SALAD_GROUP_ORDER.map((key) =>
      pageSlice.filter((p) => norm(p.name).includes(key)),
    );
    const others = pageSlice.filter(
      (p) => !SALAD_GROUP_ORDER.some((key) => norm(p.name).includes(key)),
    );
    if (others.length) groups.push(others);

    const result: (PRODUCT_WITH_DISCOUNT | null)[] = [];
    for (const group of groups) {
      if (group.length === 0) continue;
      result.push(...group);
      const remainder = group.length % cols;
      if (remainder !== 0) {
        for (let i = 0; i < cols - remainder; i++) result.push(null);
      }
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSaladCategory, pageSlice, viewportResizeTick]);

  const sliceProdForCategory = useMemo(
    () =>
      productsToDisplay.filter((prod: PRODUCT_WITH_DISCOUNT) => {
        if (!categoryId) return false;
        return (
          prod.name.toLowerCase().includes('slice') &&
          prod.name.toLowerCase() === categoryName.toLowerCase() &&
          prod.categoryId === categoryId
        );
      })[0],
    [productsToDisplay, categoryId, categoryName],
  );

  if (!categoryId || isCurrentlyLoading) {
    return <div />;
  }

  const catThemeForLabel = getCategoryColorTheme(categoryName ?? '');
  const labelColor = catThemeForLabel.isDefault
    ? '#6B7280'
    : catThemeForLabel.bg;

  return (
    <div
      ref={setProductLayoutRef}
      className="flex h-full w-full min-h-0 flex-1 flex-col basis-0 overflow-y-auto px-4 pt-2 pb-0"
    >
      {categoryName && (
        <div className="flex items-center gap-3 mb-2 shrink-0">
          <span
            className="text-[11px] font-bold tracking-[0.18em] uppercase select-none"
            style={{ color: labelColor }}
          >
            {categoryName}
          </span>
          <div className="flex-1 h-px bg-gray-300" />
        </div>
      )}
      {filteredProducts.length > 0 && (
        <CardsCotnainer>
          {showPrev ? (
            <div key="pagination-prev" className="min-w-0">
              <ItemBtn
                name={STRINGS.paginationPrevious}
                onClick={goPrevPage}
                pagination
              />
            </div>
          ) : null}
          {displaySlice.map((prod, idx) =>
            prod == null ? (
              <div key={`salad-empty-${idx}`} />
            ) : (
              <ProdcutCard
                key={prod.id}
                product={prod}
                sliceProd={sliceProdForCategory}
              />
            ),
          )}
          {showNext ? (
            <div key="pagination-next" className="min-w-0">
              <ItemBtn
                name={STRINGS.paginationNext}
                onClick={goNextPage}
                pagination
              />
            </div>
          ) : null}
        </CardsCotnainer>
      )}
      {filteredProducts.length === 0 && (
        <div className="w-full text-center py-10">
          <span className="text-lg font-semibold text-gray-dark">
            No products found
          </span>
        </div>
      )}
    </div>
  );
}

export default ProductView;
