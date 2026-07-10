import express from 'express';
import { OrderController } from '../controllers/index';

const router = express.Router();

router.post('/create', OrderController.createOrder);
router.post(
  '/advancePaidModifyCheckout',
  OrderController.advancePaidModifyCheckout,
);
router.get('/', OrderController.fetchOrders);
router.get('/shiftOrders', OrderController.fetchShiftOrders);

router.get('/storeShiftList', OrderController.fetchStoreShiftList);

router.post('/printOrderById', OrderController.printOrderByIdCaller);
// body:///////
// orderId,
// storeAddress,
// employee,
// isDuplicate,
// isParkedOrder = false,
// isMasterPrinter,

router.delete('/delete/:id', OrderController.deleteOrderById);
router.get('/customer/:id', OrderController.fetchCustomerByOrderId);
router.get('/details/:id', OrderController.fetchSingleOrder);

router.put('/updatePaymentForUnpaid', OrderController.updatePaymentForUnpaid);
router.put('/updateReprintCount/:id', OrderController.updateReprintCount);
router.put('/updateRefundedStatus/:id', OrderController.updateRefundedStatus);
router.put(
  '/updateParkOrderAsComplete/:id',
  OrderController.updateParkOrderAsComplete,
);

router.get('/printLastOrder', OrderController.printLastOrder);

router.post('/updateOrderCode', OrderController.updateOrderCodeCaller);

router.put('/addTaxInvoiceNumber/:id', OrderController.addTaxInvoiceNumber);

// Order Status Routes //
router.get('/ordersByTypeAndPrep', OrderController.fetchOrdersByTypeAndPrep);
// query param: employeeId

router.get(
  '/ordersCountbyPrepration',
  OrderController.fetchOrdersCountbyPrepration,
);
// query param: employeeId

router.put(
  '/updateOrderPreparationStatus',
  OrderController.updateOrderPreparationStatus,
);
router.put(
  '/updateProductRemainingQuantity',
  OrderController.updateProductRemainingQuantity,
);

router.put(
  '/updateParkOrderPreparationStatus',
  OrderController.updateParkOrderPreparationStatus,
);
router.put(
  '/updateProductPreparationStatus',
  OrderController.updateProductPreparationStatus,
);

router.put(
  '/updateOrderArrayPreparationStatus',
  OrderController.updateOrderArrayPreparationStatus,
);
router.put(
  '/moveAdvanceOrderToKitchen/:id',
  OrderController.moveAdvanceOrderToKitchen,
);

router.get('/fetchTransactionsHistory', OrderController.fetchAllTransactions);

router.get('/advanceOrdersList', OrderController.fetchAdvanceOrdersList);

router.get('/fetchOrdersCountSummary', OrderController.fetchOrdersCountSummary);
// query param: employeeId

router.get('/verifyRefundRole', OrderController.verifyRefundRole);

export default router;
