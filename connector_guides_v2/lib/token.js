import zlib from 'node:zlib';
// Generated guides are stateless: the guide lives in the share URL (deflated JSON, base64url).
export const encode = g => zlib.deflateSync(Buffer.from(JSON.stringify(g)), { level: 9 }).toString('base64url');
export function decode(t) {
  try { return JSON.parse(zlib.inflateSync(Buffer.from(t, 'base64url'), { maxOutputLength: 400_000 }).toString('utf8')); } catch { return null; }
}
