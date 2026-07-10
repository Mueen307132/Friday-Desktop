import { SQLiteDatabase } from '../types';

const CreationQueryExec = (dB: SQLiteDatabase, query: string): void => {
  dB.run(query);
};

export default CreationQueryExec;
