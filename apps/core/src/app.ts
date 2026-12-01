#!/usr/bin/env tsx
// @nx-target-name: serve
import bodyParser from 'body-parser';
import compression from 'compression';
import timeout from 'connect-timeout';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, {
  type Application,
  type Request,
  type Response,
} from 'express';
import { globalErrorHandler, notFoundHandler } from 'express-global-guard';
import rateLimit from 'express-rate-limit';
import * as useragent from 'express-useragent';
import helmet from 'helmet';
import createError from 'http-errors';
import { StatusCodes } from 'http-status-codes';
import morgan from 'morgan';
import responseTime from 'response-time';
import { env } from './configs/env';

import authRouter from './routes/identity/auth.routes';

const app: Application = express();

// 0. Proxy
app.set('trust proxy', 1);

// 1. Query parser: use the extended parser so nested objects and arrays work in query strings
app.set('query parser', 'extended');

// 2. Security headers
app.use(helmet());

// 3. CORS: allow cross-origin requests only from the web and admin clients, with credentials
app.use(
  cors({
    origin: [env.ADMIN_CLIENT_URL],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'HEAD', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-timezone',
      'x-device-id',
    ],
    credentials: true,
  }),
);

// 4. Logging & timing
app.use(morgan(env.ISPRODUCTION ? 'combined' : 'dev'));
app.use(timeout('30s'));
app.use(responseTime());

// 5. Rate limiting: 10,000 requests per IP per 5 minutes, forwarded to the error handler on breach
app.use(
  rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 10000,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ipv6Subnet: 56,
    handler: (_req, _res, next) => {
      return next(
        createError(
          StatusCodes.TOO_MANY_REQUESTS,
          'Too many requests, please try again later.',
        ),
      );
    },
  }),
);

// 6. Response optimization
app.use(compression());

// 7. Request parsing
app.use(cookieParser(env.CRYPTO_SECRET));
app.use(bodyParser.json({ limit: '1mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '1mb' }));

// 8. User-Agent parsing: populates req.useragent (browser, OS, device)
app.use(useragent.express());

// 9. Routes
app.get('/ping', async (req: Request, res: Response) => {
  res.send('Pong');
});

app.use('/api/v1/identity/auth', authRouter);

// 10. Error handling
app.all(/(.*)/, notFoundHandler);
app.use(globalErrorHandler);

export default app;
