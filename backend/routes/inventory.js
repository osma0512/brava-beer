const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const {
  getDashboard,
  getModules,
  getModuleInventory,
  getTransferHistory,
  getAlerts,
  receiveInventory,
  transferStock,
  registerLoss,
  updateBeerAvailability,
} = require('../controllers/inventoryController');

const router = express.Router();
const inventoryAccess = authorizeRoles('ADMIN', 'INVENTORY_MANAGER');

router.get('/dashboard', authenticate, inventoryAccess, getDashboard);
router.get('/modules', authenticate, inventoryAccess, getModules);
router.get('/stocks', authenticate, inventoryAccess, getModuleInventory);
router.get('/transfers', authenticate, inventoryAccess, getTransferHistory);
router.get('/alerts', authenticate, inventoryAccess, getAlerts);

router.put(
  '/beers/:id/availability',
  authenticate,
  inventoryAccess,
  body('available').isBoolean().withMessage('Disponible debe ser booleano'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return updateBeerAvailability(req, res, next);
  }
);

router.post(
  '/reception',
  authenticate,
  inventoryAccess,
  body('beerId').isInt({ min: 1 }).withMessage('Producto inválido'),
  body('receivedQuantity').isInt({ min: 1 }).withMessage('Cantidad inválida'),
  body('distributions').isArray({ min: 1 }).withMessage('Distribuciones inválidas'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return receiveInventory(req, res, next);
  }
);

router.post(
  '/transfer',
  authenticate,
  inventoryAccess,
  body('beerId').isInt({ min: 1 }).withMessage('Producto inválido'),
  body('fromModuleId').isInt({ min: 1 }).withMessage('Módulo origen inválido'),
  body('toModuleId').isInt({ min: 1 }).withMessage('Módulo destino inválido'),
  body('quantity').isInt({ min: 1 }).withMessage('Cantidad inválida'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return transferStock(req, res, next);
  }
);

router.post(
  '/loss',
  authenticate,
  inventoryAccess,
  body('beerId').isInt({ min: 1 }).withMessage('Producto inválido'),
  body('moduleId').isInt({ min: 1 }).withMessage('Módulo inválido'),
  body('quantity').isInt({ min: 1 }).withMessage('Cantidad inválida'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    return registerLoss(req, res, next);
  }
);

module.exports = router;
