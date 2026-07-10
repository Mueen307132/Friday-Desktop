import moment from 'moment';
import { v4 as uuidv4 } from 'uuid';
import { STRINGS } from '../../../utils/language/en';
import {
  MODIFIER_FOR_ORDER,
  PRODUCT_FOR_ORDER,
  VARIANT_FOR_ORDER,
} from '../../../utils/helper/types.helper';
import { ConvertDateTimeToUTC } from '../../../utils';
import {
  updateProductPreparationStatus,
  revertOrderToKitchenOnRecall,
} from './orderStatus.service';

import {
  ORDER,
  ORDER_CUSTOMER_ENTITY,
  ORDER_ENTITY,
  ORDER_PAYMENT_ENTITY,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TAX_ENTITY,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
  OrderProduct,
  OrderProductDiscount,
  OrderProductModifier,
} from '../../../utils/types';
import { sqLiteClient } from '../index';
import { TaxMapper } from '../server.helper';
import InsertInTransaction from '../Generics';
import { SQLiteDatabase } from '../types';
import { store } from '../../events/storageEvents';
import { processPayment, processRefund } from '../helper/gatewayPayment';
import { PgTerminalConfig } from '../helper/paymentGateway.helper';

export const fetchOrderById = async (id: number) => {
  const { dB } = sqLiteClient;
  const orderQuery = `Select * from Orders where id=?`;
  const order: any = await dB?.get(orderQuery, [id]);
  return order;
};

/** Inserts order products + variant + modifiers + taxes (awaited; used by insertOrder and advance paid-modify upsell). */
export async function insertOrderProductsIntoOrder(
  db: SQLiteDatabase,
  orderId: number,
  orderProducts: PRODUCT_FOR_ORDER[],
) {
  for (const product of orderProducts) {
    const { orderProductModifiers, taxes, discounts, variant, ...rest } = {
      ...product,
    };
    const payload = {
      ...rest,
      orderId,
    };
    const res = await InsertInTransaction(db, payload, 'OrderProducts');
    const PRODUCT_ID = res?.lastID;
    const variantPayload = (variant ?? {}) as VARIANT_FOR_ORDER;
    const variantData = {
      variantId: variantPayload?.id ?? 0,
      variantName: variantPayload.name,
      selection: JSON.stringify(variantPayload.selection),
      orderId,
      productId: PRODUCT_ID,
    };

    const promise = Promise.resolve({ lastID: 0 });
    const insertedVariant =
      variantData.variantId === 0
        ? await promise
        : await InsertInTransaction(db, variantData, 'OrderProductVariant');

    for (const modifierValue of orderProductModifiers || []) {
      const { orderProductModifierValues, ...modifier } = {
        ...modifierValue,
      };
      const modifierPayload = {
        ...modifier,
        productId: PRODUCT_ID,
        variantId:
          Object.keys(insertedVariant).length > 0 ? insertedVariant?.lastID : 0,
      };

      const insertedModifier = await InsertInTransaction(
        db,
        modifierPayload,
        'OrderProductModifiers',
      );

      for (const modiValue of orderProductModifierValues || []) {
        const {
          modifierValueId,
          modifierValueName,
          price,
          quantity,
          isNestedValue,
          tax,
          parentId,
        } = { ...modiValue };

        const modifierValuePayload = {
          modifierValueId,
          modifierValueName,
          price,
          quantity,
          isNestedValue,
          tax,
          parentId,
          modifierId: insertedModifier?.lastID,
        };
        await InsertInTransaction(
          db,
          modifierValuePayload,
          'OrderProductModifierValues',
        );
      }
    }

    for (const discount of discounts || []) {
      const discountPayload = {
        ...discount,
        orderId,
        orderProductId: PRODUCT_ID,
      };
      await InsertInTransaction(db, discountPayload, 'OrderDiscounts');
    }
    for (const tax of taxes || []) {
      const taxPayload = {
        ...tax,
        orderId,
        orderProductId: PRODUCT_ID,
      };
      await InsertInTransaction(db, taxPayload, 'OrderProductTaxes');
    }
  }
}

export const insertOrder = async (
  order: ORDER_ENTITY,
  orderPayment: ORDER_PAYMENT_ENTITY | ORDER_PAYMENT_ENTITY[],
  orderProducts: PRODUCT_FOR_ORDER[],
  orderCustomer: ORDER_CUSTOMER_ENTITY | null,
): Promise<ORDER_ENTITY & { id: number }> => {
  let OrderId = 0;
  const db = sqLiteClient.dB as SQLiteDatabase;
  const orderExternalId = uuidv4();
  // ── Payment gateway: process sale/refund before creating the order ──────────
  let gatewayTransactionId: string | null = null;
  const { terminalConfig, gatewayPaymentAmount, isGatewayRefund } =
    order as any;

  if (
    terminalConfig &&
    order.isPaid &&
    !isGatewayRefund &&
    Number(gatewayPaymentAmount) > 0
  ) {
    // ── Sale ──
    const result = await processPayment({
      terminalConfig,
      orderId: orderExternalId,
      amount: Number(gatewayPaymentAmount),
    });

    if (!result.success) {
      throw new Error(`Payment declined: ${result.message}`);
    }

    gatewayTransactionId =
      result.invoiceNumber != null
        ? String(result.invoiceNumber)
        : null;
  } else if (isGatewayRefund && order.refundedOrderId) {
    // ── Refund: look up the original order's transactionId ──
    const originalOrder = await fetchOrderById(Number(order.refundedOrderId));
    const originalTransactionId = originalOrder?.transactionId || null;

    if (
      originalTransactionId &&
      terminalConfig &&
      Number(gatewayPaymentAmount) > 0
    ) {
      const result = await processRefund(
        originalTransactionId,
        Math.round(Number(gatewayPaymentAmount) * 100) / 100,
        terminalConfig,
        orderExternalId,
      );

      if (!result.success) {
        throw new Error(`Refund declined: ${result.message}`);
      }

      gatewayTransactionId =
        result.invoiceNumber != null
          ? String(result.invoiceNumber)
          : null;
    }
  }
  // ───────────────────────────────────────────────────────────────────────────

  await db.run('BEGIN TRANSACTION');
  try {
    const {
      isParkOrder,
      loyaltyDiscounts,
      orderPreparationStatus,
      terminalConfig: _terminalConfig,
      gatewayPaymentAmount: _gatewayPaymentAmount,
      isGatewayRefund: _isGatewayRefund,
      ...rest
    } = order as any;
    const storeSettings = JSON.parse(store.get('internalSettings') || '{}');

    const newOrder = {
      ...rest,
      orderPreparationStatus:
        Boolean(storeSettings?.byPassKitchenStatus) === true && rest.isPaid
          ? 10
          : orderPreparationStatus,
      externalId: orderExternalId,
      ...(gatewayTransactionId ? { transactionId: gatewayTransactionId } : {}),
    };
    const orderResult = await InsertInTransaction(db, newOrder, 'Orders');

    OrderId = orderResult?.lastID as number;
    // ORDER PAYMENT METHOD INSERTION
    if (Array.isArray(orderPayment)) {
      await Promise.all(
        orderPayment.map((payment) =>
          InsertInTransaction(
            db,
            {
              ...payment,
              orderId: OrderId,
            },
            'OrderPayments',
          ),
        ),
      );
    } else {
      await InsertInTransaction(
        db,
        {
          ...orderPayment,
          orderId: OrderId,
        },
        'OrderPayments',
      );
    }

    if (loyaltyDiscounts?.length) {
      await Promise.all(
        loyaltyDiscounts.map((discount: any) =>
          InsertInTransaction(
            db,
            { ...discount, orderId: OrderId },
            'OrderLoyaltyDiscounts',
          ),
        ),
      );
    }

    await insertOrderProductsIntoOrder(db, OrderId, orderProducts);

    if (orderCustomer !== null) {
      const customerPayload = {
        ...orderCustomer,
        orderId: OrderId,
      };
      await InsertInTransaction(db, customerPayload, 'OrderCustomer');
    }

    await db.run('COMMIT');
  } catch (error) {
    await db.run('ROLLBACK');
    throw error;
  }

  const result = (await fetchSingleOrder({ orderId: OrderId })) as any;

  return { ...result, id: OrderId };
};

export const deleteOrderById = async (orderId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  try {
    await dB.run(`DELETE FROM Orders WHERE id=?`, [orderId]);
  } catch (error) {
    console.error('Error deleting order:', error);
  }
};

const fetchOrderQuery = async (options?: { forSync?: boolean }) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  if (options?.forSync) {
    const orders: any = await dB?.all(
      `Select * from Orders 
        where isSynced=0 AND source=? AND modifiedOrderId IS NULL
        AND ((isPaid=1 AND status = 4) OR status=? OR orderPreparationStatus=?)`,
      [
        ORDER_SOURCE.POS,
        ORDER_TPYE_INTERNAL.voidOrder,
        ORDER_PREPARATION_STATUS.CANCELLED,
      ],
    );
    return orders;
  }
  const orders: any = await dB?.all(
    `Select * from Orders 
              where isSynced=0 AND isPaid=1 AND source=? AND status IN (?,?)`,
    [
      ORDER_SOURCE.POS,
      ORDER_TPYE_INTERNAL.confirmOrder,
      ORDER_TPYE_INTERNAL.voidOrder,
    ],
  );

  return orders;
};

// eslint-disable-next-line consistent-return
const fetchRefundedOrders = async () => {
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const allOrdersWithParentSync = await dB?.all(
      `SELECT order1.id AS id FROM Orders order1 JOIN Orders order2
                ON order1.salesOrderId = order2.externalId
                WHERE order1.isSynced=0 AND order2.isSynced=1 `,
      [],
    );
    const ordersList = allOrdersWithParentSync
      ? allOrdersWithParentSync.map((order: { id: number }) => order.id)
      : [];

    const orders: any = await dB?.all(
      `Select * from Orders
                where Orders.id IN (${ordersList.toString()})`,
      [],
    );

    return orders;
  } catch (ex) {
    console.error(ex);
  }
};

const fetchSingleOrderQuery = async (orderId: number): Promise<any> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  const order = await dB.get(
    `
    SELECT 
      Orders.*, 
      Orders.isRefunded AS isRefunded,
      Orders.id AS POSOrderId,
      OrderCustomer.firstName, 
      OrderCustomer.lastName,
      OrderCustomer.phoneNumber,
      OrderCustomer.address,
      OrderCustomer.recordId,
      OrderCustomer.email,
      OrderCustomer.customerId,
      SUM(OrderPayments.totalAmount) AS totalAmount,
      SUM(OrderPayments.tax) AS tax,
      SUM(OrderPayments.discount) AS discount,
      SUM(OrderPayments.subTotal) AS subTotal,
      SUM(OrderPayments.deliveryCharges) AS deliveryCharges,
      SUM(OrderPayments.customDeliveryCharges) AS customDeliveryCharges,
      SUM(OrderPayments.tips) AS tips,
      SUM(OrderPayments.changedAmount) AS changedAmount,
      SUM(OrderPayments.paidAmount) AS paidAmount,
      GROUP_CONCAT(OrderPayments.paymentMethodId) AS paymentMethodId,
      GROUP_CONCAT(OrderPayments.paymentMethodName) AS paymentMethodName,
      GROUP_CONCAT(OrderPayments.paymentMethodType) AS paymentMethodType,
      MAX(OrderPayments.isRefunded) AS isPaymentRefunded
    FROM Orders
    INNER JOIN OrderPayments ON OrderPayments.orderId = Orders.id
    LEFT JOIN OrderCustomer ON OrderCustomer.orderId = Orders.id
    WHERE Orders.id = ?
    GROUP BY Orders.id;
    `,
    [orderId],
  );

  return {
    ...order,
    totalAmount: parseFloat(order?.totalAmount?.toFixed(2)) || 0,
    totalTax: parseFloat(order?.totalTax?.toFixed(2)) || 0,
    totalDiscount: parseFloat(order?.totalDiscount?.toFixed(2)) || 0,
  };
};

const fetchSingleRefundOrderQuery = async (orderId: number): Promise<any> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  const order = await dB.get(
    `
    SELECT 
      Orders.*, 
      Orders.isRefunded AS isRefunded,
      Orders.id AS POSOrderId,
      OrderCustomer.firstName, 
      OrderCustomer.lastName,
      OrderCustomer.customerId,
      SUM(OrderPayments.totalAmount) AS totalAmount,
      SUM(OrderPayments.tax) AS tax,
      SUM(OrderPayments.discount) AS discount,
      SUM(OrderPayments.subTotal) AS subTotal,
      SUM(OrderPayments.deliveryCharges) AS deliveryCharges,
      SUM(OrderPayments.customDeliveryCharges) AS customDeliveryCharges,
      SUM(OrderPayments.tips) AS tips,
      SUM(OrderPayments.changedAmount) AS changedAmount,
      SUM(OrderPayments.paidAmount) AS paidAmount,
      GROUP_CONCAT(OrderPayments.paymentMethodId) AS paymentMethodIds,
      GROUP_CONCAT(OrderPayments.paymentMethodName) AS paymentMethodNames,
      GROUP_CONCAT(OrderPayments.paymentMethodType) AS paymentMethodTypes,
      MAX(OrderPayments.isRefunded) AS isPaymentRefunded
    FROM Orders
    INNER JOIN OrderPayments ON OrderPayments.orderId = Orders.id
    LEFT JOIN OrderCustomer ON OrderCustomer.orderId = Orders.id
    WHERE Orders.refundedOrderId = ?
    GROUP BY Orders.id;
    `,
    [orderId],
  );

  return {
    ...order,
    totalAmount: parseFloat(order?.totalAmount?.toFixed(2)) || 0,
    totalTax: parseFloat(order?.totalTax?.toFixed(2)) || 0,
    totalDiscount: parseFloat(order?.totalDiscount?.toFixed(2)) || 0,
  };
};

export const fetchCustomerByOrderId = async (orderId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  const updateSql = `SELECT * FROM OrderCustomer WHERE orderId = ?`;
  const updateArgs = [orderId];
  try {
    const result: any = await dB?.get(updateSql, updateArgs);
    if (result) {
      return result;
    }
    return null;
  } catch (error) {
    return false;
  }
};

const fetchProdcutTaxes = async (orderId: number, orderProductId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `Select * from OrderProductTaxes WHERE orderId=? AND orderProductId=?`;
  const taxes = await dB.all(query, [orderId, orderProductId]);
  return taxes;
};

const fetchProductVariant = async (orderId: number, orderProductId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `Select * from OrderProductVariant WHERE orderId=? AND productId=?`;
  const variant: any = await dB?.get(query, [orderId, orderProductId]);
  if (variant) {
    const selection: { name: string }[] = Object.values(
      JSON.parse(variant.selection),
    );
    const name = selection.map(
      (variantItem: { name: string }) => variantItem.name,
    );
    return {
      variantId: variant.variantId,
      name: variant.variantName || name.join(' ,'),
      selection: JSON.parse(variant.selection),
    };
  }
  return {
    variantId: 0,
    name: '',
    selection: {},
  };
};

const fetchProdcutDiscounts = async (
  orderId: number,
  orderProductId: number,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `Select * from OrderDiscounts WHERE orderId=? AND orderProductId=?`;
  const discounts = await dB?.all(query, [orderId, orderProductId]);
  return discounts;
};

const fetchModifierValues = async (modifierId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `Select * from OrderProductModifierValues WHERE modifierId=?`;
  const modifierValues: any = await dB.all(query, [modifierId]);
  return modifierValues;
};

const fetchModifier = async (
  internalProdId: number,
  productId: number,
  variantId: number,
): Promise<any> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `Select * from OrderProductModifiers where productId=?`;
  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    const modifiersData = await dB.all(query, [internalProdId]);
    const productModifier: OrderProductModifier[] = [];
    const modifierPromise = modifiersData.map(
      async (modifier: MODIFIER_FOR_ORDER & { id: number }) => {
        const modifierValues: Array<{
          productId: number;
          modifierId: number;
          modifierValueId: number;
          modifierValueName: string;
          price: number;
          quantity: number;
          isNestedValue: boolean;
          tax: number;
          orderProductModifiersSubValues: [];
          parentId: number;
        }> = await fetchModifierValues(modifier?.id);
        const { id, ...modifierRest } = { ...modifier };
        const modifierData: OrderProductModifier = {
          ...modifierRest,
          productId,
          variantId,
          orderProductModifierValues: modifierValues?.map((value) => {
            return {
              productId,
              modifierId: modifier.modifierId,
              modifierValueId: value?.modifierValueId,
              modifierValueName: value.modifierValueName,
              price: value.price,
              quantity: value.quantity,
              parentId: value?.parentId,
            };
          }),
        };
        productModifier.push(modifierData);
      },
    );
    Promise.all(modifierPromise)
      .then(() => {
        resolve(productModifier);
        return true;
      })
      .catch((error) => {
        console.error(error);
      });
  });
};

const fetchOrderProducts = async (orderId: number): Promise<any> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    const orderProductsData = await dB.all(
      `SELECT OrderProducts.*
       FROM OrderProducts
       
       WHERE OrderProducts.orderId = ?`,
      [orderId],
    );
    const productsData: OrderProduct[] = [];
    type porductType = PRODUCT_FOR_ORDER & { id: number };
    const productPromise = orderProductsData?.map(
      async (product: porductType) => {
        const taxes: ORDER_TAX_ENTITY[] = await fetchProdcutTaxes(
          orderId,
          product?.id,
        );

        const discounts: OrderProductDiscount[] = await fetchProdcutDiscounts(
          orderId,
          product?.id,
        );

        const variant = await fetchProductVariant(orderId, product.id);

        const dealData = product.dealId
          ? await dB.get(
              `SELECT DealProduct.requiredQuantity AS dealQuantity,
                      d.name AS dealName,
                      (
                        SELECT COALESCE(SUM(opt.per_key_rq), 0)
                        FROM (
                          SELECT MAX(COALESCE(dp2.requiredQuantity, 0)) AS per_key_rq
                          FROM DealProduct dp2
                          WHERE dp2.dealId = DealProduct.dealId
                          GROUP BY dp2.optionKey
                        ) opt
                      ) AS totalRequiredProducts
               FROM DealProduct
               LEFT JOIN Deal d ON DealProduct.dealId = d.id
               WHERE DealProduct.dealId = ? AND DealProduct.productId = ? ${variant?.variantId ? 'AND DealProduct.variantId = ?' : ''}`,
              variant?.variantId
                ? [product.dealId, product.productId, variant.variantId]
                : [product.dealId, product.productId],
            )
          : null;

        const productModifier = await fetchModifier(
          product?.id,
          product?.productId,
          variant.variantId,
        );
        const productTaxes = TaxMapper(taxes);
        const {
          id,
          categoryId,
          categoryName,
          isRefunded,
          taxId,
          discount,
          // dealInternalId,
          ...productAttributes
        } = { ...product };
        const netAmount =
          productAttributes.quantity *
          parseFloat(productAttributes.discountedPrice.toString());
        const productDTO: OrderProduct = {
          ...productAttributes,
          category: {
            id: categoryId,
            name: categoryName,
          },
          posProdId: id,
          isRefunded: Boolean(isRefunded),
          discount: Boolean(isRefunded)
            ? discount
            : discount * productAttributes.quantity,
          dealQuantity: dealData ? dealData.dealQuantity : null,
          dealName: dealData ? dealData.dealName : '',
          dealPrice: dealData ? dealData.dealPrice : null,
          totalRequiredProducts: dealData
            ? Number(dealData.totalRequiredProducts)
            : null,
          dealId: productAttributes.dealId || null,
          dealInternalId: productAttributes.dealInternalId || '',
          orderProductModifiers: productModifier,
          notes: productAttributes.notes || '',
          orderProductDiscounts: discounts.map((discount) => {
            return {
              discountName: discount.discountName,
              natureValue: discount.natureValue,
              discountId: discount.discountId,
              discountNature: discount.discountNature,
              type: discount.type,
              discount: discount?.discount,
            };
          }),

          orderProdcutTaxes: productTaxes,
          netAmount: Boolean(isRefunded)
            ? netAmount - parseFloat(discount.toString())
            : netAmount,
          grossAmount: netAmount + productAttributes.tax,
          productVariantId: variant?.variantId,
          productVariantName: variant?.name,
          productVariantSelection: variant?.selection,
        };
        productsData.push(productDTO);
      },
    );

    Promise.all(productPromise)
      .then(() => {
        resolve(productsData);
        return true;
      })
      .catch((error) => {
        console.error(error);
      });
  });
};

const fetchOrderPayments = async (orderId: any) => {
  const query = `SELECT * FROM OrderPayments WHERE orderId=${orderId}`;
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const response = await dB.all(query);

  return response;
};

const fetchOrderLoyaltyDiscounts = async (orderId: any) => {
  const query = `SELECT * FROM OrderLoyaltyDiscounts WHERE orderId=${orderId}`;
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const response = await dB.all(query);

  return response;
};

const fetchPaymentTerminalTransactions = async (externalId?: string | null) => {
  if (!externalId) return [];
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const response = await dB.all(
    `SELECT * FROM PaymentTerminalTransactions WHERE orderId=?`,
    [externalId],
  );

  return response || [];
};
const fetchOrderProductTaxes = (
  productsList: any,
): { taxId: number; taxName: string; percentage: number; tax: number }[] => {
  const taxesList = productsList
    .map((product: any) => product?.orderProdcutTaxes)
    .flat();
  const mergedArray = taxesList?.reduce((acc: any, obj: any) => {
    const key = obj.taxId;
    if (!acc[key]) {
      acc[key] = {};
    }
    const accumlatedValue = acc[key].tax ? acc[key].tax : 0;
    const tax = obj.taxValue;

    Object.assign(acc[key], {
      taxId: key,
      taxName: obj?.taxName,
      pecentage: obj?.applicableTaxPercentage
        ? obj?.applicableTaxPercentage
        : obj.taxPercentage,
      tax: accumlatedValue + tax,
    });
    return acc;
  }, {});
  return Object.values(mergedArray);
};

export const fetchOrders = (obj?: {
  isRefunded?: boolean;
  isForSync?: boolean;
}): Promise<{
  orders: ORDER[];
  orderIds: number[];
}> => {
  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    const orders = obj?.isRefunded
      ? await fetchRefundedOrders()
      : await fetchOrderQuery(obj?.isForSync ? { forSync: true } : undefined);

    const ordersList: any = [];
    const orderIds: number[] = [];
    const ordersPromise = orders?.map(
      async (
        order: ORDER_ENTITY & {
          id: number;
          taxInvoiceNumber: string;
        } & ORDER_PAYMENT_ENTITY,
      ) => {
        const productsData: OrderProduct[] = await fetchOrderProducts(order.id);
        const customer: any = await fetchCustomerByOrderId(order.id);
        const refundOrder = await fetchSingleOrder({
          orderId: order.refundedOrderId || 0,
        });
        const payments = await fetchOrderPayments(order.id);
        const paymentTerminalTransactions =
          await fetchPaymentTerminalTransactions(order.externalId);

        const orderTaxes = fetchOrderProductTaxes(productsData);
        const orderData: ORDER = {
          store: {
            id: order.storeId,
            name: order.storeName,
          },
          parkOrderAsComplete: false,
          code: order.code,
          POSOrderId: order.id,
          date: order.date,
          type: order.type,
          pickupTime: order.pickupTime,
          advanceOrderTime: order.advanceOrderTime ?? '',
          taxInvoiceNumber: order.taxInvoiceNumber,
          source: ORDER_SOURCE.POS,
          isSplitOrder: Boolean(order.isSplitOrder),
          isTaxAuthority: Boolean(order.isTaxAuthority),
          noOfRePrints: order.noOfRePrints,
          isRefunded: order.refundedOrderId ? true : false,
          refundedAmount: order.refundedAmount,
          shiftId: order.shiftId,
          storeId: order.storeId,
          notes: order.notes,
          orderProducts: productsData,
          orderPayments: payments.map((val) => {
            return {
              paymentMethodId: val.paymentMethodId,
              paymentMethod: {
                id: val.paymentMethodId,
                name: val.paymentMethodName,
              },
              totalAmount: val.totalAmount,
              deliveryCharges: val.deliveryCharges,
              subTotal: val.subTotal,
              discount: val.discount,
              tax: val.tax,
              tip: val.tips,
              isRefunded: Boolean(val.isRefunded),
              refundedAmount: val.refundedAmount||0,
              paidAmount: val.paidAmount,
              changedAmount: val.changedAmount,
              paymentMethodType:
                val.paymentMethodType === 1 ? 'Cash' : 'Digital',
              customDeliveryCharges: val.customDeliveryCharges,
            };
          }),
          tenantId: order.tenantId,
          guestUserOrder: Boolean(order.guestUserOrder),
          chargesValue: order.chargesValue,
          chargesRate: order.chargesRate,
          totalCharges: order.totalCharges,
          customer:
            customer === null
              ? customer
              : {
                  firstName: customer?.firstName,
                  lastName: customer?.lastName,
                  phoneNumber: customer?.phoneNumber,
                  email: customer?.email,
                  address: customer?.address,
                  recordId: customer?.recordId,
                },
          orderPickup:
            order.type === ORDER_TYPE.Pickup
              ? {
                  notes: order.notes,
                  dateTime: ConvertDateTimeToUTC(
                    moment(order.pickupTime, 'MMM D h:mm a').format(),
                  ),
                }
              : {},
          orderDelivery: {
            address: customer?.address || null,
            notes: null,
          },
          customerPhone: order.customerPhone,
          customerPhoneNumber: customer?.phoneNumber,
          orderStatus: 'Order Created',
          statusId: refundOrder?.externalId
            ? ORDER_TPYE_INTERNAL.refundedOrder
            : order.status === ORDER_TPYE_INTERNAL.voidOrder
              ? ORDER_TPYE_INTERNAL.voidOrder
              : order.orderPreparationStatus ===
                  ORDER_PREPARATION_STATUS.CANCELLED
                ? ORDER_TPYE_INTERNAL.rejectedOreder
                : ORDER_TPYE_INTERNAL.confirmOrder,
          orderTaxes,
          terminalId: order.terminalId,
          terminalName: order.terminalName,
          employeeName: order.employeeName,
          creatorId: order.employeeId,
          employeeId: order.employeeId,
          isPaid: order.isPaid,
          externalId: refundOrder?.externalId
            ? refundOrder.externalId
            : order.externalId,
          orderSourceId: order.orderSourceId,
          orderSourceName: order.orderSourceName,
          reason: order.reason,
          paymentTerminalTransactions,
        };
        orderIds.push(order.id);
        ordersList.push(orderData);
      },
    );
    Promise.all(ordersPromise)
      .then(() => {
        resolve({ orders: ordersList, orderIds });
        return true;
      })
      .catch((error) => {
        console.error(error);
      });
  });
};

function orderPreprationStatus(
  type: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS],
) {
  switch (type) {
    case ORDER_PREPARATION_STATUS.NEW_ORDER:
      return STRINGS.newOrder;
    case ORDER_PREPARATION_STATUS.IN_KITCHEN:
      return STRINGS.inKitchen;
    case ORDER_PREPARATION_STATUS.READY_TO_COLLECT:
      return STRINGS.readyToCollect;
    case ORDER_PREPARATION_STATUS.COMPLETED:
      return STRINGS.completed;
    case ORDER_PREPARATION_STATUS.CANCELLED:
      return STRINGS.cancelled;
    default:
      return STRINGS.newOrder;
  }
}

export const fetchSingleOrder = ({
  orderId,
  type,
}: {
  orderId: number;
  type?: string;
}): Promise<ORDER | null> => {
  return new Promise((resolve) => {
    const execute = async () => {
      const order = type
        ? await fetchSingleRefundOrderQuery(orderId)
        : await fetchSingleOrderQuery(orderId);
      if (!order) {
        resolve(null);
        return;
      }
      const productsData: OrderProduct[] = await fetchOrderProducts(
        type ? order.POSOrderId : orderId,
      );
      const orderTaxes = fetchOrderProductTaxes(productsData);
      const payments = await fetchOrderPayments(orderId);
      const loyaltyDiscounts = await fetchOrderLoyaltyDiscounts(orderId);
      const orderData: ORDER = {
        store: {
          id: order.storeId,
          name: order.storeName,
        },
        parkOrderAsComplete: false,
        externalId: order.externalId,
        code: order.code,
        POSOrderId: type ? order.POSOrderId : orderId,
        date: order.date,
        type: order.type,
        loyaltySaving: order.loyaltySaving,
        customerLabel: order.customerLabel,
        deliveryNotes: order.deliveryNotes,
        pickupTime: order.pickupTime,
        advanceOrderTime: order.advanceOrderTime ?? '',
        taxInvoiceNumber: order.taxInvoiceNumber,
        source: ORDER_SOURCE.POS,
        isSplitOrder: Boolean(order.isSplitOrder),
        isTaxAuthority: Boolean(order.isTaxAuthority),
        noOfRePrints: order.noOfRePrints,
        isRefunded: Boolean(order.isRefunded),
        refundedAmount: order.refundedAmount,
        shiftId: order.shiftId,
        storeId: order.storeId,
        notes: order.notes,
        isParked: order.status === 1 ? true : false,
        orderProducts: productsData,
        orderPayments: payments.map((val) => {
          return {
            paymentMethodId: val.paymentMethodId,
            paymentMethod: {
              id: val.paymentMethodId,
              name: val.paymentMethodName,
            },
            totalAmount: val.totalAmount,
            deliveryCharges: val.deliveryCharges,
            subTotal: val.subTotal,
            discount: val.discount,
            tax: val.tax,
            tip: val.tips,
            isRefunded: Boolean(val.isRefunded),
            refundedAmount: val.refundedAmount,
            paidAmount: val.paidAmount,
            changedAmount: val.changedAmount,
            paymentMethodType: val.paymentMethodType,
            customDeliveryCharges: val.customDeliveryCharges,
          };
        }),
        loyaltyDiscounts,
        accumulatedPayment: {
          paymentMethodId: order.paymentMethodId,
          paymentMethod: {
            id: order.paymentMethodId,
            name: order.paymentMethodName,
          },
          totalAmount: order.totalAmount,
          deliveryCharges: order.deliveryCharges,
          subTotal: order.subTotal,
          discount: order.discount,
          tax: order.tax,
          tip: order.tips,
          isRefunded: Boolean(order.isRefunded),
          refundedAmount: order.refundedAmount,
          paidAmount: order.paidAmount,
          changedAmount: order.changedAmount,
          paymentMethodType: order.paymentMethodType,
          customDeliveryCharges: order.customDeliveryCharges,
        },

        tenantId: order.tenantId,
        guestUserOrder: Boolean(order.guestUserOrder),
        chargesValue: order.chargesValue,
        chargesRate: order.chargesRate,
        totalCharges: order.totalCharges,
        customer: {
          firstName: order?.firstName ?? '',
          lastName: order?.lastName ?? '',
          phoneNumber: order?.phoneNumber ?? '',
          recordId: order?.recordId ?? '',
          address: order?.address ?? '',
          email: order?.email ?? '',
          customerId: order?.customerId ?? '',
        },
        orderPickup: {},
        orderDelivery: {},
        customerPhone: order.customerPhone,
        orderStatus: orderPreprationStatus(order.orderPreparationStatus),
        orderTaxes,
        terminalId: order.terminalId,
        terminalName: order.terminalName,
        employeeName: order.employeeName,
        employeeId: order.employeeId,
        isPaid: order.isPaid,
        orderSourceId: order.orderSourceId,
        orderSourceName: order.orderSourceName,
        reason: order.reason,
      };

      resolve(orderData);
    };
    execute();
  });
};

export const updatePaymentForUnpaid = async (request: {
  orderId: number;
  paymentMethodId: number;
  paymentMethodName: string;
  paymentMethodType: number;
  changedAmount: number;
  paidAmount: number;
  terminalConfig?: PgTerminalConfig;
  gatewayPaymentAmount?: number;
}): Promise<void> => {
  const {
    orderId,
    paymentMethodId,
    paymentMethodName,
    paymentMethodType,

    changedAmount,
    paidAmount,
    terminalConfig,
    gatewayPaymentAmount,
  } = request;

  // ── Payment gateway: process the card sale before updating the order ──────
  let gatewayTransactionId: string | null = null;
  if (terminalConfig && Number(gatewayPaymentAmount) > 0) {
    const order = await fetchOrderById(orderId);

    const result = await processPayment({
      terminalConfig,
      orderId: order?.externalId,
      amount: Number(gatewayPaymentAmount),
    });

    if (!result.success) {
      throw new Error(`Payment declined: ${result.message}`);
    }

    gatewayTransactionId =
      result.invoiceNumber != null ? String(result.invoiceNumber) : null;
  }
  // ────────────────────────────────────────────────────────────────────────

  const db = sqLiteClient.dB as SQLiteDatabase;
  await db.run('BEGIN TRANSACTION');

  const updateOrderQuery = gatewayTransactionId
    ? `
      UPDATE Orders
      SET isPaid = ?, transactionId = ?
      WHERE id = ?;
    `
    : `
      UPDATE Orders
      SET isPaid = ?
      WHERE id = ?;
    `;
  const updateOrderArgs = gatewayTransactionId
    ? [1, gatewayTransactionId, orderId]
    : [1, orderId];
  await db.run(updateOrderQuery, updateOrderArgs);

  const updatePaymentQuery = `
      UPDATE OrderPayments
      SET  paymentMethodId = ?, paymentMethodName = ?, paymentMethodType = ?, changedAmount = ?, paidAmount = ?
      WHERE orderId = ?;
    `;
  const updatePaymentArgs = [
    paymentMethodId,
    paymentMethodName,
    paymentMethodType,
    changedAmount,
    paidAmount,
    orderId,
  ];
  await db.run(updatePaymentQuery, updatePaymentArgs);
  // Commit Transaction
  await db.run('COMMIT');
};

export const updateReprintCount = async (orderId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const updateSql = `
    UPDATE Orders
    SET noOfRePrints = noOfRePrints + 1
    WHERE id=?`;

  try {
    await dB.run(updateSql, [orderId]);
    return true;
  } catch (error) {
    console.error('Error updating order preparation status:', error);
    return false;
  }
};

export const updateRefundedStatus = async ({
  orderId,
  productIds,
}: {
  orderId: number;
  productIds: number[];
}) => {
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const updateSql = `
      UPDATE Orders
      SET isRefunded = 1
      WHERE id=?`;
    await dB.run(updateSql, [orderId]);
    return true;
  } catch (error) {
    console.error('Error updating order preparation status:', error);
    return false;
  }
};

export const updateParkOrderAsComplete = async (orderId: number) => {
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const updateSql = `
      UPDATE Orders
      SET parkOrderAsComplete = 1
      WHERE id=?`;
    await dB.run(updateSql, [orderId]);
    return true;
  } catch {
    return false;
  }
};

export const addTaxInvoiceNumber = async ({
  orderId,
  invoiceNumber,
}: {
  orderId: number;
  invoiceNumber: string;
}) => {
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const updateSql = `
      UPDATE Orders
      SET taxInvoiceNumber = ?
      WHERE id=?`;
    await dB.run(updateSql, [invoiceNumber, orderId]);
    return true;
  } catch {
    return false;
  }
};

export const updateProductRemainingQuantity = async (params: {
  orderProductIds: number[];
  orderId: number;
  type: 'bump' | 'recall';
}): Promise<boolean> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const { orderProductIds, orderId, type } = params;

  if (!orderProductIds?.length) {
    throw new Error('orderProductIds array is required and must not be empty');
  }

  let firstProductId: number | null = null;

  for (const orderProductId of orderProductIds) {
    const row: { productId: number; quantity: number } | undefined =
      await dB?.get(
        'SELECT productId, quantity FROM OrderProducts WHERE id = ? AND orderId = ?',
        [orderProductId, orderId],
      );

    if (!row) {
      throw new Error(`Order product not found: ${orderProductId}`);
    }

    if (firstProductId === null) {
      firstProductId = row.productId;
    }

    if (type === 'bump') {
      await dB.run(
        'UPDATE OrderProducts SET remainingQuantity = 0 WHERE id = ? AND orderId = ?',
        [orderProductId, orderId],
      );
    } else if (type === 'recall') {
      await dB.run(
        'UPDATE OrderProducts SET remainingQuantity = ? WHERE id = ? AND orderId = ?',
        [row.quantity, orderProductId, orderId],
      );
    } else {
      throw new Error('Invalid type. Use "bump" or "recall"');
    }
  }

  if (type === 'bump' && firstProductId !== null) {
    await updateProductPreparationStatus(
      orderId,
      firstProductId,
      false,
      ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
    );
  } else if (type === 'recall') {
    await revertOrderToKitchenOnRecall(orderId);
  }

  return true;
};

const fetchActiveOrderIds = async (): Promise<number[]> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
  const todaysShift = await dB.get(query);

  // const openingDateTime = moment.utc(`${todaysShift?.date}`).format();
  const openingDateTime = moment
    .utc(`${todaysShift?.date} ${todaysShift?.openingTime}`)
    .format();
  const rows: { orderId: number }[] = await dB?.all(
    `SELECT DISTINCT op.orderId 
     FROM OrderProducts op
     INNER JOIN Orders o ON o.id = op.orderId
     WHERE COALESCE(op.remainingQuantity, op.quantity) > 0
     AND o.date >= ?`,
    [openingDateTime],
  );

  return rows?.map((r) => r.orderId) ?? [];
};

export const fetchActiveOrders = async (): Promise<ORDER[]> => {
  const activeOrderIds = await fetchActiveOrderIds();
  const orders: ORDER[] = [];

  await Promise.all(
    activeOrderIds.map(async (orderId) => {
      const order = await fetchSingleOrder({ orderId });
      if (order) {
        orders.push(order);
      }
    }),
  );

  return orders;
};

export const fetchOrdersInShift = async (): Promise<ORDER[]> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
  const todaysShift = await dB.get(query);

  // const openingDateTime = moment.utc(`${todaysShift?.date}`).format();
  const openingDateTime = moment
    .utc(`${todaysShift?.date} ${todaysShift?.openingTime}`)
    .format();

  const rows: { id: number }[] = await dB?.all(
    'SELECT id FROM Orders WHERE date >= ? AND status = 4 AND orderPreparationStatus != 25 ORDER BY id',
    [openingDateTime],
  );
  const orderIds = rows?.map((r) => r.id) ?? [];

  const orders: ORDER[] = [];
  await Promise.all(
    orderIds.map(async (orderId) => {
      const order = await fetchSingleOrder({ orderId });
      if (order) {
        orders.push(order);
      }
    }),
  );

  return orders;
};
export type ShiftOrderSummary = {
  POSOrderId: number;
  code: string;
  date: string;
  type: number;
  orderStatus: string;
  notes: string;
  orderNotes: string;
  store: { id: number; name: string };
  customerName: string;
  orderProducts: any[];
  shiftId: number;
  isParked?: boolean;
  isPaid: number;
  isRefunded: boolean;
  employeeName: string;
  pickupTime: string;
};
export type KDSOrderProduct = {
  posProdId?: number;
  productId: number;
  productName: string;
  productVariantName: string;
  quantity: number;
  remainingQuantity?: number;
  notes: string;
  productNotes: string;
  category: { id: number; name: string };
  orderProductModifiers: any[];
};
export const fetchActiveOrdersSimplified = async (): Promise<
  ShiftOrderSummary[]
> => {
  const orders = await fetchActiveOrders();
  return orders.map(mapOrderToShiftSummary);
};
export const fetchOrdersInShiftSimplified = async (): Promise<
  ShiftOrderSummary[]
> => {
  const orders = await fetchOrdersInShift();
  return orders.map(mapOrderToShiftSummary);
};

const mapOrderToShiftSummary = (order: ORDER): ShiftOrderSummary => {
  const customer = order.customer as { firstName?: string; lastName?: string };
  const customerName =
    customer && (customer.firstName || customer.lastName)
      ? [customer.firstName, customer.lastName].filter(Boolean).join(' ')
      : '';

  return {
    POSOrderId: order.POSOrderId,
    code: order.code,
    date: order.date,
    type: order.type,
    orderStatus: order.orderStatus,
    notes: order.notes || '',
    orderNotes: order.notes || '',
    store: order.store,
    customerName,
    orderProducts: order.orderProducts.map(mapProductToKDS),
    shiftId: order.shiftId,
    isParked: order.isParked,
    isPaid: order.isPaid,
    isRefunded: order.isRefunded,
    employeeName: order.employeeName,
    pickupTime: order.pickupTime,
  };
};
const mapProductToKDS = (product: OrderProduct): KDSOrderProduct => ({
  posProdId: product.posProdId,
  productId: product.productId,
  productName: product.productName,
  productVariantName: product.productVariantName || '',
  quantity: product.quantity,
  remainingQuantity: product.remainingQuantity,
  notes: product.notes || '',
  productNotes: product.notes || '',
  category: product.category,
  orderProductModifiers: product.orderProductModifiers.map((mod) => ({
    modifierName: mod.modifierName,
    values: mod.orderProductModifierValues.map((v) => ({
      id: v.parentId === 0 ? v.modifierValueId : undefined,
      parentId: v.parentId,
      modifierValueName: v.modifierValueName,
      quantity: v.quantity,
    })),
  })),
});

/** Mark original order fully refunded (before creating replacement order). */
export async function markOrderFullyRefunded(orderId: number): Promise<void> {
  const db = sqLiteClient.dB as SQLiteDatabase;
  const row: { total?: number } | undefined = await db.get(
    `SELECT COALESCE(SUM(totalAmount), 0) AS total FROM OrderPayments WHERE orderId = ?`,
    [orderId],
  );
  const total = parseFloat(String(row?.total ?? 0));
  await db.run(
    `UPDATE Orders SET isRefunded = 1, refundedAmount = ?, status = ? WHERE id = ?`,
    [total, ORDER_TPYE_INTERNAL.refundedOrder, orderId],
  );
}

/**
 * Paid advance modify: always refund the original order in full, insert the replacement order,
 * link new → old via `refundedOrderId`, and old → new via `modifiedOrderId` = new order `externalId`.
 */
export async function advancePaidModifyRefundReplace(params: {
  originalOrderId: number;
  order: ORDER_ENTITY;
  orderPayment: ORDER_PAYMENT_ENTITY | ORDER_PAYMENT_ENTITY[];
  orderProducts: PRODUCT_FOR_ORDER[];
  orderCustomer: ORDER_CUSTOMER_ENTITY | null;
}): Promise<any> {
  const { originalOrderId, order, orderPayment, orderProducts, orderCustomer } =
    params;

  const dbCheck = sqLiteClient.dB as SQLiteDatabase;
  const supersededRow: { modifiedOrderId?: string | null } | undefined =
    await dbCheck.get(`SELECT modifiedOrderId FROM Orders WHERE id = ?`, [
      originalOrderId,
    ]);
  if (
    supersededRow?.modifiedOrderId != null &&
    String(supersededRow.modifiedOrderId).trim() !== ''
  ) {
    throw new Error(
      'This order was already modified and cannot be modified again.',
    );
  }

  await markOrderFullyRefunded(originalOrderId);
  const newOrder: ORDER_ENTITY = {
    ...order,
    refundedOrderId: originalOrderId,
  };
  const inserted = await insertOrder(
    newOrder,
    orderPayment,
    orderProducts,
    orderCustomer,
  );
  const replacementExternalId = String(
    (inserted as any)?.externalId ?? '',
  ).trim();
  if (replacementExternalId) {
    const db = sqLiteClient.dB as SQLiteDatabase;
    await db.run(`UPDATE Orders SET modifiedOrderId = ? WHERE id = ?`, [
      replacementExternalId,
      originalOrderId,
    ]);
  }
  return fetchSingleOrder({ orderId: (inserted as any)?.id });
}
