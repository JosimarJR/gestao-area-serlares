const { Router } = require('express');
const stockController = require('../controllers/stock.controller');

const router = Router();

router.get('/', stockController.list);
router.get('/movimentacoes', stockController.listMovements);
router.post('/', stockController.createItem);
router.post('/:itemId/movimentacoes', stockController.createMovement);

module.exports = router;
