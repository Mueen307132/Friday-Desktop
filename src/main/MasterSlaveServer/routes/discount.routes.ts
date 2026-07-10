import express from 'express';
import { DiscountController } from '../controllers/index';

const router = express.Router();

router.get('/validOrderDiscount', DiscountController.getValidOrderDiscount);
router.get(
  '/validPOSLimitDiscount',
  DiscountController.getValidPOSLimitDiscount,
);

router.get(
  '/validProductDiscount/:id',
  DiscountController.getValidProductDiscount,
);

router.get('/validVariantDiscount', DiscountController.getValidVariantDiscount);

router.get('/validVoucherDiscount', DiscountController.getValidVoucherDiscount);

export default router;
