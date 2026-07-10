import { VARIANT_VALUE, VARIANT_WITH_VALUES } from 'utils/types';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useMemo } from 'react';
import {
  filterVariants,
  getValidVariant,
  removeValuesAfterKey,
} from '../../menu.helper';
import {
  VariantState,
  addProductToDeal,
  resetModifierState,
  resetModifiersOnly,
  setModifierViewVisible,
  setVariantOptions,
  setSuppressModifierApiAutoSeed,
  setVariantValueSelection,
  seedDefaultModifiers,
  recomputePizzaModifierPrices,
} from '../../menu.slice';
import {
  buildVariantModifierData,
  createResizedModifiers,
  extractSizePrefix,
} from 'renderer/hooks/useUpsizeProduct';
import { useFetchModifiersQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { useNavigate } from 'react-router-dom';
import { addToCart, removeOneFromCart } from 'renderer/screens/cart/cart.slice';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { getVariantSectionTheme } from 'renderer/utils/variantSectionTheme';
import { DecoratedPrice } from 'utils/helper';

type VariantCardType = {
  variant: VARIANT_VALUE;
  totalSelectionRequired: number;
  variantsList: VARIANT_WITH_VALUES[];
  variantOptions: any;
  title: string;
};

function VariantCard({
  variant,
  totalSelectionRequired,
  variantsList,
  variantOptions,
  title,
}: VariantCardType) {
  const dispatch = useAppDispatch();
  const { id, name, variantValueId, originalValueId } = variant;
  const { editedId } = useAppSelector((state) => state.cart);
  const currentVariant = useAppSelector(
    (state: any) => state.menu.currentSelection.variant,
  );
  const navigate = useNavigate();
  const {
    currentSelection: {
      modifiers,
      product,
      category,
      itemGroup,
      variant: selectedVariant,
    },
    deal,
  } = useAppSelector((state) => state.menu);
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);

  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const { data: modifiersListing = [] } = useFetchModifiersQuery({});
  // const currentProduct = useAppSelector(
  //   (state) => state.menu.currentSelection.product.id,
  // );
  const selection = currentVariant.selection[variantValueId];

  const onSelectValue = async () => {
    if (selection?.id !== id) {
      const modifiersSnapshot = JSON.parse(
        JSON.stringify(modifiers || {}),
      ) as Record<string, any>;

      const updatedSelection = {
        ...currentVariant.selection,
        [variantValueId]: {
          id,
          originalValueId,
          name,
          variantValueId,
          originalValueName: title,
        },
      };
      const invalidSelection = removeValuesAfterKey(
        updatedSelection,
        variantValueId.toString(),
      );
      const filteredVariants = filterVariants(
        { id, name, variantValueId, originalValueId, title },
        invalidSelection,
        variantsList,
        variantOptions,
      );

      dispatch(setVariantOptions(filteredVariants));

      let resolvedVariant: any = await getValidVariant(
        updatedSelection,
        variantsList,
      );
      let resolvedSelection = updatedSelection;

      if (resolvedVariant === null) {
        const allVariantValueIds = new Set<number>();
        variantsList.forEach((v: any) =>
          v.variantValues?.forEach((vv: any) =>
            allVariantValueIds.add(vv.variantValueId),
          ),
        );
        const missingVids = [...allVariantValueIds].filter(
          (vid) => !invalidSelection[vid],
        );

        if (missingVids.length > 0) {
          let autoSelection = { ...invalidSelection };
          for (const missingVid of missingVids) {
            const options: any[] = [];
            const seen = new Set<number>();
            variantsList.forEach((v: any) => {
              const val = v.variantValues?.find(
                (vv: any) => vv.variantValueId === missingVid,
              );
              if (!val || seen.has(val.originalValueId)) return;
              seen.add(val.originalValueId);
              options.push(val);
            });

            const picked =
              options.find((o) =>
                String(o.name || '')
                  .toLowerCase()
                  .includes('original'),
              ) ?? options[0];
            if (picked) {
              autoSelection = {
                ...autoSelection,
                [missingVid]: {
                  id: picked.id,
                  originalValueId: picked.originalValueId,
                  name: picked.name,
                  variantValueId: picked.variantValueId,
                  originalValueName:
                    picked.variantName ?? picked.originalValueName ?? '',
                },
              };
            }
          }
          const autoVariant = getValidVariant(autoSelection, variantsList);
          if (autoVariant !== null) {
            resolvedVariant = autoVariant;
            resolvedSelection = autoSelection;
          }
        }
      }

      if (resolvedVariant !== null) {
        const allowedVariantValueIds = new Set(
          resolvedVariant.variantValues?.map((v: any) => v.variantValueId),
        );
        const filteredSelection = Object.fromEntries(
          Object.entries(resolvedSelection).filter(([_, item]) =>
            allowedVariantValueIds.has(item.variantValueId),
          ),
        );
        const isDealFlow = Number(itemGroup?.id) === 0;
        const dealVariantPrice = isDealFlow
          ? product.dealVariantPriceMap?.[Number(resolvedVariant.id)]
          : undefined;
        const updatedVariant: VariantState = {
          ...currentVariant,
          selection: filteredSelection,
          name: resolvedVariant.name ?? currentVariant.name,
          salePrice: product.customQty
            ? 0
            : isDealFlow
              ? typeof dealVariantPrice === 'number'
                ? dealVariantPrice
                : Number(product?.salePrice ?? 0)
              : resolvedVariant.discount[0]?.discountedPrice ||
                resolvedVariant.salePrice,
          id: resolvedVariant.id,
          productDiscount: isDealFlow
            ? product?.productDiscount ?? null
            : resolvedVariant.discount[0] || null,
          hasModifiers: resolvedVariant.hasModifiers,
        };

        const sameResolvedVariant =
          currentVariant.id != null &&
          resolvedVariant.id != null &&
          Number(resolvedVariant.id) === Number(currentVariant.id);

        dispatch(setSuppressModifierApiAutoSeed(false));
        dispatch(
          setVariantValueSelection({
            ...updatedVariant,
            preserveModifiers: Boolean(editedId && sameResolvedVariant),
          } as any),
        );
        if (!resolvedVariant.hasModifiers || product.customQty) {
          // uncomment here
          const internalId = product.hasVariants
            ? `product_${updatedVariant?.id}${product.customQty ? '_Loyalty' : ''}`
            : `product_${product?.id}${product.customQty ? '_Loyalty' : ''}`;
          const productCustom = {
            internalId,
            ...product,
            salePrice: updatedVariant.salePrice,
            variant: updatedVariant,
            modifiers: {},
            itemGroup,
            category,
            productDiscount: updatedVariant.productDiscount,
            hasModifiers: false,
          };

          if (isDealFlow) {
            dispatch(
              addProductToDeal({
                ...productCustom,
                isDealProduct: true,
                dealId: category.id,
                dealName: category.name,
              }),
            );
          } else {
            dispatch(
              addToCart({
                cartItem: productCustom,
                storeTaxes,
                exclusiveTax: priceExclusiveTax,
              }),
            );
          }
          dispatch(resetModifierState());
          navigate(APP_ROUTES.menuFullPath);
        } else {
          // Migrate existing modifier selection to the new variant instead of
          // clearing and re-seeding from compulsory defaults.
          const apiData = buildVariantModifierData(
            modifiersListing,
            resolvedVariant,
          );

          const migratedModifiers = createResizedModifiers(
            apiData,
            modifiersSnapshot,
            {
              currentPrefix: extractSizePrefix(currentVariant?.name ?? ''),
              targetPrefix: extractSizePrefix(
                (resolvedVariant as any)?.name ?? '',
              ),
            },
          );

          if (Object.keys(migratedModifiers).length > 0) {
            dispatch(seedDefaultModifiers(migratedModifiers));
            dispatch(recomputePizzaModifierPrices());
            dispatch(setSuppressModifierApiAutoSeed(true));
          }
        }
      } else {
        const updatedVariant: VariantState = {
          ...currentVariant,
          id: null,
          hasModifiers: false,
          selection: invalidSelection,
        };
        dispatch(setSuppressModifierApiAutoSeed(false));
        dispatch(
          setVariantValueSelection({
            ...updatedVariant,
            preserveModifiers: Boolean(editedId),
          } as any),
        );
      }
    }
  };

  const selected = selection?.originalValueId === originalValueId;

  const theme = getVariantSectionTheme(title);
  const deepDishPriceDelta = useMemo(() => {
    const isDeepDishCard = String(variant?.name || '')
      .toLowerCase()
      .includes('deep dish');
    if (!isDeepDishCard) return null;
    if (selection?.originalValueId === originalValueId) return null;
    if (!Array.isArray(variantsList) || variantsList.length === 0) return null;

    const updatedSelection = {
      ...currentVariant.selection,
      [variantValueId]: {
        id,
        originalValueId,
        name,
        variantValueId,
        originalValueName: title,
      },
    };
    const invalidSelection = removeValuesAfterKey(
      updatedSelection,
      variantValueId.toString(),
    );
    const validVariant: any = getValidVariant(invalidSelection, variantsList);
    if (!validVariant || !currentVariant?.id) return null;

    const currentRow = variantsList.find(
      (row: any) => Number(row?.id) === Number(currentVariant.id),
    );
    if (!currentRow) return null;

    const nextPrice = Number(
      validVariant?.discount?.[0]?.discountedPrice ??
        validVariant?.salePrice ??
        0,
    );
    const currentPrice = Number(
      currentRow?.discount?.[0]?.discountedPrice ?? currentRow?.salePrice ?? 0,
    );
    const delta = Number((nextPrice - currentPrice).toFixed(2));
    return delta > 0 ? delta : null;
  }, [
    variant?.name,
    selection?.originalValueId,
    originalValueId,
    variantsList,
    currentVariant.selection,
    currentVariant.id,
    variantValueId,
    id,
    name,
    title,
  ]);

  return (
    <div
      className="flex w-full min-h-[88px] min-[1800px]:min-h-[118px] cursor-pointer flex-col items-center justify-center rounded-[10px] border-[2px] p-[10px] shadow-sm transition-[background-color,border-color,color] duration-150 ease-in-out min-[1800px]:min-h-[118px] min-[1800px]:p-3"
      style={{
        backgroundColor: selected ? theme.selectedBg : theme.bg,
        borderColor: selected ? theme.selectedBg : theme.border,
      }}
      onClick={onSelectValue}
      aria-hidden="true"
    >
      <div className="flex min-h-0 flex-1 items-center justify-center py-0.5 text-center min-[1800px]:py-1">
        <div className="flex flex-col items-center justify-center gap-0.5">
          <span
            className="line-clamp-3 break-words px-0.5 text-[16px] font-black leading-snug min-[1800px]:text-[18px] min-[1800px]:leading-snug min-[1800px]:lg:text-xl"
            style={{
              color: selected ? theme.selectedText : theme.text,
            }}
          >
            {variant.name}
          </span>
          {deepDishPriceDelta ? (
            <span
              className="text-[11px] font-semibold leading-tight min-[1800px]:text-xs"
              style={{
                color: selected ? theme.selectedText : theme.text,
              }}
            >
              +{DecoratedPrice(deepDishPriceDelta)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
export default VariantCard;
