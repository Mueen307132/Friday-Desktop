import React from 'react';
import ItemBtn from 'renderer/components/ItemBtn';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import CardsCotnainer from '../component/CardsContainer';
import {
  setCategory,
  setItemGroup,
  setProduct,
  resetVariantState,
  setVariantAndModalViewVisible,
  setModifierAndModalViewVisible,
} from '../../menu.slice';
import { getCategoryColorTheme } from 'renderer/utils/categoryColorTheme';
import { imageUrlConverter } from 'renderer/screens/parkOrders/unpark.helper';
import {
  useLazyFetchProductsByCategoryIdQuery,
  useLazyFetchProductsByCategoryOrderSourceItemsQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { ORDER_TYPE } from 'utils/types';
import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import { norm } from '../sliceCategoryHelpers';

/** Categories that skip the product listing and go straight to variant/modifier screen. */
const isDirectVariantCategory = (name: string) => {
  const n = norm(name);
  return n === 'customize' || n.startsWith('customize');
};

const Carousel = ({ data, onItemClick, selectedId }: any) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const currentSelected = useAppSelector(
    (state) => state.menu.currentSelection.category,
  );
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const orderType = useAppSelector((state) => state.cart.orderType);
  const orderSourceType = useAppSelector((state) => state.cart.orderSourceType);
  const orderSoruceId = useAppSelector((state) => state.cart.orderSoruceId);

  const quickAccessActive =
    itemGroup?.id == null && currentSelected?.id == null;

  const useImagesForCategory = useAppSelector(
    (state) => state.store.internalSetting.useImagesForCategory,
  );

  const [fetchProducts] = useLazyFetchProductsByCategoryOrderSourceItemsQuery();
  const [fetchProductsByCategoryId] = useLazyFetchProductsByCategoryIdQuery();

  const onSelectCategory = (item: {
    id: number;
    name: string;
    itemGroupId: number;
    itemGroupName?: string;
    isDeal?: boolean;
    isDealHub?: boolean;
  }) => {
    // setItemGroup clears current category in reducer, so dispatch it first.
    dispatch(
      setItemGroup({
        id: item.itemGroupId,
        name: item.itemGroupName || '',
      }),
    );
    dispatch(
      setCategory({
        id: item.id,
        name: item.name,
        itemGroupId: item.itemGroupId,
        itemGroupName: item.itemGroupName,
        isDeal: item.isDeal,
        isDealHub: item.isDealHub,
        isSliceHub: (item as any).isSliceHub,
      } as any),
    );
  };

  const onDirectVariantCategory = async (item: any) => {
    // Fetch first — dispatch nothing until we have the product so the
    // product-listing screen never flashes into view.
    try {
      const args =
        orderType === ORDER_TYPE.Delivery &&
        orderSourceType === ORDER_SOURCE_TYPE.OTHER
          ? {
              categoryId: item.id,
              itemGroupId: item.itemGroupId,
              orderSourceId: orderSoruceId,
            }
          : {
              categoryId: item.id,
              itemGroupId: item.itemGroupId,
              orderType: orderType === ORDER_TYPE.Collection ? 2 : orderType,
            };

      const prods: any[] = await fetchProducts(args as any).unwrap();
      const first = Array.isArray(prods) ? prods[0] : null;
      if (!first) return;

      // Dispatch all state in one synchronous batch right before navigating.
      dispatch(
        setItemGroup({ id: item.itemGroupId, name: item.itemGroupName || '' }),
      );
      dispatch(
        setCategory({
          id: item.id,
          name: item.name,
          itemGroupId: item.itemGroupId,
          itemGroupName: item.itemGroupName,
        } as any),
      );
      dispatch(
        setProduct({
          id: first.id,
          name: first.name,
          salePrice: first.salePrice,
          taxId: first.taxId,
          hasModifiers: first.hasModifiers,
          hasVariants: first.hasVariants,
          productDiscount: first.productDiscount ?? null,
        } as any),
      );
      dispatch(resetVariantState());
      if (first.hasVariants) dispatch(setVariantAndModalViewVisible());
      else if (first.hasModifiers) dispatch(setModifierAndModalViewVisible());
      navigate(APP_ROUTES.variantAndModiferFullProtected);
    } catch {
      // Fallback: just show the product listing
    }
  };

  const onCalzoneClick = async (item: any) => {
    const meatCategories: any[] = item.meatCategories ?? [];
    let calzoneProd: any = null;
    const seenIds = new Set<number>();

    for (const cat of meatCategories) {
      try {
        const res: any = await fetchProductsByCategoryId({
          categoryId: cat.id,
        }).unwrap();
        const products = Array.isArray(res) ? res : [];
        for (const p of products) {
          if (
            norm(p?.name || '').includes('calzone') &&
            !seenIds.has(Number(p.id))
          ) {
            seenIds.add(Number(p.id));
            if (!calzoneProd) calzoneProd = { ...p, _meatCategory: cat };
          }
        }
      } catch {
        // ignore
      }
    }

    if (!calzoneProd) return;

    dispatch(
      setItemGroup({
        id: calzoneProd._meatCategory.itemGroupId,
        name: calzoneProd._meatCategory.itemGroupName || '',
      }),
    );
    dispatch(
      setCategory({
        id: calzoneProd._meatCategory.id,
        name: calzoneProd._meatCategory.name,
        itemGroupId: calzoneProd._meatCategory.itemGroupId,
        itemGroupName: calzoneProd._meatCategory.itemGroupName,
      } as any),
    );
    dispatch(
      setProduct({
        id: calzoneProd.id,
        name: calzoneProd.name,
        salePrice: calzoneProd.salePrice,
        taxId: calzoneProd.taxId,
        hasModifiers: calzoneProd.hasModifiers,
        hasVariants: calzoneProd.hasVariants,
        productDiscount: calzoneProd.productDiscount ?? null,
      } as any),
    );
    dispatch(resetVariantState());
    if (calzoneProd.hasVariants) dispatch(setVariantAndModalViewVisible());
    else if (calzoneProd.hasModifiers)
      dispatch(setModifierAndModalViewVisible());
    navigate(APP_ROUTES.variantAndModiferFullProtected);
  };

  const onClearCategorySelection = () => {
    dispatch(setItemGroup({ id: null, name: '' } as any));
    dispatch(setCategory({ id: null, name: '' } as any));
  };

  return (
    <div className="relative w-full overflow-y-auto max-h-[304px] min-[1800px]:max-h-[410px]">
      <div className="px-4 pt-2 pb-2">
        <CardsCotnainer>
          {(data ?? []).map((item: any, index: number) => {
            const theme =
              item.isQuickAccess || !item?.name
                ? null
                : getCategoryColorTheme(item.name);
            const categoryImgURL = item.isQuickAccess
              ? ''
              : String(item?.imgURL ?? '');
            const logoUrl = imageUrlConverter(categoryImgURL, true, 'original');
            return (
              <div
                key={
                  item.isQuickAccess
                    ? 'quick-access'
                    : `${item.itemGroupId}-${item.id}-${index}`
                }
                className="min-w-0"
                onDoubleClick={onClearCategorySelection}
                role="presentation"
              >
                <ItemBtn
                  name={item.name}
                  selected={
                    item.isQuickAccess
                      ? quickAccessActive
                      : selectedId !== undefined
                        ? selectedId === item.id
                        : currentSelected?.id === item.id
                  }
                  categoryBg={theme && !theme.isDefault ? theme.bg : undefined}
                  categoryFg={theme && !theme.isDefault ? theme.fg : undefined}
                  categoryImgURL={categoryImgURL}
                  useImageBackground={
                    !item.isQuickAccess &&
                    useImagesForCategory &&
                    Boolean(logoUrl)
                  }
                  useCategoryFont={!item.isQuickAccess}
                  onClick={() => {
                    if (onItemClick) {
                      onItemClick(item);
                      return;
                    }
                    if (item.isQuickAccess) {
                      onClearCategorySelection();
                      return;
                    }
                    if (item.isCalzone) {
                      onCalzoneClick(item);
                      return;
                    }
                    if (isDirectVariantCategory(item.name ?? '')) {
                      onDirectVariantCategory(item);
                      return;
                    }
                    onSelectCategory(item);
                  }}
                />
              </div>
            );
          })}
        </CardsCotnainer>
      </div>
    </div>
  );
};

export default Carousel;
