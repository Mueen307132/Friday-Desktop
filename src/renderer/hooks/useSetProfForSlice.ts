import { ORDER_TYPE, PRODUCT_WITH_DISCOUNT } from 'utils/types';
import {
  useLazyFetchModifiersForSeedingQuery,
  useLazyFetchProductVariantsOptionsQuery,
} from './masterSlaveHooksSlices/menu/menu.api';
import { useAppDispatch, useAppSelector } from './useRedux';
import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import { setItemGroup, VariantState } from 'renderer/screens/menu/menu.slice';
import { addToCart } from 'renderer/screens/cart/cart.slice';
import { getUniqueId } from 'renderer/utils/helper';

const useSetProfForSlice = () => {
  const dispatch = useAppDispatch();
  const [fetchVariant] = useLazyFetchProductVariantsOptionsQuery();
  const orderSoruceId = useAppSelector((state) => state.cart.orderSoruceId);
  const [fetchModifiers] = useLazyFetchModifiersForSeedingQuery();
  const {
    currentSelection: { category, itemGroup },
    deal,
  } = useAppSelector((state) => state.menu);
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);

  const orderType = useAppSelector((state) => state.cart.orderType);
  const orderSourceType = useAppSelector((state) => state.cart.orderSourceType);
  const setProfForSlice = async ({
    prod,
    sliceProd,
  }: {
    prod: PRODUCT_WITH_DISCOUNT;
    sliceProd: PRODUCT_WITH_DISCOUNT;
  }) => {
    const data = await fetchVariant({
      productId: prod.id,
      orderSourceId:
        orderType === ORDER_TYPE.Delivery &&
        orderSourceType === ORDER_SOURCE_TYPE.OTHER
          ? Number(orderSoruceId)
          : 0,
      orderType: orderType === 0 ? 2 : orderType,
    });
    if (data?.data?.data.length > 0) {
      const extraLargeVariant = data?.data?.data?.filter(
        (variant: any) =>
          variant.name.includes('XLarge') && variant.name.includes('Original'),
      )[0];
      if (extraLargeVariant) {
        const modifiers = await fetchModifiers(
          {
            productId: prod.id,
            variantId: extraLargeVariant.id,
            compulsory: true,
          },
          true,
        );
        if (modifiers.data.length > 0) {
          const selection: {
            [key: number]: {
              id: number;
              name: string;
              originalValueId: number;
              variantValueId: number;
              originalValueName?: string;
            };
          } = {};

          extraLargeVariant.variantValues?.forEach((variantValue: any) => {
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
          const formattedData: Record<number, any> = {};

          // Build VariantState object using stateVariant
          const updatedVariant: VariantState = {
            selection,
            salePrice: sliceProd.salePrice,
            id: extraLargeVariant.id,
            productDiscount: null,
            hasModifiers: true,
            taxId: sliceProd.taxId,
            name: prod.name || '',
          };
          modifiers.data?.forEach((modifier: any) => {
            const base: any = {
              name: modifier.name,
              modifierId: modifier.id,
              id: modifier.id,
              compulsory: modifier.compulsory,
              allowedSelection: modifier.maxSelectionAllowed,
              modifersValues: [],
              selectedCount: 0,
            };
            modifier.modifierValues?.forEach((val: any) => {
              // if this value has subValues
              if (val.subValues?.length) {
                // find the compulsory subValue (the one to auto add)
                const compulsorySubValue = val.subValues.find(
                  (sub: any) => sub.isCompulsory === 1,
                );

                // if a compulsory subValue exists, also push it
                if (compulsorySubValue) {
                  base.modifersValues.push({
                    id: val.modifierValueId,
                    name: val.name,
                    salePrice: 0,
                    parentId: val.parentId,
                  });

                  base.modifersValues.push({
                    id: compulsorySubValue.modifierValueId,
                    modifierValueId: compulsorySubValue.modifierValueId,
                    modifierId: compulsorySubValue.modifierId,
                    name: compulsorySubValue.name,
                    position: compulsorySubValue.position,
                    salePrice: 0,
                    hasSubValues: compulsorySubValue.hasSubValues,
                    parentId: compulsorySubValue.parentId,
                    productId: compulsorySubValue.productId,
                    variantId: compulsorySubValue.variantId,
                    isCompulsory: compulsorySubValue.isCompulsory,
                  });

                  base.selectedCount += 1;
                }
              } else {
                base.modifersValues.push({
                  id: val.modifierValueId,
                  name: val.name,
                  salePrice: val.salePrice,
                  parentId: val.parentId,
                });
              }
            });
            formattedData[modifier.id] = base;
          });
          const updatedModifiers = Object.keys(formattedData)
            .filter(
              (key: string) => formattedData[key]?.modifersValues?.length > 0,
            )
            .map((key: string) => ({
              ...formattedData[key],
              modifersValues: formattedData[key].modifersValues,
            }));
          const internalId = `custom${getUniqueId(updatedModifiers)}_${extraLargeVariant?.id}_slice`;
          const customProduct = {
            internalId,
            id: sliceProd.id,
            name: category.name,
            salePrice: sliceProd?.salePrice,
            taxId: sliceProd?.taxId,
            hasModifiers: true,
            hasVariants: true,
            variant: updatedVariant,
            productDiscount: sliceProd?.productDiscount,
            modifiers: updatedModifiers,
            updatedVariant,
            itemGroup,
            category,
          };
          dispatch(
            addToCart({
              cartItem: customProduct,
              storeTaxes,
              exclusiveTax: priceExclusiveTax,
            }),
          );
          dispatch(setItemGroup({ id: null, name: '' }));
        }
      }
    }
  };

  return { setProfForSlice };
  // nal settings for slice products
};
export default useSetProfForSlice;
