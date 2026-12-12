const hits = new Map();
const WINDOW = 15 * 60 * 1000;
const MAX = Number(process.env.AUTH_RATE_LIMIT) || 30;

export default function rateLimitLogin(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  const entry = hits.get(key) && hits.get(key).reset > now ? hits.get(key) : { count: 0, reset: now + WINDOW };
  entry.count += 1;
  hits.set(key, entry);
  if (entry.count > MAX) return res.status(429).json({ success: false, message: 'Too many attempts. Please try again later.' });
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  next();
}
