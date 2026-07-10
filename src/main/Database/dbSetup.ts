import { sqLiteClient } from '.';

const setupDb = async (DB_FILE_PATH: string) => {
  try {
    await sqLiteClient.connect(DB_FILE_PATH);
  } catch (err) {
    throw new Error(`SQLiteClient: ${err}`);
  }
};

export type SetupType = typeof setupDb;
export default setupDb;
