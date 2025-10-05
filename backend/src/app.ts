import express from 'express';
import cors from 'cors';
import type { Request, Response } from 'express';
import { paymentRouter } from './routes/payment.route';
import { accountRouter } from './routes/account.route';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/accounts', accountRouter);
app.use('/api/payments', paymentRouter);

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

export default app;
