const { query } = require('../db');
module.exports = {
  async list({status,limit=50,offset=0}={}) {
    const params=[]; let where='';
    if (status){ params.push(status); where='WHERE status=$1'; }
    params.push(limit,offset);
    const { rows } = await query(`SELECT * FROM projects ${where} ORDER BY sort_order ASC, created_at DESC LIMIT $${params.length-1} OFFSET $${params.length}`, params);
    return rows;
  },
  async getBySlug(slug){ const { rows } = await query('SELECT * FROM projects WHERE slug=$1',[slug]); return rows[0]||null; },
  async getById(id){ const { rows } = await query('SELECT * FROM projects WHERE id=$1',[id]); return rows[0]||null; },
  async create(d){ const { rows } = await query('INSERT INTO projects(title,slug,summary,description,tech_stack,image_url,demo_url,repo_url,status,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',[d.title,d.slug,d.summary,d.description,d.tech_stack,d.image_url||null,d.demo_url||null,d.repo_url||null,d.status||'draft',d.sort_order||0]); return rows[0]; },
  async update(id,d){ const { rows } = await query('UPDATE projects SET title=$1,slug=$2,summary=$3,description=$4,tech_stack=$5,image_url=$6,demo_url=$7,repo_url=$8,status=$9,sort_order=$10,updated_at=now() WHERE id=$11 RETURNING *',[d.title,d.slug,d.summary,d.description,d.tech_stack,d.image_url||null,d.demo_url||null,d.repo_url||null,d.status,d.sort_order,id]); return rows[0]||null; },
  async remove(id){ const { rowCount } = await query('DELETE FROM projects WHERE id=$1',[id]); return rowCount>0; },
};
