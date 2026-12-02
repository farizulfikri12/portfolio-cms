const { query, withTransaction } = require('../db');
const cols = 'id,full_name,title,bio,avatar_url,location,email,github_url,linkedin_url,website_url,updated_at';

function emptyToNull(value) {
  if (value === undefined || value === null || value === '') return null;
  return value;
}

module.exports = {
  async get() {
    const { rows } = await query(`SELECT ${cols} FROM profile ORDER BY updated_at DESC LIMIT 1`);
    return rows[0] || null;
  },
  async upsert(data) {
    const values = [
      data.full_name,
      data.title,
      data.bio,
      emptyToNull(data.avatar_url),
      emptyToNull(data.location),
      emptyToNull(data.email),
      emptyToNull(data.github_url),
      emptyToNull(data.linkedin_url),
      emptyToNull(data.website_url),
    ];
    return withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('portfolio_profile'))");
      const existing = await client.query('SELECT id FROM profile ORDER BY updated_at DESC LIMIT 1');
      if (existing.rows[0]) {
        const { rows } = await client.query(
          `UPDATE profile SET full_name=$1,title=$2,bio=$3,avatar_url=$4,location=$5,email=$6,github_url=$7,linkedin_url=$8,website_url=$9,updated_at=now() WHERE id=$10 RETURNING ${cols}`,
          [...values, existing.rows[0].id]
        );
        return rows[0];
      }
      const { rows } = await client.query(
        `INSERT INTO profile(full_name,title,bio,avatar_url,location,email,github_url,linkedin_url,website_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${cols}`,
        values
      );
      return rows[0];
    });
  },
};
