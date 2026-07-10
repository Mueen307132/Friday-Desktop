import moment from 'moment';
import { sqLiteClient } from '../../Database';
import { SQLiteDatabase } from './servicesHelper';
import InsertInTransaction from '../../Database/Generics';

class CashExpenseService {
  static async createCashExpense(body: any) {
    try {
      const db = sqLiteClient.dB as SQLiteDatabase;
      const response = await InsertInTransaction(
        db,
        {
          ...body,
        },
        'CashExpenses',
      );
      return response;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async getExpenseListing() {
    try {
      const db = sqLiteClient.dB as SQLiteDatabase;
      const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
      const todaysShift = await db.get(query);

      const openingDateTime = moment
        .utc(`${todaysShift?.date} ${todaysShift?.openingTime}`)
        .format();
      const queryExpenses = `Select * from CashExpenses where date>=?`;
      const expenses = await db.all(queryExpenses, [openingDateTime]);
      return expenses;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async deleteExpenseById(id: any) {
    try {
      const db = sqLiteClient.dB as SQLiteDatabase;
      const query = `Delete From CashExpenses where id=?`;
      const expenses = await db.run(query, [id]);
      return expenses;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default CashExpenseService;
