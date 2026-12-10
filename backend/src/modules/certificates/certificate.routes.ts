import { Router } from 'express';
import { certificateController } from './certificate.controller.js';
import { validate } from '../../middleware/validate.js';
import { listCertificatesQuerySchema } from './certificate.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

// ---------- Public ----------
router.get('/certificates/verify/:number', certificateController.verify);

// ---------- Owner / Admin ----------
router.get(
  '/certificates',
  requireAuth,
  requireRole('STUDENT'),
  certificateController.listMine,
);

router.get(
  '/certificates/:id',
  requireAuth,
  certificateController.getById,
);

// ---------- Admin ----------
router.get(
  '/admin/certificates',
  requireAuth,
  requireRole('ADMIN'),
  validate(listCertificatesQuerySchema, 'query'),
  certificateController.adminList,
);

router.post(
  '/admin/certificates/:id/revoke',
  requireAuth,
  requireRole('ADMIN'),
  certificateController.adminRevoke,
);

export { router as certificateRouter };