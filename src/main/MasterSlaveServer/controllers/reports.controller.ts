import { Request, Response, NextFunction } from 'express';
import { ReportsService } from '../services';

class ReportsController {
  static async getGeneralSalesReports(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const generalSales = await ReportsService.fetchGeneralSales(req.query);

      return res.json(generalSales);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getAdjustmentSales(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const adjustementSales = await ReportsService.fetchAdjustmentSales(
        req.query,
      );
      return res.json(adjustementSales);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getTotalSales(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const adjustementSales = await ReportsService.fetchTotalSales(req.query);
      return res.json(adjustementSales);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async onDrawerClose(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const drawerCloseStatus =
        await ReportsService.onDrawerCloseValidateZReport();
      return res.json(drawerCloseStatus);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getRefundedProducts(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const refundedProducts = await ReportsService.getRefundedProducts(
        req.query as any,
      );
      return res.json(refundedProducts);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getProductsByCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ProductsByCategories = await ReportsService.getProductsByCategories(
        req.query as any,
      );
      return res.json(ProductsByCategories);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getDealsProducts(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const Products = await ReportsService.getDealsProducts(req.query as any);
      return res.json(Products);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getXZReport(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const Products = await ReportsService.FetchXZReport(req.query as any);
      return res.json(Products);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async generateXZReport(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const zReport = await ReportsService.generateXZReport(req.query as any);
      return res.json(zReport);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  //

  static async getSalesSummary(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const salesReports = await ReportsService.getSalesSummary(
        req.query as any,
      );
      return res.json(salesReports);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getModifiedSales(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const data = await ReportsService.fetchModifiedSales(req.query);
      return res.json(data);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getModifiedSalesList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const data = await ReportsService.fetchModifiedSalesList(req.query);
      return res.json(data);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getMasterSettings(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const masterSettings = await ReportsService.getMasterSettings();
      return res.json(masterSettings);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default ReportsController;
