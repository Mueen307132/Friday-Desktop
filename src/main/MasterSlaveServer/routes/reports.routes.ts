import express from 'express';
import { ReportsController } from '../controllers/index';

const router = express.Router();

router.get('/general', ReportsController.getGeneralSalesReports);
router.get('/adjustment', ReportsController.getAdjustmentSales);
router.get('/total', ReportsController.getTotalSales);
router.get('/modifiedSales', ReportsController.getModifiedSales);
router.get('/modifiedSalesList', ReportsController.getModifiedSalesList);

router.get('/drawerCloseStatus', ReportsController.onDrawerClose);
router.get('/getRefundedProducts', ReportsController.getRefundedProducts);
router.get(
  '/getProductsByCategories',
  ReportsController.getProductsByCategories,
);
router.get('/getDealsProducts', ReportsController.getDealsProducts);
router.get('/getXZReport', ReportsController.getXZReport);
router.get('/generateXZReport', ReportsController.generateXZReport);
router.get('/getSalesSummary', ReportsController.getSalesSummary);
router.get('/getMasterSettings', ReportsController.getMasterSettings);

export default router;
