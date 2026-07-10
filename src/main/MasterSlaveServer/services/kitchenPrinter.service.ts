import {
  kitchenPrintingByCategory,
  printComponent,
} from '../../Database/Services/printer.service';
import { BrowserWindow, app, ipcMain } from 'electron';
import OrderService from './order.service';
import executeFetchCommand from './servicesHelper';
import { fetchSingleOrder } from '../../Database/Services/order.service';
import {
  ORDER_PREPARATION_STATUS,
  ORDER_TPYE_INTERNAL,
} from '../../../utils/types';
import nodemailer from 'nodemailer';
import path from 'path';
import { getURLForImage } from '../..//Database/Services/printer.service';

import { getStorageData, getTaxesList } from '../../../shared/serverHelpers';
import getReceiptTemplateGeneral from '../../../shared/Printer';
import getReceiptTemplateSplitBill from '../../../shared/Printer/splitPrint';
import getReceiptTemplateBilingual from '../../../shared/Printer/Arabic';
import getReceiptTemplateSplitBillArabic from '../../../shared/Printer/Arabic/splitPrintArabic';
import LabelTemplate from '../../../shared/Printer/labelPrint';
class KitchenPrinterService {
  static async kitchenPrintingByCategory({
    orderId,
    employee,
    parkItems = [],
    customer,
  }: {
    orderId: number;
    employee: {
      id: string;
      name: string;
    };
    parkItems?: any;
    customer?: any;
  }) {
    try {
      if (!orderId) throw new Error('OrderId is required');
      if (!employee) throw new Error('Employee is required');

      const PrintingByCategory = await kitchenPrintingByCategory({
        orderId,
        employee,
        parkItems,
        customer,
      });
      return PrintingByCategory;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async Printing(payload: any) {
    if (!payload) throw new Error('Template is required');

    try {
      // Convert the HTML content to a base64 Data URL
      const dataUrl = `data:text/html;base64,${Buffer.from(payload).toString('base64')}`;

      return dataUrl;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async PrintOrder(payload: any) {
    if (!payload?.template) throw new Error('Template is required');

    const { template, orderById } = payload || {};
    const printOptions = {
      silent: true,
      printBackground: true,
      color: true,
      margin: {
        marginType: 'printableArea',
      },
      copies: 1,
    };
    try {
      // Convert the HTML content to a base64 Data URL
      const dataUrl = await KitchenPrinterService.Printing(template);

      try {
        const win = new BrowserWindow({ show: false, autoHideMenuBar: true });
        win.loadURL(dataUrl);
        win.webContents.on('did-finish-load', () => {
          win.webContents.print(
            printOptions,
            async (success, failureReason) => {
              if (!success) {
                console.log(failureReason);
                return failureReason;
              } else {
                if (orderById) {
                  await OrderService.updateReprintCountCaller(orderById);
                }
              }
            },
          );
        });
      } catch (ex) {
        console.log(ex);
      }
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async PrintersList() {
    try {
      const kitchenPrintersList = await executeFetchCommand({
        sql: 'SELECT *, KitchenPrinter.id as printerId FROM KitchenPrinter LEFT JOIN KitchenPrinterCategory ON KitchenPrinter.id = KitchenPrinterCategory.kitchenPrinterId WHERE KitchenPrinter.printerName != ?',
        args: [''],
        type: 'all',
      });
      if (!kitchenPrintersList) throw new Error('No KictenPrinter found!');
      return kitchenPrintersList;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async AllKitchenPrinters() {
    const query = 'select * from KitchenPrinter';

    try {
      const kitchenPrintersList = await executeFetchCommand({
        sql: query,
      });

      if (!kitchenPrintersList) throw new Error('No KictenPrinter found!');
      return kitchenPrintersList;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async PrintersWindowList() {
    try {
      const win = new BrowserWindow({ show: false, autoHideMenuBar: true });
      const printersListing = await win.webContents.getPrintersAsync();
      return printersListing;
    } catch (error: any) {
      console.log(error);
      throw new Error(error?.message);
    }
  }
  static async PrintOrderById(payload: any) {
    try {
      const {
        orderId,
        isDuplicate,
        storeAddress,
        employee,
        isParkedOrder = false,
      } = payload;
      const order = (await fetchSingleOrder({ orderId })) as any;
      const refundOrder = await fetchSingleOrder({ orderId, type: 'refund' });

      const customer =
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
          : (order.customer as any);

      const payment = {
        total:
          order?.accumulatedPayment.totalAmount -
          (refundOrder?.accumulatedPayment?.totalAmount || 0),
        subTotal:
          order?.accumulatedPayment.subTotal -
          (refundOrder?.accumulatedPayment?.subTotal || 0),
        tax:
          order?.accumulatedPayment.tax -
          (refundOrder?.accumulatedPayment?.tax || 0),
        tip: order?.accumulatedPayment.tip,
        discount:
          order?.accumulatedPayment.discount -
          (refundOrder?.accumulatedPayment?.discount || 0),
        paidAmount: order?.accumulatedPayment.paidAmount,
        changedAmount: order?.accumulatedPayment.changedAmount,
        deliveryCharges: order?.accumulatedPayment.customDeliveryCharges,
      };

      const customerPayload =
        customer.phoneNumber === ''
          ? {
              name: 'Guest Customer',
              phoneNumber: '-',
              address: '',
            }
          : {
              name: `${customer.firstName} ${customer.lastName}`,
              phoneNumber: `${customer.phoneNumber}`,
              address:
                customer.address && customer.address !== null
                  ? customer.address
                  : '---',
            };

      const orderEntity: any = {
        orderId: '',
        source: order.source,
        code: order.code,
        type: order.type,
        pickupTime: order.pickupTime,
        storeId: order.storeId,
        storeName: order.store.name,
        date: order.date,
        notes: order.notes,
        customerPhone: order.customerPhone,
        chargesValue: order.chargesValue,
        chargesRate: order.chargesRate,
        totalCharges: order.totalCharges,
        guestUserOrder: 0,
        loyaltySaving: order.loyaltySaving,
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
      let products: any = [];

      order?.orderProducts?.forEach((prod: any) => {
        const refundProduct =
          refundOrder?.orderProducts?.filter((refundProd) => {
            return refundProd.refundedProdId === prod.posProdId;
          })[0] || null;

        if (prod.dealId) {
          const refundQty =
            refundOrder?.orderProducts
              ?.filter(
                (item: { dealInternalId: string }) =>
                  item.dealInternalId === prod.dealInternalId,
              )
              ?.reduce(
                (acc: number, item: { quantity: number }) =>
                  acc + item.quantity,
                0,
              ) ||
            0 / prod.totalRequiredProducts ||
            0;
          const dealCount =
            products
              ?.filter(
                (item: { dealInternalId: string }) =>
                  item.dealInternalId === prod.dealInternalId,
              )
              ?.reduce(
                (acc: number, item: { quantity: number }) =>
                  acc + item.quantity,
                0,
              ) / prod.totalRequiredProducts || 0;

        
          const dealIndex = products.findIndex(
            (item: { dealId: number }) => item.dealId === prod.dealId,
          );
          if (dealIndex >= 0) {
            products[dealIndex] = {
              ...products[dealIndex],
              taxes: [
                ...products[dealIndex].taxes,
                ...prod?.orderProdcutTaxes.map((tax: any) => ({
                  ...tax,
                  taxValue: tax.taxValue * prod?.quantity,
                  quantity: prod?.quantity - (refundProduct?.quantity || 0),
                })),
              ],
              products: {
                ...products[dealIndex].products,
                [prod.productId]: {
                  ...prod,
                  modifiers: prod.orderProductModifiers,
                  name: prod?.productName,
                  quantity: prod.dealQuantity,
                },
              },
            };
          } else {
            products.push({
              dealId: prod.dealId,
              taxes: [
                ...prod?.orderProdcutTaxes.map((tax: any) => ({
                  ...tax,
                  taxValue: tax.taxValue * prod?.quantity,
                  quantity: prod?.quantity - (refundProduct?.quantity || 0),
                })),
              ],
              dealPrice: prod.dealPrice,
              isDeal: true,
              dealName: prod.dealName,
              totalCount: dealCount ? dealCount - refundQty : 1,
              products: {
                [prod.productId]: {
                  ...prod,
                  modifiers: prod.orderProductModifiers,
                  name: prod?.productName,
                  quantity: prod.dealQuantity,
                },
              },
            });
          }
        } else {
          products.push({
            ...prod,
            totalCount: prod?.quantity - (refundProduct?.quantity || 0),
            modifiers: prod.orderProductModifiers,
            name: prod?.productName,
            id: prod?.productId,
          });
        }
      });

      const taxes: [
        {
          taxValue: number;
          taxName: string;
          ruleDetailName: string;
          ruleDetailTaxPercentage: string;
        },
      ] = getTaxesList({ items: products, byId: true }) || {};
      const storeDataJSON = (await getStorageData('store-config')) as any;
      const storeData = JSON.parse(storeDataJSON);
      const receipt = storeData?.reciept;
      const vatNumber = storeData?.vat_number;

      if (!isDuplicate || (isDuplicate && receipt.duplicate_print)) {
        const logoUrl = await getURLForImage({ type: 'logo' });
        const url =
          process.env.TAX_INVOICE && process.env.TAX_INVOICE === 'true'
            ? await getURLForImage({ type: process.env.TAX_ENTITY })
            : null;
        try {
          const template = getReceiptTemplateGeneral({
            products,
            payment,
            paymentMethod:
              order?.accumulatedPayment?.paymentMethod?.name ?? '-',
            taxes,
            order: { ...orderEntity, id: orderId } as any & {
              id: number;
            },
            address: storeAddress,
            employee,
            logoUrl,
            taxLogo: url,
            taxInvoiceNumber: order.taxInvoiceNumber,
            refundedAmount: refundOrder
              ? refundOrder?.accumulatedPayment?.totalAmount
              : undefined,
            receipt: 'cashier_name' in receipt ? receipt : null,
            customer: customerPayload,
            fromDb: true,
            vatNumber,
            isDuplicate,
            isParkedOrder: !!isParkedOrder,
          });

          const dataUrl = await KitchenPrinterService.PrintOrder({
            template,
            orderById: isDuplicate,
          });

          return dataUrl;
        } catch (error: any) {
          console.log(error);

          throw new Error('temps', error);
        }
      } else {
        throw new Error('temps');
      }
    } catch (error: any) {
      throw new Error('prints', error);
    }
  }
  static async SplitBillPrinting(payload: any) {
    try {
      const logoUrl = await getURLForImage({ type: 'logo' });
      const template = getReceiptTemplateSplitBill({ ...payload, logoUrl });
      const dataUrl = await KitchenPrinterService.PrintOrder({
        template,
      });
      return dataUrl;
    } catch (error: any) {
      throw new Error('prints', error);
    }
  }
  static async PrintCustomerLabel(payload: any) {
    try {
      const template = LabelTemplate(payload.customerLabel);

      const printerName = (await getStorageData('labelPrinterName')) as string;
      if (!printerName) throw new Error('No Printer Selected');
      // Convert the HTML content to a base64 Data URL
      const url = `data:text/html;base64,${Buffer.from(template).toString('base64')}`;
      await printComponent(url, printerName);
      return 'Success';
    } catch (error: any) {
      throw new Error('prints', error);
    }
  }
  static async SendEmailReceipt(payload: any) {
    try {
      const { email, receiptHtml } = payload;
      const logoUrl = await getURLForImage({ type: 'logo' });

      if (!email) throw new Error('Email is required');
      if (!receiptHtml) throw new Error('Receipt HTML is required');
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        host: 'smtp.example.com',
        port: 587,
        secure: false,
        auth: {
          user: 'fridaytechverx@gmail.com',
          pass: 'urjm kccn akcd fvjg',
        },
      });
      const mailOptions = {
        from: 'fridaytechverx@gmail.com',
        to: email,
        subject: 'Your Receipt from Friday POS',
        html: receiptHtml,
        attachments: [
          {
            filename: 'logo.png',
            path: logoUrl,
            cid: 'logo',
          },
        ],
      };

      transporter.sendMail(mailOptions, (error: any, info: any) => {
        if (error) {
          console.error('Error sending email:', error);
          return;
        }
        console.log('Email sent:', info.response);
      });
    } catch (error: any) {
      throw new Error('prints', error);
    }
  }
}

export default KitchenPrinterService;
