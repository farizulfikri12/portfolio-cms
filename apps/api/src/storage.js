const fs = require('fs');
const path = require('path');

const KEY = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

function safeKey(key) {
  return typeof key === 'string' && KEY.test(key) && !key.includes('..');
}

function keyFromUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return null;
  const key = url.slice('/uploads/'.length);
  return safeKey(key) ? key : null;
}

function createStorage(config) {
  const r2 = config.r2;
  if (!r2) {
    return {
      enabled: false,
      label: 'local disk',
      async putFile(filename) {
        if (!safeKey(filename)) throw new Error('Invalid object key');
        return `/uploads/${filename}`;
      },
      async open() {
        return null;
      },
      async removeUrl(url) {
        const key = keyFromUrl(url);
        if (!key) return;
        await fs.promises.unlink(path.join(path.resolve(config.uploadDir), key)).catch(() => {});
      },
    };
  }

  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${r2.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: r2.accessKeyId,
      secretAccessKey: r2.secretAccessKey,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });

  return {
    enabled: true,
    label: `R2 ${r2.bucket}`,
    async putFile(filename, filePath, contentType) {
      if (!safeKey(filename)) throw new Error('Invalid object key');
      const body = await fs.promises.readFile(filePath);
      await client.send(new PutObjectCommand({
        Bucket: r2.bucket,
        Key: filename,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=86400',
      }));
      await fs.promises.unlink(filePath).catch(() => {});
      return `/uploads/${filename}`;
    },
    async open(filename) {
      if (!safeKey(filename)) return null;
      try {
        const out = await client.send(new GetObjectCommand({ Bucket: r2.bucket, Key: filename }));
        return {
          stream: out.Body,
          contentType: out.ContentType || 'application/octet-stream',
        };
      } catch (error) {
        const status = error && error.$metadata && error.$metadata.httpStatusCode;
        if (error && (error.name === 'NoSuchKey' || status === 404)) return null;
        throw error;
      }
    },
    async removeUrl(url) {
      const key = keyFromUrl(url);
      if (!key) return;
      await client.send(new DeleteObjectCommand({ Bucket: r2.bucket, Key: key })).catch((error) => {
        console.error('R2 delete failed', error && error.name);
      });
      await fs.promises.unlink(path.join(path.resolve(config.uploadDir), key)).catch(() => {});
    },
  };
}

module.exports = { createStorage, safeKey };
