const { query } = require('../db');
module.exports = {
  async create(d){ const { rows } = await query('INSERT INTO contact_messages(name,email,subject,message) VALUES ($1,$2,$3,$4) RETURNING *',[d.name,d.email,d.subject||null,d.message]); return rows[0]; },
  async list({unreadOnly=false,limit=50,offset=0}={}){ const params=[]; let where=''; if(unreadOnly){ where='WHERE is_read=false'; } params.push(limit,offset); const { rows } = await query(`SELECT * FROM contact_messages ${where} ORDER BY created_at DESC LIMIT $1 OFFSET $2`, params); return rows; },
  async count(){ const { rows } = await query('SELECT COUNT(*)::int AS c FROM contact_messages'); return rows[0].c; },
  async update(id, d){
    const { rows } = await query(
      'UPDATE contact_messages SET name=$1, email=$2, subject=$3, message=$4, is_read=$5 WHERE id=$6 RETURNING *',
      [d.name, d.email, d.subject || null, d.message, !!d.is_read, id]
    );
    return rows[0] || null;
  },
  async markRead(id){ const { rows } = await query('UPDATE contact_messages SET is_read=true WHERE id=$1 RETURNING *',[id]); return rows[0]||null; },
  async remove(id){ const { rowCount } = await query('DELETE FROM contact_messages WHERE id=$1',[id]); return rowCount>0; },
};
