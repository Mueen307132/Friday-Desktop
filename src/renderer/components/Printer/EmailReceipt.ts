import {
  ORDER_ENTITY,
  OrderProductModifier,
  OrderProductModifierValue,
} from 'utils/types';
import {
  ConvertUTCDateToLocal,
  DecoratedPrice,
  getOrderType,
} from 'utils/helper';
import { ConvertUTCTimeToLocal } from 'utils';
import QRCodes from './taxQrCode';

const getEmailTemplateGeneral = ({
  products,
  payment,
  paymentMethod,
  order,
  address,
  employee,
  customer,
  taxes = {},
  receipt = null,
  isDuplicate,
  logoUrl = '',
  taxInvoiceNumber = '',
  vatNumber = '',
  isTempSlip = false,
  isParkedOrder = false,
  refundedAmount,
  priceExclusiveTax,
  taxLogo,
}: {
  products: Array<any>;
  payment: {
    total: number;
    subTotal: number;
    tax: number;
    totalWithTip: number;
    discount: number;
    tip: number | undefined;
    paidAmount: number;
    changedAmount: number;
    deliveryCharges?: number;
  };
  paymentMethod: string;
  order: ORDER_ENTITY & { id: number };
  isTempSlip?: boolean;
  address: any;
  employee: { id: string; name: string };
  customer: { name: string; phoneNumber: string; address: string };
  taxes?: any;
  receipt: any | null;
  logoUrl: string;
  isDuplicate?: boolean;
  isParkedOrder?: boolean;
  refundedAmount?: number;
  vatNumber?: string;
  taxInvoiceNumber: string;
  priceExclusiveTax?: any;
  taxLogo: any;
}) => {
  const ADDRESS_LINE_SEPARATOR = ' ||#ADDR2#|| ';
  const splitCustomerAddress = (fullAddress?: string) => {
    const safeAddress = String(fullAddress || '');
    const [line1, ...rest] = safeAddress.split(ADDRESS_LINE_SEPARATOR);
    return {
      line1: line1?.trim() || '',
      line2: rest.join(ADDRESS_LINE_SEPARATOR).trim(),
    };
  };
  const customerAddressParts = splitCustomerAddress(customer?.address);
  const checkNull = (amount: number) =>
    `<span>${DecoratedPrice(amount !== null ? amount : 0)}</span>`;
  const getModPrice = (v: any) => Number(v?.salePrice ?? v?.price ?? 0) || 0;
  const calcModsUnitPrice = (mods: any[]): number =>
    (mods ?? []).reduce((acc: number, mod: any) => {
      const vals = mod?.modifersValues ?? mod?.orderProductModifierValues ?? [];
      return acc + vals.reduce((s: number, v: any) => s + getModPrice(v), 0);
    }, 0);

  const STORE_DATA = () => {
    if (address && address?.length > 0 && address[0].length > 0) {
      const defaultAddress = address[0][0];
      return {
        address: defaultAddress?.address,
        city: `${defaultAddress?.city}, ${defaultAddress?.state}`,
        email: defaultAddress?.email,
      };
    }
    return { address: '', city: '', email: '' };
  };

  const getTaxes = () => {
    const taxList = Object.values(taxes || {});
    if (!taxList.length) return '';

    return taxList.map((tax: any) => {
      const taxName = tax?.taxName || tax?.ruleDetailName || 'Tax';
      const percentage =
        tax?.applicableTaxPercentage || tax?.taxPercentage || 0;
      const taxValue = tax?.taxValue ?? 0;

      return `
        <tr>
          <td colspan="2" style="text-align:right;padding:6px 8px;font-size:13px;">
            ${taxName} (${percentage}%)
          </td>
          <td style="text-align:right;padding:6px 8px;font-size:13px;">
            ${DecoratedPrice(taxValue)}
          </td>
        </tr>
      `;
    });
  };

  const getOrderProducts = () => {
    return products
      ?.map((product) => {
        const totalCount = product?.totalCount ?? 0;
        const modsUnitPrice = calcModsUnitPrice(Object.values(product?.modifiers ?? {}));
        const totalPrice = ((product?.price ?? 0) - modsUnitPrice) * totalCount;

        return `
          <tr>
            <td style="padding:6px 8px;font-size:13px;">${product?.name}</td>
            <td style="text-align:center;padding:6px 8px;">${totalCount}</td>
            <td style="text-align:right;padding:6px 8px;">${checkNull(totalPrice)}</td>
          </tr>
        `;
      })
      .join('');
  };

  return `
  <html>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Order Receipt</title>
    </head>
    <body style="margin:0;padding:0;font-family:Arial, Helvetica, sans-serif;background:#f9f9f9;">
      <table cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:auto;background:#fff;border:1px solid #ddd;">
        <tr>
          <td style="text-align:center;padding:20px 10px;">
            ${
              logoUrl
                ? `<img src="cid:logo" alt="Company Logo" style="max-width:180px;height:auto;"/>`
                : `<h2 style="margin:0;color:#333;">${receipt?.store_name || 'Store Name'}</h2>`
            }
          </td>
        </tr>

        <tr>
          <td style="text-align:center;padding-bottom:5px;">
            <h3 style="margin:0;font-size:20px;color:#000;">ORDER #${order?.code}</h3>
            ${
              isTempSlip
                ? `<p style="margin:0;color:#cc0000;font-weight:bold;">Temporary Slip</p>`
                : isDuplicate
                  ? `<p style="margin:0;color:#cc0000;font-weight:bold;">Duplicate Copy</p>`
                  : isParkedOrder
                    ? `<p style="margin:0;color:#cc0000;font-weight:bold;">Parked Order</p>`
                    : ''
            }
          </td>
        </tr>

        <tr>
          <td style="padding:0 20px 10px 20px;">
            <p style="margin:2px 0;font-size:13px;text-align:center;">
              ${STORE_DATA().address}<br/>
              ${STORE_DATA().city}
            </p>
            <p style="margin:4px 0;font-size:13px;">Order Type: ${getOrderType(order?.type)}</p>
            <p style="margin:4px 0;font-size:13px;">Date: ${ConvertUTCDateToLocal(order?.date)} | Time: ${ConvertUTCTimeToLocal(order?.date, true)}</p>
            <p style="margin:4px 0;font-size:13px;">Cashier: ${employee?.name}</p>
            <p style="margin:4px 0;font-size:13px;">Customer: ${customer?.name} ${customer?.phoneNumber ? `(${customer.phoneNumber})` : ''}</p>
            ${
              order?.type === 2
                ? `<p style="margin:4px 0;font-size:13px;">Address 1: ${customerAddressParts.line1}</p>
                   ${customerAddressParts.line2 ? `<p style="margin:4px 0;font-size:13px;">Address 2: ${customerAddressParts.line2}</p>` : ''}`
                : ''
            }
            ${
              String(order?.deliveryNotes || '').trim() !== ''
                ? `<p style="margin:4px 0;font-size:13px;">Delivery Notes: ${order.deliveryNotes}</p>`
                : ''
            }
          </td>
        </tr>

        <tr>
          <td>
            <table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">
              <thead>
                <tr style="background:#efefef;">
                  <th style="text-align:left;padding:8px;font-size:13px;">Item</th>
                  <th style="text-align:center;padding:8px;font-size:13px;">Qty</th>
                  <th style="text-align:right;padding:8px;font-size:13px;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${getOrderProducts()}
                <tr><td colspan="3" style="border-top:1px solid #ddd;"></td></tr>
                <tr><td colspan="2" style="text-align:right;padding:6px;">Subtotal</td><td style="text-align:right;padding:6px;">${checkNull(payment.subTotal)}</td></tr>
                ${
                  payment.discount > 0
                    ? `<tr><td colspan="2" style="text-align:right;padding:6px;">Discount</td><td style="text-align:right;padding:6px;">${checkNull(payment.discount)}</td></tr>`
                    : ''
                }
                ${getTaxes().join('')}
                <tr><td colspan="2" style="text-align:right;padding:6px;">Total</td><td style="text-align:right;padding:6px;font-weight:bold;">${checkNull(payment.totalWithTip)}</td></tr>
                <tr><td colspan="2" style="text-align:right;padding:6px;">Paid (${paymentMethod})</td><td style="text-align:right;padding:6px;">${checkNull(payment.paidAmount)}</td></tr>
                ${
                  refundedAmount
                    ? `<tr><td colspan="2" style="text-align:right;padding:6px;">Refunded</td><td style="text-align:right;padding:6px;">${DecoratedPrice(refundedAmount)}</td></tr>`
                    : ''
                }
              </tbody>
            </table>
          </td>
        </tr>

        <tr>
          <td style="text-align:center;background:#f1f1f1;padding:15px;">
            <p style="margin:0;font-size:13px;">Thank you for your purchase!</p>
            <p style="margin:0;font-size:12px;">Powered by Friday POS</p>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
};

export default getEmailTemplateGeneral;
