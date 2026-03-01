const { Router } = require('express');
const multer = require('multer');
const supplierController = require('../controllers/supplier.controller');

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.get('/', supplierController.list);
router.post('/', supplierController.createSupplier);
router.post('/:supplierId/pedidos', supplierController.createOrder);
router.post('/import/orders-file', upload.single('file'), supplierController.importOrders);

module.exports = router;
