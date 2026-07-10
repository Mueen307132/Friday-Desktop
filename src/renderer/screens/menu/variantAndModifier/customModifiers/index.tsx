import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';

import useFetchAndSeedModifiers, {
  buildDefaultModifiersFromApi,
} from 'renderer/hooks/useModifierSedding';
import { buildVariantModifierData } from 'renderer/hooks/useUpsizeProduct';
import {
  menuMasterSlaveApi,
  useFetchCategoryQuery,
  useFetchModifiersQuery,
  useFetchRightModifiersFromSelectionMutation,
  useLazyFetchProductsByCategoryOrderSourceItemsQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import { ORDER_TYPE } from 'utils/types';
import {
  addModifierValueDirectly,
  removeModifierValue,
  recomputePizzaModifierPrices,
  seedDefaultModifiers,
  seedModifiersInState,
  setSuppressModifierApiAutoSeed,
  setIsModifierSeeding,
} from '../../menu.slice';
import { useEffect, useMemo, useState } from 'react';
import { ReactNode } from 'react';
import {
  getCategoryColorTheme,
  getModifierChipColors,
} from 'renderer/utils/categoryColorTheme';
import {
  getDealToppingFreeAllowance,
  getPizzaHalfUiSideFromParentName,
} from '../../menu.helper';
import { norm } from '../../categoryAndProduct/sliceCategoryHelpers';
import { sortModifierValuesForDisplay } from 'utils/modifierValueSort';

type SideType = 'Full' | 'Left Half' | 'Right Half';

/** Matches modifier chip grid: `grid-cols-3 sm:4 md:5 lg:6 xl:7 2xl:8`. */
function useModifierGridColumnCount(): number {
  const [cols, setCols] = useState(3);
  useEffect(() => {
    const read = () => {
      const w = window.innerWidth;
      if (w >= 1536) setCols(8);
      else if (w >= 1280) setCols(7);
      else if (w >= 1024) setCols(6);
      else if (w >= 768) setCols(5);
      else if (w >= 640) setCols(4);
      else setCols(3);
    };
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  return cols;
}

const CustomModifiersScreen = ({
  variantSection,
  showModifiersList = true,
  toppingsSection,
  onRegisterResetToDefault,
}: {
  variantSection?: ReactNode;
  /** When false, variant step: variant row only (no modifier grid; Bring Right hidden here). */
  showModifiersList?: boolean;
  /** Shown directly under variant selection (e.g. Toppings card on variant step). */
  toppingsSection?: ReactNode;
  /** Parent callback gets a handler to reset to seeded default modifiers. */
  onRegisterResetToDefault?: (fn: (() => void) | null) => void;
}) => {
  const dispatch = useAppDispatch();
  const product = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );
  const category = useAppSelector(
    (state) => state.menu.currentSelection.category,
  );
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const orderType = useAppSelector((state) => state.cart.orderType);
  const orderSoruceId = useAppSelector((state) => state.cart.orderSoruceId);
  const orderSourceType = useAppSelector((state) => state.cart.orderSourceType);

  const { variant, modifiers } = useAppSelector(
    (state) => state.menu.currentSelection,
  );

  const variantData = useAppSelector((state) => state.menu.variantData);

  /** Deal topping free rules need `isDealProduct`; fall back to Deals item group when flag missing. */
  const productForDealTopping = useMemo(
    () => ({
      ...product,
      isDealProduct: product.isDealProduct ?? Number(itemGroup?.id) === 0,
    }),
    [product, itemGroup?.id],
  );

  const [bringModalMode, setBringModalMode] = useState<'whole' | 'right'>(
    'right',
  );

  const bringModalTitle =
    bringModalMode === 'whole'
      ? 'Bring Whole — matching variant options'
      : 'Bring Right — Products With Variants';

  const handleToggle = ({
    modifierValue,
    compulsoryCount: _compulsoryCount,
    selectedVariantInfo,
    modifier,
  }: any) => {
    void _compulsoryCount;
    if (selectedVariantInfo) {
      dispatch(
        removeModifierValue({
          id: selectedVariantInfo.modifierValueId,
          modifierId: selectedVariantInfo.modifierId,
        }),
      );
      dispatch(recomputePizzaModifierPrices());
      return;
    }

    const fullModifier = modifierValue.variants?.find(
      (v: any) => v.side === 'Full',
    );
    if (fullModifier === undefined) return;
    if (!modifiers[`${modifier.id}`]) {
      const base: any = {
        name: modifier.name,
        modifierId: modifier.id,
        id: modifier.id,
        compulsory: modifier.compulsory,
        allowedSelection: modifier.maxSelectionAllowed,
        modifersValues: [],
        selectedCount: 0,
        compulsoryCount: modifier.compulsoryCount,
      };
      dispatch(seedModifiersInState(base));
    }

    const list = Number(fullModifier.salePrice ?? 0);
    const parentValue = {
      id: fullModifier.modifierValueId,
      name: fullModifier.name,
      parentId: 0,
      originalSalePrice: list,
      salePrice: list,
    };
    const regularSubValues = fullModifier.subValues?.find(
      (sub: any) => sub.name === 'Regular',
    );

    dispatch(
      addModifierValueDirectly({
        value: parentValue,
        modifierId: modifier.id,
      }),
    );
    if (regularSubValues) {
      const subList = Number(regularSubValues.salePrice ?? 0);
      const subValue = {
        id: regularSubValues.modifierValueId,
        modifierValueId: regularSubValues.modifierValueId,
        modifierId: regularSubValues.modifierId,
        name: regularSubValues.name,
        position: regularSubValues.position,
        originalSalePrice: subList,
        salePrice: subList,
        hasSubValues: regularSubValues.hasSubValues,
        parentId: regularSubValues.parentId,
        productId: regularSubValues.productId,
        variantId: regularSubValues.variantId,
        isCompulsory: regularSubValues.isCompulsory,
      };
      dispatch(
        addModifierValueDirectly({
          value: subValue,
          modifierId: modifier.id,
        }),
      );
    }
    dispatch(recomputePizzaModifierPrices());
  };

  const togglePizzaPart = ({
    modifierValue,
    compulsoryCount: _compulsoryCount,
    selectionType,
    selectedVariantInfo,
    modifierId,
    modifierName,
    preferredSubValueName,
  }: any) => {
    void _compulsoryCount;
    if (selectedVariantInfo) {
      dispatch(
        removeModifierValue({
          id: selectedVariantInfo.modifierValueId,
          modifierId: selectedVariantInfo.modifierId,
        }),
      );
    }

    const newModifier = modifierValue.variants?.find(
      (v: any) => v.side === selectionType,
    );

    if (newModifier === undefined) return;
    const list = Number(newModifier.salePrice ?? 0);
    const parentValue = {
      id: newModifier.modifierValueId,
      name: newModifier.name,
      parentId: 0,
      modifierValueId: newModifier.modifierValueId,
      originalSalePrice: list,
      salePrice: list,
    };
    const normalizedPreferred = String(preferredSubValueName || '')
      .trim()
      .toLowerCase();
    const preferredSubValue =
      newModifier.subValues?.find(
        (sub: any) =>
          String(sub?.name || '')
            .trim()
            .toLowerCase() === normalizedPreferred,
      ) ||
      newModifier.subValues?.find((sub: any) => sub.name === 'Regular') ||
      newModifier.subValues?.[0];

    dispatch(
      addModifierValueDirectly({
        value: parentValue,
        modifierId: modifierId,
        name: modifierName,
      }),
    );
    if (preferredSubValue) {
      const subList = Number(preferredSubValue.salePrice ?? 0);
      const subValue = {
        id: preferredSubValue.modifierValueId,
        modifierValueId: preferredSubValue.modifierValueId,
        modifierId: preferredSubValue.modifierId,
        name: preferredSubValue.name,
        position: preferredSubValue.position,
        originalSalePrice: subList,
        salePrice: subList,
        hasSubValues: preferredSubValue.hasSubValues,
        parentId: preferredSubValue.parentId,
        productId: preferredSubValue.productId,
        variantId: preferredSubValue.variantId,
        isCompulsory: preferredSubValue.isCompulsory,
      };
      dispatch(
        addModifierValueDirectly({
          value: subValue,
          modifierId: modifierId,
          name: modifierName,
        }),
      );
    }
    dispatch(recomputePizzaModifierPrices());
  };

  const swapPizzaModifierSubVal = ({
    originalVal,
    newVal,
    modifierId,
  }: any) => {
    dispatch(
      removeModifierValue({
        id: originalVal.id,
        modifierId: modifierId,
      }),
    );
    const subList = Number(newVal.salePrice ?? 0);
    const subValue = {
      id: newVal.modifierValueId,
      modifierValueId: newVal.modifierValueId,
      modifierId: newVal.modifierId,
      name: newVal.name,
      position: newVal.position,
      originalSalePrice: subList,
      salePrice: subList,
      hasSubValues: newVal.hasSubValues,
      parentId: newVal.parentId,
      productId: newVal.productId,
      variantId: newVal.variantId,
      isCompulsory: newVal.isCompulsory,
    };
    dispatch(
      addModifierValueDirectly({
        value: subValue,
        modifierId: modifierId,
      }),
    );
    dispatch(recomputePizzaModifierPrices());
  };

  const SUB_MODIFIER_ORDER: Record<string, number> = {
    regular: 1,
    light: 2,
    extra: 3,
    double: 4,
  };

  const { data: modifiersListing = [] } = useFetchModifiersQuery({});

  const modifiersData = useMemo(() => {
    if (!product.id || !product.hasVariants || !variant.id) return null;
    if (!modifiersListing.length) return null;
    const currentVariant = (variantData || []).find(
      (v: any) => v.id === variant.id,
    );
    if (!currentVariant) return null;
    return buildVariantModifierData(modifiersListing, currentVariant);
  }, [
    product.id,
    product.hasVariants,
    variant.id,
    variantData,
    modifiersListing,
  ]);

  const { modifyDataForModifiers } = useFetchAndSeedModifiers({
    modifiersData,
    seedKey: `${product.id}-${variant?.id ?? 0}`,
    isFetchPending: false,
  });

  useEffect(() => {
    dispatch(setIsModifierSeeding(false));
    return () => {
      dispatch(setIsModifierSeeding(false));
    };
  }, [dispatch]);
  const formattedModifiers = modifyDataForModifiers();
  const flatModifierEntries = useMemo(() => {
    if (!formattedModifiers?.length) return [];
    return formattedModifiers.flatMap((modifier: any) =>
      sortModifierValuesForDisplay(
        [...(modifier.modifierValues || [])].filter(
          (v: any) =>
            !v.modifierId || Number(v.modifierId) === Number(modifier.id),
        ),
        modifier?.name,
      ).map((value: any) => ({ modifier, value })),
    );
  }, [formattedModifiers]);

  const modifierGridCols = useModifierGridColumnCount();
  const isBakedProduct = norm(product.name ?? '').startsWith('baked');
  const isCalzone = norm(product.name ?? '').includes('calzone');
  const showBringRightInGrid =
    product.hasVariants && showModifiersList && !isBakedProduct;

  type OrderedModItem =
    | { type: 'chip'; modifier: any; value: any }
    | { type: 'bringWhole' }
    | { type: 'bringRight' };

  const orderedModifierItems = useMemo((): OrderedModItem[] => {
    if (!showBringRightInGrid) {
      return flatModifierEntries.map((e) => ({
        type: 'chip' as const,
        modifier: e.modifier,
        value: e.value,
      }));
    }
    const split = Math.max(0, modifierGridCols - 2);
    const head = flatModifierEntries.slice(0, split);
    const tail = flatModifierEntries.slice(split);
    return [
      ...head.map((e) => ({
        type: 'chip' as const,
        modifier: e.modifier,
        value: e.value,
      })),
      { type: 'bringWhole' as const },
      { type: 'bringRight' as const },
      ...tail.map((e) => ({
        type: 'chip' as const,
        modifier: e.modifier,
        value: e.value,
      })),
    ];
  }, [flatModifierEntries, showBringRightInGrid, modifierGridCols]);

  const [activePref, setActivePref] = useState<string>('regular');
  const [activeSide, setActiveSide] = useState<SideType>('Full');
  const [showBringModal, setShowBringModal] = useState(false);
  const [isBringProductsLoading, setIsBringProductsLoading] = useState(false);
  const [bringProducts, setBringProducts] = useState<any[]>([]);
  const { data: categories = [] } = useFetchCategoryQuery(itemGroup?.id || -1, {
    skip: !(itemGroup?.id > 0),
    refetchOnMountOrArgChange: true,
  });
  const [fetchProductsByCategory] =
    useLazyFetchProductsByCategoryOrderSourceItemsQuery();
  const [fetchRightModifiersFromSelection, { isLoading: isBringRightLoading }] =
    useFetchRightModifiersFromSelectionMutation();

  useEffect(() => {
    if (!onRegisterResetToDefault) return;
    if (!Array.isArray(modifiersData)) {
      onRegisterResetToDefault(null);
      return;
    }
    onRegisterResetToDefault(() => () => {
      const defaults = buildDefaultModifiersFromApi(modifiersData);
      dispatch(setSuppressModifierApiAutoSeed(false));
      dispatch(seedDefaultModifiers(defaults));
      dispatch(recomputePizzaModifierPrices());
    });
    return () => onRegisterResetToDefault(null);
  }, [dispatch, modifiersData, onRegisterResetToDefault]);

  const normalizeBaseName = (name: string) =>
    String(name || '')
      .replace(/left\s*half|right\s*half|full/gi, '')
      .replace(/[-_]/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .toLowerCase();

  const normalizePrefName = (name?: string) =>
    String(name || 'regular')
      .trim()
      .toLowerCase();

  const inferSideFromName = (name?: string): SideType =>
    getPizzaHalfUiSideFromParentName(name);

  const findValueBySelectedParent = (modifierId: number, parentId: number) => {
    const formattedModifier = formattedModifiers.find(
      (m: any) => Number(m.id) === Number(modifierId),
    );
    if (!formattedModifier) return null;
    const value = (formattedModifier.modifierValues || []).find((v: any) =>
      (v.variants || []).some(
        (variantRow: any) =>
          Number(variantRow.modifierValueId) === Number(parentId),
      ),
    );
    if (!value) return null;
    return { formattedModifier, value };
  };

  const applyBringRightSelections = (apiResp: any) => {
    const existingSelections: Array<{
      modifierId: number;
      value: any;
      preference: string;
      side: SideType;
    }> = [];

    // 1) Move current selections to LEFT (with same preference if possible).
    Object.entries(modifiers || {}).forEach(([modifierKey, modState]: any) => {
      const modifierId = Number(modifierKey);
      const values = modState?.modifersValues || [];
      const parents = values.filter((v: any) => Number(v.parentId || 0) === 0);
      parents.forEach((parent: any) => {
        const matched = findValueBySelectedParent(modifierId, parent.id);
        if (!matched) return;
        const child = values.find(
          (v: any) => Number(v.parentId) === Number(parent.id),
        );
        existingSelections.push({
          modifierId,
          value: matched.value,
          preference: normalizePrefName(child?.name),
          side: 'Left Half',
        });
      });
    });

    // 2) Add compulsory selections from API to RIGHT.
    const compulsoryModifiers = apiResp?.compulsoryModifiers || [];
    compulsoryModifiers.forEach((apiModifier: any) => {
      const apiModifierName = normalizeBaseName(apiModifier?.name || '');
      const localModifier = formattedModifiers.find(
        (m: any) => normalizeBaseName(m?.name || '') === apiModifierName,
      );
      if (!localModifier) return;

      (apiModifier?.modifierValues || []).forEach((apiValue: any) => {
        const baseName = normalizeBaseName(apiValue?.name || '');
        const localValue = (localModifier?.modifierValues || []).find(
          (v: any) => normalizeBaseName(v?.name || '') === baseName,
        );
        if (!localValue) return;

        const compulsorySub =
          (apiValue?.subValues || []).find(
            (s: any) => Number(s?.isCompulsory) === 1,
          ) ||
          apiValue?.subValues?.find(
            (s: any) => normalizePrefName(s?.name) === 'regular',
          );

        existingSelections.push({
          modifierId: Number(localModifier.id),
          value: localValue,
          preference: normalizePrefName(compulsorySub?.name || 'regular'),
          side: 'Right Half',
        });
      });
    });

    // 3) If same value + same preference exists in BOTH left and right => select FULL.
    const grouped = new Map<
      string,
      {
        modifierId: number;
        value: any;
        preference: string;
        sides: Set<SideType>;
      }
    >();
    existingSelections.forEach((selection) => {
      const base = normalizeBaseName(selection?.value?.name || '');
      const key = `${selection.modifierId}::${base}::${selection.preference}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          modifierId: selection.modifierId,
          value: selection.value,
          preference: selection.preference,
          sides: new Set<SideType>(),
        });
      }
      grouped.get(key)?.sides.add(selection.side);
    });

    const finalSelections: Array<{
      modifierId: number;
      value: any;
      preference: string;
      side: SideType;
    }> = [];

    grouped.forEach((g) => {
      const hasLeft = g.sides.has('Left Half');
      const hasRight = g.sides.has('Right Half');
      if (hasLeft && hasRight) {
        finalSelections.push({
          modifierId: g.modifierId,
          value: g.value,
          preference: g.preference,
          side: 'Full',
        });
      } else if (hasLeft) {
        finalSelections.push({
          modifierId: g.modifierId,
          value: g.value,
          preference: g.preference,
          side: 'Left Half',
        });
      } else if (hasRight) {
        finalSelections.push({
          modifierId: g.modifierId,
          value: g.value,
          preference: g.preference,
          side: 'Right Half',
        });
      }
    });

    // Clear all existing parent selections first (children removed by reducer).
    Object.entries(modifiers || {}).forEach(([modifierKey, modState]: any) => {
      const modifierId = Number(modifierKey);
      const values = modState?.modifersValues || [];
      values
        .filter((v: any) => Number(v.parentId || 0) === 0)
        .forEach((parent: any) => {
          dispatch(
            removeModifierValue({
              id: parent.id,
              modifierId,
            }),
          );
        });
    });

    const dealToppingForSplit =
      getDealToppingFreeAllowance(productForDealTopping) > 0;

    // Set first cheese/sauce free per side (left/right separately) — non-deal split only.
    const freeBySide = {
      'Left Half': { cheese: false, sauce: false },
      'Right Half': { cheese: false, sauce: false },
    } as Record<
      'Left Half' | 'Right Half',
      { cheese: boolean; sauce: boolean }
    >;

    finalSelections.forEach((selection) => {
      const sideVariant =
        (selection.value?.variants || []).find(
          (v: any) => String(v.side) === selection.side,
        ) ||
        (selection.value?.variants || []).find(
          (v: any) => String(v.side) === 'Full',
        );

      if (!sideVariant) return;

      const parentName = String(sideVariant?.name || '');
      const catalogPrice = Number(sideVariant?.salePrice || 0);
      let salePrice = catalogPrice;

      if (
        !dealToppingForSplit &&
        (selection.side === 'Left Half' || selection.side === 'Right Half')
      ) {
        const lower = parentName.toLowerCase();
        if (lower.includes('cheese') && !freeBySide[selection.side].cheese) {
          salePrice = 0;
          freeBySide[selection.side].cheese = true;
        } else if (
          lower.includes('sauce') &&
          !freeBySide[selection.side].sauce
        ) {
          salePrice = 0;
          freeBySide[selection.side].sauce = true;
        }
      }

      dispatch(
        addModifierValueDirectly({
          value: {
            id: sideVariant.modifierValueId,
            name: sideVariant.name,
            parentId: 0,
            modifierValueId: sideVariant.modifierValueId,
            originalSalePrice: catalogPrice,
            salePrice,
          },
          modifierId: selection.modifierId,
        }),
      );

      const prefSub =
        (sideVariant?.subValues || []).find(
          (s: any) => normalizePrefName(s?.name) === selection.preference,
        ) ||
        (sideVariant?.subValues || []).find(
          (s: any) => normalizePrefName(s?.name) === 'regular',
        );

      if (prefSub) {
        const prefList = Number(prefSub.salePrice ?? 0);
        dispatch(
          addModifierValueDirectly({
            value: {
              id: prefSub.modifierValueId ?? prefSub.modifierValueId,
              modifierValueId: prefSub.modifierValueId ?? prefSub.id,
              modifierId: prefSub.modifierId,
              name: prefSub.name,
              position: prefSub.position,
              originalSalePrice: prefList,
              salePrice: prefList,
              hasSubValues: prefSub.hasSubValues,
              parentId: prefSub.parentId,
              productId: prefSub.productId,
              variantId: prefSub.variantId,
              isCompulsory: prefSub.isCompulsory,
            },
            modifierId: selection.modifierId,
          }),
        );
      }
    });

    if (dealToppingForSplit) {
      dispatch(recomputePizzaModifierPrices());
    }
  };

  const applyBringWholeSelections = (apiResp: any) => {
    const compulsoryModifiers = apiResp?.compulsoryModifiers || [];
    const wholeSelections: Array<{
      modifierId: number;
      value: any;
      preference: string;
    }> = [];

    compulsoryModifiers.forEach((apiModifier: any) => {
      const apiModifierName = normalizeBaseName(apiModifier?.name || '');
      const localModifier = formattedModifiers.find(
        (m: any) => normalizeBaseName(m?.name || '') === apiModifierName,
      );
      if (!localModifier) return;

      (apiModifier?.modifierValues || []).forEach((apiValue: any) => {
        const baseName = normalizeBaseName(apiValue?.name || '');
        const localValue = (localModifier?.modifierValues || []).find(
          (v: any) => normalizeBaseName(v?.name || '') === baseName,
        );
        if (!localValue) return;

        const compulsorySub =
          (apiValue?.subValues || []).find(
            (s: any) => Number(s?.isCompulsory) === 1,
          ) ||
          apiValue?.subValues?.find(
            (s: any) => normalizePrefName(s?.name) === 'regular',
          );

        wholeSelections.push({
          modifierId: Number(localModifier.id),
          value: localValue,
          preference: normalizePrefName(compulsorySub?.name || 'regular'),
        });
      });
    });

    const replacementModifiers: Record<string, any> = {};

    wholeSelections.forEach((selection) => {
      const localModifier = formattedModifiers.find(
        (m: any) => Number(m.id) === Number(selection.modifierId),
      );
      if (!localModifier) return;
      const fullVariant =
        (selection.value?.variants || []).find(
          (v: any) => String(v.side) === 'Full',
        ) || (selection.value?.variants || [])[0];

      if (!fullVariant) return;

      const catalogPrice = Number(fullVariant?.salePrice || 0);
      const modKey = String(selection.modifierId);
      if (!replacementModifiers[modKey]) {
        replacementModifiers[modKey] = {
          id: localModifier.id,
          modifierId: localModifier.id,
          name: localModifier.name,
          compulsory: localModifier.compulsory,
          allowedSelection: localModifier.maxSelectionAllowed,
          compulsoryCount: localModifier.compulsoryCount,
          modifersValues: [],
          selectedCount: 0,
        };
      }
      replacementModifiers[modKey].modifersValues.push({
        id: fullVariant.modifierValueId,
        name: fullVariant.name,
        modifierValueId: fullVariant.modifierValueId,
        parentId: 0,
        originalSalePrice: catalogPrice,
        salePrice: catalogPrice,
      });
      replacementModifiers[modKey].selectedCount += 1;

      const prefSub =
        (fullVariant?.subValues || []).find(
          (s: any) => normalizePrefName(s?.name) === selection.preference,
        ) ||
        (fullVariant?.subValues || []).find(
          (s: any) => normalizePrefName(s?.name) === 'regular',
        );

      if (prefSub) {
        const prefList = Number(prefSub.salePrice ?? 0);
        replacementModifiers[modKey].modifersValues.push({
          id: prefSub.modifierValueId ?? prefSub.modifierValueId,
          modifierValueId: prefSub.modifierValueId ?? prefSub.id,
          modifierId: prefSub.modifierId,
          name: prefSub.name,
          position: prefSub.position,
          originalSalePrice: prefList,
          salePrice: prefList,
          hasSubValues: prefSub.hasSubValues,
          parentId: prefSub.parentId,
          productId: prefSub.productId,
          variantId: prefSub.variantId,
          isCompulsory: prefSub.isCompulsory,
        });
      }
    });

    // Replace current modifiers with incoming whole-selection set.
    dispatch(seedDefaultModifiers(replacementModifiers));
    // Always re-run pricing so deal free/half rules are applied from one place.
    dispatch(recomputePizzaModifierPrices());
  };

  const removeModifierDirectly = (modifier: any, value: any) => {
    const modifierId = modifier.id;
    const selectedValues = modifiers?.[`${modifierId}`]?.modifersValues || [];
    const selectedParentIds = new Set(
      selectedValues
        .filter((v: any) => Number(v.parentId || 0) === 0)
        .map((v: any) => Number(v.id)),
    );
    const candidateParentIds = (value?.variants || [])
      .map((variantRow: any) => Number(variantRow?.modifierValueId))
      .filter((id: number) => Number.isFinite(id));
    candidateParentIds.forEach((parentId: number) => {
      if (!selectedParentIds.has(parentId)) return;
      dispatch(removeModifierValue({ id: parentId, modifierId }));
    });
    dispatch(recomputePizzaModifierPrices());
  };

  const buildProductsByCategoryOrderArgs = () => {
    const baseArgs: Record<string, unknown> = {};
    if (
      orderType === ORDER_TYPE.Delivery &&
      orderSourceType === ORDER_SOURCE_TYPE.OTHER
    ) {
      baseArgs.orderSourceId = orderSoruceId;
    } else {
      baseArgs.orderType = orderType === ORDER_TYPE.Collection ? 2 : orderType;
    }
    return baseArgs;
  };

  const loadBringProducts = async () => {
    const orderArgs = buildProductsByCategoryOrderArgs();

    setIsBringProductsLoading(true);

    try {
      let categorySources =
        categories?.length > 0
          ? (categories as any[]).map((cat) => ({
              categoryId: Number(cat.id),
              itemGroupId: Number(itemGroup?.id),
            }))
          : [];

      // Deal fallback: source IDs from selected ProductState (deal item carries correct ids).
      if (!categorySources.length) {
        const fallbackItemGroupId = Number(product?.itemGroupId ?? 0);
        if (fallbackItemGroupId > 0) {
          const fetchedCats = await dispatch(
            menuMasterSlaveApi.endpoints.fetchCategory.initiate(
              fallbackItemGroupId,
            ),
          ).unwrap();
          categorySources = (fetchedCats || []).map((cat: any) => ({
            categoryId: Number(cat.id),
            itemGroupId: fallbackItemGroupId,
          }));
        }
      }

      // Final fallback: selected product's own category/item-group pair.
      if (!categorySources.length) {
        const productCategoryId = Number(product?.categoryId ?? 0);
        const productItemGroupId = Number(product?.itemGroupId ?? 0);
        if (productCategoryId > 0 && productItemGroupId > 0) {
          categorySources = [
            {
              categoryId: productCategoryId,
              itemGroupId: productItemGroupId,
            },
          ];
        }
      }

      if (!categorySources.length) {
        setBringProducts([]);
        return;
      }

      const requests = categorySources.map((src) =>
        fetchProductsByCategory({
          categoryId: src.categoryId,
          itemGroupId: src.itemGroupId,
          ...orderArgs,
        } as any).unwrap(),
      );
      const allResults = await Promise.all(requests);
      const flattened = allResults.flatMap((arr: any) => arr || []);
      const filtered = flattened.filter(
        (p: any) => p?.hasVariants && !norm(p?.name ?? '').includes('calzone'),
      );
      const uniqueMap = new Map<number, any>();
      filtered.forEach((p: any) => {
        if (!uniqueMap.has(p.id)) uniqueMap.set(p.id, p);
      });
      setBringProducts(Array.from(uniqueMap.values()));
    } catch {
      setBringProducts([]);
    } finally {
      setIsBringProductsLoading(false);
    }
  };

  const openBringRightModal = async (mode: 'whole' | 'right' = 'right') => {
    setBringModalMode(mode);
    setShowBringModal(true);
    await loadBringProducts();
  };

  const modifierGridClassName =
    'grid grid-cols-3 gap-1 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 min-[1800px]:gap-2';

  return (
    <div className="relative h-full flex flex-col bg-white">
      {showModifiersList ? (
        <div className="shrink-0 flex gap-1 bg-gray-200 py-4">
          {/* 3 Side buttons — invisible for calzone but still occupy space */}
          {[
            { key: 'Full', label: 'Whole' },
            { key: 'Left Half', label: 'Left' },
            { key: 'Right Half', label: 'Right' },
          ].map((side) => {
            const active = activeSide === side.key;
            return (
              <button
                key={side.key}
                type="button"
                disabled={isCalzone}
                onClick={() => {
                  if (isCalzone) return;
                  setActiveSide(side.key as SideType);
                }}
                className={[
                  'flex flex-1 min-h-[92px] min-[1800px]:min-h-[120px] items-center justify-center rounded-md px-1.5 py-2 text-center text-[13px] font-bold leading-tight transition-colors',
                  isCalzone
                    ? 'invisible'
                    : active
                      ? 'bg-sky-500 text-white shadow-sm hover:bg-sky-600 active:bg-sky-700'
                      : 'bg-sky-50 text-sky-950 hover:bg-sky-100',
                ].join(' ')}
              >
                {side.label}
              </button>
            );
          })}

          {/* Divider */}
          <div
            className={`mx-0.5 w-px self-stretch bg-gray-400 ${isCalzone ? 'invisible' : ''}`}
          />

          {/* 4 Preference buttons */}
          {[
            { label: 'Regular', key: 'regular' },
            { label: 'Light', key: 'light' },
            { label: 'Extra', key: 'extra' },
            { label: 'Double', key: 'double' },
          ].map((pref) => {
            const isActive = activePref === pref.key;
            return (
              <button
                key={pref.label}
                type="button"
                onClick={() => setActivePref(pref.key)}
                className={[
                  'flex flex-1 min-h-[92px] min-[1800px]:min-h-[120px] items-center justify-center rounded-md px-1.5 py-2 text-center text-[13px] font-bold leading-tight transition-colors',
                  isActive
                    ? 'bg-amber-500 text-white shadow-sm hover:bg-amber-600 active:bg-amber-700'
                    : 'bg-amber-50 text-amber-950 hover:bg-amber-100',
                ].join(' ')}
              >
                {pref.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto space-y-1 [@media(min-width:1400px)_and_(max-width:1700px)]:space-y-0.5 min-[1800px]:space-y-1.5">
        {variantSection ? (
          <div className="min-w-0">{variantSection}</div>
        ) : null}

        {toppingsSection}

        {showModifiersList ? (
          flatModifierEntries.length > 0 || showBringRightInGrid ? (
            <ul className={modifierGridClassName}>
              {orderedModifierItems.map((item) => {
                if (item.type === 'bringWhole') {
                  const onlyBringButtons =
                    flatModifierEntries.length === 0 && showBringRightInGrid;
                  return (
                    <li
                      key="bring-whole"
                      className="min-w-0 overflow-hidden rounded-md border-2 border-violet-800 bg-violet-600 shadow-sm ring-1 ring-violet-500/40"
                      style={
                        onlyBringButtons
                          ? { gridColumnStart: modifierGridCols - 1 }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => openBringRightModal('whole')}
                        className="flex min-h-[92px] w-full cursor-pointer select-none flex-col items-center justify-center gap-1 px-1 py-1 text-center text-[11px] font-bold leading-tight text-white transition-colors hover:bg-violet-700 active:bg-violet-800 min-[1800px]:min-h-[120px] min-[1800px]:px-1.5 min-[1800px]:py-1.5 min-[1800px]:text-sm"
                      >
                        Bring Whole
                      </button>
                    </li>
                  );
                }

                if (item.type === 'bringRight') {
                  const onlyBringButtons =
                    flatModifierEntries.length === 0 && showBringRightInGrid;
                  return (
                    <li
                      key="bring-right"
                      className="min-w-0 overflow-hidden rounded-md border-2 border-violet-800 bg-violet-600 shadow-sm ring-1 ring-violet-500/40"
                      style={
                        onlyBringButtons
                          ? { gridColumnStart: modifierGridCols }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => openBringRightModal('right')}
                        className="flex min-h-[92px] w-full cursor-pointer select-none flex-col items-center justify-center gap-1 px-1 py-1 text-center text-[11px] font-bold leading-tight text-white transition-colors hover:bg-violet-700 active:bg-violet-800 min-[1800px]:min-h-[120px] min-[1800px]:px-1.5 min-[1800px]:py-1.5 min-[1800px]:text-sm"
                      >
                        Bring Right
                      </button>
                    </li>
                  );
                }

                const { modifier, value } = item;
                const selectedVariantInfo = value.variants?.find((v: any) =>
                  Object.values(modifiers)?.some((mod: any) =>
                    mod.modifersValues?.some(
                      (val: any) => val.id === v.modifierValueId,
                    ),
                  ),
                );
                const isSelected = !!selectedVariantInfo;
                const chipTheme = getModifierChipColors(modifier);

                return (
                  <li
                    key={`${modifier.id}-${value.id}`}
                    className={`min-w-0 overflow-hidden rounded-md border-2 transition-all duration-150 ${
                      isSelected
                        ? 'border-green-300 ring-2 ring-green-200/70 shadow-[0_0_22px_6px_rgba(0,230,118,0.65),0_4px_14px_rgba(0,0,0,0.2)]'
                        : 'border-transparent shadow-sm hover:border-[#2E76BE] hover:shadow-md'
                    }`}
                    style={
                      isSelected
                        ? {
                            background: `
                        repeating-linear-gradient(
                          135deg,
                          rgba(255,255,255,0.09) 0px,
                          rgba(255,255,255,0.09) 3px,
                          transparent 3px,
                          transparent 10px
                        ),
                        radial-gradient(ellipse at 50% 40%, #a7ffca 0%, #00e676 30%, #00c853 55%, #005a22 100%)
                      `.replace(/\s+/g, ' '),
                          }
                        : { backgroundColor: chipTheme.bg }
                    }
                  >
                    <div
                      className="relative flex min-h-[92px] cursor-pointer select-none items-center justify-between gap-1 px-1 py-1 min-[1800px]:min-h-[120px] min-[1800px]:gap-1.5 min-[1800px]:px-1.5 min-[1800px]:py-1.5"
                      onClick={() => {
                        if (isSelected) {
                          removeModifierDirectly(modifier, value);
                        } else {
                          const sideExists = value.variants?.some(
                            (v: any) => v.side === activeSide,
                          );
                          if (sideExists) {
                            togglePizzaPart({
                              modifierValue: value,
                              compulsoryCount: modifier.compulsoryCount,
                              selectedVariantInfo: null,
                              modifierId: modifier.id,
                              modifierName: modifier.name,
                              selectionType: activeSide,
                              preferredSubValueName: activePref,
                            });
                          } else {
                            handleToggle({
                              modifierValue: value,
                              compulsoryCount: modifier.compulsoryCount,
                              selectedVariantInfo: null,
                              modifier,
                            });
                          }
                          setActivePref('regular');
                        }
                      }}
                    >
                      {/* glossy sheen overlay */}
                      {isSelected ? (
                        <span
                          className="pointer-events-none absolute inset-0 rounded-[4px]"
                          style={{
                            background:
                              'linear-gradient(170deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.08) 45%, rgba(0,0,0,0.06) 100%)',
                          }}
                        />
                      ) : null}
                      <span
                        className={`relative min-w-0 flex-1 pr-0.5 font-black leading-tight break-words line-clamp-4 text-center min-[1800px]:leading-snug min-[1800px]:line-clamp-5 ${
                          isSelected
                            ? 'text-[15px] drop-shadow-sm'
                            : 'text-[14px]'
                        }`}
                        style={{ color: isSelected ? '#002d0f' : chipTheme.fg }}
                      >
                        {value.showName || value.name}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-6 text-center text-gray-500">
              No modifiers available
            </div>
          )
        ) : null}
      </div>

      {showBringModal ? (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[980px] rounded-md border border-gray-300 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <h3 className="text-sm font-semibold text-[#2E2E2E]">
                {bringModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowBringModal(false)}
                className="rounded px-2 py-1 text-xs font-semibold text-[#2E2E2E] hover:bg-gray-100"
              >
                Close
              </button>
            </div>
            <div className="p-3">
              {isBringProductsLoading ? (
                <div className="text-sm text-gray-500">Loading products...</div>
              ) : bringProducts.length > 0 ? (
                <ul className="grid grid-cols-3 gap-0.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                  {bringProducts.map((prod: any) => {
                    const theme = getCategoryColorTheme(
                      String(prod?.categoryName ?? ''),
                    );
                    const tileStyle = !theme.isDefault
                      ? {
                          backgroundColor: theme.bg,
                          color: theme.fg,
                        }
                      : undefined;
                    const dealSlotSubtitle = [
                      prod.optionLabel,
                      prod.variantName,
                    ]
                      .filter(
                        (s: unknown) =>
                          typeof s === 'string' && String(s).trim().length > 0,
                      )
                      .join(' · ');
                    const listKey =
                      bringModalMode === 'whole'
                        ? `${prod.id}-${prod.optionKey ?? 0}-${prod.variantId ?? 0}-${prod.optionLabel ?? ''}`
                        : String(prod.id);

                    return (
                      <li
                        key={listKey}
                        role="button"
                        tabIndex={0}
                        onClick={async () => {
                          const selectionNames = Object.values(
                            variant?.selection || {},
                          )
                            .map((selection: any) =>
                              String(selection?.name || '').trim(),
                            )
                            .filter((name: string) => name.length > 0);

                          if (!selectionNames.length) {
                            showAlert('Please select variant options first.');
                            return;
                          }

                          try {
                            const response =
                              await fetchRightModifiersFromSelection({
                                productId: Number(prod.id),
                                selectionNames,
                              }).unwrap();
                            if (bringModalMode === 'whole') {
                              applyBringWholeSelections(response);
                            } else {
                              applyBringRightSelections(response);
                            }
                            setShowBringModal(false);
                          } catch (error: any) {
                            console.log(error);

                            showAlert(
                              error?.data?.message ||
                                'Failed to fetch bring right data.',
                            );
                          }
                        }}
                        onKeyDown={async (e) => {
                          if (e.key !== 'Enter' && e.key !== ' ') return;
                          e.preventDefault();
                          const selectionNames = Object.values(
                            variant?.selection || {},
                          )
                            .map((selection: any) =>
                              String(selection?.name || '').trim(),
                            )
                            .filter((name: string) => name.length > 0);
                          if (!selectionNames.length) return;
                          try {
                            const response =
                              await fetchRightModifiersFromSelection({
                                productId: Number(prod.id),
                                selectionNames,
                              }).unwrap();
                            if (bringModalMode === 'whole') {
                              applyBringWholeSelections(response);
                            } else {
                              applyBringRightSelections(response);
                            }
                            setShowBringModal(false);
                          } catch {}
                        }}
                        className="min-h-[52px] cursor-pointer rounded border border-gray-200 bg-[#F8FAFC] px-2.5 py-2 text-sm font-medium text-[#2E2E2E] leading-snug flex flex-col items-stretch justify-center gap-0.5 hover:border-violet-500/60"
                        style={tileStyle}
                      >
                        <span className="line-clamp-2">{prod.name}</span>
                        {dealSlotSubtitle ? (
                          <span
                            className="line-clamp-2 text-[11px] font-normal opacity-90"
                            style={
                              !theme.isDefault ? { color: theme.fg } : undefined
                            }
                          >
                            {dealSlotSubtitle}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="text-sm text-gray-500">
                  No matching products found.
                </div>
              )}
              {isBringRightLoading ? (
                <div className="mt-2 text-xs text-gray-500">
                  Fetching data...
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
export default CustomModifiersScreen;
