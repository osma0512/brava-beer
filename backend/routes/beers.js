const express = require('express');
const { body, validationResult } = require('express-validator');
const {
  getBeers,
  getBeerById,
  createBeer,
  updateBeer,
  deleteBeer,
  updateStock,
  getStats,
  getUsers,
  getInventoryLogs,
} = require('../controllers/beerController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, getBeers);

router.get('/admin/stats', authenticate, authorizeAdmin, getStats);
router.get('/admin/users', authenticate, authorizeAdmin, getUsers);
router.get('/admin/inventory-logs', authenticate, authorizeAdmin, getInventoryLogs);

router.get('/:id', authenticate, getBeerById);

router.post(
  '/',
  authenticate,
  authorizeAdmin,
  body('name').isLength({ min: 3 }).withMessage('El nombre debe ser válido'),
  body('description').isLength({ min: 10 }).withMessage('La descripción debe ser más completa'),
  body('type').notEmpty().withMessage('El tipo es obligatorio'),
  body('abv').isFloat({ min: 0, max: 20 }).withMessage('ABV inválido'),
  body('price').isFloat({ min: 0 }).withMessage('Precio inválido'),
  body('stock').isInt({ min: 0 }).withMessage('Stock inválido'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return createBeer(req, res, next);
  }
);

router.put(
  '/:id',
  authenticate,
  authorizeAdmin,
  body('name').optional().isLength({ min: 3 }).withMessage('El nombre debe ser válido'),
  body('description').optional().isLength({ min: 10 }).withMessage('La descripción debe ser más completa'),
  body('type').optional().notEmpty().withMessage('El tipo es obligatorio'),
  body('abv').optional().isFloat({ min: 0, max: 20 }).withMessage('ABV inválido'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Precio inválido'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock inválido'),
  body('available').optional().isBoolean().withMessage('Disponibilidad inválida'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return updateBeer(req, res, next);
  }
);

router.put('/:id/stock', authenticate, authorizeAdmin, updateStock);
router.delete('/:id', authenticate, authorizeAdmin, deleteBeer);

module.exports = router;
