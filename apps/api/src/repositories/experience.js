const { query } = require('../db');
module.exports = {
  async list(){ const { rows } = await query('SELECT * FROM experience ORDER BY sort_order ASC, start_date DESC'); return rows; },
  async create(d){ const { rows } = await query('INSERT INTO experience(company,role,start_date,end_date,description,sort_order) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',[d.company,d.role,d.start_date,d.end_date||null,d.description||null,d.sort_order||0]); return rows[0]; },
  async update(id,d){ const { rows } = await query('UPDATE experience SET company=$1,role=$2,start_date=$3,end_date=$4,description=$5,sort_order=$6 WHERE id=$7 RETURNING *',[d.company,d.role,d.start_date,d.end_date||null,d.description||null,d.sort_order,id]); return rows[0]||null; },
  async remove(id){ const { rowCount } = await query('DELETE FROM experience WHERE id=$1',[id]); return rowCount>0; },
};
