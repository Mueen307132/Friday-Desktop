import sqlite from 'sqlite3';
import { Database } from 'sqlite';
import { sqLiteClient } from '../../Database';
export type SQLiteDatabase = Database<sqlite.Database, sqlite.Statement>;

interface ExecuteCommandOptions {
  sql: string;
  args?: any[];
  type?: 'get' | 'all' | 'run';
}

const executeFetchCommand = async ({
  sql,
  args = [],
  type = 'all',
}: ExecuteCommandOptions): Promise<any> => {
  try {
    const db = sqLiteClient.dB as SQLiteDatabase;
    if (type === 'run') {
      return await db.run(sql, args);
    }
    if (type === 'all') {
      return await db.all(sql, args);
    }
    return await db.get(sql, args);
  } catch (error) {
    console.error('Database query error:', error);
    throw new Error('Failed to execute database command.');
  }
};

export default executeFetchCommand;
