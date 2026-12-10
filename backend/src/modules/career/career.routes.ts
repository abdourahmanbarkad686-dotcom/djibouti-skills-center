import { Router } from 'express';
import { careerController } from './career.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  companyProfileSchema,
  createJobSchema,
  updateJobSchema,
  listJobsQuerySchema,
  applySchema,
  updateApplicationStatusSchema,
  addStudentSkillSchema,
  rejectCompanySchema,
  listAdminCompaniesQuerySchema,
} from './career.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

// ---------- Public ----------
router.get('/jobs', validate(listJobsQuerySchema, 'query'), careerController.listPublicJobs);
router.get('/jobs/:id', careerController.getPublicJob);

// ---------- Company (owner) ----------
router.get(
  '/company/me',
  requireAuth,
  requireRole('COMPANY'),
  careerController.getMyCompany,
);
router.put(
  '/company/profile',
  requireAuth,
  requireRole('COMPANY'),
  validate(companyProfileSchema),
  careerController.upsertMyCompany,
);
router.get(
  '/company/jobs',
  requireAuth,
  requireRole('COMPANY'),
  careerController.listMyJobs,
);
router.post(
  '/company/jobs',
  requireAuth,
  requireRole('COMPANY'),
  validate(createJobSchema),
  careerController.createJob,
);
router.patch(
  '/company/jobs/:id',
  requireAuth,
  requireRole('COMPANY'),
  validate(updateJobSchema),
  careerController.updateJob,
);
router.post(
  '/company/jobs/:id/close',
  requireAuth,
  requireRole('COMPANY'),
  careerController.closeJob,
);
router.delete(
  '/company/jobs/:id',
  requireAuth,
  requireRole('COMPANY'),
  careerController.deleteJob,
);
router.get(
  '/company/jobs/:id/applications',
  requireAuth,
  requireRole('COMPANY'),
  careerController.listJobApplications,
);
router.patch(
  '/company/applications/:id/status',
  requireAuth,
  requireRole('COMPANY'),
  validate(updateApplicationStatusSchema),
  careerController.updateApplicationStatus,
);

// ---------- Student ----------
router.post(
  '/jobs/:id/apply',
  requireAuth,
  requireRole('STUDENT'),
  validate(applySchema),
  careerController.applyToJob,
);
router.get(
  '/student/applications',
  requireAuth,
  requireRole('STUDENT'),
  careerController.listMyApplications,
);
router.delete(
  '/student/applications/:id',
  requireAuth,
  requireRole('STUDENT'),
  careerController.withdrawApplication,
);
router.get(
  '/student/skills',
  requireAuth,
  requireRole('STUDENT'),
  careerController.listMySkills,
);
router.post(
  '/student/skills',
  requireAuth,
  requireRole('STUDENT'),
  validate(addStudentSkillSchema),
  careerController.addSkill,
);
router.delete(
  '/student/skills/:id',
  requireAuth,
  requireRole('STUDENT'),
  careerController.removeSkill,
);

// ---------- Admin ----------
router.get(
  '/admin/companies',
  requireAuth,
  requireRole('ADMIN'),
  validate(listAdminCompaniesQuerySchema, 'query'),
  careerController.adminListCompanies,
);
router.post(
  '/admin/companies/:id/verify',
  requireAuth,
  requireRole('ADMIN'),
  careerController.adminVerifyCompany,
);
router.post(
  '/admin/companies/:id/reject',
  requireAuth,
  requireRole('ADMIN'),
  validate(rejectCompanySchema),
  careerController.adminRejectCompany,
);

export { router as careerRouter };