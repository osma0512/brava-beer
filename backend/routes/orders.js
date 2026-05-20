const express = require('express');
const path = require('path');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const {
  createOrder,
  getUserOrders,
  getOrderById,
  confirmOrderPayment,
  adminGetOrders,
  adminGetOrderById,
  adminUpdateOrderStatus,
} = require('../controllers/orderController');

let multer;
try {
  multer = require('multer');
} catch (error) {
  console.warn('Advertencia: multer no está instalado. La subida de comprobantes no funcionará.');
}

const router = express.Router();

let upload;
if (multer) {
  const uploadsFolder = path.join(__dirname, '..', 'uploads');
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsFolder),
    filename: (req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      cb(null, `${Date.now()}-${safeName}`);
    },
  });

  upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowed = file.mimetype.startsWith('image/');
      cb(null, allowed);
    },
  });
} else {
  upload = { single: () => (req, res, next) => next() };
}

router.post('/', authenticate, createOrder);
router.get('/', authenticate, getUserOrders);
router.get('/admin', authenticate, authorizeAdmin, adminGetOrders);
router.get('/admin/:id', authenticate, authorizeAdmin, adminGetOrderById);
router.put('/admin/:id/status', authenticate, authorizeAdmin, adminUpdateOrderStatus);
router.get('/:id', authenticate, getOrderById);
router.post('/:id/payment', authenticate, upload.single('proof'), confirmOrderPayment);

module.exports = router;
