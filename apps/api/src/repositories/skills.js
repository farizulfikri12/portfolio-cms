const { query } = require('../db');
module.exports = {
  async list(){ const { rows } = await query('SELECT * FROM skills ORDER BY sort_order ASC, name ASC'); return rows; },
  async create(d){ const { rows } = await query('INSERT INTO skills(name,category,level,sort_order) VALUES ($1,$2,$3,$4) RETURNING *',[d.name,d.category,d.level,d.sort_order||0]); return rows[0]; },
  async update(id,d){ const { rows } = await query('UPDATE skills SET name=$1,category=$2,level=$3,sort_order=$4 WHERE id=$5 RETURNING *',[d.name,d.category,d.level,d.sort_order,id]); return rows[0]||null; },
  async remove(id){ const { rowCount } = await query('DELETE FROM skills WHERE id=$1',[id]); return rowCount>0; },
};
