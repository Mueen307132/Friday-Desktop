import { useEffect, useMemo, useState } from 'react';
import ItemBtn from 'renderer/components/ItemBtn';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  setCategory,
  setItemGroup,
  seedDeal,
  setProduct,
  resetVariantState,
  setVariantAndModalViewVisible,
  setModifierAndModalViewVisible,
} from '../../menu.slice';

import { useMenuCategories } from '../MenuCategoriesContext';
import { norm } from '../sliceCategoryHelpers';
import CardsCotnainer from '../component/CardsContainer';
import {
  useFetchDealsQuery,
  useLazyFetchProductForSliceQuery,
  useLazyFetchProductsByCategoryIdQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { imageUrlConverter } from 'renderer/screens/parkOrders/unpark.helper';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { useNavigate } from 'react-router-dom';
import { ORDER_TYPE } from 'utils/types';

interface ColorScheme {
  bg: string;
  fg: string;
}

const getSectionColors = (key: string): ColorScheme => {
  const colorMap: Array<{
    match: (k: string) => boolean;
    colors: ColorScheme;
  }> = [
    {
      match: (k) => k.toLocaleLowerCase().includes('pop'),
      colors: { bg: '#FFD166', fg: '#1f2937' },
    },
    {
      match: (k) => k.toLocaleLowerCase().includes('reg'),
      colors: { bg: '#06D6A0', fg: '#083344' },
    },
    {
      match: (k) => k.toLocaleLowerCase().includes('prem'),
      colors: { bg: '#118AB2', fg: '#ffffff' },
    },
    {
      match: (k) => k.toLocaleLowerCase().includes('slice'),
      colors: { bg: '#EF476F', fg: '#ffffff' },
    },
  ];
  const found = colorMap.find((item) => item.match(key));
  return found?.colors || colorMap[3].colors; // fallback to simple
};

function MenuQuickAccess() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { allCategories } = useMenuCategories();
  const [fetchSliceProducts] = useLazyFetchProductForSliceQuery();
  const [fetchProductsByCategoryId] = useLazyFetchProductsByCategoryIdQuery();
  const [sliceProducts, setSliceProducts] = useState<any[]>([]);
  const [bakedProducts, setBakedProducts] = useState<any[]>([]);
  const { data: dealsData = [] } = useFetchDealsQuery(
    {},
    { refetchOnMountOrArgChange: false },
  );
  const category = useAppSelector(
    (state) => state.menu.currentSelection.category,
  );
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const useImagesForCategory = useAppSelector(
    (state) => state.store.internalSetting.useImagesForCategory,
  );
  const orderType = useAppSelector((state) => state.cart.orderType);
  const isDelivery = orderType === ORDER_TYPE.Delivery;
  const show =
    category?.id == null &&
    itemGroup?.id == null &&
    (allCategories?.length ?? 0) > 0;

  const usable = (allCategories || []).filter((c: any) => !c?.isDealHub);

  const sliceEntries = usable.filter((c: any) =>
    norm(c?.name || '').startsWith('slice'),
  );

  const sliceCat = sliceEntries[0] ?? null;
  const sliceCategoryProducts = useMemo(() => {
    if (!sliceCat || !sliceProducts.length) return [];
    return sliceProducts
      .filter((p: any) => Number(p?.categoryId) === Number(sliceCat?.id))
      .map((p: any) => ({ ...p, _sliceCategory: sliceCat }));
  }, [sliceProducts, sliceCat]);

  const categoryImageByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of usable) {
      const key = norm(c?.name || '');
      if (!key) continue;
      if (!map.has(key) && c?.imgURL) map.set(key, c.imgURL);
    }
    return map;
  }, [usable]);

  const allDealEntries = (dealsData || []).map((d: any) => ({
    id: d.id,
    name: d.name as string,
    price: Number(d.defaultDealPrice ?? d.salePrice ?? 0),
    itemGroupId: 0,
    itemGroupName: 'Deals',
    isDeal: true,
    isDealHub: false,
    isSliceHub: false,
  }));

  const dealEntries = useMemo(() => {
    type DealEntry = (typeof allDealEntries)[number];
    return allDealEntries
      .filter((d: DealEntry) => {
        const hasDelivery = d.name?.toLowerCase().includes('delivery');
        return isDelivery ? hasDelivery : !hasDelivery;
      })
      .map((d: DealEntry) => ({
        ...d,
        displayName: d.name?.replace(/-?delivery/i, '').trim() ?? d.name,
      }));
  }, [allDealEntries, isDelivery]);

  const utensilsEntry =
    usable.find((c: any) => norm(c?.name || '') === 'utensils') ?? null;

  // ── Slice product groups (4 per section) ────────────────────────────────────
  const alpha = (arr: any[]) =>
    [...arr].sort((a, b) => {
      const aName = String(a.name ?? '');
      const bName = String(b.name ?? '');
      const lenDiff = aName.length - bName.length;
      if (lenDiff !== 0) return lenDiff;
      return aName.localeCompare(bName);
    });

  const slicePopProds = useMemo(
    () =>
      alpha(
        sliceCategoryProducts.filter((p: any) => {
          const n = norm(p.name);
          return n.includes('cheese') && n.includes('topping');
        }),
      ).slice(0, 4),
    [sliceCategoryProducts],
  );
  const sliceRegProds = useMemo(
    () =>
      alpha(
        sliceCategoryProducts.filter((p: any) => {
          const n = norm(p.name);
          return n.includes('topping') && !n.includes('cheese');
        }),
      ).slice(0, 4),
    [sliceCategoryProducts],
  );
  const slicePremiumProds = useMemo(
    () =>
      alpha(
        sliceCategoryProducts.filter((p: any) => {
          const n = norm(p.name);
          return n.includes('cheese') && !n.includes('topping');
        }),
      ).slice(0, 4),
    [sliceCategoryProducts],
  );
  const simpleSliceProds = useMemo(
    () =>
      alpha(
        sliceCategoryProducts.filter((p: any) => {
          const n = norm(p.name);
          return !n.includes('cheese') && !n.includes('topping');
        }),
      ).slice(0, 4),
    [sliceCategoryProducts],
  );
  // ────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const loadSliceProducts = async () => {
      try {
        const res: any = await fetchSliceProducts({}).unwrap();
        setSliceProducts(Array.isArray(res) ? res : []);
      } catch {
        setSliceProducts([]);
      }
    };
    loadSliceProducts();
  }, [fetchSliceProducts]);

  useEffect(() => {
    if (!allCategories?.length) return;
    const meatCategories = allCategories.filter((c: any) =>
      norm(c?.name || '').includes('meat'),
    );
    if (!meatCategories.length) return;
    const loadBakedProducts = async () => {
      const collected: any[] = [];
      const seenIds = new Set<number>();
      for (const cat of meatCategories) {
        try {
          const res: any = await fetchProductsByCategoryId({
            categoryId: cat.id,
          }).unwrap();
          const products = Array.isArray(res) ? res : [];
          for (const p of products) {
            if (
              norm(p?.name || '').startsWith('baked') &&
              !seenIds.has(Number(p.id))
            ) {
              seenIds.add(Number(p.id));
              collected.push({ ...p, _meatCategory: cat });
            }
          }
        } catch {
          // ignore fetch errors for individual categories
        }
      }
      setBakedProducts(collected);
    };
    loadBakedProducts();
  }, [allCategories, fetchProductsByCategoryId]);

  const applySliceProduct = (prod: any) => {
    const cat = prod._sliceCategory;
    dispatch(
      setItemGroup({ id: cat.itemGroupId, name: cat.itemGroupName || '' }),
    );
    dispatch(
      setCategory({
        id: cat.id,
        name: prod.name,
        itemGroupId: cat.itemGroupId,
        itemGroupName: cat.itemGroupName,
      } as any),
    );
  };

  const applyBakedProduct = (prod: any) => {
    const cat = prod._meatCategory;
    dispatch(
      setItemGroup({ id: cat.itemGroupId, name: cat.itemGroupName || '' }),
    );
    dispatch(
      setCategory({
        id: cat.id,
        name: cat.name,
        itemGroupId: cat.itemGroupId,
        itemGroupName: cat.itemGroupName,
      } as any),
    );
    dispatch(
      setProduct({
        id: prod.id,
        name: prod.name,
        salePrice: prod.salePrice,
        taxId: prod.taxId,
        hasModifiers: prod.hasModifiers,
        hasVariants: prod.hasVariants,
        productDiscount: prod.productDiscount,
      } as any),
    );
    dispatch(resetVariantState());
    if (prod.hasVariants) dispatch(setVariantAndModalViewVisible());
    else if (prod.hasModifiers) dispatch(setModifierAndModalViewVisible());
    navigate(APP_ROUTES.variantAndModiferFullProtected, {
      state: { fromQuickAccessCustomize: true },
    });
  };

  const applyCategory = (item: any) => {
    const displayName = item.displayName ?? item.name;
    if (item?.isDeal) {
      dispatch(
        seedDeal({
          id: item.id,
          name: displayName,
          requiredProd: 0,
          products: [],
        }),
      );
    }
    dispatch(
      setItemGroup({
        id: item.itemGroupId,
        name: item.itemGroupName || '',
      }),
    );
    dispatch(
      setCategory({
        id: item.id,
        name: displayName,
        itemGroupId: item.itemGroupId,
        itemGroupName: item.itemGroupName,
        isDeal: item.isDeal,
        isDealHub: item.isDealHub,
        isSliceHub: item.isSliceHub,
      } as any),
    );
  };

  if (!show) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col border-b border-[#BDC3CE] bg-[#ECEAEA]">
      <div className="flex-1 min-h-0 px-4 pt-2 pb-0 overflow-y-auto flex flex-col gap-y-2">
        {/* ── Row 1 theme: Simple Slice → Deals ── */}
        <CardsCotnainer>
          {simpleSliceProds.map((prod: any, idx: number) => {
            const price = prod.hasVariants
              ? undefined
              : Number(prod.salePrice ?? 0);
            return (
              <div
                key={`simple-slice-${prod.id}-${idx}`}
                title={prod.name}
                className="h-full min-h-[70px] min-[1800px]:min-h-[95px]"
              >
                <ItemBtn
                  name={prod.name}
                  price={price}
                  categoryBg={getSectionColors(prod.name).bg}
                  categoryFg={getSectionColors(prod.name).fg}
                  autoHeight
                  compact
                  onClick={() => applySliceProduct(prod)}
                />
              </div>
            );
          })}
          {dealEntries.map((entry: any, idx: number) => {
            const categoryImgURL =
              (entry as any)?.imgURL ||
              categoryImageByName.get(norm(entry?.name || '')) ||
              '';
            return (
              <div
                key={`deal-${entry.id}-${idx}`}
                title={entry.displayName}
                className="h-full min-h-[70px] min-[1800px]:min-h-[95px]"
              >
                <ItemBtn
                  name={entry.displayName}
                  price={Number(entry.price ?? 0)}
                  categoryBg="#1D4ED8"
                  categoryFg="#ffffff"
                  categoryImgURL={categoryImgURL}
                  useImageBackground={
                    useImagesForCategory &&
                    Boolean(imageUrlConverter(categoryImgURL, true, 'original'))
                  }
                  autoHeight
                  compact
                  onClick={() => applyCategory(entry)}
                />
              </div>
            );
          })}
        </CardsCotnainer>

        {/* ── Row 2 theme: Slice Reg → Baked → Utensils ── */}
        <CardsCotnainer>
          {sliceRegProds.map((prod: any, idx: number) => {
            const price = prod.hasVariants
              ? undefined
              : Number(prod.salePrice ?? 0);
            return (
              <div
                key={`slice-reg-${prod.id}-${idx}`}
                title={prod.name}
                className="h-full min-h-[70px] min-[1800px]:min-h-[95px]"
              >
                <ItemBtn
                  name={prod.name}
                  price={price}
                  categoryBg={getSectionColors(prod.name).bg}
                  categoryFg={getSectionColors(prod.name).fg}
                  autoHeight
                  compact
                  onClick={() => applySliceProduct(prod)}
                />
              </div>
            );
          })}
          {bakedProducts
            .filter((p: any) => !norm(p?.name || '').includes('calzone'))
            .map((prod: any, idx: number) => {
              const price = prod.hasVariants
                ? undefined
                : Number(prod.salePrice ?? 0);
              return (
                <div
                  key={`baked-${prod.id}-${idx}`}
                  title={prod.name}
                  className="h-full min-h-[70px] min-[1800px]:min-h-[95px]"
                >
                  <ItemBtn
                    name={prod.name}
                    price={price}
                    categoryBg={getSectionColors('reg').bg}
                    categoryFg={getSectionColors('reg').fg}
                    autoHeight
                    compact
                    onClick={() => applyBakedProduct(prod)}
                  />
                </div>
              );
            })}
          {utensilsEntry ? (
            <div
              key="utensils"
              title={utensilsEntry.name}
              className="h-full min-h-[70px] min-[1800px]:min-h-[95px]"
            >
              <ItemBtn
                name={utensilsEntry.name}
                categoryBg="#4B5563"
                categoryFg="#ffffff"
                autoHeight
                compact
                onClick={() => applyCategory(utensilsEntry)}
              />
            </div>
          ) : null}
        </CardsCotnainer>

        {/* ── Row 3 theme: Slice Premium ── */}
        <CardsCotnainer>
          {slicePremiumProds.map((prod: any, idx: number) => {
            const price = prod.hasVariants
              ? undefined
              : Number(prod.salePrice ?? 0);
            return (
              <div
                key={`slice-premium-${prod.id}-${idx}`}
                title={prod.name}
                className="h-full min-h-[70px] min-[1800px]:min-h-[95px]"
              >
                <ItemBtn
                  name={prod.name}
                  price={price}
                  categoryBg={getSectionColors(prod.name).bg}
                  categoryFg={getSectionColors(prod.name).fg}
                  autoHeight
                  compact
                  onClick={() => applySliceProduct(prod)}
                />
              </div>
            );
          })}
        </CardsCotnainer>

        {/* ── Row 4 theme: Slice Pop — separate grid so it always starts on its own row ── */}
        <CardsCotnainer>
          {slicePopProds.map((prod: any, idx: number) => {
            const price = prod.hasVariants
              ? undefined
              : Number(prod.salePrice ?? 0);
            return (
              <div
                key={`slice-pop-${prod.id}-${idx}`}
                title={prod.name}
                className="h-full min-h-[70px] min-[1800px]:min-h-[95px] mb-2"
              >
                <ItemBtn
                  name={prod.name}
                  price={price}
                  categoryBg={getSectionColors(prod.name).bg}
                  categoryFg={getSectionColors(prod.name).fg}
                  autoHeight
                  compact
                  onClick={() => applySliceProduct(prod)}
                />
              </div>
            );
          })}
        </CardsCotnainer>
      </div>
    </div>
  );
}

export default MenuQuickAccess;
