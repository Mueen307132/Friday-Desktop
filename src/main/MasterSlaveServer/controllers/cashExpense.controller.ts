import { Request, Response, NextFunction } from 'express';
import { ExpenseService } from '../services';

class CashExpensesController {
  static async createCashExpense(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const cashExpense = await ExpenseService.createCashExpense(req.body);
      return res.json(cashExpense);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getExpenseList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const expenses = await ExpenseService.getExpenseListing();
      return res.json(expenses);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async deleteExpenseById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { id } = req.params || {};
      const response = await ExpenseService.deleteExpenseById(id);
      return res.json(response);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default CashExpensesController;
