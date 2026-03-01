const { Router } = require('express');
const reportController = require('../controllers/report.controller');

const router = Router();

router.get('/vendas.csv', reportController.salesCsv);

module.exports = router;
