import { useEffect, useState } from 'react';
import { useAppSelector } from './useRedux';
import { useFetchModifiersQuery } from './masterSlaveHooksSlices/menu/menu.api';
import { recomputePizzaModifierPricesInState } from 'renderer/screens/menu/menu.helper';

// ── Shared pure utilities (also imported by VariantCard for migration) ────────

/**
 * Extracts the variant type prefix from a size option or variant name.
 * e.g. "Gluten Free Small (6 slices)" → "Gluten Free"
 *      "Small"                        → ""
 */
export const extractSizePrefix = (name: string): string => {
  const sizeWords = ['Small', 'Medium', 'XLarge', 'Large', 'Party'];
  for (const sizeWord of sizeWords) {
    if (String(name || '').includes(sizeWord)) {
      return String(name).split(sizeWord)[0].trim();
    }
  }
  return '';
};

export const parseModifierIds = (val: any): number[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(Number).filter((n) => !isNaN(n));
  return String(val)
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => !isNaN(n));
};

/**
 * Filters modifiersListing to the subset belonging to targetVariant and builds
 * the nested { modifierValues: [{ ...parent, subValues: [...] }] } structure
 * expected by createResizedModifiers / buildDefaultModifiersFromApi.
 */
export const buildVariantModifierData = (
  modifiersListing: any[],
  targetVariant: any,
): any[] => {
  if (!targetVariant || !modifiersListing?.length) return [];
  const modifierValueIds = parseModifierIds(targetVariant.modifierValueIds);
  const compulsoryIds = parseModifierIds(targetVariant.compulsoryModifiers);
  if (!modifierValueIds.length) return [];

  const result: any[] = [];
  for (const modifier of modifiersListing) {
    const flatValues: any[] = modifier.modifierValues || [];
    const relevantParents = flatValues.filter(
      (v: any) =>
        v.parentId === 0 && modifierValueIds.includes(v.modifierValueId),
    );
    if (!relevantParents.length) continue;

    const modifierValues = relevantParents.map((parent: any) => {
      const subValues = flatValues
        .filter((v: any) => v.parentId === parent.modifierValueId)
        .map((sub: any) => ({
          ...sub,
          isCompulsory: compulsoryIds.includes(sub.modifierValueId) ? 1 : 0,
        }));
      return {
        ...parent,
        subValues,
        isCompulsory: compulsoryIds.includes(parent.modifierValueId) ? 1 : 0,
      };
    });

    result.push({ ...modifier, modifierValues });
  }
  return result;
};

/**
 * Remaps currentModifiers selections onto apiData (a new variant's modifier listing).
 * Matches modifier groups by base name (strips variant type prefix + size words), then
 * re-IDs each selected value/sub-value using the new variant's pricing data.
 *
 * @param options.currentPrefix  Variant type prefix of the SOURCE variant (e.g. "Gluten Free")
 * @param options.targetPrefix   Variant type prefix of the TARGET variant (e.g. "Gluten Free")
 */
export const createResizedModifiers = (
  apiData: any[],
  currentModifiers: Record<string, any>,
  options?: { currentPrefix?: string; targetPrefix?: string },
): Record<string, any> => {
  if (!apiData || !Array.isArray(apiData) || apiData.length === 0) return {};
  if (!currentModifiers || Object.keys(currentModifiers).length === 0)
    return {};

  const sizeWords = ['Small', 'Medium', 'XLarge', 'Large', 'Party'];

  const getBaseModifierName = (name: string): string => {
    if (!name) return '';
    let baseName = name.trim();
    let foundSize = '';
    let sizeIndex = -1;
    for (const sizeWord of sizeWords) {
      const index = baseName.toLowerCase().indexOf(sizeWord.toLowerCase());
      if (index !== -1) {
        foundSize = sizeWord;
        sizeIndex = index;
        break;
      }
    }
    if (sizeIndex === -1) return baseName;
    let sizeEndIndex = sizeIndex + foundSize.length;
    const afterSize = baseName.substring(sizeEndIndex);
    const parenMatch = afterSize.match(/^\s*\([^)]*\)/);
    if (parenMatch) sizeEndIndex += parenMatch[0].length;
    if (sizeEndIndex >= baseName.length - 1) {
      baseName = baseName.substring(0, sizeIndex).trim();
    } else {
      baseName = baseName.substring(sizeEndIndex).trim().replace(/\s+/g, ' ');
    }
    return baseName;
  };

  /** Strip the variant type prefix (e.g. "Gluten Free") then strip size words. */
  const normalizeForCompare = (name: string, prefix: string): string => {
    if (!name) return '';
    let n = name.trim();
    if (prefix && n.toLowerCase().startsWith(prefix.toLowerCase())) {
      n = n.substring(prefix.length).trim();
    }

    return getBaseModifierName(n);
  };

  const currentPrefix = options?.currentPrefix ?? '';
  const targetPrefix = options?.targetPrefix ?? '';

  const findMatchingModifier = (
    reduxModifier: any,
    apiModifiers: any[],
  ): any => {
    if (!apiModifiers || !Array.isArray(apiModifiers)) return null;
    const baseName = normalizeForCompare(reduxModifier.name, currentPrefix);

    return apiModifiers.find((apiMod) => {
      if (!apiMod?.name) return false;
      return normalizeForCompare(apiMod.name, targetPrefix) === baseName;
    });
  };

  const newModifiers: Record<string, any> = {};

  Object.values(currentModifiers).forEach((reduxModifier: any) => {
    const matchingApiModifier = findMatchingModifier(reduxModifier, apiData);

    if (
      !matchingApiModifier ||
      !Array.isArray(matchingApiModifier.modifierValues)
    )
      return;

    // If no values are selected, still migrate the modifier shell so the new
    // variant has it present (with empty selection).
    if (!reduxModifier?.modifersValues?.length) {
      newModifiers[`${matchingApiModifier.id}`] = {
        id: matchingApiModifier.id,
        modifierId: matchingApiModifier.id,
        name: matchingApiModifier.name,
        compulsory: matchingApiModifier.compulsory || reduxModifier.compulsory,
        allowedSelection:
          matchingApiModifier.maxSelectionAllowed ||
          reduxModifier.allowedSelection,
        modifersValues: [],
      };
      return;
    }

    const modifierName = matchingApiModifier.name || reduxModifier.name || '';
    const isCheeseOrSauce =
      modifierName.toLowerCase().includes('cheese') ||
      modifierName.toLowerCase().includes('sauces');
    const newModifierValues: any[] = [];
    let hasFreeParentValue = false;

    reduxModifier.modifersValues
      .filter((val: any) => val.parentId === 0)
      .forEach((reduxValue: any) => {
        if (!reduxValue) return;
        const apiParentValue = matchingApiModifier.modifierValues.find(
          (apiVal: any) =>
            apiVal.parentId === 0 &&
            normalizeForCompare(apiVal.name, targetPrefix) ===
              normalizeForCompare(reduxValue.name, currentPrefix),
        );
        if (!apiParentValue) return;

        const apiParentId = apiParentValue.modifierValueId;
        const parentListPrice = Number(apiParentValue.salePrice) || 0;
        let parentSalePrice = parentListPrice;
        if (isCheeseOrSauce && !hasFreeParentValue) {
          parentSalePrice = 0;
          hasFreeParentValue = true;
        }

        newModifierValues.push({
          id: apiParentId,
          name: apiParentValue.name,
          originalSalePrice: parentListPrice,
          salePrice: parentSalePrice,
          parentId: 0,
        });

        reduxModifier.modifersValues
          .filter((val: any) => val.parentId === reduxValue.id)
          .forEach((reduxSubValue: any) => {
            if (!apiParentValue.subValues) return;
            const matchingSubValue = apiParentValue.subValues.find(
              (sub: any) =>
                normalizeForCompare(sub.name, targetPrefix) ===
                normalizeForCompare(reduxSubValue.name, currentPrefix),
            );
            if (!matchingSubValue) return;
            const subListPrice = Number(matchingSubValue.salePrice) || 0;
            newModifierValues.push({
              id: matchingSubValue.modifierValueId,
              name: matchingSubValue.name,
              originalSalePrice: subListPrice,
              salePrice: subListPrice,
              parentId: apiParentId,
              modifierValueId: matchingSubValue.modifierValueId,
            });
          });
      });

    if (newModifierValues.length > 0) {
      newModifiers[`${matchingApiModifier.id}`] = {
        id: matchingApiModifier.id,
        modifierId: matchingApiModifier.id,
        name: matchingApiModifier.name,
        compulsory: matchingApiModifier.compulsory || reduxModifier.compulsory,
        allowedSelection:
          matchingApiModifier.maxSelectionAllowed ||
          reduxModifier.allowedSelection,
        modifersValues: newModifierValues,
      };
    }
  });

  return newModifiers;
};

// ─────────────────────────────────────────────────────────────────────────────

const useUpsizeProduct = () => {
  const { variantOptions, variantData, currentSelection } = useAppSelector(
    (state) => state.menu,
  );
  const { data: modifiersListing } = useFetchModifiersQuery({});

  const { variant, product, modifiers } = currentSelection;
  const [upSizeVariant, setUpSizeVariant] = useState<any>(null);
  const [upSizePrice, setUpSizePrice] = useState<number>(0);
  const [downSizeVariant, setDownSizeVariant] = useState<any>(null);
  const [downSizePrice, setDownSizePrice] = useState<number>(0);

  const sumModifierSalePrices = (mods: Record<string, any> | undefined) =>
    Object.values(mods || {}).reduce((total: number, modifier: any) => {
      if (!modifier?.modifersValues?.length) return total;
      return (
        total +
        modifier.modifersValues.reduce(
          (sum: number, value: any) => sum + (Number(value?.salePrice) || 0),
          0,
        )
      );
    }, 0);

  useEffect(() => {
    if (
      !variant?.selection ||
      !variantOptions?.length ||
      !variantData?.length
    ) {
      setUpSizeVariant(null);
      setDownSizeVariant(null);
      return;
    }

    // 1️⃣ Find Size group (variantValueId: 59)
    const sizeGroup = variantOptions.find((opt: any) => opt.title === 'Size');
    if (!sizeGroup?.data?.length) {
      setUpSizeVariant(null);
      setDownSizeVariant(null);
      return;
    }

    // 2️⃣ Flatten size options
    const sizeOptions = sizeGroup.data.flat();
    if (!sizeOptions.length) {
      setUpSizeVariant(null);
      setDownSizeVariant(null);
      return;
    }

    // 3️⃣ Find current selected size from variant.selection
    // Size has variantValueId: 59
    const sizeVariantValueId = sizeGroup.data[0]?.[0]?.variantValueId;
    const currentSizeSelection = variant?.selection[sizeVariantValueId];

    if (!currentSizeSelection) {
      setUpSizeVariant(null);
      setDownSizeVariant(null);
      return;
    }

    // 4️⃣ Find current size option by originalValueId (not id, as id can vary)
    const currentSizeOption = sizeOptions.find(
      (opt: any) =>
        opt.originalValueId === currentSizeSelection.originalValueId,
    );

    if (!currentSizeOption) {
      setUpSizeVariant(null);
      setDownSizeVariant(null);
      return;
    }

    // 4.5️⃣ Extract prefix from current size name (e.g., "Gluten Free" from "Gluten Free Small (6 slices)")
    const extractSizePrefix = (sizeName: string): string => {
      const sizeWords = ['Small', 'Medium', 'XLarge', 'Large', 'Party'];
      for (const sizeWord of sizeWords) {
        if (sizeName.includes(sizeWord)) {
          const prefix = sizeName.split(sizeWord)[0].trim();
          return prefix;
        }
      }
      return ''; // Simple variant (no prefix)
    };

    const currentSizePrefix = extractSizePrefix(currentSizeOption.name);
    const isDynamicVariant = currentSizePrefix !== '';

    // 5️⃣ Filter size options based on variant type
    let filteredSizeOptions = sizeOptions;
    if (isDynamicVariant) {
      // For dynamic variants, only include sizes with the same prefix
      filteredSizeOptions = sizeOptions.filter((opt: any) => {
        const optPrefix = extractSizePrefix(opt.name);
        return optPrefix === currentSizePrefix;
      });
    } else {
      // For simple variants, only include sizes without prefix
      filteredSizeOptions = sizeOptions.filter((opt: any) => {
        const optPrefix = extractSizePrefix(opt.name);
        return optPrefix === '';
      });
    }

    if (filteredSizeOptions.length === 0) {
      setUpSizeVariant(null);
      setDownSizeVariant(null);
      return;
    }

    // 6️⃣ Find next size option in the filtered array
    const currentIndex = filteredSizeOptions.findIndex(
      (opt: any) => opt.originalValueId === currentSizeOption.originalValueId,
    );

    if (
      currentIndex === -1 ||
      currentIndex === filteredSizeOptions.length - 1
    ) {
      setUpSizeVariant(null);
    } else {
      const nextSizeOption = filteredSizeOptions[currentIndex + 1];
      if (nextSizeOption) {
        // 7️⃣ Get all other selections (non-size) for upsize
        const otherSelectionsForUp = Object.entries(variant.selection)
          .filter(
            ([key, sel]: [string, any]) =>
              sel.variantValueId !== sizeVariantValueId,
          )
          .map(([key, sel]: [string, any]) => sel);

        const matchedUpVariant = variantData.find((v: any) => {
          const variantValues = v.variantValues || [];
          const hasNextSize = variantValues.some(
            (val: any) =>
              val.originalValueId === nextSizeOption.originalValueId &&
              val.variantValueId === sizeVariantValueId,
          );
          if (!hasNextSize) return false;
          if (otherSelectionsForUp.length === 0) {
            return (
              variantValues.length === 1 &&
              variantValues[0].originalValueId ===
                nextSizeOption.originalValueId &&
              variantValues[0].variantValueId === sizeVariantValueId
            );
          }
          return otherSelectionsForUp.every((currentSel: any) =>
            variantValues.some(
              (val: any) =>
                val.originalValueId === currentSel.originalValueId &&
                val.variantValueId === currentSel.variantValueId,
            ),
          );
        });
        setUpSizeVariant(matchedUpVariant || null);
        if (matchedUpVariant) {
          // fetchModifiers(
          //   { productId: product.id, variantId: matchedUpVariant.id },
          //   true,
          // );
        }
      } else {
        setUpSizeVariant(null);
      }
    }

    // Downsize: find previous size when currentIndex > 0
    if (currentIndex <= 0) {
      setDownSizeVariant(null);
    } else {
      const prevSizeOption = filteredSizeOptions[currentIndex - 1];
      if (prevSizeOption) {
        const otherSelectionsForDown = Object.entries(variant.selection)
          .filter(
            ([key, sel]: [string, any]) =>
              sel.variantValueId !== sizeVariantValueId,
          )
          .map(([key, sel]: [string, any]) => sel);

        const matchedDownVariant = variantData.find((v: any) => {
          const variantValues = v.variantValues || [];
          const hasPrevSize = variantValues.some(
            (val: any) =>
              val.originalValueId === prevSizeOption.originalValueId &&
              val.variantValueId === sizeVariantValueId,
          );
          if (!hasPrevSize) return false;
          if (otherSelectionsForDown.length === 0) {
            return (
              variantValues.length === 1 &&
              variantValues[0].originalValueId ===
                prevSizeOption.originalValueId &&
              variantValues[0].variantValueId === sizeVariantValueId
            );
          }
          return otherSelectionsForDown.every((currentSel: any) =>
            variantValues.some(
              (val: any) =>
                val.originalValueId === currentSel.originalValueId &&
                val.variantValueId === currentSel.variantValueId,
            ),
          );
        });
        setDownSizeVariant(matchedDownVariant || null);
        if (matchedDownVariant) {
          // fetchModifiersDownsize(
          //   {
          //     productId: product.id,
          //     variantId: matchedDownVariant.id,
          //   },
          //   true,
          // );
        }
      } else {
        setDownSizeVariant(null);
      }
    }
  }, [variant, variantOptions, variantData]);

  const listing = modifiersListing || [];
  const currentPrefix = extractSizePrefix(variant?.name ?? '');

  const createUpsizedModifiers = (modifiersSource?: Record<string, any>) =>
    createResizedModifiers(
      buildVariantModifierData(listing, upSizeVariant),
      modifiersSource ?? modifiers,
      {
        currentPrefix,
        targetPrefix: extractSizePrefix(upSizeVariant?.name ?? ''),
      },
    );
  const createDownsizedModifiers = (modifiersSource?: Record<string, any>) =>
    createResizedModifiers(
      buildVariantModifierData(listing, downSizeVariant),
      modifiersSource ?? modifiers,
      {
        currentPrefix,
        targetPrefix: extractSizePrefix(downSizeVariant?.name ?? ''),
      },
    );

  useEffect(() => {
    if (!upSizeVariant || !modifiers || !listing.length) {
      setUpSizePrice(0);
      return;
    }
    const apiData = buildVariantModifierData(listing, upSizeVariant);
    const prefixOpts = {
      currentPrefix,
      targetPrefix: extractSizePrefix(upSizeVariant?.name ?? ''),
    };
    const currentRepriced = recomputePizzaModifierPricesInState(
      JSON.parse(JSON.stringify(modifiers)),
      product,
    );
    const resizedSeed = createResizedModifiers(apiData, modifiers, prefixOpts);
    const resizedRepriced = recomputePizzaModifierPricesInState(
      resizedSeed,
      product,
    );

    const modifierPriceDiff =
      sumModifierSalePrices(resizedRepriced) -
      sumModifierSalePrices(currentRepriced);
    const variantPriceDiff =
      (Number(upSizeVariant?.salePrice) || 0) -
      (Number(variant?.salePrice) || 0);
    setUpSizePrice(Number((variantPriceDiff + modifierPriceDiff).toFixed(2)));
  }, [upSizeVariant, modifiers, modifiersListing, variant?.salePrice, product]);

  useEffect(() => {
    if (!downSizeVariant || !modifiers || !listing.length) {
      setDownSizePrice(0);
      return;
    }
    const apiData = buildVariantModifierData(listing, downSizeVariant);
    const prefixOpts = {
      currentPrefix,
      targetPrefix: extractSizePrefix(downSizeVariant?.name ?? ''),
    };
    const currentRepriced = recomputePizzaModifierPricesInState(
      JSON.parse(JSON.stringify(modifiers)),
      product,
    );
    const resizedSeed = createResizedModifiers(apiData, modifiers, prefixOpts);
    const resizedRepriced = recomputePizzaModifierPricesInState(
      resizedSeed,
      product,
    );

    const modifierPriceDiff =
      sumModifierSalePrices(resizedRepriced) -
      sumModifierSalePrices(currentRepriced);
    const variantPriceDiff =
      (Number(downSizeVariant?.salePrice) || 0) -
      (Number(variant?.salePrice) || 0);
    setDownSizePrice(Number((variantPriceDiff + modifierPriceDiff).toFixed(2)));
  }, [
    downSizeVariant,
    modifiers,
    modifiersListing,
    variant?.salePrice,
    product,
  ]);

  return {
    upSizeVariant,
    upSizePrice,
    isUpsizeModifiersFetching: false,
    downSizeVariant,
    downSizePrice,
    isDownsizeModifiersFetching: false,
    createUpsizedModifiers,
    createDownsizedModifiers,
  };
};

export default useUpsizeProduct;
