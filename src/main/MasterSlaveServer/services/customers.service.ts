import { PaginationHelper } from '../utils';
import executeFetchCommand from './servicesHelper';

const CUSTOMER_COLUMNS = [
  'id',
  'firstName',
  'lastName',
  'phoneNumber',
  'secondaryPhoneNumber',
  'email',
  'isActive',
  'isSynced',
  'customerSince',
  'averageSpent',
  'lastVisit',
  'recordId',
  'customerAddresses',
] as const;

const SEARCH_FIELDS = [
  'firstName',
  'lastName',
  'phoneNumber',
  'secondaryPhoneNumber',
  'email',
] as const;

const normalizeCustomerPayload = (payload: Record<string, any>) => {
  const data = { ...payload };
  if (
    data.customerAddresses != null &&
    typeof data.customerAddresses !== 'string'
  ) {
    data.customerAddresses = JSON.stringify(data.customerAddresses);
  }
  return data;
};

const mapCustomerRow = (row: any) => {
  if (!row) return row;
  if (typeof row.customerAddresses === 'string' && row.customerAddresses) {
    try {
      return { ...row, customerAddresses: JSON.parse(row.customerAddresses) };
    } catch {
      return row;
    }
  }
  return row;
};

const buildInsert = (payload: Record<string, any>) => {
  const data = normalizeCustomerPayload(payload);
  const columns = CUSTOMER_COLUMNS.filter(
    (col) => col !== 'id' && data[col] !== undefined,
  );
  if (data.id !== undefined) columns.unshift('id');

  const sql = `INSERT INTO Customers (${columns.join(', ')}) VALUES (${columns
    .map(() => '?')
    .join(', ')})`;
  const args = columns.map((col) => data[col]);
  return { sql, args };
};

const buildUpdate = (payload: Record<string, any>) => {
  const data = normalizeCustomerPayload(payload);
  const columns = CUSTOMER_COLUMNS.filter(
    (col) => col !== 'id' && data[col] !== undefined,
  );
  const sql = `UPDATE Customers SET ${columns
    .map((col) => `${col} = ?`)
    .join(', ')} WHERE id = ?`;
  const args = [...columns.map((col) => data[col]), data.id];
  return { sql, args: args.length > 1 ? args : null };
};

const buildSearchClause = (searchKeyword?: string) => {
  if (!searchKeyword?.trim()) {
    return { clause: '', args: [] as string[] };
  }
  const term = `%${searchKeyword.trim().toLowerCase()}%`;
  const clause = SEARCH_FIELDS.map(
    (field) => `LOWER(TRIM(${field})) LIKE ?`,
  ).join(' OR ');
  return { clause: `WHERE (${clause})`, args: SEARCH_FIELDS.map(() => term) };
};

class CustomersService {
  static async createCustomer(payload: any) {
    try {
      const { email } = payload || {};
      const foundCustomer = await executeFetchCommand({
        sql: 'SELECT * FROM Customers WHERE email = ? LIMIT 1',
        args: [email],
        type: 'get',
      });

      if (foundCustomer) throw new Error('Customer Already Exists!');

      const { sql, args } = buildInsert(payload);
      const result = await executeFetchCommand({ sql, args, type: 'run' });
      const customerId = payload?.id ?? result?.lastID;
      const createdCustomer = await executeFetchCommand({
        sql: 'SELECT * FROM Customers WHERE id = ?',
        args: [customerId],
        type: 'get',
      });
      return mapCustomerRow(createdCustomer);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateCustomer(id: number, payload: any) {
    try {
      const foundCustomer = await executeFetchCommand({
        sql: 'SELECT * FROM Customers WHERE id = ?',
        args: [id],
        type: 'get',
      });

      if (!foundCustomer) throw new Error('Customer not found!');

      const { sql, args } = buildUpdate({ ...payload, id });
      if (!sql || !args) throw new Error('No fields to update');

      const result = await executeFetchCommand({ sql, args, type: 'run' });
      if (result?.changes) {
        const updated = await executeFetchCommand({
          sql: 'SELECT * FROM Customers WHERE id = ?',
          args: [id],
          type: 'get',
        });
        return mapCustomerRow(updated);
      }
      return result?.changes ?? 0;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getCustomers(filters: any) {
    try {
      const { pageSize, pageIndex, offset } =
        PaginationHelper.usePagination(filters);
      const { clause, args: searchArgs } = buildSearchClause(
        filters?.SearchKeyword,
      );

      const countRow = await executeFetchCommand({
        sql: `SELECT COUNT(*) AS count FROM Customers ${clause}`,
        args: searchArgs,
        type: 'get',
      });

      const rows = await executeFetchCommand({
        sql: `SELECT * FROM Customers ${clause} LIMIT ? OFFSET ?`,
        args: [...searchArgs, pageSize, offset],
        type: 'all',
      });

      const paginationInfo = PaginationHelper.calculatePagination(
        pageSize,
        Number(countRow?.count ?? 0),
        pageIndex,
      );

      return {
        status: true,
        message: 'Customers retrieved successfully',
        result: (rows ?? []).map(mapCustomerRow),
        pagination: paginationInfo,
      };
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async deleteCustomer(id: number) {
    try {
      const foundCustomer = await executeFetchCommand({
        sql: 'SELECT * FROM Customers WHERE id = ?',
        args: [id],
        type: 'get',
      });
      if (!foundCustomer) throw new Error('Customer not found!');

      const result = await executeFetchCommand({
        sql: 'DELETE FROM Customers WHERE id = ?',
        args: [id],
        type: 'run',
      });
      return result?.changes ?? 0;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async CustomerById(id: number) {
    try {
      const customer = await executeFetchCommand({
        sql: 'SELECT * FROM Customers WHERE id = ?',
        args: [id],
        type: 'get',
      });
      if (!customer) throw new Error(`No Customer record found!`);
      return mapCustomerRow(customer);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default CustomersService;
