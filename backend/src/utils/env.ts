import dotenv from 'dotenv';
import path from 'path';

const envPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath });

export const config = {
  port: parseInt(process.env.PORT ?? '4000', 10),
  websocketPort: parseInt(process.env.WEBSOCKET_PORT ?? '4001', 10),
  uploadDir: process.env.UPLOAD_DIR ?? path.resolve(process.cwd(), 'uploads'),
  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
  enableSlipOcr: /^true$/i.test(process.env.ENABLE_SLIP_OCR ?? 'false')
};
