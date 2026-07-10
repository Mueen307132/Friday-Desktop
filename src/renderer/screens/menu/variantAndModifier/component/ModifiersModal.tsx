import React, { useState, type RefCallback } from 'react';
import { calculateModifierPrice } from 'utils/helper';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  addToCart,
  changeProductModifiers,
  clearCartItemSelection,
  setEditedProductId,
} from 'renderer/screens/cart/cart.slice';
import { STRINGS } from 'utils/language/en';
import {
  addProductToDeal,
  clearMultiEditValues,
  clearPendingMultiProducts,
  resetModifierState,
  resetProductState,
  resetVariantState,
  setProductConfigStep,
  setCategory,
  setItemGroup,
  seedDeal,
} from '../../menu.slice';
import { norm } from '../../categoryAndProduct/sliceCategoryHelpers';
import {
  exitVariantFlowToQuickAccessMenu,
  readFromQuickAccessCustomize,
} from '../../variantQuickAccessNavigation';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { CartItemState } from 'renderer/screens/cart/types';
import { findHighestCountProduct } from '../../menu.helper';
import { parseModifierIds } from 'renderer/hooks/useUpsizeProduct';
import store from 'renderer/lib/store';
import { getUniqueId } from 'renderer/utils/helper';

type ModalProps = {
  children: React.ReactNode;
  onClose: () => void;
  showDualModal?: boolean;
  rightModalContent?: React.ReactNode;
  rightModalTitle?: string;
  embedded?: boolean;
  /** Mount node for modifier preference editor — sits above Cancel / Add to Cart. */
  rightPanelEditorSlotRef?: RefCallback<HTMLDivElement | null>;
  /** Larger Product Details title/body on variant step; footer + column width match both steps. */
  variantSelectionLayout?: boolean;
};

function Modal({
  children,
  onClose,
  showDualModal = false,
  rightModalContent,
  rightModalTitle,
  embedded = false,
  rightPanelEditorSlotRef,
  variantSelectionLayout: _variantSelectionLayout = false,
}: ModalProps) {
  void _variantSelectionLayout;
  const { editedId, selectedCartItemIds, cartItems } = useAppSelector((state) => state.cart);
  const isModifierSeeding = useAppSelector(
    (state) => state.menu.isModifierSeeding,
  );

  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentSelection: { modifiers, product, category, itemGroup, variant, notes },
    productConfigStep,
    deal,
    variantData,
    pendingMultiProducts,
  } = useAppSelector((state) => state.menu);

  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const [variantModel, setVariantModel] = useState(false);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const dispatch = useAppDispatch();
  const isEditingProduct = Boolean(editedId && editedId !== 'Upsize') || selectedCartItemIds.length > 0;
  const ValidateModifiers = () => {
    if (Object.keys(modifiers).length > 0) {
      const modifiersValues = Object.values(modifiers);
      const statusList = modifiersValues.map((modifier) => {
        // if (modifier.compulsory) {
        //   const allowedSelection = modifier?.allowedSelection ?? 0;
        //   const selectedCount = modifier.selectedCount ?? 0;
        //   if (selectedCount !== allowedSelection) {
        //     return false;
        //   }
        //   return true;
        // }
        return true;
      });
      const check = statusList.filter((status) => status === false);
      return !(check?.length > 0);
    }

    return true;
  };

  const isAllowedForCart = () => {
    if (itemGroup.id === 0) {
      // Single-product deal: this confirm completes the deal — allow if product+modifiers are valid.
      if (deal.requiredProd === 1) {
        if (product.hasVariants) {
          return variant.id ? ValidateModifiers() : false;
        }
        return product?.id !== 0 ? ValidateModifiers() : false;
      }
      return true;
      // return (
      //   deal.products.length === deal.requiredProd && deal.requiredProd !== 0
      // );
    }

    if (product.hasVariants) {
      return variant.id ? ValidateModifiers() : false;
    }
    return product?.id !== 0 ? ValidateModifiers() : false;
  };

  // const getUniqueId = () => {
  //   const uniqueIDs = Object.values(modifiers).map((modifier) => {
  //     const uniqueValues = modifier.modifersValues?.map((test) => {
  //       return test.id;
  //     });
  //     return `${uniqueValues?.join('')}`;
  //   });
  //   return uniqueIDs;
  // };

  const isCalzone = String(product?.name ?? '')
    .toLowerCase()
    .includes('calzone');
  const calzoneVariantName = (v: typeof variant): string => {
    if (!v?.selection) return v?.name || '';
    const SIZE_TOKENS = ['small', 'medium', 'large', 'xlarge', 'xl', 'party'];
    const isSizeEntry = (entry: any) => {
      const axis = String(entry?.originalValueName || '')
        .toLowerCase()
        .replace(/[\s-]/g, '');
      if (axis.includes('size')) return true;
      const val = String(entry?.name || '')
        .toLowerCase()
        .replace(/[\s-]/g, '');
      return SIZE_TOKENS.some((t) => val.startsWith(t));
    };
    return Object.values(v.selection)
      .filter((entry: any) => !isSizeEntry(entry))
      .map((entry: any) => entry?.name || '')
      .filter(Boolean)
      .join(' ');
  };

  const getProCostumized = (updatedModifiers: any) => {
    const selectedVariantEntry = Array.isArray(variantData)
      ? variantData.find((v: any) => v.id === variant?.id)
      : null;
    let hasNonCompulsorySelection = false;
    if (itemGroup.id !== 0 && selectedVariantEntry) {
      const compulsoryIds = parseModifierIds(
        selectedVariantEntry.compulsoryModifiers,
      );
      const selectedIds = updatedModifiers.flatMap((m) =>
        (m.modifersValues ?? [])
          .filter((val: any) => val.parentId !== 0)
          .map((v: any) => Number(v.modifierValueId)),
      );
      const compulsorySet = new Set(compulsoryIds);

      const selectedSet = new Set(selectedIds);
      hasNonCompulsorySelection =
        selectedIds.some((id) => !compulsorySet.has(id)) ||
        compulsoryIds.some((id) => !selectedSet.has(id));
    }
    return hasNonCompulsorySelection;
  };

  const onAddtoCart = () => {
    const updatedModifiers = Object.keys(modifiers)
      .filter((key: string) => modifiers[key]?.modifersValues?.length > 0)
      .map((key: string) => ({
        ...modifiers[key],
        modifersValues: modifiers[key].modifersValues,
      }));

    // Multi-cart-item edit: apply same modifiers to all selected cart items.
    if (selectedCartItemIds.length > 0 && String(editedId).startsWith('multi_')) {
      selectedCartItemIds.forEach((internalId) => {
        const item = (cartItems as any[]).find((c: any) => c.internalId === internalId);
        if (!item) return;
        const newInternalId = `custom${getUniqueId(updatedModifiers)}_${item.id}_${internalId}`;
        dispatch(changeProductModifiers({
          internalId,
          newInternalId,
          modifiers: updatedModifiers,
          variant: item.variant ?? { id: 0, name: '', salePrice: 0, taxId: 0, productDiscount: null, selection: {} },
          storeTaxes,
          name: item.name,
          exclusiveTax: priceExclusiveTax,
          optionLabel: item.optionLabel,
          optionKey: item.optionKey,
          requiredQuantity: item.requiredQuantity,
          isDealProduct: item.isDealProduct,
        }));
      });
      dispatch(clearCartItemSelection());
      dispatch(clearPendingMultiProducts());
      dispatch(clearMultiEditValues());
      dispatch(setEditedProductId(null));
      dispatch(resetModifierState());
      navigate(APP_ROUTES.menuFullPath);
      return;
    }

    // Multi-product mode: apply the same modifiers to every pending product.
    if (pendingMultiProducts.length > 0) {
      pendingMultiProducts.forEach(({ product: p, category: cat, itemGroup: ig }) => {
        const internalId = `custom${getUniqueId(updatedModifiers)}_${p?.id}_${Date.now()}_${Math.random()}`;
        dispatch(
          addToCart({
            cartItem: {
              internalId,
              ...p,
              hasModifiers: updatedModifiers.length > 0,
              modifiers: updatedModifiers,
              variant: { id: 0, name: '', salePrice: 0, taxId: 0, productDiscount: null, selection: {} },
              itemGroup: ig,
              category: cat,
              salePrice: p.salePrice,
              ...(notes?.trim() ? { notes } : {}),
            },
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      });
      dispatch(clearPendingMultiProducts());
      dispatch(resetModifierState());
      navigate(APP_ROUTES.menuFullPath);
      return;
    }

    // Single-product mode (original flow).
    if (updatedModifiers.length > 0) {
      const internalId = product.hasVariants
        ? `custom${getUniqueId(updatedModifiers)}_${variant?.id}`
        : `custom${getUniqueId(updatedModifiers)}_${product?.id}`;
      const productCustom = {
        internalId,
        ...product,
        name:
          getProCostumized(updatedModifiers) &&
          !product.name.toLowerCase().includes('customize')
            ? `${product.name} (Customize)`
            : product.name.replace(' (Customize)', ''),
        hasModifiers: updatedModifiers.length > 0,
        modifiers: updatedModifiers,
        variant:
          isCalzone && variant
            ? { ...variant, name: calzoneVariantName(variant) }
            : variant,
        productDiscount: variant?.productDiscount || null,
        itemGroup,
        category,
        salePrice: variant?.salePrice || product.salePrice,
        ...(notes?.trim() ? { notes } : {}),
      };
      if (itemGroup.id !== 0) {
        dispatch(addToCart({ cartItem: productCustom, storeTaxes, exclusiveTax: priceExclusiveTax }));
        dispatch(resetModifierState());
      } else if (itemGroup.id === 0) {
        dispatch(addProductToDeal({ ...productCustom, isDealProduct: true, dealId: category.id, dealName: category.name }));
        dispatch(resetModifierState());
        addDealToCart();
      }
    } else {
      const internalId = product.hasVariants
        ? `product_${variant?.id}`
        : `product_${product?.id}`;
      const productCustom = {
        internalId,
        ...product,
        variant:
          isCalzone && variant
            ? { ...variant, name: calzoneVariantName(variant) }
            : variant,
        modifiers,
        itemGroup,
        category,
        hasModifiers: false,
        ...(notes?.trim() ? { notes } : {}),
      };
      if (itemGroup.id !== 0) {
        dispatch(addToCart({ cartItem: productCustom, storeTaxes, exclusiveTax: priceExclusiveTax }));
        dispatch(resetModifierState());
      } else if (itemGroup.id === 0) {
        dispatch(addProductToDeal({ ...productCustom, isDealProduct: true, dealId: category.id, dealName: category.name }));
        dispatch(resetModifierState());
        addDealToCart();
      }
    }
    navigate(APP_ROUTES.menuFullPath);
  };

  // if (itemGroup.id === 0) {
  //   return <div />;
  // }
  const addDealToCart = () => {
    // eslint-disable-next-line array-callback-return
    const state = store.getState(); // Fetch the updated state
    const deal = state.menu.deal;

    if (deal.products.length === deal.requiredProd) {
      const dealsProducts = [...deal.products];
      const sortedDeal = dealsProducts.sort((a, b) => a.id - b.id);
      const concatenatedIds = `deal_${deal.id}_${sortedDeal
        .map((sortedProduct: any) => sortedProduct.internalId)
        .join('_')}`;

      // Find the highest count of the same deal item already in the cart to set the correct dealCount for the new cart item.
      // Also calculate the deal sale price based on the products and modifiers in the deal for accurate display in the cart and during checkout.
      const latestCartItems = state.cart.cartItems;
      const prevDealItem = findHighestCountProduct(
        latestCartItems,
        concatenatedIds,
      );
      const dealSalePrice = deal.products.reduce(
        (acc: number, p: CartItemState) => {
          const unit =
            (Number(p.salePrice) || 0) +
            calculateModifierPrice(p.modifiers || {});
          return acc + unit * (Number(p.quantity) || 1);
        },
        0,
      );
      deal?.products?.map((productItem: CartItemState) => {
        Array(productItem.quantity)
          .fill(1)
          .map(() => {
            dispatch(
              addToCart({
                cartItem: {
                  ...productItem,
                  quantity: 1,
                  dealCount: (prevDealItem?.dealCount ?? 0) + 1,
                  dealSalePrice,
                  dealInternalId: `${concatenatedIds}`,
                },
                storeTaxes,
                exclusiveTax: priceExclusiveTax,
              }),
            );
            return true;
          });
        return true;
      });
      dispatch(seedDeal({ id: 0, name: '', requiredProd: 0, products: [] }));
    }
    dispatch(setEditedProductId(null));
  };

  const onEditModifiers = () => {
    const updatedModifiers = Object.keys(modifiers)
      .filter((key: string) => modifiers[key]?.modifersValues?.length > 0)
      .map((key: string) => ({
        ...modifiers[key],
        modifersValues: modifiers[key].modifersValues,
      }));
    const newInternalId = product.hasVariants
      ? `custom${getUniqueId(updatedModifiers)}_${variant?.id}`
      : `custom${getUniqueId(updatedModifiers)}_${product?.id}`;
    dispatch(
      changeProductModifiers({
        internalId: editedId.split('??')[0],
        newInternalId,
        modifiers: updatedModifiers,
        variant,
        storeTaxes,
        name:
          getProCostumized(updatedModifiers) &&
          !product.name.toLowerCase().includes('customize')
            ? `${product.name} (Customize)`
            : product.name.replace(' (Customize)', ''),
        exclusiveTax: priceExclusiveTax,
        optionLabel: product.optionLabel,
        optionKey: product.optionKey,
        requiredQuantity: product.requiredQuantity,
        isDealProduct: product.isDealProduct,
      }),
    );
    dispatch(setEditedProductId(null));
    dispatch(resetModifierState());
    dispatch(resetProductState());
    navigate(APP_ROUTES.menuFullPath);
  };
  if (showDualModal) {
    if (embedded) {
      return (
        <div className="flex h-full w-full flex-col p-1.5">
          <div className="flex min-h-0 flex-1 flex-row gap-1 overflow-hidden">
            <div className="relative flex min-w-0 flex-1 flex-col rounded-lg bg-white shadow-sm">
              <div className="relative min-h-0 flex-1 overflow-y-auto">
                {children}
              </div>
            </div>
            <div className="relative flex h-full min-h-0 w-[370px] min-w-[370px] flex-shrink-0 flex-col overflow-hidden rounded-lg border-l border-gray-200 bg-white pt-1 pl-0 pr-2 pb-0 shadow-sm lg:pl-2 [@media(min-width:1400px)_and_(max-width:1700px)]:w-[340px] [@media(min-width:1400px)_and_(max-width:1700px)]:min-w-[340px] [@media(min-width:1400px)_and_(max-width:1700px)]:pt-1 [@media(min-width:1400px)_and_(max-width:1700px)]:px-1.5 [@media(min-width:1400px)_and_(max-width:1700px)]:pb-0 min-[1800px]:w-[410px] min-[1800px]:min-w-[410px] min-[1800px]:pt-2 min-[1800px]:px-2 min-[1800px]:pb-0">
              {rightModalTitle && (
                <div className="mb-1 shrink-0 pb-1 [@media(min-width:1400px)_and_(max-width:1700px)]:hidden">
                  <h3 className="text-[13px] font-bold leading-tight text-gray-900">
                    {rightModalTitle}
                  </h3>
                </div>
              )}
              {/* Middle: scrollable Product Details only; editor sits fixed above footer */}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden text-[13px] font-bold leading-snug text-gray-800">
                  {rightModalContent || (
                    <div className="py-4 text-center text-gray-500">
                      No additional information
                    </div>
                  )}
                </div>
                {rightPanelEditorSlotRef ? (
                  <div
                    ref={rightPanelEditorSlotRef}
                    className="max-h-[min(50vh,420px)] shrink-0 overflow-y-auto bg-white pt-2 empty:hidden"
                  />
                ) : null}
              </div>
              <div className="relative z-10 mt-auto shrink-0 bg-white pt-1 pb-0">
                <div className="flex min-h-[60px] flex-row items-stretch gap-1">
                  <button
                    onClick={() => {
                      if (
                        product.hasVariants &&
                        productConfigStep === 'modifiers'
                      ) {
                        dispatch(setProductConfigStep('variant'));
                        return;
                      }
                      dispatch(setEditedProductId(null));
                      dispatch(resetModifierState());
                      dispatch(resetProductState());
                      dispatch(resetVariantState());
                      const isDealFlow = Number(itemGroup?.id) === 0;
                      const prodName = norm(product?.name ?? '');
                      if (
                        !isDealFlow &&
                        (prodName.includes('customize') ||
                          prodName.includes('calzone'))
                      ) {
                        dispatch(setItemGroup({ id: null, name: '' } as any));
                        dispatch(setCategory({ id: null, name: '' } as any));
                      }
                      if (readFromQuickAccessCustomize(location.state)) {
                        exitVariantFlowToQuickAccessMenu(dispatch, navigate);
                      } else {
                        navigate(APP_ROUTES.menuFullPath);
                      }
                    }}
                    title="Cancel"
                    type="button"
                    className="flex min-h-[60px] min-w-0 flex-1 items-center justify-center rounded-md bg-[#B00404] px-2 py-2 text-center text-base font-bold leading-tight text-white hover:bg-[#8E0303] min-[1800px]:text-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (isEditingProduct) {
                        onEditModifiers();
                      } else onAddtoCart();
                    }}
                    disabled={!isAllowedForCart() || isModifierSeeding}
                    title={isEditingProduct ? 'Update' : 'Add To Order'}
                    type="button"
                    className="flex min-h-[60px] min-w-0 flex-1 items-center justify-center rounded-md bg-[#0C7AF7] px-2 py-2 text-center text-base font-bold leading-tight text-white hover:bg-[#043E80] disabled:bg-[#6f6f6f] disabled:text-[#c7c7c7] min-[1800px]:text-lg"
                  >
                    {isEditingProduct ? 'Update' : 'Add to Order'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 md:p-4">
        <div className="flex flex-col md:flex-row gap-2 md:gap-3 w-full md:w-[98%] h-full md:h-[90%] max-h-[95vh]">
          {/* Left Modal - Main Content (more space on small screens) */}
          <div className="bg-white py-6 rounded-lg xl:px-2 relative flex-1 min-w-0 flex flex-col">
            {(!editedId || editedId === 'Upsize') && (
              <button
                onClick={onClose}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 z-10"
              >
                ✖
              </button>
            )}
            <div className="flex-1 overflow-y-auto min-h-0">{children}</div>
            <button
              onClick={() => {
                if (isEditingProduct) {
                  onEditModifiers();
                } else onAddtoCart();
              }}
              disabled={!isAllowedForCart()}
              title={isEditingProduct ? 'Update' : 'Add To Cart'}
              className="absolute bottom-2 right-2 md:right-12 text-white bg-primary px-3 md:px-4 py-2 rounded-md text-sm md:text-base"
            >
              {isEditingProduct ? 'Update' : STRINGS.done}
            </button>
          </div>

          {/* Right Modal - Product details panel (narrower for 1024x768) */}
          <div className="bg-white rounded-lg p-2 md:p-3 relative w-full md:w-[230px] lg:w-[270px] xl:w-[310px] flex-shrink-0 shadow-lg flex flex-col max-h-[40vh] md:max-h-none">
            {rightModalTitle && (
              <div className="mb-2 md:mb-3 pb-1.5 md:pb-2 border-b border-gray-200">
                <h3 className="text-xs md:text-sm font-semibold text-gray-800">
                  {rightModalTitle}
                </h3>
              </div>
            )}
            <div className="flex-1 overflow-y-auto min-h-0 text-xs md:text-sm">
              {rightModalContent || (
                <div className="text-gray-500 text-center py-4 md:py-6">
                  No additional information
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Original single modal layout
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white rounded-lg p-6 relative w-[80%] h-[80%]">
        {!editedId && (
          <button
            onClick={onClose}
            className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
          >
            ✖
          </button>
        )}
        {children}
        <button
          onClick={() => {
            if (isEditingProduct) {
              onEditModifiers();
            } else onAddtoCart();
          }}
          disabled={!isAllowedForCart()}
          title={isEditingProduct ? 'Update' : 'Add To Cart'}
          className="absolute bottom-2 right-12 text-white bg-primary px-4 py-2 rounded-md"
        >
          {isEditingProduct ? 'Update' : STRINGS.done}
        </button>
      </div>
    </div>
  );
}

export default Modal;
