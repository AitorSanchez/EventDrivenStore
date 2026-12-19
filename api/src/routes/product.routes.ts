import { Router } from 'express';
import { validate } from '../middleware/validate';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { createProductSchema, updateProductSchema } from '../types/schemas';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
} from '../controllers/productController';

const router = Router();

router.get('/', listProducts);
router.get('/:id', getProduct);
router.post('/', requireAuth, requireRole('admin'), validate(createProductSchema), createProduct);
router.put('/:id', requireAuth, requireRole('admin'), validate(updateProductSchema), updateProduct);

export default router;
