import { prisma } from '../utils/prisma';
import { Account } from '@prisma/client';

export type AccountInput = Omit<Account, 'id' | 'createdAt' | 'updatedAt' | 'payments'>;

export class AccountService {
  async createAccount(data: AccountInput) {
    return prisma.account.create({ data });
  }

  async listAccounts() {
    return prisma.account.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }
}

export const accountService = new AccountService();
