import { InsertQueryCreatorWithParams } from '../server.helper';
import { SQLiteDatabase } from '../types';

async function InsertInTransaction<T>(
  dB: SQLiteDatabase,
  values: T,
  tableName: string,
) {
  const query = InsertQueryCreatorWithParams(tableName, values);

  const result = await dB.run(query, Object.values(values as object));
  return result;
}

export default InsertInTransaction;
