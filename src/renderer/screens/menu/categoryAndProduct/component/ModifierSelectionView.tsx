import { skipToken } from '@reduxjs/toolkit/query';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { useFetchModifiersForSeedingQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import ModifierCard from './ModifierCard';

function ModifierSelectionView() {
  const activeModifier = useAppSelector((state) => state.menu.activeModifier);
  const product = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );

  // Same query as ModifiersSideBar — RTK Query returns the cached result, no extra call.
  const { data: seedingData } = useFetchModifiersForSeedingQuery(
    product?.id
      ? { productId: product.id, variantId: 0, compulsory: false }
      : skipToken,
    { refetchOnMountOrArgChange: true },
  );

  if (!product.hasModifiers) return <div />;

  if (!activeModifier) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-400">
        Select a modifier group
      </div>
    );
  }

  const modifiers: any[] = Array.isArray(seedingData) ? seedingData : [];
  const activeGroup = modifiers.find((m: any) => m.id === activeModifier);
  const modifierValues: any[] = activeGroup?.modifierValues ?? [];

  if (modifierValues.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-400">
        No options available
      </div>
    );
  }

  return (
    <div className="grid grid-cols-7 gap-2">
      {modifierValues.map((val: any) => (
        <ModifierCard key={val.modifierValueId ?? val.id} modifier={val} />
      ))}
    </div>
  );
}

export default ModifierSelectionView;
