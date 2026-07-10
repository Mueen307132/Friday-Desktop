import { sqLiteClient } from '..';
import InsertInTransaction from '.';
import { SQLiteDatabase } from '../types';

export async function bulkInsert<T>(values: T[], tableName: string) {
  const db = sqLiteClient.dB as SQLiteDatabase;
  await db.run('BEGIN TRANSACTION');
  try {
    await Promise.all(values.map((value: T) => InsertInTransaction(db, value, tableName)));
    await db.run('COMMIT');
    console.log(`${values.length} rows insert in TABLE: ${tableName}`);
  } catch (ex) {
    await db.run('ROLLBACK');
    throw new Error(`SQLiteClient: ${ex}`);
  }
}

export async function truncateAndBulkInsert<T>(values: T[], tableName: string) {
  const db = sqLiteClient.dB as SQLiteDatabase;
  await db?.exec(`Delete from ${tableName}; VACUUM;`);
  if (values.length > 0) {
    await db.run('BEGIN TRANSACTION');
    try {
      await Promise.all(values.map((value: T) => InsertInTransaction(db, value, tableName)));
      await db.run('COMMIT');
      console.log(`${values.length} rows insert in TABLE: ${tableName}`);
    } catch (ex) {
      await db.run('ROLLBACK');
      throw new Error(`SQLiteClient: ${ex}`);
    }
  }
}

export async function truncateTables(tableName: string[]) {
  const db = sqLiteClient.dB as SQLiteDatabase;
  await db.run('BEGIN TRANSACTION');
  try {
    await Promise.all(tableName.map((t) => db?.exec(`Delete from ${t}; VACUUM;`)));
    await db.run('COMMIT');
  } catch (ex) {
    await db.run('ROLLBACK');
    throw new Error(`SQLiteClient: ${ex}`);
  }
}

const InsertQuery = (value: any, tableName: string) => {
  const columns = Object.keys(value).join(', ');
  const placeholders = Array(Object.keys(value).length).fill('?').join(', ');

  return `INSERT INTO ${tableName} (${columns}) VALUES (${placeholders})`;
};

export async function insertSingleRow(value: any, tableName: string) {
  try {
    const db = sqLiteClient.dB as SQLiteDatabase;
    const insertQuery = InsertQuery(value, tableName);

    // Begin the Transaction
    await db.run('BEGIN TRANSACTION');
    const result = await db.run(insertQuery, Object.values(value));

    // Commit Transaction
    await db.run('COMMIT');

    // eslint-disable-next-line no-console
    console.log(`Transaction completed successfully: ${result.changes}`);

    return result;
  } catch (ex) {
    const db = sqLiteClient.dB as SQLiteDatabase;

    // Rollback Transaction
    await db.run('ROLLBACK');
    throw new Error(`SQLiteClient: ${ex}`);
  }
}
