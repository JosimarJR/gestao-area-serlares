const stockService = require('../services/stock.service');

async function list(req, res, next) {
  try {
    const data = await stockService.listInventory();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function listMovements(req, res, next) {
  try {
    const data = await stockService.listMovements(req.query);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createItem(req, res, next) {
  try {
    if (!req.body.name || !req.body.unit) {
      return res.status(400).json({ error: 'name e unit sao obrigatorios' });
    }
    const data = await stockService.createInventoryItem(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function createMovement(req, res, next) {
  try {
    if (!req.body.type || !req.body.quantity) {
      return res.status(400).json({ error: 'type e quantity sao obrigatorios' });
    }
    const data = await stockService.createMovement(req.params.itemId, req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = { list, listMovements, createItem, createMovement };
