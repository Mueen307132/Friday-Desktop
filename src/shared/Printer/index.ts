/* eslint-disable no-nested-ternary */
import { ORDER_ENTITY } from '../../utils/types';
import { ConvertUTCDateToLocal, getOrderType } from '../../utils/helper';
import { ConvertUTCTimeToLocal } from '../../utils';
import { ModifierValuesType, ModifiersType } from 'renderer/screens/cart/types';
import QRCodes from './taxQrCode';
import getSymbolFromCurrency from 'currency-symbol-map';
import { getValuForTemp } from '../../shared/serverHelpers';

const DecoratedPrice = (
  value: string | number,
  isCurrencyReq = true,
  isFixedValue = true,
) => {
  const currency: any = getValuForTemp('currency');
  const cachedCurrencySymbol = getSymbolFromCurrency(currency);
  const Currency = isCurrencyReq ? `${cachedCurrencySymbol} ` : '';
  // Helper function for proper rounding
  const roundToTwoDecimals = (num: number): number => {
    // Using Math.round with multiplication to avoid floating-point issues
    return Math.round((num + Number.EPSILON) * 100) / 100;
  };

  let numericValue: number;

  if (typeof value === 'number') {
    numericValue = value;
  } else {
    numericValue = parseFloat(value);
  }

  // Apply proper rounding
  const roundedValue = roundToTwoDecimals(numericValue);

  const amount = `${Currency}${roundedValue
    .toFixed(2)
    .replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;

  return isFixedValue ? amount : amount?.split('.')[0];
};

const getReceiptTemplateGeneral = ({
  products,
  payment,
  paymentMethod,
  order,
  address,
  employee,
  customer,
  taxes = {},
  receipt = null,
  fromDb = false,
  isDuplicate,
  logoUrl = '',
  taxInvoiceNumber = '',
  vatNumber = '',
  isParkedOrder = false,
  refundedAmount,
  taxLogo,
}: {
  products: Array<any>;
  payment: {
    total: number;
    subTotal: number;
    tax: number;
    discount: number;
    tip: number | undefined;
    paidAmount: number;
    totalWithTip: number;
    changedAmount: number;
    deliveryCharges?: number;
    netChange?: number | null;
  };
  paymentMethod: string;
  order: ORDER_ENTITY & { id: number };
  address: any;
  employee: {
    id: string;
    name: string;
  };
  customer: {
    name: string;
    phoneNumber: string;
    address: string;
  };
  taxes?: any;
  receipt: {
    cashier_name: boolean;
    customer_logo_id: number;
    duplicate_kitchen: boolean;
    duplicate_print: boolean;
    message: '';
    no_of_reciept: 1;
    print_on_parked: boolean;
    remove_cashier_name: boolean;
    show_discount: boolean;
    show_paid_by: boolean;
    show_postal_code: boolean;
    show_receipt: boolean;
    show_receipt_name: 'Enter...';
    show_store: boolean;
    show_store_address: boolean;
    show_tax: boolean;
    show_tax_calculations: boolean;
    show_vat: boolean;
    show_web_address: boolean;
    store_logo: boolean;
    store_logo_image: '{"thumbnail":"MyWays-IYXVXN6TG.jpg","medium":"MyWays-YI8JNRFHD.jpg","original":"MyWays-9W5GTQGMR.jpg","small":"MyWays-P9C05KBQD.jpg"}';
    store_name: 'Enter...';
    webaddress: 'Enter Url...';
  } | null;
  fromDb: boolean;
  logoUrl: string;
  isDuplicate?: boolean;
  isParkedOrder?: boolean;
  refundedAmount?: number;
  vatNumber?: string;
  taxInvoiceNumber: string;
  taxLogo: any;
}) => {
  /** Strip "(N slices)" from value name for display */
  function stripSlices(name: string): string {
    if (!name || typeof name !== 'string') return '';
    return name.replace(/\s*\(\d+\s*slices?\)\s*$/i, '').trim() || name;
  }

  /**
   * Format variant selection as a single line of value names (e.g. "Small Original"), strips "(N slices)" from names.
   */
  const GetVariantDetailsHtml = (variant: {
    selection?: Record<string, any>;
  }): string => {
    if (!variant?.selection || typeof variant.selection !== 'object') return '';
    const parts = Object.values(variant.selection)
      .map((selected: any) => {
        const rawName = selected?.name ?? selected ?? '';
        const valueName = stripSlices(String(rawName));
        if (!valueName) return '';

        const originalValueName =
          selected?.originalValueName ?? selected?.originalValue ?? '';
        const safeOriginal = originalValueName
          ? `${String(originalValueName)}: `
          : '';

        return `${safeOriginal}<b>${valueName}</b>`;
      })
      .filter(Boolean);

    return parts.length > 0 ? parts.join('<br/>') : '';
  };

  const getVariantPayload = (
    item: any,
  ): { selection: Record<string, any> } | null => {
    if (!item) return null;
    const itemNameLower = String(item?.name || '').toLowerCase();
    const isSliceProduct =
      itemNameLower.includes('slice') || itemNameLower.includes('calzone');
    const removeSizeFromSelection = (selection: Record<string, any>) => {
      if (!isSliceProduct || !selection || typeof selection !== 'object')
        return selection;
      return Object.fromEntries(
        Object.entries(selection).filter(([, selected]: any) => {
          const label = String(
            selected?.originalValueName ??
              selected?.originalValue ??
              selected?.variantName ??
              selected?.title ??
              '',
          ).toLowerCase();
          return !label.includes('size');
        }),
      );
    };
    if (
      item.variant &&
      typeof item.variant === 'object' &&
      item.variant.selection != null
    ) {
      const filteredSelection = removeSizeFromSelection(item.variant.selection);
      return Object.keys(filteredSelection || {}).length > 0
        ? { ...item.variant, selection: filteredSelection }
        : null;
    }
    const sel = item.productVariantSelection;
    if (sel != null) {
      const selection =
        typeof sel === 'string'
          ? (() => {
              try {
                return JSON.parse(sel);
              } catch {
                return null;
              }
            })()
          : sel;
      if (selection && typeof selection === 'object') {
        const filteredSelection = removeSizeFromSelection(selection);
        return Object.keys(filteredSelection || {}).length > 0
          ? { selection: filteredSelection }
          : null;
      }
    }
    return null;
  };

  function getSideFromValueName(name: string): 'left' | 'right' | 'full' {
    if (!name) return 'full';
    const n = name.toLowerCase();
    if (n.includes('left')) return 'left';
    if (n.includes('right')) return 'right';
    return 'full';
  }

  function stripSideFromValueName(name: string): string {
    if (!name) return '';
    return name
      .replace(/\s*-\s*full\s*$/i, '')
      .replace(/\s*-\s*left\s*half\s*$/i, '')
      .replace(/\s*-\s*right\s*half\s*$/i, '')
      .replace(/\s+full\s*$/i, '')
      .replace(/\s+left\s*half\s*$/i, '')
      .replace(/\s+right\s*half\s*$/i, '')
      .trim();
  }

  function getDisplaySubValue(subValueName: string): string | undefined {
    if (!subValueName) return undefined;
    const filtered = subValueName
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.toLowerCase() !== 'regular')
      .join(', ');
    return filtered || undefined;
  }

  const getModifierPrice = (v: any) =>
    Number(v?.salePrice ?? v?.price ?? 0) || 0;

  const calcModsUnitPrice = (mods: any[]): number =>
    (mods ?? []).reduce((acc: number, mod: any) => {
      const vals = mod?.modifersValues ?? mod?.orderProductModifierValues ?? [];
      return acc + vals.reduce((s: number, v: any) => s + getModifierPrice(v), 0);
    }, 0);

  const modifierPriority = (name: string): number => {
    const n = (name || '').toLowerCase();
    if (n.includes('upgrade combo')) return 0;
    if (n.includes('combo')) return 1;
    if (n.includes('additional')) return 2;
    if (n.includes('sauce')) return 3;
    if (n.includes('premium topping')) return 5;
    if (n.includes('topping')) return 4;
    if (n.includes('upgrade drink')) return 6;
    return 99;
  };

  type ModifierDisplayItem = {
    modifierName: string;
    valueName: string;
    subValueName?: string;
    salePrice?: number;
    count: number;
  };

  function groupModifiersBySide(data: any[]): {
    left: ModifierDisplayItem[];
    right: ModifierDisplayItem[];
    full: ModifierDisplayItem[];
  } {
    const left: ModifierDisplayItem[] = [];
    const right: ModifierDisplayItem[] = [];
    const full: ModifierDisplayItem[] = [];

    (data || []).forEach((mod: any) => {
      const values =
        mod?.modifersValues || mod?.orderProductModifierValues || [];
      const parentValues = values.filter(
        (v: any) =>
          (v.parentId === 0 || !v.parentId) &&
          (v.quantity === undefined || v.quantity > 0),
      );
      const getId = (v: any) => v.id ?? v.modifierValueId;
      const getName = (v: any) => v.name ?? v.modifierValueName ?? '';

      const grouped = new Map<string, { item: ModifierDisplayItem; side: 'left' | 'right' | 'full' }>();
      parentValues.forEach((pv: any) => {
        const side = getSideFromValueName(getName(pv));
        const parentId = getId(pv);
        const subValues = values.filter(
          (v: any) =>
            v.parentId === pv.id ||
            v.parentId === pv.modifierValueId ||
            v.parentId === parentId,
        );
        const subValueName =
          subValues.length > 0
            ? subValues.map((s: any) => getName(s)).join(', ')
            : undefined;
        const unitPrice =
          getModifierPrice(pv) +
          subValues.reduce(
            (sum: number, s: any) => sum + getModifierPrice(s),
            0,
          );
        const key = `${side}|${parentId}`;
        if (grouped.has(key)) {
          const entry = grouped.get(key)!;
          entry.item.count += 1;
          entry.item.salePrice = (entry.item.salePrice ?? 0) + unitPrice;
        } else {
          grouped.set(key, {
            item: {
              modifierName: mod?.name ?? mod?.modifierName ?? '',
              valueName: stripSideFromValueName(getName(pv)),
              subValueName,
              salePrice: unitPrice || undefined,
              count: 1,
            },
            side,
          });
        }
      });
      grouped.forEach(({ item, side }) => {
        if (side === 'left') left.push(item);
        else if (side === 'right') right.push(item);
        else full.push(item);
      });
    });

    const sortItems = (items: typeof left) =>
      [...items].sort((a, b) => {
        const p =
          modifierPriority(a.modifierName) - modifierPriority(b.modifierName);
        if (p !== 0) return p;
        const m = a.modifierName.localeCompare(b.modifierName);
        if (m !== 0) return m;
        return a.valueName.localeCompare(b.valueName);
      });

    return {
      left: sortItems(left),
      right: sortItems(right),
      full: sortItems(full),
    };
  }

  function formatModifierValues(data: any[], totalCount = 1): string {
    const { left, right, full } = groupModifiersBySide(data || []);
    const hasAny = left.length > 0 || right.length > 0 || full.length > 0;
    if (!hasAny) return '';

    const boldLight = (t: string) => t.replace(/\(Light\)/gi, '(<b>Light</b>)');
    const renderItem = (item: ModifierDisplayItem) => {
      const sub = getDisplaySubValue(item.subValueName ?? '');
      const boldSub = sub
        ? sub
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => `<b>${s}</b>`)
            .join(', ')
        : '';
      const countSuffix = item.count > 1 ? ` <b>×${item.count}</b>` : '';
      const rawText = boldSub
        ? `${item.valueName}${countSuffix} (${boldSub})`
        : `${item.valueName}${countSuffix}`;
      return boldLight(rawText);
    };

    let html = '';
    if (left.length > 0 || right.length > 0 || full.length > 0) {
      const bullet = '• ';
      if (full.length > 0) {
        html += '<div style="margin-top:4px;text-align:left;">';
        full.forEach((item) => {
          const total = (item.salePrice ?? 0) * totalCount;
          if (total > 0) {
            html += `<div style="display:flex;justify-content:space-between;align-items:baseline;"><span>${bullet}${renderItem(item)}</span><span style="flex-shrink:0;padding-left:6px;white-space:nowrap;">${DecoratedPrice(total)}</span></div>`;
          } else {
            html += `${bullet}${renderItem(item)}<br/>`;
          }
        });
        html += '</div>';
      }
      if (left.length > 0) {
        html +=
          '<div style="margin-top:4px;text-align:left;"><span style="font-weight:700;text-transform:uppercase;color:#000;font-size:10px;display:block;text-align:left;">Left</span>';
        left.forEach((item) => {
          const total = (item.salePrice ?? 0) * totalCount;
          if (total > 0) {
            html += `<div style="display:flex;justify-content:space-between;align-items:baseline;"><span>${bullet}${renderItem(item)}</span><span style="flex-shrink:0;padding-left:6px;white-space:nowrap;">${DecoratedPrice(total)}</span></div>`;
          } else {
            html += `${bullet}${renderItem(item)}<br/>`;
          }
        });
        html += '</div>';
      }
      if (right.length > 0) {
        html +=
          '<div style="margin-top:4px;text-align:left;"><span style="font-weight:700;text-transform:uppercase;color:#000;font-size:10px;display:block;text-align:left;">Right</span>';
        right.forEach((item) => {
          const total = (item.salePrice ?? 0) * totalCount;
          if (total > 0) {
            html += `<div style="display:flex;justify-content:space-between;align-items:baseline;"><span>${bullet}${renderItem(item)}</span><span style="flex-shrink:0;padding-left:6px;white-space:nowrap;">${DecoratedPrice(total)}</span></div>`;
          } else {
            html += `${bullet}${renderItem(item)}<br/>`;
          }
        });
        html += '</div>';
      }
    }
    return html;
  }

  const STORE_DATA = () => {
    if (address && address?.length > 0 && address[0]?.length > 0) {
      const defaultAddress = address[0][0];
      return {
        address: defaultAddress?.address,
        city: `${defaultAddress?.city}, ${defaultAddress?.state}`,
        email: defaultAddress?.email,
      };
    }
    return {
      address: '',
      city: '',
      email: '',
    };
  };
  const checkNull = (amount: number) => {
    return `<p>${DecoratedPrice(amount !== null ? amount : 0)}</p>`;
  };
  const getTaxes = () => {
    return Object.values(taxes)?.map((tax: any) => {
      return `<tr>
      <td colspan="1" class="sum-up">${tax?.ruleDetailName !== '' && tax?.ruleDetailName ? tax?.ruleDetailName : tax?.taxName}</td>
      <td colspan="1" class="price">${checkNull(tax?.taxValue)}</td>
    </tr>`;
    });
  };

  const getOrderProducts = () => {
    return products
      ?.map((product) => {
        const totalCount = product?.totalCount ?? 0;
        const productPrice = product?.price ?? 0;
        const modsUnitPrice = calcModsUnitPrice(Object.values(product?.modifiers ?? {}));
        const totalPrice = (productPrice - modsUnitPrice) * totalCount;

        if (product.isDeal || product.dealName) {
          return `<tr>
          <td colspan="2"><div style="display:flex;align-items:baseline;"><span class='qty-prefix' style="width:2.0em;flex-shrink:0;display:inline-block;">${product?.totalCount}x</span><p class='product' style="margin:0;flex:1;min-width:0;">${product?.dealName}</p><span class='price' style="flex-shrink:0;padding-left:6px;white-space:nowrap;vertical-align:top;">${checkNull(
            (Number(product.dealPrice) || 0) *
              (Number(product.totalCount) || 0),
          )}</span></div></td>
        </tr>
        ${Object.values(product?.products ?? [])
          .map((value: any) => {
            return `<tr>
            <td><p class='product'>${value?.name} ${value.customQty ? `(${value.customQty} ${value.unitOfMeasure})` : ''}</p>${getVariantPayload(value) ? `<p class='modifiers'>${GetVariantDetailsHtml(getVariantPayload(value)!)}</p>` : value?.productVariantName ? `<p class='modifiers'>${value.productVariantName}</p>` : ''}<div class='modifiers'>${
              fromDb
                ? formatModifierValues(Object.values(value?.modifiers))
                : formatModifierValues(Object.values(value?.modifiers))
            }</div><p class='modifiers'>
            ${value?.notes ? `Notes: ${value?.notes}` : ''}
            </p></td>
          </tr>`;
          })
          .join('')}`;
        }

        return `<tr>
        <td colspan="2"><div style="display:flex;align-items:flex-start;"><span class='qty-prefix' style="width:2.0em;flex-shrink:0;display:inline-block;">${product?.totalCount}x</span><div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;align-items:baseline;"><p class='product' style="margin:0;flex:1;min-width:0;">${product?.name}${product.customQty ? ` (${product.customQty} ${product.unitOfMeasure})` : ''}</p><span class='price' style="flex-shrink:0;padding-left:6px;white-space:nowrap;">${checkNull(totalPrice)}</span></div>${getVariantPayload(product) ? `<p class='modifiers'>${GetVariantDetailsHtml(getVariantPayload(product)!)}</p>` : product?.productVariantName ? `<p class='modifiers'>${product.productVariantName}</p>` : ''}<div class='modifiers'>${
          !product?.name?.toLowerCase().includes('slice')
            ? fromDb
              ? formatModifierValues(Object.values(product?.modifiers ?? {}), totalCount)
              : formatModifierValues(Object.values(product?.modifiers), totalCount)
            : ''
        }</div><p class='modifiers'>
        ${product?.notes ? `Notes: ${product?.notes}` : ''}
        </p>
        ${product.internalId.includes('Loyalty') ? `<p class='modifiers'>Redeemed With Loyalty</p>` : ''}
        </div></div></td>
      </tr>`;
      })
      .join('');
  };

  return `<html lang="en">
    <head>
      <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Receipt</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>
        body {
          margin: 0;
          padding: 0;
          font-family: 'Inter', sans-serif;
        }

        @page {
          size: 100% 100%;
          margin-top: 0cm;
          margin-left: 0cm;
          margin-right: 0cm;
        }

        table {
          width: 100%;
        }

        tr {
          width: 100%;
        }

        h1 {
          text-align: center;
          vertical-align: middle;
        }

        #logo {
          width: 60%;
          text-align: center;
          -webkit-align-content: center;
          align-content: center;
          padding: 5px;
          margin: 2px;
          display: block;
          margin: 0 auto;
        }

        header {
          width: 100%;
          text-align: center;
          -webkit-align-content: center;
          align-content: center;
          vertical-align: middle;
         
        }

        .items {
          margin-top: 10px;
          padding: 0px 10px 0px 6px;
        }
        .items thead {
          text-align: center;
        }

        .center-align {
          text-align: center;
        }

        .bill-details td {
          font-size: 12px;
        }

        .row-margin {
          margin-top: 15px;
        }
        .receipt {
          font-size: medium;
        }
        .product {
          font-size: 14px !important;
          font-weight: 700 !important;
          color: black;
          word-break: normal;
          overflow-wrap: break-word;
        }
        .modifiers {
          font-size: 12px !important;
          color: black;
          font-weight: 400;
          text-align: left;
          word-break: normal;
          overflow-wrap: break-word;
        }
        .items .heading {
          font-size: 12.5px;
          text-transform: uppercase;
          border-top: 1px solid black;
          margin-bottom: 4px;
          border-bottom: 1px solid black;
          vertical-align: middle;
        }

        .items thead tr th:first-child,
        .items tbody tr td:first-child {
          word-break: normal;
          overflow-wrap: break-word;
          text-align: left;
        }

        .items td {
          font-size: 12px;
          text-align: right;
          vertical-align: bottom;
        }

        .sum-up {
          text-align: left !important;
        }

        .total {
          font-size: 13px !important;
          text-align: right !important;
        }

        th.total {
          text-align: left !important;
        }

        td.total {
          text-align: right !important;
        }

        .line {
          border-top: 1px solid black !important;
        }

        .dotted-line {
          border-top: 1px dashed black !important;
        }

        .dotted-line-bottom {
          border-bottom: 1px dashed black !important;
        }

        .heading.rate {
          width: 20%;
        }

        .heading.amount {
          width: 1%;
          white-space: nowrap;
          text-align:right !important;
        }

        .qty-prefix {
          font-weight: 700;
          margin-right: 2px;
        }
        .order-id-text {
          text-align: center;
          font-size: 24px;
          font-weight: bold;
        }
        .store-name-text {
          text-align: center;
          font-weight: 400;
        }
        .store-name-small-text {
          font-size: 14px;
        }
        .store-address-text {
          text-align: center !important;
        }
        .customer-address-text {
          font-size: 14px;
          font-weight: 600;
        }
        .flex-container {
          display: flex;
          width: inherit;
          justify-content: space-between;
          padding: 0px 10px 0px 6px;
          margin-top: 10px;
        }
        .customer-container {
          width: inherit;
          padding: 0px 10px 0px 6px;
          margin-top: 10px;
        }
        .margin-top-none {
          margin-top: 0px;
        }
        .order-type-container {
          font-size: 12px;
          font-weight: 400;
        }
        .order-type-container span span,
        .employee-container span span {
          font-weight: 700;
        }
        .employee-container {
          font-size: 12px;
          font-weight: 400;
        }
        p {
          padding: 1px;
          margin: 0;
        }
        section,
        footer {
          font-size: 12px;
          padding-top: 10px;
          padding-bottom: 10px;
          padding-left: 16px;
          padding-right: 16px;
        }
        .footer-custom {
          margin-top: 10px;
          margin-bottom: 10px;
          padding-left: 16px;
          padding-right: 16px;
        }
        .logo-wrapper{
          width:150px;
          height:100px; 
          margin:auto; 
        }
        .logo-image{
          width:100%;
          height:100%;
          object-fit:contain;
        }
        .align-top{
        vertical-align:baseline !important;
        padding-top:5px;
        }
        .tax-invoice-text{
        font-size:small !important;

        }
        .tax-invoice-logo{
         width:100px;
        }
      </style>
    </head>
    <body>
      <header>
      ${logoUrl ? `<div class="logo-wrapper"><img src="${logoUrl}" alt="Upload Logo" class="logo-image"/></div>` : ''}
      </header>
      ${isParkedOrder ? `<p class="order-id-text">Parked Order</p>` : isDuplicate ? `<p class="order-id-text">Duplicate</p>` : ''}
      <p class="order-id-text">ORDER# ${`${order?.code}` || ''}</p>
      ${receipt?.show_store ? `<p class="store-name-text store-name-small-text">${receipt?.store_name || order?.storeName}</p>` : ''}
      ${receipt?.show_store_address ? `<p class="store-address-text">${STORE_DATA()?.address}</p>` : ''}
      <p class="store-address-text">${STORE_DATA().city}</p>
      ${
        order?.isRefunded
          ? `<div class="customer-container margin-top-none">
              <div class="order-type-container">
                  <span>Refunded Order</span>
              </div>
            </div>`
          : ''
      }
      <div class="flex-container">
        <div class="order-type-container">
          <span>Order Type: <span>${getOrderType(order?.type)}</span></span>
        </div>
       ${
         receipt?.cashier_name
           ? `<div class="employee-container">
          <span>Cashier: <span>${employee?.name} </span></span>
        </div>`
           : ''
       }
      </div>
      <div class="flex-container margin-top-none">
        <div class="order-type-container">
          <span>Date: <span>${ConvertUTCDateToLocal(order?.date)}</span>
        </div>
        <div class="employee-container">
          <span>Time: <span>${ConvertUTCTimeToLocal(order?.date, true)}</span>
        </div>
      </div>
      <div class="customer-container margin-top-none">
        <div class="order-type-container">
          <span>Customer: <span>${customer?.name}</span>
        </div>
        ${
          customer?.phoneNumber && customer?.phoneNumber !== '-'
            ? ` <div class="order-type-container">
          <span>Phone Number: <span>${customer?.phoneNumber}</span>
        </div>`
            : ``
        }
       
        ${
          order?.type === 2
            ? `<div class="order-type-container">
          <span>Address: <span class="customer-address-text">${customer?.address}</span>
        </div>`
            : ``
        }
        
      </div>
      ${
        order?.notes !== ''
          ? `<div class="customer-container margin-top-none">
              <div class="order-type-container">
                <span>Notes: <span>${order?.notes}</span>
              </div>
            </div>`
          : ''
      }
         
      <table class="items">
        <thead>
          <tr>
            <th class="heading name" colspan="2"><div style="display:flex;justify-content:space-between;width:100%;"><span>Item</span><span>Amount</span></div></th>
          </tr>
        </thead>
        <tbody>
          ${getOrderProducts()}
          <tr>
            <td colspan="1" class="sum-up line">Subtotal</td>
            <td colspan="1" class="line price">${checkNull(
              payment?.subTotal,
            )}</td>
          </tr>
          ${
            payment?.discount > 0 && receipt?.show_discount
              ? `<tr>
                  <td colspan="1" class="sum-up">Discount</td>
                  <td colspan="1" class="price">${checkNull(
                    payment?.discount,
                  )}</td>
                  </tr>`
              : ''
          }
           ${receipt?.show_tax_calculations ? getTaxes() : ''}
           ${
             payment?.deliveryCharges && payment?.deliveryCharges !== 0
               ? ` <tr>
            <td colspan="1" class="sum-up">Delivery</td>
            <td colspan="1" class="price">${checkNull(
              payment?.deliveryCharges,
            )}</td>`
               : ''
           }
            
          </tr>
           ${
             payment?.tip
               ? `<tr>
            <th colspan="1" class="total">Tip</th>
            <td colspan="1" class="total price">${checkNull(payment?.tip)}</td>
          </tr>`
               : ''
           }
                    
                      ${
                        order?.loyaltySaving
                          ? `<tr>
            <th colspan="1" class="total">Loyalty Discount</th>
            <td colspan="1" class="total price">${checkNull(order?.loyaltySaving)}</td>
          </tr>`
                          : ''
                      }
          <tr>
            <th colspan="1" class="total dotted-line">Total</th>
            <td colspan="1" class="total dotted-line">${checkNull(
              payment?.totalWithTip - (order?.loyaltySaving || 0) ||
                payment?.total +
                  (payment?.tip || 0) +
                  +(payment.deliveryCharges || 0) -
                  (order?.loyaltySaving || 0),
            )}</td>
          </tr>
         

          ${
            payment.netChange != null
              ? `<tr>
          <th colspan="1" class="total">Net Change</th>
          <td colspan="1" class="total">${payment.netChange >= 0 ? '+' : ''}${checkNull(payment.netChange)}</td>
        </tr>`
              : ''
          }
          <tr>
          <th colspan="1" class="total">Paid By ${paymentMethod}</th>
          <td colspan="1" class="total">${checkNull(payment?.paidAmount)}</td>
        </tr>
        ${
          refundedAmount
            ? `  <tr>
        <th colspan="1" class="total dotted-line-bottom">Refunded Amount</th>
        <td colspan="1" class="total dotted-line-bottom">${DecoratedPrice(
          refundedAmount,
        )}</td>`
            : ''
        }
       
        </tbody>
      </table>
      <section>
        <p style="text-align:center"> Thank you for your visit! </p>
      </section>
      <footer class="footer-custom" style="text-align:center">
        <p>Powered by Friday POS</p>
      </footer>
       ${
         receipt?.show_web_address
           ? ` <p style="text-align:center">${receipt?.webaddress}</p>`
           : ''
       }
       ${
         process.env.TAX_INVOICE && process.env.TAX_INVOICE === 'true'
           ? `
           <div style="text-align:center ; margin-bottom:5px">
            <img src="${taxLogo}" alt="Upload Logo" class="tax-invoice-logo"/>
            </div>
            <div>
            <span class="tax-invoice-text">Invoice No:  ${taxInvoiceNumber} </span> 
            
            </div>
            <div>${QRCodes(taxInvoiceNumber, true)}</div>

        `
           : ``
       }
    </body>
  </html>`;
};

export default getReceiptTemplateGeneral;
