const supplierRepo = require('../repositories/supplier.repository');
const { parseOrdersCsv } = require('../utils/csvOrdersParser');
const { toNum } = require('../utils/number');

async function listSuppliers() {
  return supplierRepo.listSuppliersWithOrders();
}

async function createSupplier(payload) {
  return supplierRepo.createSupplier({
    name: payload.name,
    contact: payload.contact || null,
    category: payload.category || null
  });
}

async function createOrder(supplierId, payload) {
  return supplierRepo.createSupplierOrder({
    supplierId,
    totalValue: payload.totalValue !== undefined ? toNum(payload.totalValue) : null,
    deliveryDate: payload.deliveryDate ? new Date(payload.deliveryDate) : null,
    status: payload.status || 'PENDING'
  });
}

async function updateOrderStatus(orderId, status) {
  return supplierRepo.updateOrderStatus(orderId, status);
}

async function importOrdersFromFile(buffer) {
  const parsed = parseOrdersCsv(buffer);
  const created = [];

  for (const row of parsed) {
    if (!row.supplierName) continue;
    let supplier = await supplierRepo.findSupplierByName(row.supplierName);
    if (!supplier) {
      supplier = await supplierRepo.createSupplier({ name: row.supplierName });
    }

    const order = await supplierRepo.createSupplierOrder({
      supplierId: supplier.id,
      totalValue: toNum(row.totalValue),
      status: ['PENDING', 'SENT', 'RECEIVED'].includes(row.status) ? row.status : 'PENDING',
      deliveryDate: row.deliveryDate ? new Date(row.deliveryDate) : null
    });

    created.push(order);
  }

  return { imported: created.length, orders: created };
}

module.exports = { listSuppliers, createSupplier, createOrder, updateOrderStatus, importOrdersFromFile };
