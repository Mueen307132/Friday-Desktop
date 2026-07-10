import express from 'express';
import { KitchenPrinterController } from '../controllers/index';

const router = express.Router();

router.post(
  '/printingByCategory',
  KitchenPrinterController.kitchenPrintingByCategory,
);
router.post('/print', KitchenPrinterController.Printing);
router.post('/printOrder', KitchenPrinterController.PrintOrder);
router.get('/list', KitchenPrinterController.KitchenPrintersList);
router.get('/allPrinters', KitchenPrinterController.AllKitchenPrinters);
router.get('/windowList', KitchenPrinterController.PrintersWindowList);
router.post('/printOrderById', KitchenPrinterController.PrintOrderById);
router.post('/splitOrderPrint', KitchenPrinterController.SplitBillPrint);
router.post('/printCustomerLabel', KitchenPrinterController.PrintCustomerLabel);
router.post('/sendEmailReceipt', KitchenPrinterController.SendEmailReceipt);

export default router;
