import sqlite from 'sqlite3';
import { open, Database } from 'sqlite';
import { SQLiteDatabase } from './types';

type Migration = (db: SQLiteDatabase) => void;

/** Interface to SQLiteClient client. */
export default class SQLiteClient {
  private privateConnected = false;

  private migrations: Migration[];

  private privateDb: Database<sqlite.Database, sqlite.Statement> | null = null;

  constructor(migrations: Migration[]) {
    this.migrations = migrations;
  }

  public get connected(): boolean {
    return this.privateConnected;
  }

  public get dB(): SQLiteDatabase | null {
    return this.privateDb;
  }

  public async connect(DB_FILE_PATH: string): Promise<void> {
    if (this.privateConnected) {
      return;
    }
    try {
      this.privateDb = await open({
        filename: DB_FILE_PATH,
        driver: sqlite.Database,
      });

      await this.privateDb.run('PRAGMA journal_mode = WAL;');
      await this.privateDb.run('PRAGMA busy_timeout = 5000;');

      const row = await this.privateDb.get('PRAGMA user_version');
      const version: number = row?.user_version;
      const nextVersion = this.migrations.length;
      await this.privateDb.run('PRAGMA foreign_keys = ON;');

      if (version > nextVersion) {
        throw new Error(`SQLiteClient: failed to update migration`);
      }
      for (let i = version; i < nextVersion; i += 1) {
        const migration = this.migrations[i];
        migration(this.privateDb as SQLiteDatabase);
      }

      if (version !== nextVersion && this.privateDb !== null) {
        this.privateDb.run(`PRAGMA user_version = ${nextVersion}`);
        console.log('Foreign keys turned on');
      }

      this.privateConnected = true;
    } catch (err) {
      throw new Error(
        `SQLiteClient: failed to connect to database: ${DB_FILE_PATH}`,
      );
    }
  }
}
