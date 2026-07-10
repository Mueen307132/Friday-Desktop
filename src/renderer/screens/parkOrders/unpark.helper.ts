import getKitchenPrintTemplate from 'main/Database/helper/kitchenPrint';
import { showAlert } from 'renderer/utils/alert';
import getReceiptTemplateGeneral from 'renderer/components/Printer';
import getEmailTemplateGeneral from 'renderer/components/Printer/EmailReceipt';
import { getTaxesList } from 'utils/helper';
import {
  MODIFIER_FOR_ORDER,
  ModifierHelperState,
} from 'utils/helper/types.helper';
import {
  CUSTOMER,
  ORDER_ENTITY,
  ORDER_PREPARATION_STATUS,
  ORDER_TPYE_INTERNAL,
  OrderProduct,
  OrderProductModifier,
} from 'utils/types';

const mapModifiersToDB = (
  modifiers: MODIFIER_FOR_ORDER[] | OrderProductModifier[],
): {
  [key: string]: ModifierHelperState;
} => {
  const modifierMap: { [key: string]: ModifierHelperState } = {};
  modifiers.forEach((modifier) => {
    const { modifierId, modifierName, orderProductModifierValues } = modifier;

    if (!modifierMap[modifierId.toString()]) {
      modifierMap[modifierId.toString()] = {
        id: modifierId,
        modifierId,
        name: modifierName,
        modifersValues: [],
        selectedCount: 1,
        compulsory: true,
        allowedSelection: 1,
      };
    }

    if (
      orderProductModifierValues &&
      Array.isArray(orderProductModifierValues)
    ) {
      orderProductModifierValues.forEach((subValue) => {
        if (subValue) {
          modifierMap[modifierId.toString()].modifersValues.push({
            id: subValue.modifierValueId,
            salePrice: subValue.price,
            name: subValue.modifierValueName,
            parentId: subValue.parentId,
          });
        }
      });
    }
  });

  return modifierMap;
};

export default mapModifiersToDB;

export const PrintOrderDetailsByOrderId = async ({
  orderId,
  storeAddress,
  employee,
  isDuplicate,
  isParkedOrder = false,
  kitchenPrint,
  printThisOrder,
  isTempSlip = false,
  isMasterDevice,
  printerDataGenerator,
  templateData,
  printRecount,
  priceExclusiveTax,
  isEmail = false,
  email = '',
  sendEmail,
}: {
  orderId?: number;
  storeAddress?: any;
  employee?: {
    id: string;
    name: string;
  };
  isDuplicate?: boolean;
  isParkedOrder?: boolean;
  kitchenPrint?: any;
  isTempSlip?: boolean;
  printThisOrder?: any;
  isMasterDevice?: boolean;
  foundedOrder?: any;
  printerDataGenerator?: any;
  templateData?: any;
  printRecount?: any;
  priceExclusiveTax?: any;
  isEmail?: boolean;
  email?: string;
  sendEmail?: any;
}) => {
  const alreadyHaveData = { data: templateData };
  const result = templateData
    ? alreadyHaveData
    : ((await printerDataGenerator({
        orderId,
        storeAddress,
        employee,
        isDuplicate,
        isMasterDevice,
        isParkedOrder,
      })) as any);

  if (Object.keys(result?.data ?? {})?.length) {
    const order =
      (result?.data?.order?.id || result?.data?.order?.POSOrderId
        ? result?.data?.order
        : result?.data?.order?.data) || {};
    const url =
      window.env.taxInvoice && window.env.taxInvoice === 'true'
        ? await window.app.getLocalURL({ type: window.env.taxEntity })
        : null;
    console.log('data for receipt', {
      ...result?.data,
      order,
      taxLogo: url,
      isTempSlip: isTempSlip || false,
      priceExclusiveTax,
    });

    const template = isEmail
      ? getEmailTemplateGeneral({
          ...result?.data,
          order,
          taxLogo: url,
          isTempSlip: isTempSlip || false,
          priceExclusiveTax,
        })
      : getReceiptTemplateGeneral({
          ...result?.data,
          order,
          taxLogo: url,
          isTempSlip: isTempSlip || false,
          priceExclusiveTax,
        });

    if (template) {
      await kitchenPrint(template).then((resp: any) => {
        const response = resp?.data;
        if (response) {
          const printCount = result?.data?.defaultPrints
            ? result.data?.defaultPrints
            : 1;

          const printMultipleTimes = (count: number, callback: () => void) => {
            if (count <= 0) {
              callback();
              return;
            }

            window.app.printComponent(response, () => {
              printMultipleTimes(count - 1, callback);
            });
          };
          if (isEmail && email) {
            sendEmail({ email, receiptHtml: template });
          } else
            printMultipleTimes(printCount, () => {
              if (orderId && printRecount) {
                printRecount({ orderId });
              } else {
                return true;
              }
            });
        }
      });
    }
  }
};

export const onPrintOrderById = async ({
  orderId,
  storeAddress,
  employee,
  isDuplicate,
  isParkedOrder = false,
  kitchenPrint,
  printThisOrder,
  isMasterDevice,
  foundedRefundedOrder,
  foundedOrder,
}: {
  orderId: number;
  storeAddress: any;
  employee: {
    id: string;
    name: string;
  };
  isDuplicate: boolean;
  isParkedOrder?: boolean;
  kitchenPrint?: any;
  printThisOrder?: any;
  isMasterDevice?: boolean;
  foundedRefundedOrder?: any;
  foundedOrder?: any;
}) => {
  try {
    const order = foundedOrder;
    const refundOrder = foundedRefundedOrder;
    const customer: CUSTOMER =
      order?.customer === null
        ? {
            id: 0,
            firstName: '',
            lastName: '',
            address: '',
            email: '',
            phoneNumber: '',
            isSynced: 0,
          }
        : (order?.customer as CUSTOMER);

    const payment = {
      total:
        order?.accumulatedPayment?.totalAmount -
        (Object?.keys(refundOrder ?? {})?.length
          ? refundOrder?.accumulatedPayment?.totalAmount
          : 0),
      subTotal:
        order?.accumulatedPayment?.subTotal -
        (Object?.keys(refundOrder ?? {})?.length
          ? refundOrder?.accumulatedPayment?.subTotal
          : 0),
      tax:
        order?.accumulatedPayment?.tax -
        (Object?.keys(refundOrder ?? {})?.length
          ? refundOrder?.accumulatedPayment?.tax
          : 0),
      tip: order?.accumulatedPayment?.tip,
      discount:
        order?.accumulatedPayment?.discount -
        (Object?.keys(refundOrder ?? {})?.length
          ? refundOrder?.accumulatedPayment?.discount
          : 0),
      paidAmount: order?.accumulatedPayment?.paidAmount,
      changedAmount: order?.accumulatedPayment?.changedAmount,
      deliveryCharges: order?.accumulatedPayment?.customDeliveryCharges,
    };

    const customerPayload =
      customer?.phoneNumber === ''
        ? {
            name: 'Guest Customer',
            phoneNumber: '-',
            address: '',
          }
        : {
            name: `${customer?.firstName ?? ''} ${customer?.lastName ?? ''}`,
            phoneNumber: `${customer?.phoneNumber ?? ''}`,
            address:
              customer?.address && customer?.address !== null
                ? customer?.address
                : '---',
          };

    const orderEntity: ORDER_ENTITY = {
      orderId: '',
      source: order?.source,
      code: order?.code,
      type: order?.type,
      pickupTime: order?.pickupTime,
      storeId: order?.storeId,
      storeName: '',
      date: order?.date,
      notes: order?.notes,
      deliveryNotes: order?.deliveryNotes,
      customerPhone: order?.customerPhone,
      chargesValue: order?.chargesValue,
      chargesRate: order?.chargesRate,
      totalCharges: order?.totalCharges,
      guestUserOrder: 0,
      isSplitOrder: order?.isSplitOrder ? 1 : 0,
      isTaxAuthority: order?.isTaxAuthority ? 1 : 0,
      noOfRePrints: order?.noOfRePrints,
      isRefunded: order?.isRefunded ? 1 : 0,
      refundedAmount: order?.refundedAmount,
      shiftId: order?.shiftId,
      terminalId: order?.terminalId,
      terminalName: order?.terminalName,
      employeeId: order?.employeeId,
      employeeName: order?.employeeName,
      tenantId: order?.tenantId,
      orderPreparationStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
      status: ORDER_TPYE_INTERNAL.confirmOrder,
      isSynced: 0,
      isPaid: 0,
      externalId: order?.externalId,
      salesOrderId: '',
      reason: '',
      isOrderRefunded: 0,
      parkOrderAsComplete: 0,
      orderSourceId: order?.orderSourceId,
      orderSourceName: order?.orderSourceName,
    };

    let products: any = [];

    if (order?.orderProducts?.length) {
      order?.orderProducts?.forEach((prod: any) => {
        const refundProduct = Object?.keys(refundOrder ?? {})?.length
          ? refundOrder?.orderProducts?.filter((refundProd: any) => {
              return refundProd?.refundedProdId === prod?.posProdId;
            })[0]
          : null;

        if (prod?.dealId) {
          const dealIndex = products?.findIndex(
            (item: { dealId: number }) => item?.dealId === prod?.dealId,
          );
          if (dealIndex >= 0) {
            products[dealIndex] = {
              ...products[dealIndex],
              taxes: [
                ...products[dealIndex]?.taxes,
                ...prod?.orderProdcutTaxes?.map((tax: any) => ({
                  ...tax,
                  quantity: prod?.quantity - (refundProduct?.quantity || 0),
                })),
              ],
              products: {
                ...products[dealIndex]?.products,
                [prod.productId]: {
                  ...prod,
                  modifiers: prod?.orderProductModifiers,
                  name: prod?.productName,
                  quantity: prod?.dealQuantity,
                },
              },
            };
          } else {
            products?.push({
              dealId: prod?.dealId,
              taxes: [
                ...prod?.orderProdcutTaxes?.map((tax: any) => ({
                  ...tax,
                  quantity: prod?.quantity - (refundProduct?.quantity || 0),
                })),
              ],
              dealPrice: prod?.dealPrice,
              isDeal: true,
              dealName: prod?.dealName,
              totalCount: prod?.dealQuantity
                ? prod?.quantity -
                  (refundProduct?.quantity || 0) / prod?.dealQuantity
                : 1,
              products: {
                [prod.productId]: {
                  ...prod,
                  modifiers: prod?.orderProductModifiers,
                  name: prod?.productName,
                  quantity: prod?.dealQuantity,
                },
              },
            });
          }
        } else {
          products?.push({
            ...prod,
            totalCount: prod?.quantity - (refundProduct?.quantity || 0),
            modifiers: prod?.orderProductModifiers,
            name: prod?.productName,
            id: prod?.productId,
          });
        }
      });
    }

    const taxes: [
      {
        taxValue: number;
        taxName: string;
        ruleDetailName: string;
        ruleDetailTaxPercentage: string;
      },
    ] = getTaxesList({ items: products, byId: true }) || {};

    const storeDataJSON = await window.app.getFromStorage('store-config');
    const storeData = JSON.parse(storeDataJSON);
    const receipt = storeData.reciept;
    const vatNumber = storeData.vat_number;
    if (!isDuplicate || (isDuplicate && receipt.duplicate_print)) {
      const logoUrl = await window.app.getLocalURL({ type: 'logo' });

      const template = getReceiptTemplateGeneral({
        products,
        payment,
        paymentMethod: order?.orderPayments[0]?.paymentMethod?.name ?? '-',
        taxes,
        order: { ...orderEntity, id: orderId } as ORDER_ENTITY & { id: number },
        address: storeAddress,
        employee,
        logoUrl,
        taxInvoiceNumber: order?.taxInvoiceNumber,
        refundedAmount: Object?.keys(refundOrder ?? {})?.length
          ? refundOrder?.orderPayments[0]?.totalAmount
          : undefined,
        receipt: 'cashier_name' in receipt ? receipt : null,
        customer: customerPayload,
        fromDb: true,
        vatNumber,
        isDuplicate,
        isParkedOrder: !!isParkedOrder,
      });

      // if (isMasterDevice) {
      //   await printThisOrder({ template, orderId });
      // } else {
      //   await kitchenPrint(template).then((resp: any) => {
      //     const response = resp?.data;
      //     if (response) {
      //       window.app.printComponent(response, () => {
      //         window.app.updateReprintCount(orderId);
      //       });
      //     }
      //   });
      // }
      await kitchenPrint(template).then((resp: any) => {
        const response = resp?.data;
        if (response) {
          window.app.printComponent(response, () => {
            window.app.updateReprintCount(orderId);
          });
        }
      });
    } else {
      showAlert('Duplicate Print Not Allowed');
    }
  } catch (error: any) {
    throw new Error('odds', error);
  }
};

export const onPrintKicthenOrder = async ({
  orderId,
  parkItems,
  employee,
  kitchenPrintersList,
  customer,
  order,
}: any) => {
  if (order?.id) {
    const orderEntity: ORDER_ENTITY = {
      orderId: '',
      source: order?.source,
      code: order?.code,
      type: order?.type,
      pickupTime: order?.pickupTime,
      storeId: order?.storeId,
      storeName: '',
      date: order?.date,
      notes: order?.notes,
      deliveryNotes: order?.deliveryNotes,
      customerPhone: order?.customerPhone,
      chargesValue: order?.chargesValue,
      chargesRate: order?.chargesRate,
      totalCharges: order?.totalCharges,
      guestUserOrder: 0,
      isSplitOrder: order?.isSplitOrder ? 1 : 0,
      isTaxAuthority: order?.isTaxAuthority ? 1 : 0,
      noOfRePrints: order?.noOfRePrints,
      isRefunded: order?.isRefunded ? 1 : 0,
      refundedAmount: order?.refundedAmount,
      shiftId: order?.shiftId,
      terminalId: order?.terminalId,
      terminalName: order?.terminalName,
      employeeId: order?.employeeId,
      employeeName: order?.employeeName,
      tenantId: order?.tenantId,
      orderPreparationStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
      status: ORDER_TPYE_INTERNAL.confirmOrder,
      isSynced: 0,
      isPaid: 0,
      externalId: order?.externalId,
      salesOrderId: '',
      reason: '',
      isOrderRefunded: 0,
      customerLabel: order?.customerLabel,
      parkOrderAsComplete: 0,
      orderSourceId: order?.orderSourceId,
      orderSourceName: order?.orderSourceName,
    };
    const products = order?.orderProducts.map((prod: any) => {
      const internalId = prod.internalId;
      const parkedItem = parkItems?.find(
        (parked: any) => parked.internalId === internalId,
      );
      const totalCount = prod.quantity - (parkedItem ? parkedItem.quantity : 0);
      return {
        ...prod,
        totalCount,
        modifiers: prod.orderProductModifiers,
        name: prod?.productName,
        id: prod?.productId,
      };
    });
    parkItems?.forEach((parkedItem: any) => {
      const existsInOrder = order?.orderProducts.some(
        (prod: any) => prod.internalId === parkedItem.internalId,
      );

      if (!existsInOrder) {
        products.push({
          ...parkedItem,
          totalCount: -parkedItem.quantity,
          id: parkedItem.productId,
          productVariantName: parkedItem.variant?.name || '',
        });
      }
    });

    const productsByCategories = segregateDataByCategory(products);

    if (kitchenPrintersList?.length) {
      // Group products by printer
      const productsByPrinter: Record<string, any[]> = {};

      Object.keys(productsByCategories).forEach((category) => {
        const printersForCategory = kitchenPrintersList?.filter(
          (printer: any) => printer.categoryId?.toString() === category,
        );

        printersForCategory.forEach((printer: any) => {
          if (!productsByPrinter[printer.printerName]) {
            productsByPrinter[printer.printerName] = [];
          }
          productsByPrinter[printer.printerName].push(
            ...productsByCategories[category],
          );
        });
      });

      // Iterate over printers and print
      for (const [printerName, products] of Object.entries(productsByPrinter)) {
        const template = getKitchenPrintTemplate({
          products,
          order: {
            ...orderEntity,
            id: orderId,
            customerName: customer?.firstName
              ? customer?.firstName + ' ' + customer?.lastName
              : '',
          } as ORDER_ENTITY & {
            id: number;
            customerName: string;
          },
          employee,
        });

        const blob = new Blob([template], { type: 'text/html' });
        const url = URL.createObjectURL(blob);

        await window.app.printKitchen(url, printerName, () => {});
      }
    }
  }
};

export const kitchenPrintingByCategory = async ({
  orderId,
  employee,
  order,
  kitchenPrintersList = [],
}: {
  orderId: number;
  employee: {
    id: string;
    name: string;
  };
  kitchenPrintersList?: any[];
  order?: any;
}) => {
  const orderEntity: ORDER_ENTITY = {
    orderId: '',
    source: order.source,
    code: order.code,
    type: order.type,
    pickupTime: order.pickupTime,
    storeId: order.storeId,
    storeName: '',
    date: order.date,
    notes: order.notes,
    deliveryNotes: order.deliveryNotes,
    customerPhone: order.customerPhone,
    chargesValue: order.chargesValue,
    chargesRate: order.chargesRate,
    totalCharges: order.totalCharges,
    guestUserOrder: 0,

    isSplitOrder: order.isSplitOrder ? 1 : 0,
    isTaxAuthority: order.isTaxAuthority ? 1 : 0,
    noOfRePrints: order.noOfRePrints,
    isRefunded: order.isRefunded ? 1 : 0,
    refundedAmount: order.refundedAmount,
    shiftId: order.shiftId,
    terminalId: order.terminalId,
    terminalName: order.terminalName,
    employeeId: order.employeeId,
    employeeName: order.employeeName,
    tenantId: order.tenantId,
    orderPreparationStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
    status: ORDER_TPYE_INTERNAL.confirmOrder,
    isSynced: 0,
    isPaid: 0,
    externalId: order.externalId,
    salesOrderId: '',
    reason: '',
    isOrderRefunded: 0,
    parkOrderAsComplete: 0,
    orderSourceId: order.orderSourceId,
    orderSourceName: order.orderSourceName,
  };

  const products = order.orderProducts.map((prod: any) => {
    return {
      ...prod,
      totalCount: prod?.quantity,
      modifiers: prod.orderProductModifiers,
      name: prod?.productName,
      id: prod?.productId,
    };
  });

  const productsByCategories = segregateDataByCategory(products);

  if (kitchenPrintersList?.length > 0) {
    Object.keys(productsByCategories).map(async (category) => {
      const filteredPrinter = kitchenPrintersList?.filter(
        (printer) => printer.categoryId.toString() === category,
      );
      if (filteredPrinter?.length > 0) {
        const finalPrinter = filteredPrinter[0];
        const template = getKitchenPrintTemplate({
          products: productsByCategories[category],
          order: { ...orderEntity, id: orderId } as ORDER_ENTITY & {
            id: number;
          },
          employee,
        });
        const blob = new Blob([template], { type: 'text/html' });
        const url = URL.createObjectURL(blob);

        window.app.printKitchen(
          url,
          finalPrinter.printerName,
          (response) => {},
        );
      }
      return true;
    });
  }
};

/** Sum of (salePrice × requiredQuantity) per DealProduct row; requiredQuantity falls back to 1. */
export function computeDealSalePriceFromDealProducts(rows: any[]): number {
  if (!rows?.length) return 0;
  return rows.reduce((sum, r: any) => {
    const sp = Number(r.salePrice) || 0;
    const rq = Number(r.requiredQuantity);
    const mult = rq > 0 ? rq : 1;
    return sum + sp * mult;
  }, 0);
}

/** Local DB: all DealProduct rows for a deal (for total deal price). */
export const fetchDealProductsForDeal = async (
  dealId: number | undefined | null,
) => {
  if (dealId == null || Number(dealId) <= 0) return [];
  const dealData = await window.app.executeCommand({
    sql: `SELECT salePrice, quantity, requiredQuantity, optionKey, productId, variantId FROM DealProduct WHERE dealId = ${dealId}`,
    args: [],
  });
  return Array.isArray(dealData) ? dealData : [];
};

/** Units per order line for one deal “slot” for this product (quantity × requiredQuantity). */
export function getDealUnitsDenominator(dealData: any): number {
  const slot = Number(dealData?.quantity) || 1;
  const req = Number(dealData?.dealProductRequiredQuantity);
  const reqMult = req > 0 ? req : 1;
  return slot * reqMult;
}

/**
 * Same rule as order.service `totalRequiredProducts`: SUM(MAX(requiredQuantity))
 * per optionKey across DealProduct rows for a deal.
 */
export function aggregateDealTotalRequiredProducts(
  rows: { optionKey?: number | null; requiredQuantity?: number | null }[],
): number {
  const byKey = new Map<number, number>();
  for (const r of rows || []) {
    const k = Number(r.optionKey ?? 0);
    const rq = Number(r.requiredQuantity) || 0;
    byKey.set(k, Math.max(byKey.get(k) ?? 0, rq));
  }
  let s = 0;
  for (const v of byKey.values()) s += v;
  return s > 0 ? s : 1;
}

/** Prefer `totalRequiredProducts` from order lines; else compute from local DealProduct rows. */
export async function resolveTotalRequiredProductsForOrderLine(
  dealId: number | undefined | null,
  fromOrder: number | string | null | undefined,
): Promise<number> {
  const n =
    fromOrder != null && fromOrder !== '' ? Number(fromOrder) : Number.NaN;
  if (Number.isFinite(n) && !Number.isNaN(n)) {
    return n;
  }
  if (dealId == null || Number(dealId) <= 0) return 1;
  const rows = await fetchDealProductsForDeal(dealId);
  return aggregateDealTotalRequiredProducts(rows);
}

export function getDealCountFromOrderLine(
  orderProducts: any,
  dealInternalId: string | undefined,
  totalRequiredProducts: number | undefined,
): number {
  const dealProductsCartCount =
    orderProducts
      ?.filter((op: any) => op.dealInternalId === dealInternalId)
      .reduce((sum: number, op: any) => sum + Number(op.quantity), 0) || 0;
  const d = dealProductsCartCount / (totalRequiredProducts || 1);
  return d > 0 ? d : 1;
}

export const fetchDealsData = async ({
  dealId,
  productId,
  variantId,
}: {
  dealId: number | undefined;
  productId: number;
  variantId: number | null;
}) => {
  let query = `SELECT Deal.*, 
      DealProduct.quantity AS quantity,
      DealProduct.salePrice AS dealProductSalePrice,
      DealProduct.requiredQuantity AS dealProductRequiredQuantity,
      DealProduct.optionKey AS dealProductOptionKey
      FROM Deal
      INNER JOIN DealProduct ON DealProduct.dealId = Deal.id 
      AND DealProduct.productId = ${productId}
      WHERE Deal.id = ${dealId}`;

  if (variantId !== null) {
    query += ` AND DealProduct.variantId = ${variantId}`;
  }

  // eslint-disable-next-line no-await-in-loop
  const dealData = await window.app.executeCommand({
    sql: query,
    args: [],
  });

  const row = dealData[0] ? dealData[0] : {};
  if (row && dealId) {
    const all = await fetchDealProductsForDeal(dealId);
    (row as any).dealSalePriceTotal = computeDealSalePriceFromDealProducts(all);
  }
  return row;
};

const isJsonString = (str: string) => {
  try {
    JSON.parse(str);
  } catch (e) {
    return false;
  }
  return true;
};

export const imageUrlConverter = (
  imageString: string,
  getUrl: boolean,
  type: string,
) => {
  //changeHere
  // const preFix = '/assets/api/app/asset/get';
  // const baseUrl = 'https://gateway.secure.fposclients.com' + preFix;
  const preFix = '/api/app/asset/get';
  const baseUrl = 'https://assets.preprod.fridaypos.com' + preFix;
  const obj = isJsonString(imageString)
    ? JSON.parse(imageString)
    : { original: '', normal: '' };
  const fileName = obj[type] ?? obj.original;
  if (!fileName) return '';
  const tenantName = fileName.split('-')[0] || '';
  if (!tenantName) return '';
  return `${baseUrl}?FileName=${fileName}&TenantName=${tenantName}`;
};

export const getModifierPrice = ({
  modifiers,
  dealId = undefined,
}: {
  modifiers: any;
  dealId: number | undefined;
}) => {
  if (dealId) return 0;

  if (!modifiers || !Array.isArray(modifiers)) return 0;

  return modifiers.reduce((total: number, modifier: any) => {
    const values = modifier.orderProductModifierValues ?? [];
    const modifierTotal = values.reduce(
      (sum: number, v: any) => sum + (Number(v?.price) || 0),
      0,
    );
    return total + modifierTotal;
  }, 0);
};

function segregateDataByCategory(data: PRODUCT_TYPE[]) {
  return data.reduce(
    (acc: { [key: string]: PRODUCT_TYPE[] }, obj: PRODUCT_TYPE) => {
      const { category, totalCount } = obj;

      if (totalCount !== 0) {
        if (!acc[category.id]) {
          acc[category.id] = [];
        }
        acc[category.id].push(obj);
      }
      return acc;
    },
    {},
  );
}

type PRODUCT_TYPE = OrderProduct & {
  totalCount: number;
  modifiers: OrderProductModifier[];
  name: string;
  id: number;
};
