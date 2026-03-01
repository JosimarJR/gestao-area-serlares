const { Router } = require('express');
const dashboardController = require('../controllers/dashboard.controller');

const router = Router();

router.get('/metrics', dashboardController.metrics);
router.get('/charts', dashboardController.charts);

module.exports = router;
