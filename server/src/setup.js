import fs from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool, query } from './db.js';

await query(await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  await query(
    `INSERT INTO users (name,email,password_hash,role) VALUES ('Admin',$1,$2,'admin')
     ON CONFLICT (email) DO NOTHING`,
    [ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 10)]);
}
await pool.end();
console.log('Database ready');
