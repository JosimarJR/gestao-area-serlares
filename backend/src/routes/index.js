const { Router } = require('express');
const dashboardRoutes = require('./dashboard.routes');
const salesRoutes = require('./sales.routes');
const stockRoutes = require('./stock.routes');
const supplierRoutes = require('./supplier.routes');
const orderRoutes = require('./order.routes');
const plannerRoutes = require('./planner.routes');
const uploadRoutes = require('./upload.routes');
const reportRoutes = require('./report.routes');

const router = Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'backend', now: new Date().toISOString() });
});

router.get('/', (req, res) => {
  res.send('FoodManager Pro backend funcionando.');
});

router.use('/dashboard', dashboardRoutes);
router.use('/vendas', salesRoutes);
router.use('/estoque', stockRoutes);
router.use('/fornecedores', supplierRoutes);
router.use('/pedidos', orderRoutes);
router.use('/planner', plannerRoutes);
router.use('/upload-pdf', uploadRoutes);
router.use('/relatorios', reportRoutes);

module.exports = router;
