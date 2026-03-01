const { Router } = require('express');
const salesController = require('../controllers/sales.controller');

const router = Router();

router.get('/', salesController.list);
router.post('/', salesController.create);

module.exports = router;
