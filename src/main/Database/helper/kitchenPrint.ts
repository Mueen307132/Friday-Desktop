import { ORDER_ENTITY } from '../../../utils/types';
import { ConvertUTCDateToLocal, getOrderType } from '../../../utils/helper';
import { ConvertUTCTimeToLocal } from '../../../utils';

const getKitchenPrintTemplate = ({
  products,
  order,
  employee,
}: {
  products: Array<any>;
  order: ORDER_ENTITY & { id: number; customerName: string };
  employee: {
    id: string;
    name: string;
  };
}) => {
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

  function formatPrice(amount: number): string {
    return amount.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
  }

  function modifierPriority(name: string): number {
    const n = (name || '').toLowerCase();
    if (n.includes('upgrade combo')) return 0;
    if (n.includes('combo')) return 1;
    if (n.includes('additional')) return 2;
    if (n.includes('sauce')) return 3;
    if (n.includes('premium topping')) return 5;
    if (n.includes('topping')) return 4;
    if (n.includes('upgrade drink')) return 6;
    return 99;
  }

  type KitchenModItem = {
    modifierName: string;
    valueName: string;
    subValueName?: string;
    salePrice?: number;
  };

  function groupModifiersBySide(data: any[]): {
    left: KitchenModItem[];
    right: KitchenModItem[];
    full: KitchenModItem[];
  } {
    const left: KitchenModItem[] = [];
    const right: KitchenModItem[] = [];
    const full: KitchenModItem[] = [];

    (data || []).forEach((mod: any) => {
      const modifierName = String(mod?.name ?? '');
      const values =
        mod?.modifersValues || mod?.orderProductModifierValues || [];
      const parentValues = values.filter(
        (v: any) =>
          (v.parentId === 0 || !v.parentId) &&
          (v.quantity === undefined || v.quantity > 0),
      );
      const getId = (v: any) => v.id ?? v.modifierValueId;
      const getName = (v: any) => v.name ?? v.modifierValueName ?? '';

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
        const salePrice =
          getModifierPrice(pv) +
          subValues.reduce(
            (sum: number, s: any) => sum + getModifierPrice(s),
            0,
          );
        const item: KitchenModItem = {
          modifierName,
          valueName: stripSideFromValueName(getName(pv)),
          subValueName,
          salePrice: salePrice || undefined,
        };
        if (side === 'left') left.push(item);
        else if (side === 'right') right.push(item);
        else full.push(item);
      });
    });

    const sortItems = (items: KitchenModItem[]) =>
      [...items].sort((a, b) => {
        const p = modifierPriority(a.modifierName) - modifierPriority(b.modifierName);
        if (p !== 0) return p;
        return a.modifierName.localeCompare(b.modifierName);
      });

    return { left: sortItems(left), right: sortItems(right), full: sortItems(full) };
  }

  function formatModifierValues(data: any[]): string {
    const { left, right, full } = groupModifiersBySide(data || []);
    const hasAny = left.length > 0 || right.length > 0 || full.length > 0;
    if (!hasAny) return '';

    const renderItem = (item: {
      valueName: string;
      subValueName?: string;
      salePrice?: number;
    }) => {
      const sub = getDisplaySubValue(item.subValueName);
      const text = sub ? `${item.valueName} (${sub})` : item.valueName;
      const price =
        item.salePrice != null && item.salePrice !== 0
          ? ` ${formatPrice(item.salePrice)}`
          : '';
      return `${text}${price}`;
    };

    let html = '';
    if (left.length > 0 || right.length > 0) {
      html += '<table style="width:100%;margin-top:2px;font-size:11px;"><tr>';
      if (left.length > 0) {
        html +=
          '<td style="width:50%;vertical-align:top;"><span style="font-weight:600;text-transform:uppercase;color:#666;font-size:10px;">Left</span><br/>';
        left.forEach((item) => {
          html += `${renderItem(item)}<br/>`;
        });
        html += '</td>';
      }
      if (right.length > 0) {
        html +=
          '<td style="width:50%;vertical-align:top;"><span style="font-weight:600;text-transform:uppercase;color:#666;font-size:10px;">Right</span><br/>';
        right.forEach((item) => {
          html += `${renderItem(item)}<br/>`;
        });
        html += '</td>';
      }
      html += '</tr></table>';
    }
    if (full.length > 0) {
      html += '<div style="margin-top:4px;">';
      full.forEach((item) => {
        html += `${renderItem(item)}<br/>`;
      });
      html += '</div>';
    }
    return html;
  }

  const getOrderProducts = () => {
    return products
      ?.map((product) => {
        const totalCount = product?.totalCount ?? 0;
        if (totalCount !== 0) {
          return `<tr>
        <td><p class="product-name">${totalCount}x ${product?.name} - ${product?.productVariantName}</p>
        <div class='modifiers'>${formatModifierValues(
          Object.values(product?.modifiers ?? {}),
        )}</div>
          <p class='modifiers'>${product?.notes ? `Notes: ${product?.notes}` : ''}</p>
        </td>
      </tr>`;
        }
      })
      .join('');
  };

  return `<html lang="en">
    <head>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>
        body {
          margin: 0;
          padding: 100px 0;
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
          margin-top: 10px;
          margin-bottom: 10px;
        }

        .items {
          margin-top: 10px;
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

        .modifiers {
          font-size: 12px !important;
          color: black;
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
          width: 47%;
          min-width: 47%;
          max-width: 47%;
          word-break: break-all;
          text-align: left;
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
        }

        .order-id-text {
          text-align: center;
          font-size: 18px;
          font-weight: bold;
        }

        .flex-container {
          display: flex;
          width: inherit;
          justify-content: space-between;
          padding: 0px 10px;
          margin-top: 10px;
        }

        .margin-top-none {
          margin-top: 0px;
        }

        .order-type-container {
          font-size: 12px;
        }

        .employee-container {
          font-size: 12px;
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
      </style>
    </head>
    <body>
      <p class="order-id-text">ORDER# ${order.code}</p>
      <div class="flex-container">
        <div class="order-id-text">
          <span>Order Type: <span>${getOrderType(order.type)}</span></span>
        </div>
        
      </div>
      <div class="flex-container margin-top-none">
        <div class="order-type-container">
          <span>Date : <span>${ConvertUTCDateToLocal(order?.date)}</span>
        </div>
        <div class="employee-container">
          <span>Time : <span>${ConvertUTCTimeToLocal(order?.date, true)}</span>
        </div>
      </div>
       <div class="flex-container margin-top-none">
         <div class="employee-container">
          <span>Cashier: <span>${employee?.name}</span></span>
        </div>
         ${
           order?.customerName
             ? `<div class="employee-container">
          <span>Customer Name : <span class="order-id-text">${order?.customerName}</span></span>
        </div>`
             : ''
         }
      </div>
      
      ${
        order.notes !== ''
          ? `<div class="flex-container margin-top-none">
              <div class="employee-container">
                <span>Notes : <span>${order.notes}</span>
              </div>
            </div>`
          : ''
      }
      <table class="items">
        <thead>
          <tr>
            <th class="heading name">Item</th>
          </tr>
        </thead>
        <tbody>
          ${getOrderProducts()}
        </tbody>
        <tfoot>
          <tr>
            <th class="heading name"></th>
          </tr>
        </tfoot>
      </table>
      <footer class="footer-custom" style="text-align:center">
        <p>Powered by Friday POS</p>
      </footer>
    </body>
  </html>`;
};

export default getKitchenPrintTemplate;
