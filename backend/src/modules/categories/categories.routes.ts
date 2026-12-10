import { Router } from 'express';
import { prisma } from '../../config/database.js';

const router = Router();

// Public — anyone can fetch the categories list (used for filters and course forms)
router.get('/', async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, description: true },
  });
  res.json({ success: true, data: categories });
});

export { router as categoriesRouter };