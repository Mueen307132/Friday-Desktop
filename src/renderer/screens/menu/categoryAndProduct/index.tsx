import { useEffect } from 'react';
import { ScrollProductProvider } from 'renderer/lib/context/ScrollProductContext';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';

import {
  clearCartItemSelection,
  setEditedProductId,
} from 'renderer/screens/cart/cart.slice';

import {
  clearMultiEditValues,
  resetModifierState,
  resetProductState,
  setMultiEditApplicableModifierNames,
} from '../menu.slice';

import ProductView from './views/ProductView';
import DealProducts from './views/DealProducts';
import MenuQuickAccess from './views/MenuQuickAccess';
import ModifierSidebar from './component/ModifiersSideBar';
import ModifierSelectionView from './component/ModifierSelectionView';

function InlineModifierSection() {
  const dispatch = useAppDispatch();

  const product = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );

  const editedId = useAppSelector((state) => state.cart.editedId);

  const selectedCartItemIds = useAppSelector(
    (state) => state.cart.selectedCartItemIds,
  );

  const cartItems = useAppSelector((state) => state.cart.cartItems) as any[];

  const isMultiEdit = String(editedId ?? '').startsWith('multi_');
  const isSingleEdit = Boolean(editedId) && !isMultiEdit;

  // ── Reset when the edited cart item(s) are removed from cart ─────────────
  useEffect(() => {
    if (!editedId) return;

    if (isSingleEdit) {
      const stillInCart = cartItems.some((c: any) => c.internalId === editedId);
      if (!stillInCart) {
        dispatch(resetModifierState());
        dispatch(resetProductState());
        dispatch(setEditedProductId(null));
      }
    } else if (isMultiEdit) {
      const anyRemoved = selectedCartItemIds.some(
        (id) => !cartItems.find((c: any) => c.internalId === id),
      );
      if (anyRemoved) {
        dispatch(clearCartItemSelection());
        dispatch(clearMultiEditValues());
        dispatch(setMultiEditApplicableModifierNames(null));
        dispatch(resetModifierState());
        dispatch(resetProductState());
        dispatch(setEditedProductId(null));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartItems]);

  if (!product.id || (!product.hasModifiers && !isMultiEdit)) return null;

  return (
    <div
      className="shrink-0 flex flex-col border-t-2 border-gray-300 bg-white"
      style={{ height: '58%' }}
    >
      <ModifierSidebar />
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2 bg-[#F3F4F6]">
        <ModifierSelectionView />
      </div>
    </div>
  );
}

function SelectionComponent() {
  const igId = useAppSelector((state) => state.menu.currentSelection.itemGroup?.id);
  const catId = useAppSelector((state) => state.menu.currentSelection.category?.id);
  const categoryIsDealHub = useAppSelector(
    (state) => (state.menu.currentSelection.category as any)?.isDealHub ?? false,
  );

  const isDealsHub = categoryIsDealHub || (igId === 0 && catId === 0);
  const isSelectedDeal = igId === 0 && catId != null && catId !== 0;

  const categorySelected = catId != null && !isDealsHub && !isSelectedDeal;
  const showProductView = categorySelected;

  return (
    <ScrollProductProvider>
      <div className="flex h-full min-h-0 w-full flex-1 flex-col basis-0">
        <MenuQuickAccess />

        {(isDealsHub || isSelectedDeal) && (
          <div className="flex min-h-0 flex-1 flex-col basis-0 overflow-auto">
            {isSelectedDeal ? <DealProducts /> : null}
          </div>
        )}

        {showProductView && (
          <div className="flex min-h-0 flex-1 flex-col basis-0 overflow-hidden bg-[#F3F4F6]">
            <ProductView />
          </div>
        )}

        <InlineModifierSection />
      </div>
    </ScrollProductProvider>
  );
}

function CategoryAndProd() {
  return <SelectionComponent />;
}

export default CategoryAndProd;
