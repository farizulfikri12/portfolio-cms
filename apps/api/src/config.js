require('dotenv').config();

function r2FromEnv(env) {
  const accountId = String(env.R2_ACCOUNT_ID || '').trim();
  const bucket = String(env.R2_BUCKET || '').trim();
  const accessKeyId = String(env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = String(env.R2_SECRET_ACCESS_KEY || '').trim();
  const filled = [accountId, bucket, accessKeyId, secretAccessKey].filter(Boolean).length;
  if (filled === 0) return null;
  if (filled !== 4) {
    throw new Error('R2 storage needs R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY together');
  }
  if (!/^[a-f0-9]{32}$/.test(accountId)) {
    throw new Error('R2_ACCOUNT_ID must be the 32-character Cloudflare account id');
  }
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(bucket)) {
    throw new Error('R2_BUCKET must be a lowercase bucket name');
  }
  return { accountId, bucket, accessKeyId, secretAccessKey };
}

module.exports = {
  port: process.env.PORT || 4000,
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/portfolio',
  jwtSecret: process.env.JWT_SECRET || '',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  nodeEnv: process.env.NODE_ENV || 'development',
  r2: r2FromEnv(process.env),
};
