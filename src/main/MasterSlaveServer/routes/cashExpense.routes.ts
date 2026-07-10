import express from 'express';
import { CashExpenseController } from '../controllers/index';

const router = express.Router();

router.post('/create', CashExpenseController.createCashExpense);
router.get('/', CashExpenseController.getExpenseList);
router.delete('/delete/:id', CashExpenseController.deleteExpenseById);
//
export default router;
