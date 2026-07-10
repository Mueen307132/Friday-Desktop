import { useEffect, useRef, useState } from 'react';
import {
  recomputePizzaModifierPrices,
  seedDefaultModifiers,
} from 'renderer/screens/menu/menu.slice';
import { isCheeseOrSaucesModifierName } from 'renderer/screens/menu/menu.helper';
import { sortModifiersForListing } from 'utils/modifierDisplayOrder';
import { useAppDispatch, useAppSelector } from './useRedux';

export const buildDefaultModifiersFromApi = (rows: any[]) => {
  const formattedData: Record<number, any> = {};

  sortModifiersForListing(rows).forEach((modifier: any) => {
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
      if (val.subValues?.length) {
        const compulsorySubValue = val.subValues.find(
          (sub: any) => sub.isCompulsory === 1,
        );

        if (compulsorySubValue) {
          const parentList = Number(val.salePrice ?? 0);
          base.modifersValues.push({
            id: val.modifierValueId,
            name: val.name,
            originalSalePrice: parentList,
            salePrice:
              (modifier.name.includes('Cheese') ||
                modifier.name.includes('Sauces')) &&
              base.selectedCount <= 0
                ? 0
                : val.salePrice,
            parentId: val.parentId,
          });

          const subList = Number(compulsorySubValue.salePrice ?? 0);
          base.modifersValues.push({
            id: compulsorySubValue.modifierValueId,
            modifierValueId: compulsorySubValue.modifierValueId,
            modifierId: compulsorySubValue.modifierId,
            name: compulsorySubValue.name,
            position: compulsorySubValue.position,
            originalSalePrice: subList,
            salePrice: compulsorySubValue.salePrice,
            hasSubValues: compulsorySubValue.hasSubValues,
            parentId: compulsorySubValue.parentId,
            productId: compulsorySubValue.productId,
            variantId: compulsorySubValue.variantId,
            isCompulsory: compulsorySubValue.isCompulsory,
          });

          base.selectedCount += 1;
        }
      } else {
        const directList = Number(val.salePrice ?? 0);
        base.modifersValues.push({
          id: val.modifierValueId,
          name: val.name,
          originalSalePrice: directList,
          salePrice: val.salePrice,
          parentId: val.parentId,
        });
      }
    });
    formattedData[modifier.id] = base;
  });

  return formattedData;
};

/**
 * Seeds Redux modifiers from API data.
 *
 * Seeding rules:
 *   - Skip while `suppressModifierApiAutoSeed` is true (upsize migration or
 *     deal pre-fill already seeded the correct values).
 *   - Skip while `isFetchPending` (RTK Query hasn't returned new-variant data yet).
 *   - In real-edit mode (editedId set, not 'Upsize'), skip the very first seed so
 *     the cart's existing modifier selection is preserved on mount.
 *   - Never re-seed the same `seedKey` twice in a row — prevents stale-data seeds
 *     that can happen when `suppressModifierApiAutoSeed` flips without a key change.
 */
const useFetchAndSeedModifiers = ({
  modifiersData,
  seedKey,
  isFetchPending,
}: {
  modifiersData: any;
  /** e.g. `${productId}-${variantId}` — change whenever modifiers should refresh */
  seedKey: string | number;
  /** When true, RTK Query may still be serving the previous variant's payload */
  isFetchPending?: boolean;
}) => {
  const [finalModifiers, setFinalModifiers] = useState<any>({});
  const { editedId } = useAppSelector((state) => state.cart);
  const suppressModifierApiAutoSeed = useAppSelector(
    (state) => state.menu.suppressModifierApiAutoSeed,
  );
  const dispatch = useAppDispatch();

  /**
   * The last seedKey for which we dispatched `seedDefaultModifiers`.
   * Null means nothing has been seeded yet in this session.
   */
  const lastSeededKey = useRef<string | null>(null);

  /**
   * In real-edit mode we skip the first seed (preserves cart modifiers).
   * Flip to false after the skip fires.
   */
  const skipFirstSeedRef = useRef(false);

  // When a real edit session starts, arm the skip-first guard.
  // When editedId clears (session over), reset everything.
  useEffect(() => {
    if (!editedId) {
      lastSeededKey.current = null;
      skipFirstSeedRef.current = false;
      return;
    }
    const isRealEdit = !String(editedId).includes('Upsize');
    if (isRealEdit) {
      skipFirstSeedRef.current = true;
    }
  }, [editedId]);

  useEffect(() => {
    if (isFetchPending || !modifiersData || !Array.isArray(modifiersData))
      return;

    // Upsize/downsize migration or deal pre-fill: do not overwrite.
    if (suppressModifierApiAutoSeed) return;

    const keyStr = String(seedKey);

    // Real-edit mode: skip the very first fire to keep cart modifiers intact.
    if (skipFirstSeedRef.current) {
      skipFirstSeedRef.current = false;
      lastSeededKey.current = keyStr;
      return;
    }

    // Already seeded this key — don't seed again (prevents double-seed when
    // suppress flag changes without the variant actually changing).
    if (lastSeededKey.current === keyStr) return;

    lastSeededKey.current = keyStr;
    const formattedData = buildDefaultModifiersFromApi(modifiersData);
    dispatch(seedDefaultModifiers(formattedData));
    dispatch(recomputePizzaModifierPrices());
    setFinalModifiers(formattedData);
  }, [
    modifiersData,
    editedId,
    dispatch,
    seedKey,
    isFetchPending,
    suppressModifierApiAutoSeed,
  ]);

  const modifyDataForModifiers = () => {
    if (!modifiersData) return [];

    const transformed = modifiersData.map((modifier: any) => {
      const grouped: Record<string, any> = {};
      const sidesSet = new Set<string>();

      modifier.modifierValues?.forEach((value: any) => {
        // Base name + side; allow spaces around hyphen/en-dash (catalog varies by topping).
        const match = value.name.match(
          /^(.*?)(?:\s*[-–—]\s*(Right Half|Left Half|Full|Small|Large))?\s*$/i,
        );
        const baseName = match?.[1]?.trim() ?? value.name;
        const rawSide = match?.[2] ?? 'Full';
        const sideNorm = String(rawSide).replace(/\s+/g, ' ');
        const side =
          sideNorm.toLowerCase() === 'left half'
            ? 'Left Half'
            : sideNorm.toLowerCase() === 'right half'
              ? 'Right Half'
              : sideNorm.toLowerCase() === 'full'
                ? 'Full'
                : sideNorm.toLowerCase() === 'small'
                  ? 'Small'
                  : sideNorm.toLowerCase() === 'large'
                    ? 'Large'
                    : rawSide;

        // track sides
        sidesSet.add(side);

        if (!grouped[baseName]) {
          grouped[baseName] = {
            id: value.modifierValueId ?? value.id,
            name: baseName,
            modifierId: modifier.id,
            variants: [],
          };
        }

        const showName = baseName;

        grouped[baseName].variants.push({
          ...value,
          side,
          showName,
        });
      });

      return {
        ...modifier,
        modifierValues: Object.values(grouped),
        compulsoryCount: isCheeseOrSaucesModifierName(modifier.name) ? 1 : 0,
        sides: Array.from(sidesSet).join(', '),
      };
    });

    return sortModifiersForListing(transformed);
  };

  return { modifyDataForModifiers };
};

export default useFetchAndSeedModifiers;
