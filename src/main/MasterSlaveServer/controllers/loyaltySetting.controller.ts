import { Request, Response, NextFunction } from 'express';
import { LoyaltyService } from '../services';

class LoyaltySettingsController {
  static async getRewardsList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { tierName }: any = req.query;

      const cashExpense = await LoyaltyService.getRewardsList(tierName);
      return res.json(cashExpense);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async getEarningsList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { tierName }: any = req.query;
      const cashExpense = await LoyaltyService.getEarningsList(tierName);
      return res.json(cashExpense);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default LoyaltySettingsController;
