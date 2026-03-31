import Database from 'better-sqlite3';
import path from 'path';

// Assuming running in the root of the next.js app, shop.db is one level up
const dbPath = path.resolve(process.cwd(), '../shop.db');

export function getDb() {
  const db = new Database(dbPath, { fileMustExist: true });
  db.pragma('journal_mode = WAL');
  return db;
}
