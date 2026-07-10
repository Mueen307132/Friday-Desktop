import express from 'express';
import MenuRoutes from './menu.routes';
import OrderRoutes from './order.routes';
import CustomerRoutes from './customers.routes';
import EmployeesRoutes from './employees.routes';
import DiscountRoutes from './discount.routes';
import KitchenPrinterRoutes from './kitchenPrinter.routes';
import ReportsRoutes from './reports.routes';
import CashRoutes from './cashExpense.routes';
import LoyaltyRoutes from './loyaltySettings.routes';

const router = express.Router();

router.use('/menu', MenuRoutes);
router.use('/order', OrderRoutes);
router.use('/customer', CustomerRoutes);
router.use('/employee', EmployeesRoutes);
router.use('/discount', DiscountRoutes);
router.use('/kitchenPrinter', KitchenPrinterRoutes);
router.use('/reports', ReportsRoutes);
router.use('/expenses', CashRoutes);
router.use('/loyalty', LoyaltyRoutes);

export default router;
