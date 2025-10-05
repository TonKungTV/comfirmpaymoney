import { Router } from 'express';
import { accountController } from '../controllers/account.controller';
import { asyncHandler } from '../utils/asyncHandler';

export const accountRouter = Router();

accountRouter.get('/', asyncHandler((req, res) => accountController.list(req, res)));
accountRouter.post('/', asyncHandler((req, res) => accountController.create(req, res)));
