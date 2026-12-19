import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import pino from 'pino';

import { connectDB } from './config/db';
import { connectRabbitMQ } from './config/rabbitmq';
import { seedAdminUser } from './config/seedAdmin';
import { startOrderStatusSubscriber } from './infrastructure/messaging/consumers/orderStatus.consumer';
import { orderEventsService, userRepo, authService } from './container';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import productRoutes from './routes/product.routes';
import orderRoutes from './routes/order.routes';

const logger = pino({ name: 'api' });

// ── Validate required env vars at startup ─────────────────────────────────────
const REQUIRED_ENV = ['MONGO_URI', 'RABBITMQ_URL'];
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    logger.fatal({ key }, `Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const PORT = Number(process.env.PORT ?? 3000);

// ── Create Express app ────────────────────────────────────────────────────────
export const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(pinoHttp({ logger }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'api', timestamp: new Date().toISOString() });
});

app.use('/auth', authRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);

// ── Global error handler (must be last middleware) ────────────────────────────
app.use(errorHandler);

// ── Bootstrap ─────────────────────────────────────────────────────────────────
async function bootstrap(): Promise<void> {
  await connectDB();
  await seedAdminUser(userRepo, authService);
  const channel = await connectRabbitMQ();
  await startOrderStatusSubscriber(channel, orderEventsService);

  app.listen(PORT, () => {
    logger.info({ port: PORT }, 'API service started');
  });
}

// Only boot when this file is the entrypoint (not when imported in tests)
if (require.main === module) {
  bootstrap().catch((err) => {
    logger.fatal({ err }, 'Failed to start API service');
    process.exit(1);
  });
}
