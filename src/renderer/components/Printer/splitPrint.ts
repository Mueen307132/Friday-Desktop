/* eslint-disable no-nested-ternary */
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
import { ModifierValuesType, ModifiersType } from 'renderer/screens/cart/types';

const getReceiptTemplateSplitBill = ({
  products,
  payment,
  paymentMethod,
  order,
  address,
  billId,
  employee,
  splitType = 0,
  customer,
  taxes = {},
  receipt = null,
  fromDb = false,
  logoUrl = '',
  totalPayment,
  storeName,
  orderType,
  vatNumber = '',
  priceExclusiveTax,
}: {
  products: Array<any>;
  billId?: string;
  payment: {
    total: number;
    subTotal: number;
    tax: number;
    tip: number | undefined;
    discount: number;
    chargedAmount: number;
    changedAmount: number;
    totalWithTip: number;
    deliveryCharges?: number;
  };
  totalPayment: {
    total: number;
    subTotal: number;
    tax: number;
    discount: number;
  };
  paymentMethod: string;
  order: any;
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
  storeName: string;
  orderType: any;
  splitType: number | null;
  vatNumber?: string;
  priceExclusiveTax?: any;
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
  function stripSlices(name: string): string {
    if (!name || typeof name !== 'string') return '';
    return name.replace(/\s*\(\d+\s*slices?\)\s*$/i, '').trim() || name;
  }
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

  const getSideFromValueName = (name: string): 'left' | 'right' | 'full' => {
    const n = String(name || '').toLowerCase();
    if (n.includes('no sauce')) return 'full';
    if (n.includes('left')) return 'left';
    if (n.includes('right')) return 'right';
    return 'full';
  };
  const stripSideFromValueName = (name: string) =>
    String(name || '')
      .replace(/\s*-\s*full\s*$/i, '')
      .replace(/\s*-\s*left\s*half\s*$/i, '')
      .replace(/\s*-\s*right\s*half\s*$/i, '')
      .replace(/\s+full\s*$/i, '')
      .replace(/\s+left\s*half\s*$/i, '')
      .replace(/\s+right\s*half\s*$/i, '')
      .trim();
  const getDisplaySubValue = (subValueName?: string) => {
    if (!subValueName) return '';
    return subValueName
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.toLowerCase() !== 'regular')
      .join(', ');
  };
  const getModifierPrice = (v: any) => Number(v?.salePrice ?? v?.price ?? 0) || 0;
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
  function formatModifierValues(data: any[], totalCount = 1, discountMultiplier?: number, discountFilter?: (modName: string) => boolean) {
    const left: { modifierName: string; text: string; price: number }[] = [];
    const right: { modifierName: string; text: string; price: number }[] = [];
    const full: { modifierName: string; text: string; price: number }[] = [];
    (data || []).forEach((modifier: any) => {
      const values =
        modifier?.orderProductModifierValues || modifier?.modifersValues || [];
      const parentModifiers = values.filter(
        (val: any) =>
          (val.parentId === 0 || !val.parentId) && (val.quantity ?? 1) > 0,
      );
      const grouped = new Map<string, { modifierName: string; text: string; count: number; price: number; side: 'left' | 'right' | 'full' }>();
      parentModifiers.forEach((parent: any) => {
        const parentId = parent.modifierValueId ?? parent.id;
        const parentName = parent.modifierValueName ?? parent.name ?? '';
        const children = values.filter(
          (val: any) =>
            val.parentId === parent.modifierValueId ||
            val.parentId === parent.id ||
            val.parentId === parentId,
        );
        const childText = getDisplaySubValue(
          children
            .map((child: any) => child.modifierValueName ?? child.name ?? '')
            .join(', '),
        );
        const baseText = childText
          ? `${stripSideFromValueName(parentName)} (${childText})`
          : stripSideFromValueName(parentName);
        const side = getSideFromValueName(parentName);
        const unitPrice = getModifierPrice(parent) + children.reduce((s: number, c: any) => s + getModifierPrice(c), 0);
        const key = `${side}|${parentId}`;
        if (grouped.has(key)) {
          const e = grouped.get(key)!;
          e.count += 1;
          e.price += unitPrice;
        } else {
          grouped.set(key, {
            modifierName: modifier?.modifierName ?? modifier?.name ?? '',
            text: baseText,
            count: 1,
            price: unitPrice,
            side,
          });
        }
      });
      grouped.forEach(({ modifierName, text, count, price, side }) => {
        const displayText = count > 1 ? `${text} ×${count}` : text;
        if (side === 'left') left.push({ modifierName, text: displayText, price });
        else if (side === 'right') right.push({ modifierName, text: displayText, price });
        else full.push({ modifierName, text: displayText, price });
      });
    });
    if (left.length === 0 && right.length === 0 && full.length === 0) return '';
    const sortItems = (items: { modifierName: string; text: string; price: number }[]) => {
      const sorted = [...items].sort((a, b) => {
        const p =
          modifierPriority(a.modifierName) - modifierPriority(b.modifierName);
        if (p !== 0) return p;
        const m = a.modifierName.localeCompare(b.modifierName);
        if (m !== 0) return m;
        return a.text.localeCompare(b.text);
      });
      return sorted;
    };
    const sortedLeft = sortItems(left);
    const sortedRight = sortItems(right);
    const sortedFull = sortItems(full);
    const bulletRows = (items: { modifierName: string; text: string; price: number }[]) => {
      if (!items.length) return '-<br/>';
      return items.map((it) => {
        const total = it.price * totalCount;
        const applyDiscount = discountMultiplier != null && (discountFilter == null || discountFilter(it.modifierName));
        if (total > 0) {
          if (applyDiscount) {
            return `<div style="display:flex;justify-content:space-between;align-items:baseline;"><span>• ${it.text}</span><span style="flex-shrink:0;padding-left:6px;white-space:nowrap;"><span style="text-decoration:line-through;color:#ef4444;">${DecoratedPrice(total)}</span> <span style="color:#16a34a;font-weight:700;">${DecoratedPrice(total * discountMultiplier!)}</span></span></div>`;
          }
          return `<div style="display:flex;justify-content:space-between;align-items:baseline;"><span>• ${it.text}</span><span style="flex-shrink:0;padding-left:6px;white-space:nowrap;">${DecoratedPrice(total)}</span></div>`;
        }
        return `• ${it.text}<br/>`;
      }).join('');
    };
    let html = '';
    if (sortedLeft.length > 0 || sortedRight.length > 0 || sortedFull.length > 0) {
      if (sortedFull.length > 0) {
        html += `<div style="margin-top:4px;text-align:left;">${bulletRows(sortedFull)}</div>`;
        if (sortedLeft.length > 0 || sortedRight.length > 0) {
          html += '<div style="border-bottom:1px solid #4b5563;margin:4px 0;"></div>';
        }
      }
      if (sortedLeft.length > 0) {
        html += `<div style="margin-top:4px;text-align:left;"><span style="font-weight:700;text-transform:uppercase;color:#000;font-size:10px;display:block;text-align:left;">Left</span>${bulletRows(sortedLeft)}</div>`;
      }
      if (sortedRight.length > 0) {
        html += `<div style="margin-top:4px;text-align:left;"><span style="font-weight:700;text-transform:uppercase;color:#000;font-size:10px;display:block;text-align:left;">Right</span>${bulletRows(sortedRight)}</div>`;
      }
    }
    return html;
  }

  const STORE_DATA = () => {
    if (address && address?.length > 0 && address[0].length > 0) {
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
    return DecoratedPrice(amount !== null ? amount : 0);
  };
  // const getTaxes = () => {
  //   return `<tr>
  //     <td colspan="1" class="sum-up">${tax.taxName}-<span>${tax?.applicableTaxPercentage || tax.applicableTaxValue || tax?.ruleDetailTaxPercentage || tax?.taxPercentage}%</span></td>
  //     <td colspan="4" class="price">${checkNull(payment?.tax)}</td>
  //   </tr>`;
  // };
  const getTaxes = () => {
    return Object.values(taxes)?.map((tax: any) => {
      return `<tr>
      <td colspan="1" class="sum-up">${tax?.ruleDetailName !== '' && tax?.ruleDetailName ? tax?.ruleDetailName : tax?.taxName}</td>
      <td colspan="1" class="price">${checkNull(payment?.tax)}</td>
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
        const activeDiscount: any = (product.discounts ?? []).find((d: any) => d.discount > 0) ?? null;
        const discountMult = activeDiscount?.discountNature === 1 ? 1 - activeDiscount.natureValue / 100 : null;
        const isBurger = ((product?.itemGroup?.name ?? product?.itemGroupName ?? '') + '').toLowerCase().includes('burger');
        const baseDiscountMult = isBurger ? null : discountMult;
        const modDiscountFilter = isBurger ? (modName: string) => modName.toLowerCase().includes('patt') : undefined;
        const baseSalePrice = product.salePrice ?? (productPrice - modsUnitPrice);
        const priceHtml = baseDiscountMult != null
          ? `<span style="flex-shrink:0;padding-left:6px;white-space:nowrap;"><span style="text-decoration:line-through;color:#ef4444;font-size:11px;">${DecoratedPrice(baseSalePrice * totalCount)}</span> <span style="color:#16a34a;font-weight:700;">${DecoratedPrice(baseSalePrice * baseDiscountMult * totalCount)}</span></span>`
          : `<span class='price' style="flex-shrink:0;padding-left:6px;white-space:nowrap;">${checkNull(totalPrice)}</span>`;
        if (product.isDeal || product.dealName) {
          return `<tr>
      <td colspan="2"><div style="display:flex;align-items:baseline;"><span class='qty-prefix' style="width:2.2em;flex-shrink:0;display:inline-block;">${product?.totalCount}x</span><p class='product' style="margin:0;flex:1;min-width:0;">${product?.dealName}</p><span class='price' style="flex-shrink:0;padding-left:6px;white-space:nowrap;vertical-align:top;">${checkNull(
        (Number(product.dealPrice) || 0) * (Number(product.totalCount) || 0),
      )}</span></div></td>
    </tr>
    ${Object.values(product.products)
      ?.map((value: any) => {
        return `<tr>
      <td><p class='product'>${value?.name}</p>${getVariantPayload(value) ? `<p class='modifiers'>${GetVariantDetailsHtml(getVariantPayload(value)!)}</p>` : ''}<div class='modifiers'>${
        fromDb
          ? formatModifierValues(Object.values(value?.modifiers))
          : formatModifierValues(Object.values(value?.modifiers))
      }</div></td>
    </tr>`;
      })
      .join('')}
    `;
        }
        return `<tr>
          <td colspan="2"><div style="display:flex;align-items:flex-start;"><span class='qty-prefix' style="width:2.2em;flex-shrink:0;display:inline-block;">${product?.totalCount}x</span><div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;align-items:baseline;"><p class='product' style="margin:0;flex:1;min-width:0;">${product?.name}</p>${priceHtml}</div>${getVariantPayload(product) ? `<p class='modifiers'>${GetVariantDetailsHtml(getVariantPayload(product)!)}</p>` : ''}<div class='modifiers'>${
            formatModifierValues(Object.values(product?.modifiers), totalCount, discountMult ?? undefined, modDiscountFilter)
          }</div></div></div></td>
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
          width: 25%;
          text-align:right !important;
        }

        .qty-prefix {
          font-weight: 700;
          margin-right: 3px;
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
          .receipt-name-text {
          text-align: center;
          font-weight: bold;
          font-size: 18px;
        }
        .store-address-text {
          text-align: center !important;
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
        .logo-image{
          width:150px
        }
        .align-top{
        vertical-align:baseline !important;
        padding-top:5px;
        }

      </style>
    </head>
    <body>
      <header>
      <img src="${logoUrl}" alt="Upload Logo" class="logo-image"/>
      </header>
      <p class="order-id-text">Split Payment Receipt</p>
      ${receipt?.show_store ? `<p class="store-name-text">${receipt?.store_name || storeName}</p>` : ''}
      ${receipt?.show_store_address ? `<p class="store-address-text">${STORE_DATA().address}</p>` : ''}
      <p class="store-address-text">${STORE_DATA().city}</p>
      ${billId ? `<p class="receipt-name-text">${billId}</p>` : ''}

      <div class="flex-container">
        <div class="order-type-container">
          <span>Order Type: <span>${getOrderType(order.type)}</span></span>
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
          <span>Customer: <span>${customer.name}</span>
        </div>
        ${
          customer?.phoneNumber && customer?.phoneNumber !== '-'
            ? ` <div class="order-type-container">
          <span>Phone Number: <span>${customer.phoneNumber}</span>
        </div>`
            : ``
        }
       
        ${
          orderType === 2
            ? `<div class="order-type-container">
          <span>Address 1: <span>${customerAddressParts.line1}</span>
        </div>`
            : ``
        }
        ${
          orderType === 2 && customerAddressParts.line2
            ? `<div class="order-type-container">
          <span>Address 2: <span>${customerAddressParts.line2}</span>
        </div>`
            : ``
        }
        
      </div>
      
      <table class="items">
        <thead>
          <tr>
            <th class="heading name" colspan="2"><div style="display:flex;justify-content:space-between;width:100%;"><span>Item</span><span>Amount</span></div></th>
          </tr>
        </thead>
        <tbody>
          ${getOrderProducts()}
          ${
            splitType !== 2
              ? `  <tr>
            <td colspan="1" class="sum-up line">Subtotal</td>
            <td colspan="1" class="line price">${checkNull(
              payment?.subTotal,
            )}</td>
          </tr>`
              : ''
          }
          <tr>
            <td colspan="1" class="sum-up line">${splitType !== 2 ? 'Split ' : ''}Subtotal</td>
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
            <td colspan="1" class="line price">${checkNull(
              payment?.deliveryCharges,
            )}</td>`
               : ''
           }
            
          </tr>

               ${
                 payment.tip
                   ? `<tr>
            <th colspan="1" class="total">Tip</th>
            <td colspan="1" class="total price">${checkNull(payment?.tip)}</td>
          </tr>`
                   : ''
               }
                 
          <tr>
            <th colspan="1" class="total dotted-line">Total</th>
            <td colspan="1" class="total dotted-line">${checkNull(
              payment?.totalWithTip,
            )}</td>
          </tr>
          <tr>
          <th colspan="1" class="total">Paid By ${paymentMethod}</th>
          <td colspan="1" class="total">${checkNull(payment.chargedAmount)}</td>
        </tr>
      
      
        </tbody>
      </table>
      <section>
      ${receipt?.show_paid_by ? `<p> Paid by : <span>${paymentMethod}</span> </p>` : ''}
        <p style="text-align:center"> Thank you for your visit! </p>
        <p style="text-align:center">${storeName}</p>
      </section>
      <footer class="footer-custom" style="text-align:center">
        <p>Powered by Friday POS</p>
      </footer>
       ${
         receipt?.show_web_address
           ? ` <p style="text-align:center">${receipt?.webaddress}</p>`
           : ''
       }
    </body>
  </html>`;
};

export default getReceiptTemplateSplitBill;
