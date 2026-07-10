import { Request, Response, NextFunction } from 'express';
import { CustomersService } from '../services';
import seedCustomers from '../../Database/Services/customer.service';

class CustomersController {
  static async createCustomer(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const orders = await CustomersService.createCustomer(req.body);
      return res.json(orders);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateCustomer(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const orders = await CustomersService.updateCustomer(
        Number(req.params.id),
        req.body,
      );
      return res.json(orders);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getCustomers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const allCustomers = await CustomersService.getCustomers(req.query);
      return res.json(allCustomers);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async deleteCustomer(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const deletedCustomer = await CustomersService.deleteCustomer(
        Number(req.params.id),
      );
      return res.json(deletedCustomer);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async customerDetails(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const customerDetails = await CustomersService.CustomerById(
        Number(req.params.id),
      );
      return res.json(customerDetails);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async seedCustomers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const seededCustomers = await seedCustomers(req?.body);
      return res.json(seededCustomers);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default CustomersController;
