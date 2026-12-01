import { IPinfoWrapper, LruCache } from 'node-ipinfo';
import { env } from './env';

const cacheOptions = {
  max: 5000,
  ttl: 24 * 1000 * 60 * 60,
};

const cache = new LruCache(cacheOptions);

export const ipinfo = new IPinfoWrapper(env.IPINFO_KEY, cache);
