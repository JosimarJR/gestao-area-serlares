const prisma = require('../config/prisma');

async function getSalesBetween(start, end) {
  return prisma.sale.findMany({ where: { date: { gte: start, lte: end } } });
}

async function getAllSalesAsc() {
  return prisma.sale.findMany({ orderBy: { date: 'asc' } });
}

async function getStockItems() {
  return prisma.inventoryItem.findMany();
}

async function getPendingOrdersCount() {
  return prisma.supplierOrder.count({ where: { status: { in: ['PENDING', 'SENT'] } } });
}

module.exports = { getSalesBetween, getAllSalesAsc, getStockItems, getPendingOrdersCount };
