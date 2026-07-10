import { Request, Response, NextFunction } from 'express';
import OrderService from '../services/order.service'; // Ensure the correct path
import { store } from '../../events/storageEvents';
import { DecodeJwt } from '../../../utils/helper';

class MenuController {
  static async createOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { order, orderPayment, orderProducts, orderCustomer, parkItems } =
        req.body || {};
      OrderService.checkandAddLogs({ orderProducts, orderPayment, order }).catch(() => {});
      const orders = await OrderService.createOrderCaller(
        order,
        orderPayment,
        orderProducts,
        orderCustomer,
        parkItems,
      );

      if (orders && (orders.status === false || orders.success === false)) {
        return res.status(400).json(orders);
      }

      return res.json(orders);
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async fetchAllTransactions(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { type, searchString } = (req.query as any) || {};
      const allTransaction = await OrderService.fetchAllTransactions({
        type,
        searchString,
      });
      return res.json(allTransaction);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async printOrderByIdCaller(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const {
        orderId,
        storeAddress,
        employee,
        isDuplicate,
        isParkedOrder = false,
        isMasterPrinter,
      } = req.body || {};
      const orderPrintDetails = await OrderService.printOrderByIdCaller({
        orderId,
        storeAddress,
        employee,
        isDuplicate,
        isParkedOrder,
        isMasterPrinter,
      });

      return res.json(orderPrintDetails);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async fetchOrders(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const orders = await OrderService.fetchOrdersCaller(req.query as any);
      return res.json(orders);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async deleteOrderById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.deleteOrderByIdCaller(
        Number(req.params.id),
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchCustomerByOrderId(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.fetchCustomerByOrderIdCaller(
        Number(req.params.id),
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchSingleOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { type, employeeId } = req.query || {};
      const order = await OrderService.fetchSingleOrderCaller(
        Number(req.params.id),
        type as string,
        employeeId,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
        data: {},
      });
    }
  }

  static async updatePaymentForUnpaid(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.updatePaymentForUnpaidCaller(req.body);
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async updateReprintCount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.updateReprintCountCaller(
        Number(req.params.id),
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateOrderCodeCaller(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.updateOrderCodeCaller();
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateRefundedStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.updateRefundedStatusCaller(
        Number(req.params.id),
        req.body?.productIds,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async fetchShiftOrders(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { type } = req.query as { type?: string };
      const result = await OrderService.fetchShiftOrdersCaller({ type });
      return res.json(result);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchStoreShiftList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const shifts = await OrderService.FetchStoreShiftList();
      return res.json(shifts);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateParkOrderAsComplete(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.updateParkOrderAsCompleteCaller(
        Number(req.params.id),
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async addTaxInvoiceNumber(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.addTaxInvoiceNumberCaller(req.body);
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  // Order Status

  static async fetchOrdersCountSummary(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { type, employeeId } = req.query || {};
      const summary = await OrderService.fetchOrdersCountSummary(
        type as any,
        employeeId,
      );
      return res.json(summary);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchOrdersCountbyPrepration(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { type, orderPreparationStatus } = (req.query as any) || {};
      const order = await OrderService.fetchOrdersCountbyPreprationCaller({
        type,
        orderPreparationStatus,
      });
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchOrdersByTypeAndPrep(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { type, orderPreparationStatus, employeeId } =
        (req.query as any) || {};
      const order = await OrderService.fetchOrdersByTypeAndPrepCaller({
        type,
        orderPreparationStatus,
        employeeId,
      });
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async printLastOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.printLastOrder();
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateOrderPreparationStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { orderId, categories, orderPreparationStatus } = req.body || {};
      const order = await OrderService.updateOrderPreparationStatusCaller(
        orderId,
        categories,
        orderPreparationStatus,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async updateParkOrderPreparationStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { orderId, categories } = req.body || {};
      const order = await OrderService.updateParkOrderPreparationStatusCaller(
        orderId,
        categories,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateProductPreparationStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { orderId, categories, prodId, isPark, orderPreparationStatus } =
        req.body || {};
      const order = await OrderService.updateProductPreparationStatusCaller(
        orderId,
        prodId,
        isPark,
        orderPreparationStatus,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async updateProductRemainingQuantity(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { orderProductIds, orderId, type } = req.body || {};
      const result = await OrderService.updateProductRemainingQuantityCaller({
        orderProductIds: Array.isArray(orderProductIds)
          ? orderProductIds
          : orderProductIds != null
            ? [orderProductIds]
            : [],
        orderId,
        type,
      });
      return res.json(result);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async updateOrderArrayPreparationStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { orderIds, orderPreparationStatus, employeeId, isPark } =
        req.body || {};
      const order = await OrderService.updateOrderArrayPreparationStatusCaller(
        orderIds,
        orderPreparationStatus,
        employeeId,
        isPark || false,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async moveAdvanceOrderToKitchen(
    req: Request,
    res: Response,
    _next: NextFunction,
  ): Promise<Response> {
    try {
      const orderId = Number(req.params.id);
      const { employeeId } = req.body || {};
      const order = await OrderService.moveAdvanceOrderToKitchenCaller(
        orderId,
        employeeId,
      );
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchTransactionsHistory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const order = await OrderService.fetchTransactionsHistory({
        employeeId: req?.query?.employeeId,
      });
      return res.json(order);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async verifyRefundRole(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { code } = req.query;
      const role = await OrderService.verifyRefundRoles(code as string);
      return res.json(role);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchAdvanceOrdersList(
    _req: Request,
    res: Response,
    _next: NextFunction,
  ): Promise<Response> {
    try {
      const data = await OrderService.fetchAdvanceOrdersList();
      return res.json(data);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async advancePaidModifyCheckout(
    req: Request,
    res: Response,
    _next: NextFunction,
  ): Promise<Response> {
    try {
      const result = await OrderService.advancePaidModifyCheckoutCaller(
        req.body || {},
      );
      return res.json(result);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default MenuController;
