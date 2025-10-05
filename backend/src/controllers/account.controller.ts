import { Request, Response } from 'express';
import { z } from 'zod';
import { accountService } from '../services/account.service';

const accountSchema = z.object({
  bankName: z.string().min(1),
  accountName: z.string().min(1),
  accountNo: z.string().min(4)
});

export class AccountController {
  async create(req: Request, res: Response) {
    const parsed = accountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.flatten() });
    }

    const account = await accountService.createAccount(parsed.data);
    return res.status(201).json(account);
  }

  async list(_req: Request, res: Response) {
    const accounts = await accountService.listAccounts();
    return res.json(accounts);
  }
}

export const accountController = new AccountController();
