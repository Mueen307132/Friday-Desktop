import type { AppDispatch } from 'renderer/lib/store';
import { showAlert } from 'renderer/utils/alert';
import store from 'renderer/lib/store';
import {
  addToCart,
  addtParkedOrderProduct,
  resetCart,
  seedLoyaltyDiscounts,
  setCustomDeliveryCharges,
  setOrderLevelDiscount,
  setOrderSourceId,
  setOrderSourceType,
  setOrderType,
  setDeliveryNotes,
  setNotes,
  setPickupTime,
  setPOSLimitDiscount,
  setVoucherLevelDiscount,
} from 'renderer/screens/cart/cart.slice';
import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import mapModifiersToDB, {
  getDealCountFromOrderLine,
  getModifierPrice,
  resolveTotalRequiredProductsForOrderLine,
} from 'renderer/screens/parkOrders/unpark.helper';
import {
  setCustomer,
  setCustomerLabel,
} from 'renderer/screens/customer/customer.slice';
import {
  setAdvancedOrderFlow,
  setAdvancedOrderScheduledAtUtc,
  setPaidAdvanceParkedModify,
} from 'renderer/screens/menu/menu.slice';
import {
  setNoOfReprints,
  setParkedOrderId,
} from 'renderer/screens/store/store.slice';
import { OrderLevelDiscountType } from 'shared/Printer/cartTypes';
import { Customer, ORDER_TYPE } from 'utils/types';
import { STRINGS } from 'utils/language/en';
import { isOrderSupersededByPaidModify } from 'utils/orderEditGuards';
import { computeLoyaltyDiscountSavedValue } from 'renderer/screens/cart/loyaltyDiscountSavedValue';

/** Same payable total as `AmountContainer` (totalWithTip − loyalty redemption). */
function getCartComparablePayableTotal(): number {
  const cart = store.getState().cart;
  const { discountSavedValue } = computeLoyaltyDiscountSavedValue(
    cart.cartItems,
    cart.loyaltyDiscounts,
    cart.deliveryModal,
  );
  return cart.totalWithTip - (discountSavedValue > 0 ? discountSavedValue : 0);
}

export type LoadParkedOrderDeps = {
  dispatch: AppDispatch;
  storeTaxes: any;
  priceExclusiveTax: boolean;
  role: string;
  id: string;
  fetchDealsDatam: (args: any) => Promise<any>;
};

/**
 * Loads a persisted order (e.g. parked) into the cart, optionally deletes it,
 * and navigates. When `preserveAdvanceOrderState` is true, restores advance
 * schedule + pickup / order-source fields used by advance-order checkout.
 */
export async function loadParkedOrderIntoCart(
  order: any,
  deps: LoadParkedOrderDeps,
  options: {
    deleteSingleOrder: (orderId: number) => Promise<any>;
    sourceOrderId: number;
    preserveAdvanceOrderState?: boolean;
    preserveAdvanceFlow?: boolean;
    navigate: (path: string) => void;
    navigateTo: string;
    /** After cart load: baseline = current cart payable total (uniform with footer). */
    paidAdvanceParkedModify?: { orderId: number };
  },
): Promise<void> {
  const { dispatch, storeTaxes, priceExclusiveTax, role, id, fetchDealsDatam } =
    deps;
  const {
    deleteSingleOrder,
    sourceOrderId,
    preserveAdvanceOrderState,
    preserveAdvanceFlow = true,
    navigate,
    navigateTo,
    paidAdvanceParkedModify,
  } = options;

  if (!order?.POSOrderId) return;

  if (isOrderSupersededByPaidModify(order)) {
    showAlert(STRINGS.advanceOrderAlreadyModified);
    return;
  }

  const orderCustomer = order?.customer as Customer;
  const customer = {
    firstName: orderCustomer?.firstName ?? '',
    lastName: orderCustomer?.lastName ?? '',
    phoneNumber: orderCustomer?.phoneNumber ?? '',
    address: orderCustomer?.address ?? '',
    recordId: orderCustomer?.recordId ?? '',
    email: orderCustomer?.email ?? '',
    customerId: orderCustomer?.customerId ?? null,
  };
  dispatch(resetCart());
  dispatch(setNotes(order?.notes ?? ''));
  dispatch(setDeliveryNotes(order?.deliveryNotes ?? ''));

  for (let i = 0; i < order?.orderProducts?.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await fetchDealsDatam({
      dealId: order?.orderProducts[i]?.dealId as any,
      productId: order?.orderProducts[i]?.productId as any,
      variantId:
        order?.orderProducts[i]?.productVariantId === 0
          ? null
          : (order?.orderProducts[i]?.productVariantId as any),
    }).then(async (dealResponse: any) => {
      const dealData = dealResponse?.data?.length ? dealResponse?.data[0] : {};

      const totalReq = await resolveTotalRequiredProductsForOrderLine(
        order?.orderProducts[i]?.dealId,
        order?.orderProducts[i]?.totalRequiredProducts,
      );
      const dealInstances =
        order?.orderProducts[i]?.dealId && dealData
          ? getDealCountFromOrderLine(
              order?.orderProducts,
              order?.orderProducts[i]?.dealInternalId,
              totalReq,
            )
          : 0;
      const dealSalePrice =
        order?.orderProducts
          ?.filter(
            (p: any) =>
              p.dealId === order?.orderProducts[i]?.dealId &&
              p.dealInternalId === order?.orderProducts[i]?.dealInternalId,
          )
          .reduce(
            (acc: number, curr: any) =>
              acc +
              Number(curr.discountedPrice || curr.price || 0) * curr.quantity,
            0,
          ) / dealInstances || 0;
      const customPayload = {
        category: order?.orderProducts[i]?.category,
        hasModifiers:
          order?.orderProducts[i]?.orderProductModifiers?.length > 0,
        id: order?.orderProducts[i]?.productId,
        internalId: order?.orderProducts[i]?.internalId,
        itemGroup: {
          id: order?.orderProducts[i]?.itemGroupId,
          name: order?.orderProducts[i]?.itemGroupName,
        },
        quantity: order?.orderProducts[i]?.dealId
          ? dealData?.quantity
          : order?.orderProducts[i]?.quantity,
        remainingQuantity: order?.orderProducts[i]?.remainingQuantity || 0,
        modifiers:
          order?.orderProducts[i]?.orderProductModifiers?.length > 0
            ? Object?.values(
                mapModifiersToDB(
                  order?.orderProducts[i]?.orderProductModifiers,
                ),
              )
            : [],
        name: order?.orderProducts[i]?.productName,
        productDiscount: null,
        salePrice:
          parseFloat(order?.orderProducts[i]?.discountedPrice.toString()) -
          getModifierPrice({
            modifiers: order?.orderProducts[i]?.orderProductModifiers,
            dealId: order?.orderProducts[i]?.dealId,
          }),
        taxId:
          order?.orderProducts[i]?.orderProdcutTaxes?.length > 0
            ? order?.orderProducts[i]?.orderProdcutTaxes[0].taxId
            : 0,
        customQty: order?.orderProducts[i]?.customQty,
        unitOfMeasure: order?.orderProducts[i]?.unitOfMeasure,
        dealId: order?.orderProducts[i]?.dealId,
        dealName: order?.orderProducts[i]?.dealName,
        isDealProduct: !!order?.orderProducts[i]?.dealId,
        dealInternalId: order?.orderProducts[i]?.dealId
          ? order?.orderProducts[i]?.dealInternalId
          : undefined,

        optionKey: order?.orderProducts[i]?.dealId
          ? dealData?.dealProductOptionKey
          : undefined,
        requiredQuantity: order?.orderProducts[i]?.dealId
          ? dealData?.dealProductRequiredQuantity
          : undefined,
        dealSalePrice: order?.orderProducts[i]?.dealId && (dealSalePrice || 0),
        dealCount: order?.orderProducts[i]?.dealId && dealInstances,
        categoryName:
          order?.orderProducts[i]?.dealId &&
          order?.orderProducts[i]?.category.name,
        itemGroupName:
          order?.orderProducts[i]?.dealId &&
          order?.orderProducts[i]?.itemGroupName,
        categoryId:
          order?.orderProducts[i]?.dealId &&
          order?.orderProducts[i]?.category.id,
        itemGroupId:
          order?.orderProducts[i]?.dealId &&
          order?.orderProducts[i]?.itemGroupId,
        variant: order?.orderProducts[i]?.productVariantName && {
          id: order?.orderProducts[i]?.productVariantId,
          name: order?.orderProducts[i]?.productVariantName,
          selection: order?.orderProducts[i]?.productVariantSelection,
          salePrice:
            order?.orderProducts[i]?.price -
            getModifierPrice({
              modifiers: order?.orderProducts[i]?.orderProductModifiers,
              dealId: order?.orderProducts[i]?.dealId,
            }),
        },
        notes: order?.orderProducts[i]?.notes,
      };

      if (order?.orderProducts[i]?.dealId) {
        for (let j = 1; j <= dealInstances; j += 1) {
          Array(customPayload.quantity)
            .fill(1)
            .map(() => {
              for (
                let k = 0;
                k < order?.orderProducts[i]?.quantity / dealInstances;
                k += 1
              ) {
                dispatch(
                  addToCart({
                    cartItem: {
                      ...customPayload,
                      quantity: 1,
                      dealCount: j,
                    },
                    storeTaxes,
                    exclusiveTax: priceExclusiveTax,
                  }),
                );
              }
              return true;
            });
        }
        dispatch(addtParkedOrderProduct(customPayload));
      } else {
        Array(order?.orderProducts[i]?.quantity)
          .fill(1)
          .map(() => {
            dispatch(
              addToCart({
                cartItem: customPayload,
                storeTaxes,
                exclusiveTax: priceExclusiveTax,
              }),
            );
            return true;
          });

        dispatch(addtParkedOrderProduct(customPayload));
      }
    });
    dispatch(
      setCustomDeliveryCharges({
        charges: order?.orderPayments[0]?.customDeliveryCharges,
        storeTaxes,
        exclusiveTax: priceExclusiveTax,
      }),
    );
    dispatch(seedLoyaltyDiscounts(order.loyaltyDiscounts));
    const discounts = order.orderProducts?.reduce((acc: any[], prod: any) => {
      prod.orderProductDiscounts?.forEach((disc: any) => {
        const exists = acc.some(
          (val) => val.discuntId === disc.discuntId && val.type === disc.type,
        );
        if (!exists) {
          acc.push(disc);
        }
      });
      return acc;
    }, []);
    discounts?.map((discount: any) => {
      if (discount.type === 5) {
        const data = {
          discountNature: discount.discountNature,
          natureValue: discount.natureValue,
          discountId: discount.discountId,
          discountName: discount.discountName,
          discountType: 5,
          roleName: role,
          roleId: id,
          maxAllowedTax: 0,
          minimumAmountForOrder: 0,
        };
        dispatch(
          setPOSLimitDiscount({
            posLimitDiscount: data,
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      } else if (discount.type === 6) {
        const data = {
          discountId: discount?.discountId,
          discountName: discount.discountName,
          discountNature: discount.discountNature,
          discountRate: discount.natureValue,
          maxAllowedTax: discount.upperLimit,
          minimumAmountForOrder: 0,
          natureValue: discount.natureValue,
          discountType: 6,
        };

        dispatch(
          setVoucherLevelDiscount({
            orderLevelDiscount: data,
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      } else if (discount.type === 4) {
        const orderLevelDiscount: OrderLevelDiscountType = {
          discountId: discount.discountId,
          discountName: discount.discountName,
          discountNature: discount.discountNature,
          natureValue: discount.natureValue,
          discountType: discount.type,
          maxAllowedTax: 0,
          minimumAmountForOrder: 0,
        };
        dispatch(setOrderLevelDiscount(orderLevelDiscount));
      }
    });
    dispatch(setCustomer(customer));
    dispatch(setCustomerLabel(order.customerLabel));
    dispatch(setOrderType(order?.type));
  }

  if (preserveAdvanceOrderState && order?.advanceOrderTime) {
    dispatch(setAdvancedOrderScheduledAtUtc(String(order.advanceOrderTime)));
    if (preserveAdvanceFlow) {
      dispatch(setAdvancedOrderFlow({ active: true, quickKind: 'order' }));
    } else {
      dispatch(setAdvancedOrderFlow({ active: false }));
    }
  }
  if (preserveAdvanceOrderState && order?.pickupTime) {
    dispatch(setPickupTime(order.pickupTime));
  }
  if (preserveAdvanceOrderState) {
    dispatch(
      setOrderSourceId({
        id: order.orderSourceId ?? 0,
        name: order.orderSourceName ?? '',
      }),
    );
    dispatch(setOrderSourceType(ORDER_SOURCE_TYPE.POS));
    if (order?.type === ORDER_TYPE.Delivery) {
      const c = order?.orderPayments?.[0]?.customDeliveryCharges;
      if (c != null && c !== '') {
        dispatch(
          setCustomDeliveryCharges({
            charges: c,
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      }
    }
  }

  dispatch(setParkedOrderId(order?.code));
  dispatch(setNoOfReprints(order?.noOfRePrints));
  if (!paidAdvanceParkedModify) {
    await deleteSingleOrder(sourceOrderId);
  }
  if (paidAdvanceParkedModify) {
    dispatch(
      setPaidAdvanceParkedModify({
        baselineTotal: getCartComparablePayableTotal(),
        orderId: paidAdvanceParkedModify.orderId,
      }),
    );
  }
  navigate(navigateTo);
}
