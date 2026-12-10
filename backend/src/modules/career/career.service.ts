import { AppError } from '../../utils/AppError.js';
import { writeAudit } from '../../utils/audit.js';
import { careerRepository } from './career.repository.js';
import { createNotification } from '../notifications/notifications.service.js';
import type {
  CompanyProfileInput,
  CreateJobInput,
  UpdateJobInput,
  ListJobsQuery,
  ApplyInput,
  UpdateApplicationStatusInput,
} from './career.schemas.js';
import { prisma } from '../../config/database.js';

export const careerService = {
  // ---------- Company (owner side) ----------
  async getMyCompany(userId: string) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) return null;
    return company;
  },

  async createOrUpdateMyCompany(userId: string, input: CompanyProfileInput) {
    const existing = await careerRepository.findCompanyByUserId(userId);

    if (!existing) {
      const company = await careerRepository.createCompany({
        userId,
        name: input.name,
        description: input.description,
        logoUrl: input.logoUrl || undefined,
        website: input.website || undefined,
        industry: input.industry,
        size: input.size,
        location: input.location,
      });
      return company;
    }

    const updated = await careerRepository.updateCompany(existing.id, {
      name: input.name,
      description: input.description,
      logoUrl: input.logoUrl || null,
      website: input.website || null,
      industry: input.industry,
      size: input.size,
      location: input.location,
    });
    return updated;
  },

  // ---------- Public jobs ----------
  async listPublicJobs(query: ListJobsQuery) {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await careerRepository.listJobs({
      q: query.q,
      type: query.type,
      level: query.level,
      remote: query.remote === 'true' ? true : query.remote === 'false' ? false : undefined,
      companySlug: query.company,
      status: 'PUBLISHED',
      skip,
      take: query.limit,
    });

    return {
      items: items.map((j) => ({
        id: j.id,
        title: j.title,
        type: j.type,
        level: j.level,
        location: j.location,
        isRemote: j.isRemote,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        currency: j.currency,
        deadline: j.deadline,
        publishedAt: j.publishedAt,
        company: j.company,
        applicationCount: j._count.applications,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async getPublicJob(id: string) {
    const job = await careerRepository.findJobById(id);
    if (!job || job.status !== 'PUBLISHED') {
      throw new AppError(404, 'JOB_NOT_FOUND', 'Job not found');
    }
    return {
      id: job.id,
      title: job.title,
      description: job.description,
      requirements: job.requirements,
      type: job.type,
      level: job.level,
      location: job.location,
      isRemote: job.isRemote,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      currency: job.currency,
      deadline: job.deadline,
      status: job.status,
      publishedAt: job.publishedAt,
      company: job.company,
      applicationCount: job._count.applications,
    };
  },

  // ---------- Company jobs (owner) ----------
  async listMyJobs(userId: string) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) return [];

    const jobs = await careerRepository.listCompanyJobs(company.id);
    return jobs.map((j) => ({
      id: j.id,
      title: j.title,
      type: j.type,
      level: j.level,
      status: j.status,
      location: j.location,
      isRemote: j.isRemote,
      publishedAt: j.publishedAt,
      updatedAt: j.updatedAt,
      applicationCount: j._count.applications,
    }));
  },

  async createJob(userId: string, input: CreateJobInput) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) {
      throw new AppError(403, 'NO_COMPANY', 'Create your company profile first');
    }
    if (!company.verifiedAt) {
      throw new AppError(
        403,
        'COMPANY_NOT_VERIFIED',
        'Your company must be verified before posting jobs',
      );
    }

    if (
      input.salaryMin !== undefined &&
      input.salaryMax !== undefined &&
      input.salaryMin > input.salaryMax
    ) {
      throw new AppError(400, 'INVALID_SALARY', 'salaryMin cannot be greater than salaryMax');
    }

    return careerRepository.createJob({
      companyId: company.id,
      title: input.title,
      description: input.description,
      requirements: input.requirements,
      type: input.type,
      level: input.level,
      location: input.location,
      isRemote: input.isRemote,
      salaryMin: input.salaryMin,
      salaryMax: input.salaryMax,
      currency: input.currency,
      deadline: input.deadline,
      status: 'PUBLISHED',
      publishedAt: new Date(),
    });
  },

  async updateJob(userId: string, jobId: string, input: UpdateJobInput) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) throw new AppError(403, 'NO_COMPANY', 'Company profile required');

    const job = await careerRepository.findCompanyJob(jobId, company.id);
    if (!job) throw new AppError(404, 'JOB_NOT_FOUND', 'Job not found');

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.requirements !== undefined) data.requirements = input.requirements;
    if (input.type !== undefined) data.type = input.type;
    if (input.level !== undefined) data.level = input.level;
    if (input.location !== undefined) data.location = input.location;
    if (input.isRemote !== undefined) data.isRemote = input.isRemote;
    if (input.salaryMin !== undefined) data.salaryMin = input.salaryMin;
    if (input.salaryMax !== undefined) data.salaryMax = input.salaryMax;
    if (input.currency !== undefined) data.currency = input.currency;
    if (input.deadline !== undefined) data.deadline = input.deadline;

    return careerRepository.updateJob(jobId, data);
  },

  async closeJob(userId: string, jobId: string) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) throw new AppError(403, 'NO_COMPANY', 'Company profile required');
    const job = await careerRepository.findCompanyJob(jobId, company.id);
    if (!job) throw new AppError(404, 'JOB_NOT_FOUND', 'Job not found');
    return careerRepository.updateJob(jobId, { status: 'CLOSED' });
  },

  async deleteJob(userId: string, jobId: string) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) throw new AppError(403, 'NO_COMPANY', 'Company profile required');
    const job = await careerRepository.findCompanyJob(jobId, company.id);
    if (!job) throw new AppError(404, 'JOB_NOT_FOUND', 'Job not found');
    if (job.status !== 'DRAFT' && job.status !== 'CLOSED') {
      throw new AppError(400, 'JOB_NOT_DELETABLE', 'Close the job first, then delete');
    }
    await careerRepository.deleteJob(jobId);
    return { deleted: true };
  },

  async listJobApplications(userId: string, jobId: string) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) throw new AppError(403, 'NO_COMPANY', 'Company profile required');
    const job = await careerRepository.findCompanyJob(jobId, company.id);
    if (!job) throw new AppError(404, 'JOB_NOT_FOUND', 'Job not found');

    const applications = await careerRepository.listJobApplications(jobId);
    return applications.map((a) => ({
      id: a.id,
      status: a.status,
      appliedAt: a.appliedAt,
      coverLetter: a.coverLetter,
      cvUrl: a.cvUrl,
      companyNote: a.companyNote,
      candidate: {
        id: a.user.id,
        fullName: a.user.fullName,
        email: a.user.email,
        avatarUrl: a.user.avatarUrl,
        skills: a.user.studentSkills.map((s) => s.skill),
        certificates: a.user.certificates.map((c) => ({
          id: c.id,
          number: c.number,
          courseTitle: c.course.title,
        })),
      },
    }));
  },

  async updateApplicationStatus(
    userId: string,
    applicationId: string,
    input: UpdateApplicationStatusInput,
  ) {
    const company = await careerRepository.findCompanyByUserId(userId);
    if (!company) throw new AppError(403, 'NO_COMPANY', 'Company profile required');

    const application = await careerRepository.findApplicationById(applicationId);
    if (!application) {
      throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found');
    }
    if (application.job.company.id !== company.id) {
      throw new AppError(403, 'AUTH_FORBIDDEN', 'You cannot manage this application');
    }

    const updated = await careerRepository.updateApplication(applicationId, {
      status: input.status,
      companyNote: input.companyNote,
    });

    // Notify the student about their new application status
    const statusLabel = input.status.charAt(0) + input.status.slice(1).toLowerCase();
    createNotification({
      userId: application.user.id,
      type: 'APPLICATION_STATUS_CHANGED',
      title: `Application ${statusLabel}`,
      message: `Your application for "${application.job.title}" is now ${statusLabel}.`,
      url: '/applications',
      data: {
        applicationId,
        jobId: application.job.id,
        jobTitle: application.job.title,
        status: input.status,
      },
    });

    return updated;
  },

  // ---------- Student applications ----------
  async applyToJob(userId: string, jobId: string, input: ApplyInput) {
    const job = await careerRepository.findJobById(jobId);
    if (!job || job.status !== 'PUBLISHED') {
      throw new AppError(404, 'JOB_NOT_FOUND', 'Job not found');
    }

    if (job.deadline && job.deadline < new Date()) {
      throw new AppError(400, 'JOB_EXPIRED', 'The application deadline has passed');
    }

    const existing = await careerRepository.findApplication(jobId, userId);
    if (existing) {
      throw new AppError(409, 'ALREADY_APPLIED', 'You have already applied to this job');
    }

    const created = await careerRepository.createApplication({
      jobId,
      userId,
      coverLetter: input.coverLetter,
      cvUrl: input.cvUrl || undefined,
    });

    // Notify the company that a new application was received
    const jobWithCompany = await prisma.job.findUnique({
      where: { id: jobId },
      include: { company: { select: { userId: true } } },
    });
    if (jobWithCompany) {
      const student = await prisma.user.findUnique({
        where: { id: userId },
        select: { fullName: true },
      });
      createNotification({
        userId: jobWithCompany.company.userId,
        type: 'APPLICATION_RECEIVED',
        title: 'New application',
        message: `${student?.fullName ?? 'A student'} applied for "${jobWithCompany.title}".`,
        url: `/company/jobs/${jobId}`,
        data: { jobId, applicationId: created.id },
      });
    }

    return created;
  },

  async listMyApplications(userId: string) {
    const applications = await careerRepository.listStudentApplications(userId);
    return applications.map((a) => ({
      id: a.id,
      status: a.status,
      appliedAt: a.appliedAt,
      job: {
        id: a.job.id,
        title: a.job.title,
        type: a.job.type,
        level: a.job.level,
        status: a.job.status,
        location: a.job.location,
        isRemote: a.job.isRemote,
        company: a.job.company,
      },
    }));
  },

  async withdrawApplication(userId: string, applicationId: string) {
    const application = await careerRepository.findApplicationById(applicationId);
    if (!application || application.user.id !== userId) {
      throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found');
    }
    if (['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(application.status)) {
      throw new AppError(400, 'CANNOT_WITHDRAW', 'This application cannot be withdrawn');
    }
    await careerRepository.updateApplication(applicationId, { status: 'WITHDRAWN' });
    return { withdrawn: true };
  },

  // ---------- Skills ----------
  async listMySkills(userId: string) {
    const skills = await careerRepository.listStudentSkills(userId);
    return skills.map((s) => ({
      id: s.id,
      source: s.source,
      addedAt: s.createdAt,
      skill: s.skill,
      course: s.course,
    }));
  },

  async addSkill(userId: string, skillId: string) {
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) throw new AppError(404, 'SKILL_NOT_FOUND', 'Skill not found');
    await careerRepository.addStudentSkill(userId, skillId);
    return { added: true };
  },

  async removeSkill(userId: string, skillId: string) {
    await careerRepository.removeStudentSkill(userId, skillId);
    return { removed: true };
  },

  // ---------- Admin: companies ----------
  async adminListCompanies(opts: { verified?: boolean; page: number; limit: number }) {
    const skip = (opts.page - 1) * opts.limit;
    const { items, total } = await careerRepository.listCompanies({
      verified: opts.verified,
      skip,
      take: opts.limit,
    });

    return {
      items: items.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        logoUrl: c.logoUrl,
        website: c.website,
        industry: c.industry,
        location: c.location,
        verifiedAt: c.verifiedAt,
        rejectionReason: c.rejectionReason,
        createdAt: c.createdAt,
        jobCount: c._count.jobs,
        owner: c.user,
      })),
      meta: {
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.ceil(total / opts.limit),
      },
    };
  },

  async adminVerifyCompany(adminId: string, companyId: string) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) throw new AppError(404, 'COMPANY_NOT_FOUND', 'Company not found');
    if (company.verifiedAt) {
      return company;
    }
    const updated = await careerRepository.verifyCompany(companyId);
    await writeAudit({
      actorId: adminId,
      action: 'COMPANY_VERIFIED',
      targetType: 'COMPANY',
      targetId: companyId,
      metadata: { name: company.name },
    });

    // Notify the company user
    createNotification({
      userId: company.userId,
      type: 'COMPANY_VERIFIED',
      title: 'Company verified',
      message: `Your company "${company.name}" has been verified. You can now post jobs.`,
      url: '/company',
      data: { companyId },
    });

    return updated;
  },

  async adminRejectCompany(adminId: string, companyId: string, reason: string) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) throw new AppError(404, 'COMPANY_NOT_FOUND', 'Company not found');

    const updated = await careerRepository.rejectCompany(companyId, reason);
    await writeAudit({
      actorId: adminId,
      action: 'COMPANY_REJECTED',
      targetType: 'COMPANY',
      targetId: companyId,
      metadata: { name: company.name, reason },
    });

    // Notify the company user
    createNotification({
      userId: company.userId,
      type: 'COMPANY_REJECTED',
      title: 'Company verification needs revision',
      message: `Your company "${company.name}" was not verified. Reason: ${reason}`,
      url: '/company/profile',
      data: { companyId, reason },
    });

    return updated;
  },
};