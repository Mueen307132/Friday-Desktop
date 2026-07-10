import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { XReport } from 'utils/types';

const getZReportTemplate = ({
  isXReport,
  payload,
}: {
  isXReport: boolean;
  payload: {
    openingTime: string;
    closingTime: string;
    store: { id: number; name: string };
    terminal: string;
    reportLabel: string;
    reportData: XReport;
    expenses: any;
    employee: string;
    productByCateogries: {
      categoryName: string;
      count: number;
      items: {
        name: string;
        count: number;
        price: number;
        categoryName: string;
        customQty?: number;
        unitOfMeasure?: string;
      }[];
    }[];
    dealsProducts?: any;
    actualAmount: number;
    reprintCountOrders: { id: number; count: number; code: number }[];
    salesByOrderSoruces: {
      total: number;
      orderSourceName: string;
      count: number;
    }[];
  };
}) => {
  const shortAmount =
    payload.actualAmount - (payload?.reportData?.expectedCash ?? 0);
  const totalPrintCount = payload.reprintCountOrders.reduce(
    (accumulator, currentValue) => {
      return accumulator + currentValue.count - 1;
    },
    0,
  );
  const checkNull = (amount: number) => {
    return DecoratedPrice(amount !== null ? amount : 0);
  };
  const dealsDetails = () => {
    const totals = payload.dealsProducts?.reduce(
      (
        accumulator: any,
        currentProd: { quantity: number; price: number; discount: number },
      ) => {
        return {
          quantity: accumulator.quantity + (currentProd.quantity ?? 0),
          price:
            accumulator.price +
            (currentProd.price - (currentProd.discount || 0)),
        };
      },
      { quantity: 0, price: 0 },
    );
    const dealHeader = `<tr class="category-heading">
    <th>Deals</th>
    <th>${totals.quantity}</th>
    <th>${DecoratedPrice(totals.price, false)}</th>
  </tr>`;
    const dealsString = payload.dealsProducts?.map((item: any) => {
      return `<tr>
      <td>${item.name}</th>
      <td>${item.quantity}</th>
      <td>${DecoratedPrice(item.price, false)}</th>
    </tr>`;
    });
    return [dealHeader, ...dealsString].join('');
  };
  return `<!DOCTYPE html>
    <html lang="en">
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
          .receipt-container {
            margin: auto;
            background: white;
            padding: 15px;
          }

          .text-center {
            text-align: center;
            font-size:14px;
          }

          .text-right {
            text-align: right;
            font-size:12px;
          }

          .heading {
            font-weight: bold;
          }

          .header {
            font-weight: bold;
            background: white;
            color: black;
          }

          .section-margin-remove {
            margin-top: 0px !important;
          }

          .section-margin-remove table {
            color: black;
          }

          .section {
            margin-top: 20px;
          }

          .section table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid black;
            border-collapse: collapse;
          }

          .section th {
            text-align: left;
            border: 1px solid black;
            border-collapse: collapse;
          }

          .section td {
            text-align: right;
            border: 1px solid black;
            border-collapse: collapse;
          }
          .category-heading {
            background-color:black;
            color:white !important;
          }
          hr {
            border: none;
            height: 1px;
            background-color: black;
            margin-top: 10px;
            margin-bottom: 10px;
          }
          th{
            font-size:12px;
          }
          td{
            font-size:12px;
          }
          .no-background {
            background: white;
            color: black;
          }
          .text-sm {
            font-weight: 200;
            font-size: 12px;
          }
          #items {
            border-collapse: collapse;
            width: 100%;
          }

          #items td,
          #items th {
            border: 1px solid #000;
          }

          #items tr:nth-child(even) {
            color: black;
          }

          #items th {
            text-align: left;
          }

          .label-custom {
            padding: 5px;
          }
          .footer {
            margin-top: 10px;
            margin-bottom: 10p;x
          }
        </style>
      </head>
      <body>
        <div class="receipt-container">
          <div class="text-center heading">${payload?.store.name}</div>
          <div class="text-center">${payload.openingTime}</div>
          <div class="text-center">to</div>
          <div class="text-center">${payload.closingTime}</div>
          <div class="text-center">${payload.terminal}</div>
          <div class="text-center">${payload.reportLabel}</div>
          <hr>
          <div class="section">
            <table>
              <tr>
                <th>Gross Sales</th>
                <td class="text-right">${checkNull(payload?.reportData?.grossSales)}</td>
              </tr>
              <tr>
                <th>Opening</th>
                <td class="text-right">${checkNull(payload?.reportData?.openingBalance)}</td>
              </tr>
              <tr>
                <th>Customer Count</th>
                <td class="text-right">${payload?.reportData?.customerServerd}</td>
              </tr>
              <tr>
                <th>Cash</th>
                <td class="text-right">${checkNull(payload?.reportData?.cashSales)}</td>
              </tr>
             
              <tr>
                <th>Card</th>
                <td class="text-right">${checkNull(payload?.reportData?.cardSales)}</td>
              </tr>
              <tr>
                <th>Cash Tax</th>
                <td class="text-right">${checkNull(payload?.reportData?.cashTax)}</td>
              </tr>
              <tr>
                <th>Card Tax</th>
                <td class="text-right">${checkNull(payload?.reportData?.cardTax)}</td>
              </tr>
                <tr>
                <th>Refunded Tax</th>
                <td class="text-right">${checkNull(payload?.reportData?.totalRefundedTax)}</td>
              </tr>
              <tr>
                <th>Total Tax Collected</th>
                <td class="text-right">${DecoratedPrice(payload.reportData.cashTax + (payload?.reportData?.cardTax !== null ? payload.reportData.cardTax : 0) - (payload?.reportData?.totalRefundedTax !== null ? payload.reportData.totalRefundedTax : 0))}</td>
              </tr>
              <tr>
                <th>Cash Refunds</th>
                <td class="text-right">${checkNull(payload?.reportData?.cashRefunds)}</td>
              </tr>
              <tr>
                <th>Card Refunds</th>
                <td class="text-right">${checkNull(payload?.reportData?.cardRefunds)}</td>
              </tr>
              <tr>
                <th>Total Refunds</th>
                <td class="text-right">${checkNull(payload?.reportData?.totalRefunds)}</td>
              </tr>
              <tr>
                <th>Total Net Sales</th>
                <td class="text-right">${checkNull(payload?.reportData?.netSales)}</td>
              </tr>
            </table>
          </div>
          <div class="section section-margin-remove">
            <table>
              <tr class="category-heading">
                <th>Total Discounts</th>
                <td class="text-right">${checkNull(payload?.reportData?.totalDiscounts)}</td>
              </tr>
              <tr>
                <th>Dine In Sale</th>
                <td class="text-right">${checkNull(payload?.reportData?.dinningSales)}</td>
              </tr>
              <tr class="category-heading">
                <th>Pickup Sale</th>
                <td class="text-right">${checkNull(payload?.reportData?.collectionSales)}</td>
              </tr>
              <tr>
                <th>Delivery Sale</th>
                <td class="text-right">${checkNull(payload?.reportData?.deliverySales)}</td>
              </tr>
               <tr>
                <th>Delivery Charges</th>
                <td class="text-right">${checkNull(payload?.reportData?.deliveryCharges)}</td>
              </tr>
              <tr>
                <th>Total Voided Sales</th>
                <td class="text-right">${checkNull(payload?.reportData?.voidSalesData)}</td>
              </tr>
              <tr>
                <th>Total Cancelled Sales</th>
                <td class="text-right">${checkNull(payload?.reportData?.cancelledSalesData)}</td>
              </tr>
            </table>
          </div>
          ${
            payload.salesByOrderSoruces
              ? `<div class="text-center label-custom">Sales by Order Sources</div>
                  <div class="section section-margin-remove">
                    <table id="items">
                      <tr>
                        <th>Source</th>
                        <th>Count</th>
                        <th>Sales</th>
                      </tr>
                      ${payload?.salesByOrderSoruces?.map(
                        (row) =>
                          `<tr>
                            <th class="text-sm">${row.orderSourceName}</th>
                            <th class="text-sm">${row.count}</th>
                            <td class="text-right text-sm">${DecoratedPrice(row.total)}</td>
                          </tr>`,
                      )}
                      </table>
                  </div>`
              : ''
          }

          <div class="text-center label-custom">Prints Report</div>
          <div class="section section-margin-remove">
            <table>
              <tr class="category-heading">
                <th>Total Repeat Prints</th>
                <td class="text-right">${totalPrintCount}</td>
              </tr>
              ${payload?.reprintCountOrders?.map(
                (row) =>
                  ` <tr>
                    <th class="text-sm">${row.code}</th>
                    <td class="text-right text-sm">${row.count - 1}</td>
                  </tr>`,
              )}
            </table>
          </div>
          <div class="text-center label-custom">For Store Scheduling Reference Only</div>
          <table id="items">
          <tr>
          <th>Items</th>
          <th>QTY</th>
          <th>Sales</th>
        </tr>
            ${payload?.productByCateogries?.map((item: any) => {
              const totalSum = item?.items?.reduce(
                (accumulator: number, currentProd: any) =>
                  accumulator +
                  (currentProd?.price || 0) -
                  (currentProd?.discount || 0),
                0,
              );

              const categoryString = `<tr class="category-heading">
                <th>${item?.categoryName}</th>
                <th>${item?.count}</th>
                <th>${DecoratedPrice(totalSum, false)}</th>
              </tr>`;

              const productsString = item?.items?.map((product: any) => {
                return `<tr>
                  <td>${product?.name}</th>
                  <td>${product?.count} ${parseInt(product.customQty) > 0 ? `(${product.customQty} ${product.unitOfMeasure})` : ''}</th>
                  <td>${DecoratedPrice(product?.price - (product.discount || 0), false)}</th>
                </tr>`;
              });
              return [categoryString, ...productsString].join('');
            })}
            ${payload?.dealsProducts?.length > 0 ? dealsDetails() : ''}
          </table>
          <div class="section">
            <div class="text-center header">Shift Users:</div>
            <div class="text-center">${payload?.employee}</div>
          </div>
          <div class="section">
            <table>
             <tr>
                <th>Cash Expenses</th>
                <td class="text-right">${checkNull(payload?.expenses)}</td>
              </tr>
              <tr>
                <th>Expected Cash</th>
                <td class="text-right">${checkNull(payload?.reportData?.expectedCash)}</td>
              </tr>
              ${
                !isXReport
                  ? `
              <tr>
                <th>Actual Cash</th>
                <td class="text-right">${payload?.actualAmount ? checkNull(payload?.actualAmount) : 0}</td>
              </tr>
              <tr>
                <th>${shortAmount > 0 ? STRINGS.over : STRINGS.short} Cash</th>
                <td class="text-right">${checkNull(shortAmount)}</td>
              </tr>
              `
                  : ``
              }
            </table>
          </div>
          <hr>
          <div class="footer text-center">---------</div>
        </div>
      </body>
    </html>`;
};

export default getZReportTemplate;
