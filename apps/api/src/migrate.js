const fs = require('fs');
const path = require('path');
const { pool } = require('./db');
(async () => {
  const dir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort();
  for (const f of files) {
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    await pool.query(sql);
    console.log('Migration applied:', f);
  }
  await pool.end();
})();
