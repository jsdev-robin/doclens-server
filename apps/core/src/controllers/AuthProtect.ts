import { Protect } from '@server/protect';
import { RedisClient } from '../configs/redis';

export const AuthProtect = new Protect({
  redis: RedisClient,
});
