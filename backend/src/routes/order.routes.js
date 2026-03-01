const { Router } = require('express');
const supplierController = require('../controllers/supplier.controller');

const router = Router();

router.patch('/:orderId/status', supplierController.updateOrderStatus);

module.exports = router;
