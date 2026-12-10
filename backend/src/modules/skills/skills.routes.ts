import { Router } from 'express';
import { prisma } from '../../config/database.js';

const router = Router();

// Public — for skill pickers on student profiles
router.get('/', async (_req, res) => {
  const skills = await prisma.skill.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true },
  });
  res.json({ success: true, data: skills });
});

export { router as skillsRouter };