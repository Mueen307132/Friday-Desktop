import moment from 'moment';
import { ORDER } from 'utils/types';
import axios from 'axios';
export const getTaxInvoice = async ({
  orderId,
  refunded,
  fetchOrderById,
}: {
  orderId: number;
  refunded?: string;
  fetchOrderById?: any;
}) => {
  if (window.env.taxInvoice && window.env.taxInvoice === 'true') {
    const thisOrder = fetchOrderById ? await fetchOrderById({ orderId }) : {};

    try {
      if (thisOrder?.data?.id || thisOrder?.data?.POSOrderId) {
        const order = thisOrder?.data;
        if (window.env.taxEntity === 'SRB') {
          const invoiceResponse: any = await srbInvoice({ order, refunded });

          window.app.setTaxInvoiceNumer({
            orderId: order.POSOrderId,
            invoiceNumber: invoiceResponse?.data?.srbInvoceId,
          });
          return invoiceResponse?.data?.srbInvoceId || '';
        } else if (window.env.taxEntity !== 'AJK') {
          const invoiceResponse = await pra_fbr_Invoice({ order, refunded });
          window.app.setTaxInvoiceNumer({
            orderId: order.POSOrderId,
            invoiceNumber: invoiceResponse?.data?.InvoiceNumber,
          });
          return invoiceResponse?.data?.InvoiceNumber || '';
        } else {
          const invoiceResponse = await ajk_Invoice({ order, refunded });
          window.app.setTaxInvoiceNumer({
            orderId: order.POSOrderId,
            invoiceNumber:
              invoiceResponse?.data?.validationResponse?.invoiceNumber,
          });
          return invoiceResponse?.data?.validationResponse?.invoiceNumber || '';
        }
      }
    } catch (err) {
      return '';
    }
  } else {
    return '';
  }
};
const headers = {
  'Content-Type': 'application/json',
};
const srbInvoice = async ({
  order,
  refunded,
}: {
  order: ORDER;
  refunded?: string;
}) => {
  const data = {
    posId: window.env.posId,
    name: 'Subway',
    ntn: window.env.ntn,
    invoiceDateTime: moment().format('YYYY-MM-DD HH:mm:ss'),
    invoiceType: refunded ? 3 : 1,
    invoiceID: order.externalId,
    rateValue: parseFloat(
      (
        (order.orderPayments[0].tax /
          (order.orderPayments[0].totalAmount - order.orderPayments[0].tax)) *
        100
      ).toString(),
    ).toFixed(0),
    saleValue: order.orderPayments[0].totalAmount - order.orderPayments[0].tax,
    taxAmount: order.orderPayments[0].tax,
    consumerName: 'N/A',
    consumerNTN: 'N/A',
    address: 'N/A',
    tariffCode: 'N/A',
    extraInf: 'N/A',
    TransType: window.env.taxMode === 'Testing' ? 'Test' : 'Live',
  };
  const response = await axios.post(
    'http://localhost:8282/SalesInvoiceService',
    data,
    { headers: headers },
  );
  return response;
};

const pra_fbr_Invoice = async ({
  order,
  refunded,
}: {
  order: ORDER;
  refunded?: string;
}) => {
  const data = {
    InvoiceNumber: '',
    POSID: window.env.posId,
    USIN: order.externalId,
    DateTime: moment().format('YYYY-MM-DD HH:mm:ss'),
    BuyerPNTN: '',
    BuyerCNIC: '',
    BuyerName: '',
    BuyerPhoneNumber: '',
    TotalBillAmount: order.orderPayments[0].totalAmount,
    TotalQuantity: 0.0,
    TotalSaleValue:
      order.orderPayments[0].totalAmount - order.orderPayments[0].tax,
    TotalTaxCharged: order.orderPayments[0].tax,
    PaymentMode: order.orderPayments[0].paymentMethodType,
    RefUSIN: refunded ? refunded : null,
    InvoiceType: refunded ? 3 : 1,
    ITEMS: order.orderProducts.map((prod) => {
      return {
        Quantity: prod.quantity,
        TaxRate: parseFloat(
          (
            (prod.tax /
              (parseFloat(prod.discountedPrice.toString()) * prod.quantity)) *
            100
          ).toString(),
        ).toFixed(0),
        SaleValue: prod.discountedPrice,
        TotalAmount: Number(prod.discountedPrice) + prod.tax,
        InvoiceType: 1,
        TaxCharged: parseFloat((prod.tax / prod.quantity).toString()).toFixed(
          2,
        ),
        ItemCode: '0001',
        ItemName: prod.productName,
        PCTCode: '00000000',
      };
    }) || [
      {
        Quantity: 1,
        TaxRate: parseFloat(
          (
            (order.orderPayments[0].tax /
              (order.orderPayments[0].totalAmount -
                order.orderPayments[0].tax)) *
            100
          ).toString(),
        ).toFixed(0),
        SaleValue:
          order.orderPayments[0].totalAmount - order.orderPayments[0].tax,
        TotalAmount: order.orderPayments[0].totalAmount,
        InvoiceType: 3,
        TaxCharged: order.orderPayments[0].tax,
        ItemCode: '0001',
        ItemName: 'Refund',
        PCTCode: '00000000',
      },
    ],
  };

  const response = await axios.post(
    'http://localhost:8524/api/IMSFiscal/GetInvoiceNumberByModel',
    data,
    { headers: headers },
  );
  return response;
};

const ajk_Invoice = async ({
  order,
  refunded,
}: {
  order: ORDER;
  refunded?: string;
}) => {
  const data = {
    InvoiceNumber: '',
    POSID: window.env.posId,
    USIN: order.externalId,
    DateTime: moment().format('YYYY-MM-DD HH:mm:ss'),
    BuyerPNTN: '',
    BuyerCNIC: '',
    BuyerName: '',
    BuyerPhoneNumber: '',
    TotalBillAmount: order.orderPayments[0].totalAmount,
    TotalQuantity:
      order.orderProducts?.reduce((total, item) => total + item.quantity, 0) ||
      1,
    TotalSaleValue:
      order.orderPayments[0].totalAmount - order.orderPayments[0].tax || 1,
    TotalTaxCharged: order.orderPayments[0].tax || 1,
    PaymentMode: order.orderPayments[0].paymentMethodType,
    RefUSIN: refunded ? refunded : null,
    InvoiceType: refunded ? 3 : 1,
    Items: order.orderProducts.map((prod) => {
      return {
        Quantity: prod.quantity,
        TaxRate:
          parseInt(
            parseFloat(
              (
                (prod.tax /
                  (parseFloat(prod.discountedPrice.toString()) *
                    prod.quantity)) *
                100
              ).toString(),
            ).toFixed(0),
          ) || 1,
        SaleValue: prod.discountedPrice,
        TotalAmount: Number(prod.discountedPrice) + prod.tax,
        InvoiceType: refunded ? 3 : 1,
        TaxCharged:
          parseInt(
            parseFloat((prod.tax / prod.quantity).toString()).toFixed(2),
          ) || 1,
        ItemCode: '0001',
        ItemName: prod.productName,
        PCTCode: '00000000',
      };
    }) || [
      {
        Quantity: 1,
        TaxRate:
          parseInt(
            (
              (order.orderPayments[0].tax /
                (order.orderPayments[0].totalAmount -
                  order.orderPayments[0].tax)) *
              100
            ).toString(),
          ).toFixed(0) || 1,
        SaleValue:
          order.orderPayments[0].totalAmount - order.orderPayments[0].tax,
        TotalAmount: order.orderPayments[0].totalAmount || 1,
        InvoiceType: refunded ? 3 : 1,
        TaxCharged: order.orderPayments[0].tax,
        ItemCode: '0001',
        ItemName: 'Refund',
        PCTCode: '00000000',
      },
    ],
  };

  const token = window.env.token;
  const requestHeaders = {
    ...headers,
    Authorization: `Bearer ${token}`,
  };

  const response = await axios.post(
    'https://gw.fbr.gov.pk/ajkposd/v1/postinvoicedata',
    data,
    { headers: requestHeaders },
  );

  return response;
};
