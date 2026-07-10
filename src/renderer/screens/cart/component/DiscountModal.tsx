import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { useEffect, useState } from 'react';
import { DecoratedPrice, GetDefaultCurrencySymbol, GetVariantText } from 'utils/helper';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import CartBody, { ModifierList } from './CartBody';
import { resetPOSLimitDiscount, setPOSLimitDiscount } from '../cart.slice';
import { skipToken } from '@reduxjs/toolkit/query';
import { useValidPOSLimitDiscountQuery } from 'renderer/hooks/masterSlaveHooksSlices/discount/discount.api';

function DiscountModal({
  onCloseModal,
  closeMoreModal,
}: {
  onCloseModal: () => void;
  closeMoreModal: () => void;
}) {
  const { role, id } = useAppSelector((state) => state.store.employee);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const [syncProds, setSyncProds] = useState<string[]>([]);
  const ItemsStore = useAppSelector((state) => state.cart.mergedItems);
  const posDiscountObject = useAppSelector(
    (state) => state.cart.posLimitDiscountObject,
  );
  const activeTab = true;
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const [voucher, setVoucher] = useState(false);
  const dispatch = useAppDispatch();

  const { data: posLimitDiscounts } = useValidPOSLimitDiscountQuery(
    role ? { role } : skipToken,
    { refetchOnMountOrArgChange: true },
  );
  useEffect(() => {
    if (posDiscountObject?.discountId) {
      setSyncProds(posDiscountObject.productIds);
    } else {
      const keys = Object.keys(ItemsStore);

      setSyncProds(keys);
    }
  }, []);
  const discountList: { discountId: number; name: string; percentageLimit: number; valueLimit: number }[] =
    Array.isArray(posLimitDiscounts) ? posLimitDiscounts : [];

  const hasActiveDiscount = Boolean(posDiscountObject?.discountId);

  const selectEntireBill = () => {
    setSyncProds(Object.keys(ItemsStore));
  };

  const isEntireBill = syncProds.length === Object.keys(ItemsStore).length
    && Object.keys(ItemsStore).every((k) => syncProds.includes(k));

  // Re-apply active discount whenever syncProds changes
  useEffect(() => {
    if (!hasActiveDiscount) return;
    dispatch(
      setPOSLimitDiscount({
        posLimitDiscount: {
          ...posDiscountObject,
          productIds: syncProds,
        },
        storeTaxes,
        exclusiveTax: priceExclusiveTax,
      }),
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncProds]);

  const applyDiscount = (selected: typeof discountList[number]) => {
    dispatch(
      setPOSLimitDiscount({
        posLimitDiscount: {
          discountNature: 1,
          natureValue: selected.percentageLimit,
          discountId: selected.discountId,
          discountName: selected.name,
          discountType: 5,
          roleName: role,
          roleId: id,
          maxAllowedTax: 0,
          minimumAmountForOrder: 0,
          productIds: syncProds,
        },
        storeTaxes,
        exclusiveTax: priceExclusiveTax,
      }),
    );
    onCloseModal();
    closeMoreModal();
  };
  const resetDiscount = () => {
    dispatch(
      resetPOSLimitDiscount({ storeTaxes, exclusiveTax: priceExclusiveTax }),
    );
  };
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-white p-4 rounded-lg h-[70%] w-[70%] overflow-y-hidden py-2 ">
        <div className="flex flex-col h-[100%] overflow-hidden gap-2">
          <div className="w-full text-left flex-shrink-0">
            <p className="font-medium uppercase">{STRINGS.discount}</p>
          </div>
 <div className="grid grid-cols-5 flex-1 min-h-0">
            <div className="col-span-3 flex flex-col min-h-0">
              <div className="py-2 px-3 flex flex-col min-h-0 flex-1">
                <div className="flex flex-col min-h-0 flex-1">
                  <div
                    className="flex items-center text-sm uppercase relative px-4 py-2 font-bold max-[1000px]:hidden border-b border-gray-200 flex-shrink-0"
                  >
                    <div className="w-[5%] flex items-center justify-start">
                      <input
                        type="checkbox"
                        checked={isEntireBill}
                        onChange={() =>
                          isEntireBill
                            ? setSyncProds([])
                            : setSyncProds(Object.keys(ItemsStore))
                        }
                        className="w-4 h-4 cursor-pointer accent-primary"
                        title="Apply to whole menu"
                      />
                    </div>
                    <span className="w-[55%]">{STRINGS.description}</span>
                    <span className="w-[7%] text-center">{STRINGS.quntity}</span>
                    <span className="w-[33%] flex items-center justify-end">
                      <span>{STRINGS.total}</span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 py-2 overflow-y-auto flex-1">
                    {Object.values(ItemsStore).map((product, index) => {
                      const getDiscountedString = () => {
                        if (
                          product?.salePrice === 0 ||
                          product?.productDiscount === null
                        )
                          return '';
                        return product?.productDiscount?.discountNature === 1
                          ? `${product?.productDiscount?.natureValue}%`
                          : `${DecoratedPrice(product?.productDiscount?.natureValue as string)}`;
                      };
                      const DiscountedPrice = product.productDiscount
                        ? product.productDiscount.productPrice -
                          product.productDiscount.discountedPrice
                        : 0;
                      const activeDiscount: any = (product.discounts ?? []).find((d: any) => d.discount > 0) ?? null;
                      const discountMultiplier = activeDiscount?.discountNature === 1
                        ? 1 - activeDiscount.natureValue / 100
                        : null;
                      const isBurgerItem = (product as any)?.itemGroup?.name?.toLowerCase().includes('burger')
                        || (product as any)?.itemGroupName?.toLowerCase().includes('burger');
                      const baseDiscountMultiplier = isBurgerItem ? null : discountMultiplier;
                      const modifierDiscountFilter = isBurgerItem
                        ? (modName: string) => modName.toLowerCase().includes('patt')
                        : undefined;
                      const modsList: any[] = Array.isArray(product.modifiers)
                        ? product.modifiers
                        : Object.values(product.modifiers ?? {});
                      const modifiersPrice = modsList.reduce((acc: number, modifier: any) => {
                        const vals: any[] = Array.isArray(modifier.modifersValues)
                          ? modifier.modifersValues
                          : Object.values(modifier.modifersValues ?? {});
                        return acc + vals.reduce((subAcc: number, v: any) => subAcc + (v.salePrice || 0), 0);
                      }, 0);
                      const TotalPrice = product.price * product.totalCount;

                      return (
                        <div className="flex flex-col p-2 border border-gray-300 rounded-md gap-1">
                          <div
                            className="
  flex items-center gap-2
  max-[1000px]:flex-col
  max-[1000px]:items-start
"
                          >
                            <div className="w-[5%] flex items-center justify-center flex-shrink-0">
                              {!product.internalId.includes('Loyalty') && (
                                <input
                                  type="checkbox"
                                  checked={syncProds.includes(product.internalId)}
                                  onChange={() => {
                                    if (!syncProds.includes(product.internalId)) {
                                      setSyncProds([...syncProds, product.internalId]);
                                    } else {
                                      setSyncProds(syncProds.filter((id) => id !== product.internalId));
                                    }
                                  }}
                                  className="w-4 h-4 cursor-pointer accent-primary"
                                />
                              )}
                            </div>
                            <div className="w-[55%] min-w-0 flex-shrink">
                              <span className="font-bold text-xs lg:text-sm break-words block">
                                {product.name}
                              </span>
                              <span className="font-medium text-[10px] lg:text-xs text-gray-dark py-0 break-words block">
                                {GetVariantText(product.variant)}
                              </span>
                              {product.unitOfMeasure && (
                                <span className="font-medium text-[10px] lg:text-xs text-gray-dark py-0 break-words block">
                                  {product.customQty} ({product.unitOfMeasure})
                                </span>
                              )}
                            </div>
                            <div className="w-[7%] text-center flex-shrink-0">
                              <span className="font-semibold text-xs lg:text-sm">
                                {product.totalCount}
                              </span>
                            </div>
                            <div className="w-[33%] flex text-right flex-shrink-0 justify-end items-center gap-1">
                              {activeDiscount && baseDiscountMultiplier != null ? (
                                <>
                                  <span className="line-through text-red text-xs">
                                    {DecoratedPrice(product.salePrice * product.totalCount)}
                                  </span>
                                  <span className="text-xs lg:text-sm font-bold text-green-600">
                                    {DecoratedPrice(product.salePrice * baseDiscountMultiplier * product.totalCount)}
                                  </span>
                                </>
                              ) : product.productDiscount ? (
                                <>
                                  <span className="line-through text-red text-xs">
                                    {DecoratedPrice(product.productDiscount.productPrice * product.totalCount)}
                                  </span>
                                  <span className="text-xs lg:text-sm font-bold text-green-600">
                                    {DecoratedPrice(product.productDiscount.discountedPrice * product.totalCount)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-xs lg:text-sm font-bold">
                                  {DecoratedPrice(product.salePrice * product.totalCount)}
                                </span>
                              )}
                            </div>
                          </div>
                          {product.productDiscount && (
                            <div className="flex justify-between items-center w-[78%] px-2 mt-[-5px]">
                              <div className="flex gap-1 items-center">
                                <svg
                                  className="w-[18px] h-[18px] text-gray-700"
                                  aria-hidden="true"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path d="M18 3h-5.7a2 2 0 0 0-1.4.6L3.6 11a2 2 0 0 0 0 2.8l6.6 6.6a2 2 0 0 0 2.8 0l7.4-7.5a2 2 0 0 0 .6-1.4V6a3 3 0 0 0-3-3Zm-2.4 6.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
                                </svg>

                                <span className="font-medium text-xs line-clamp-2 text-red">
                                  {getDiscountedString()} (
                                  {product.productDiscount.name})
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs text-red">
                                  -{DecoratedPrice(DiscountedPrice, false)}
                                </span>
                              </div>
                            </div>
                          )}
                          {product.internalId.includes('Loyalty') && (
                            <div className="text-red font-bold">
                              Redeemed with Loyalty
                            </div>
                          )}
                          {Boolean(product.hasModifiers) && modsList.length > 0 && (
                            <div className="bg-gray-light mt-1">
                              <ModifierList modifiers={product.modifiers} totalCount={product.totalCount} discountMultiplier={discountMultiplier ?? undefined} discountFilter={modifierDiscountFilter} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>{' '}
            </div>
          {/* <div className=" grid grid-cols-5 h-[100%]">
            <div className=" col-span-3">
              <CartBody customStatic />
            </div> */}

            <div className="col-span-2 bg-[#F3F3F3] text-center pt-8 relative overflow-y-auto">
          
                <div className="w-full">
                  <div className="px-10 center">
                    <button
                      className={` ${!voucher ? 'text-black border-b-2 border-red-400 font-extrabold	' : 'border-b-2 border-gray-500'}px-8 py-2`}
                      type="button"
                      onClick={() => { setVoucher(false); }}
                    >
                      Staff
                    </button>
                  </div>

                  <div className="my-4 px-6">
                    {discountList.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {discountList.map((d) => {
                          const isActive = d.discountId === posDiscountObject?.discountId;
                          return (
                            <button
                              key={d.discountId}
                              className={`px-4 py-2 w-full rounded text-white flex items-center justify-between transition-colors ${
                                isActive
                                  ? 'bg-green-600 cursor-default'
                                  : 'bg-primary disabled:opacity-40 disabled:cursor-not-allowed'
                              }`}
                              type="button"
                              disabled={!isActive && (syncProds.length === 0 || hasActiveDiscount)}
                              onClick={() => { if (!isActive) applyDiscount(d); }}
                            >
                              <span className="font-medium">{d.name}</span>
                              {isActive ? (
                                <span className="flex items-center gap-1 text-xs font-semibold shrink-0">
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                  {d.percentageLimit}% Applied
                                </span>
                              ) : (
                                <span className="text-xs opacity-75 shrink-0">{d.percentageLimit}%</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 text-center">No discounts available</p>
                    )}
                    {posDiscountObject.discountId ? (
                      <button
                        className="px-10 py-2 w-full bg-white border border-gray-300 rounded text-center mt-3 text-black"
                        type="button"
                        onClick={resetDiscount}
                      >
                        Reset Discount
                      </button>
                    ) : null}
                  </div>
                </div>
            

            </div>
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px] text-white"
          onClick={onCloseModal}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}

export default DiscountModal;
