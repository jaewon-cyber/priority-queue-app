import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

let db = null;

export function getDb() {
  if (db) return db;
  
  // Use /tmp on Vercel for write access if needed, or local shop.db
  let dbPath = path.resolve(process.cwd(), 'shop.db');
  
  if (process.env.VERCEL) {
    const tmpPath = '/tmp/shop.db';
    if (!fs.existsSync(tmpPath) && fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, tmpPath);
    }
    dbPath = tmpPath;
  }
  
  db = new Database(dbPath, { fileMustExist: true });
  db.pragma('journal_mode = WAL');
  return db;
}
