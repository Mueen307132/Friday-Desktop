import express from 'express';
import { CustomersController } from '../controllers/index';

const router = express.Router();

router.post('/create', CustomersController.createCustomer);
router.get('/', CustomersController.getCustomers);
router.get('/details/:id', CustomersController.customerDetails);
router.put('/update/:id', CustomersController.updateCustomer);
router.delete('/delete/:id', CustomersController.deleteCustomer);
router.post('/seed', CustomersController.seedCustomers);
// query params: modifierId,modiffierValue

export default router;
