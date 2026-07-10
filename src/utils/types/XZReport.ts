type Basic = {
  sale: number;
  count: number;
};

export type XZReportOrders = {
  deliverySales: Basic;
  onlineSales: Basic;
  failedTakeAway: Basic;
  dineInSales: Basic;
  takeAwaySales: Basic;
  voidedOrders: Basic;
};

export type XZReportAdjustment = {
  completedSales: number;
  refundedOrders: Basic;
  cashRefundedOrders?: Basic;
  digitalRefundedOrders?: Basic;
  cashSales: Basic;
  digitalSales: Basic;
};

export type XZReportSales = {
  opening: Basic;
  completed: Basic;
  cashTracking: Basic;
  customerServed: number;
};

export type XZReportGeneral = {
  cashIn: number;
  tips: number;
  refundedCash?: number;
  refundedCard?: number;
  onlineReciepts: number;
  expenses: number;
  taxOnCash: number;
  deliveryCharges: number;
  expectedAmount: number;
  cardTotal: number;
  taxOnCard: number;
  discount: number;
  cusomterServed: number;
  cusomterNotServed: number;
};

export type XReport = {
  openingBalance: number;
  grossSales: number;
  netSales: number;
  cashSales: number;
  cardSales: number;
  cashTax: number;
  cardTax: number;
  totalTax: number;
  collectionSales: number;
  dinningSales: number;
  deliverySales: number;
  totalDiscounts: number;
  totalRefunds: number;
  cashRefunds?: number;
  cardRefunds?: number;
  totalRefundedTax: number;
  deliveryCharges: number;
  expenses: number;
  voidSalesData: number;
  cancelledSalesData: number;
  expectedCash: number;
  customerServerd: number;
  customerNotServed: number;
};
