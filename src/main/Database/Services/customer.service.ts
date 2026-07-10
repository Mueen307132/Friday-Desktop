import { SQLiteDatabase } from '../types';
import { sqLiteClient } from '..';
import { truncateAndBulkInsert } from '../Generics/GenericService';
import InsertInTransaction from '../Generics';

const seedCustomers = async (req: any) => {
  const db = sqLiteClient.dB as SQLiteDatabase;

  const items: any = [];
  for (const customer of req.customers || []) {
    if (!customer) continue;
    items.push({
      firstName: customer.firstName,
      id: customer.id,
      lastName: customer.lastName,
      phoneNumber: customer.phoneNumber,
      secondaryPhoneNumber: customer.secondaryPhoneNumber,
      email: customer.email,
      isActive: customer.isActive,
      isSynced: 1,
      customerSince: customer.customerSince,
      averageSpent: customer.averageSpent,
      lastVisit: customer.lastVisit,
      recordId: customer.recordId,
      customerAddresses: JSON.stringify(customer.customerAddresses ?? ''),
    });
  }
  // For paginated sync, clear only on first page.
  if (items.length > 0 && req?.clearFirst !== false) {
    await db?.exec(`DELETE FROM Customers; VACUUM;`);
  }
  for (const item of items) {
    await InsertInTransaction(db, item, 'Customers');
  }
};

export const searchCustomerByName = async (req: any): Promise<any> => {
  const customers = [];
  const dB = sqLiteClient.dB as SQLiteDatabase;

  try {
    // Correctly parameterized query to prevent SQL injection
    const query = `SELECT * 
                   FROM Customers
                   WHERE firstName LIKE ?;`;

    // The parameterized input with wildcard characters
    const result: any = await dB.all(query, [`%${req}%`]);

    // Loop through the result and process each customer
    for (const customer of result) {
      if (!customer) continue;

      customers.push({
        ...customer,
        customerName: `${customer.firstName} ${customer.lastName}`,
        customerAddresses: JSON.parse(customer.customerAddresses),
      });
    }
  } catch (error) {
    console.error('Error searching for customers:', error);
    throw new Error('Error fetching customers from the database');
  }

  return customers;
};

export const searchCustomerByPhone = async (phone: string): Promise<any> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  try {
    const result: any = await dB.all(
      `SELECT * FROM Customers WHERE phoneNumber LIKE ? OR secondaryPhoneNumber LIKE ? LIMIT 1`,
      [`%${phone}%`, `%${phone}%`],
    );
    if (!result?.length) return null;
    const customer = result[0];
    return {
      ...customer,
      customerName: `${customer.firstName} ${customer.lastName}`,
      customerAddresses: JSON.parse(customer.customerAddresses ?? '[]'),
    };
  } catch (error) {
    console.error('Error searching customer by phone:', error);
    return null;
  }
};

export const getCustomers = async (): Promise<any> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = 'Select * from Customers';
  const customers = [];
  const result: any = await dB.all(query);

  for (const customer of result) {
    if (!customer) continue;
    customers.push({
      ...customer,
      customerName: customer.firstName + ' ' + customer.lastName,
      customerAddresses: JSON.parse(customer.customerAddresses),
    });
  }
  return customers;
};

export default seedCustomers;

export const getOrderCustomersWithoutRecord = async () => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `SELECT * FROM OrderCustomer WHERE recordId IS NULL OR recordId = '' GROUP BY phoneNumber;`;
  try {
    const customers = await dB.all(query, []);
    return customers;
  } catch (ex) {
    console.error(ex);
  }
};
export const updateCustomerRecordId = async (customer: any) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `UPDATE OrderCustomer
            SET recordId = ?
            WHERE CAST(REPLACE(phoneNumber, '+', '') AS UNSIGNED) = ?;`;
  const getCustomer = `SELECT  * FROM Customers WHERE phoneNumber=?`;

  try {
    const customers = await dB.all(query, [
      customer.recordId,
      parseInt(customer.phoneNumber),
    ]);
    const customerRecord = await dB.get(getCustomer, [customer.phoneNumber]);
    if (!customerRecord) {
      const data = {
        firstName: customer.firstName,
        lastName: customer.lastName,
        phoneNumber: customer.phoneNumber,
        secondaryPhoneNumber: customer.secondaryPhoneNumber,
        email: customer.email,
        isActive: customer.isActive,
        isSynced: 1,
        customerSince: customer.customerSince,
        averageSpent: customer.averageSpent,
        lastVisit: customer.lastVisit,
        recordId: customer.recordId,
        customerAddresses: JSON.stringify(customer.customerAddresses ?? ''),
      };
      await InsertInTransaction(dB, data, 'Customers');
    }
  } catch (ex) {
    console.error(ex);
  }
};
