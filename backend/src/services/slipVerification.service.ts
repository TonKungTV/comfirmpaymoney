import type { Worker } from 'tesseract.js';
import { config } from '../utils/env';

export interface SlipVerificationInput {
  buffer: Buffer;
  amountSatang: number;
  referenceCode: string;
  currency?: string;
}

export interface SlipVerificationResult {
  enabled: boolean;
  ocrText?: string;
  matchesAmount?: boolean;
  matchesReference?: boolean;
  score?: number;
  error?: string;
}

class SlipVerificationService {
  private workerPromise?: Promise<Worker>;

  private async getWorker() {
    if (!this.workerPromise) {
      this.workerPromise = (async () => {
        const { createWorker } = await import('tesseract.js');
        const worker = await createWorker();
        await worker.load();
        await worker.loadLanguage('tha+eng');
        await worker.initialize('tha+eng');
        return worker;
      })();
    }
    return this.workerPromise;
  }

  async verifySlip(input: SlipVerificationInput): Promise<SlipVerificationResult> {
    if (!config.enableSlipOcr) {
      return { enabled: false };
    }

    try {
      const worker = await this.getWorker();
      const { data } = await worker.recognize(input.buffer);
      const text = data.text ?? '';
      const normalized = text.replace(/\s+/g, '').toLowerCase();

      const decimalAmount = (input.amountSatang / 100).toFixed(2);
      const formattedWithComma = Number(decimalAmount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });

      const tokensToMatch = [
        decimalAmount,
        formattedWithComma,
        formattedWithComma.replace(/,/g, ''),
        decimalAmount.replace(/\.00$/, ''),
        `฿${decimalAmount}`,
        `฿${formattedWithComma}`
      ].map(token => token.replace(/[\s,]/g, '').toLowerCase());

      const matchesAmount = tokensToMatch.some(token => normalized.includes(token));
      const normalizedReference = input.referenceCode.replace(/\s+/g, '').toLowerCase();
      const matchesReference = normalized.includes(normalizedReference);

      const score = (matchesAmount ? 0.6 : 0) + (matchesReference ? 0.4 : 0);

      return {
        enabled: true,
        ocrText: text.trim(),
        matchesAmount,
        matchesReference,
        score
      };
    } catch (error) {
      return {
        enabled: true,
        error: error instanceof Error ? error.message : 'Unknown OCR error'
      };
    }
  }
}

export const slipVerificationService = new SlipVerificationService();
