const salesService = require('../services/sales.service');

async function list(req, res, next) {
  try {
    const data = await salesService.listSales();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    if (!req.body.mealsQty || !req.body.totalValue) {
      return res.status(400).json({ error: 'mealsQty e totalValue sao obrigatorios' });
    }
    const data = await salesService.createSale(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = { list, create };
