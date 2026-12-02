const bcrypt = require('bcrypt');
const { pool } = require('../src/db');

async function main() {
  const email = String(process.env.ADMIN_EMAIL || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  if (!email || password.length < 8) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) are required');
    process.exit(1);
  }
  const existing = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
  if (existing.rows[0]) {
    console.log('Admin already exists');
    await pool.end();
    return;
  }
  const hash = await bcrypt.hash(password, 10);
  await pool.query('INSERT INTO users(email, password_hash) VALUES ($1,$2)', [email, hash]);
  console.log('Admin created');
  await pool.end();
}

main().catch(async (error) => {
  console.error(error.message);
  try { await pool.end(); } catch { /* pool may already be closed */ }
  process.exit(1);
});
