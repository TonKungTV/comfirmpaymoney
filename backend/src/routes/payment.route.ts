import { Router } from 'express';
import { paymentController } from '../controllers/payment.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { upload } from '../middleware/upload';

export const paymentRouter = Router();

paymentRouter.get('/', asyncHandler((req, res) => paymentController.list(req, res)));
paymentRouter.get('/:id', asyncHandler((req, res) => paymentController.getById(req, res)));
paymentRouter.get('/:id/slip', asyncHandler((req, res) => paymentController.getSlip(req, res)));
paymentRouter.post('/', upload.single('slip'), asyncHandler((req, res) => paymentController.create(req, res)));
paymentRouter.post('/:id/confirm', asyncHandler((req, res) => paymentController.confirm(req, res)));
paymentRouter.post('/:id/reject', asyncHandler((req, res) => paymentController.reject(req, res)));
