import { Request, Response, NextFunction } from 'express';
import { KitchenPrinterService } from '../services';

class KitchenPrinterController {
  static async kitchenPrintingByCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidOrderDiscount =
        await KitchenPrinterService.kitchenPrintingByCategory(req.body as any);
      return res.json(ValidOrderDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async Printing(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidOrderDiscount = await KitchenPrinterService.Printing(
        req.body?.data as any,
      );

      return res.json(ValidOrderDiscount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async PrintOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ValidOrderDiscount = await KitchenPrinterService.PrintOrder(
        req.body as any,
      );

      return res.json({
        result: ValidOrderDiscount,
        status: true,
        message: 'print generated',
      });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async KitchenPrintersList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const list = await KitchenPrinterService.PrintersList();
      return res.json(list);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async AllKitchenPrinters(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const list = await KitchenPrinterService.AllKitchenPrinters();
      return res.json(list);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async PrintersWindowList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const list = await KitchenPrinterService.PrintersWindowList();
      return res.json(list);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async PrintOrderById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const reponse = await KitchenPrinterService.PrintOrderById(
        req.body as any,
      );
      return res.json({ status: true, messgae: 'Printed' });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async SplitBillPrint(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const reponse = await KitchenPrinterService.SplitBillPrinting(
        req.body as any,
      );
      return res.json({ status: true, messgae: 'Printed' });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async PrintCustomerLabel(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const response = await KitchenPrinterService.PrintCustomerLabel(
        req.body as any,
      );
      return res.json({ status: true, messgae: 'Printed' });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async SendEmailReceipt(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const response = await KitchenPrinterService.SendEmailReceipt(
        req.body as any,
      );
      return res.json({ status: true, messgae: 'Email Sent' });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default KitchenPrinterController;
