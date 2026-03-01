const prisma = require('../config/prisma');

async function listSuppliersWithOrders() {
  return prisma.supplier.findMany({
    include: { orders: { orderBy: { orderDate: 'desc' } } },
    orderBy: { name: 'asc' }
  });
}

async function createSupplier(data) {
  return prisma.supplier.create({ data });
}

async function createSupplierOrder(data) {
  return prisma.supplierOrder.create({ data });
}

async function updateOrderStatus(orderId, status) {
  return prisma.supplierOrder.update({ where: { id: orderId }, data: { status } });
}

async function findSupplierByName(name) {
  return prisma.supplier.findFirst({ where: { name } });
}

module.exports = { listSuppliersWithOrders, createSupplier, createSupplierOrder, updateOrderStatus, findSupplierByName };
