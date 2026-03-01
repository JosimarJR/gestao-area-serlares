const supplierService = require('../services/supplier.service');

async function list(req, res, next) {
  try {
    const data = await supplierService.listSuppliers();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createSupplier(req, res, next) {
  try {
    if (!req.body.name) {
      return res.status(400).json({ error: 'name e obrigatorio' });
    }
    const data = await supplierService.createSupplier(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function createOrder(req, res, next) {
  try {
    const data = await supplierService.createOrder(req.params.supplierId, req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['PENDING', 'SENT', 'RECEIVED'].includes(status)) {
      return res.status(400).json({ error: 'status invalido' });
    }
    const data = await supplierService.updateOrderStatus(req.params.orderId, status);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function importOrders(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: 'Arquivo CSV nao enviado.' });
    const data = await supplierService.importOrdersFromFile(req.file.buffer);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = { list, createSupplier, createOrder, updateOrderStatus, importOrders };
