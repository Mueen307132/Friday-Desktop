import SQLiteClient from './SqliteBase';
import ItemGroupEntityCreation from './Queries/ItemGroups';
import CreationQueryExec from './Generics/CreationQueryExec';
import { SQLiteDatabase } from './types';
import CategoryEntityCreation from './Queries/Categories';
import ProductEntityCreation from './Queries/Products';
import ModifierEntityCreation from './Queries/Modifiers';
import ModifierValuesEntityCreation from './Queries/ModifiersValues';
import EmployeesEntityCreation from './Queries/Employees';
import ProductVariantsEntityCreation from './Queries/Variants';
import ProductVariantsValuesEntityCreation from './Queries/VariantsValues';
import ProductDiscountEntityCreation from './Queries/ProductDiscounts';
import OrderLevelDiscountEntityCreation from './Queries/OrderLevelDiscounts';
import OrderEntityCreation from './Queries/OrderQueries/Order';
import OrderProductsEntityCreation from './Queries/OrderQueries/OrderProducts';
import OrderPaymentsEntityCreation from './Queries/OrderQueries/OrderPayments';
import OrderProductModifiersEntityCreation from './Queries/OrderQueries/OrderProductModifiers';
import OrderProductModifierValuesEntityCreation from './Queries/OrderQueries/OrderProductModifierValues';
import OrderProductVariantEntityCreation from './Queries/OrderQueries/OrderProductVariant';
import OrderProductTaxesEntityCreation from './Queries/OrderQueries/OrderProductTaxes';
import OrderCustomerEntityCreation from './Queries/OrderQueries/OrderCustomer';
import OrderDiscountsEntityCreation from './Queries/OrderQueries/OrderDiscounts';
import PaymentTerminalTransactionsEntityCreation from './Queries/OrderQueries/PaymentTerminalTransactions';
import NotificationEntityCreation from './Queries/Notification';
import EmployeesAttendanceEntityCreation from './Queries/EmployeesAttendance';
import ProductOrderSoruceEntityCreation from './Queries/ProductOrderSoruce';
import StoreShiftEntityCreation from './Queries/StoreShift';
import KitchenPrinterEntityCreation from './Queries/KitchenPrinter';
import KitchenPrinterCategoryEntityCreation from './Queries/KitchenPrinterCategory';
import POSLimitDiscountEntityCreation from './Queries/POSLimitDiscount';
import DealEntityCreation from './Queries/Deal';
import DealProductEntityCreation from './Queries/DealProduct';
import CustomerEntityCreation from './Queries/Customers';
import CashExpensesEntityCreation from './Queries/CashExpense';
import ProductOrderTypeEntityCreation from './Queries/ProductOrderType';
import OrderLoyaltyDiscountsEntityCreation from './Queries/OrderQueries/OrderLoyaltyDiscounts';
import LoyaltyTierEntityCreation from './Queries/LoyaltyQueries/LoyaltyTier';
import LoyaltyRewardsEntityCreation from './Queries/LoyaltyQueries/LoyaltyReward';
import LoyaltyPointEntityCreation from './Queries/LoyaltyQueries/LoyaltyPoints';
import LoyaltyPromotionEntityCreation from './Queries/LoyaltyQueries/LoyaltyPromotion';
import ProductModifierEntityCreation from './Queries/ProductModifiers';
import VariantOptionEntityCreation from './Queries/VariantOption';
import VariantOptionValueEntityCreation from './Queries/VariantOptionValue';

import LogEntityCreation from './Queries/Logs';
import addProductsDiscountApplicableColumn from './Queries/migrations/ProductsDiscountApplicable';

const DB_MIGRATIONS: ((db: SQLiteDatabase) => void)[] = [
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ItemGroupEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, CategoryEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ProductEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ModifierEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ModifierValuesEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, CashExpensesEntityCreation),

  (dB: SQLiteDatabase) => CreationQueryExec(dB, ProductVariantsEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, ProductVariantsValuesEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, ProductOrderSoruceEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ProductModifierEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ProductOrderTypeEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, VariantOptionEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, VariantOptionValueEntityCreation),
  // DEAL TABLES CREATION
  (dB: SQLiteDatabase) => CreationQueryExec(dB, DealEntityCreation),

  (dB: SQLiteDatabase) => CreationQueryExec(dB, DealProductEntityCreation),

  // DISCOUNTS TABLES CREATION
  (dB: SQLiteDatabase) => CreationQueryExec(dB, ProductDiscountEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, OrderLevelDiscountEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, POSLimitDiscountEntityCreation),

  // ORDER TABLES CREATION
  (dB: SQLiteDatabase) => CreationQueryExec(dB, OrderEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, OrderProductsEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, OrderPaymentsEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, OrderLoyaltyDiscountsEntityCreation),

  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, OrderProductModifiersEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, OrderProductModifierValuesEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, OrderProductVariantEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, OrderProductTaxesEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, OrderCustomerEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, OrderDiscountsEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, PaymentTerminalTransactionsEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, NotificationEntityCreation),

  // EMPLOYEE TABLES CREATION
  (dB: SQLiteDatabase) => CreationQueryExec(dB, EmployeesEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, EmployeesAttendanceEntityCreation),

  // STORE SHIFT TABLES CREATION
  (dB: SQLiteDatabase) => CreationQueryExec(dB, StoreShiftEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, CustomerEntityCreation),

  // KITCHEN PRINTERS
  (dB: SQLiteDatabase) => CreationQueryExec(dB, KitchenPrinterEntityCreation),
  (dB: SQLiteDatabase) =>
    CreationQueryExec(dB, KitchenPrinterCategoryEntityCreation),
  // LOYALTY TABLES
  (dB: SQLiteDatabase) => CreationQueryExec(dB, LoyaltyTierEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, LoyaltyRewardsEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, LoyaltyPointEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, LoyaltyPromotionEntityCreation),
  (dB: SQLiteDatabase) => CreationQueryExec(dB, LogEntityCreation),
  addProductsDiscountApplicableColumn,
];

/** Application's SQLite client */
export const sqLiteClient = new SQLiteClient(DB_MIGRATIONS);

/** CLOSE DATABSE CONNECTION. */
export const closeConnection = () => {
  const execute = async (): Promise<void> => {
    try {
      //  sqLiteClient.dB?.close();
    } catch (err) {
      throw new Error(`SQLiteClient: ${err}`);
    }
  };
  execute();

  return closeConnection;
};
