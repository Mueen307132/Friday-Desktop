import { Request, Response, NextFunction } from 'express';
import { DiscountService } from '../services';

class DiscountController {
  static async getValidOrderDiscount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidOrderDiscount =
        await DiscountService.getValidOrderDiscountCaller();
      return res.json(ValidOrderDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getValidPOSLimitDiscount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidPOSLimitDiscount =
        await DiscountService.getValidPOSLimitDiscount(
          req?.query?.role as string,
        );
      return res.json(ValidPOSLimitDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getValidProductDiscount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidProductDiscount =
        await DiscountService.getValidProductDiscount(Number(req.params.id));
      return res.json(ValidProductDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getValidVariantDiscount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { productId, variantId } = req.query || {};
      const ValidVariantDiscount =
        await DiscountService.getValidVariantDiscount({
          productId,
          variantId,
        } as any);
      return res.json(ValidVariantDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getValidVoucherDiscount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidVoucherDiscount =
        await DiscountService.getValidVoucherDiscount();
      return res.json(ValidVoucherDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default DiscountController;
