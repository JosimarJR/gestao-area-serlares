const prisma = require('../config/prisma');

async function listInventory() {
  return prisma.inventoryItem.findMany({ orderBy: { name: 'asc' } });
}

async function listMovements(filters = {}) {
  return prisma.stockMovement.findMany({
    where: filters,
    include: {
      item: {
        select: { id: true, name: true, unit: true }
      }
    },
    orderBy: { date: 'desc' },
    take: 100
  });
}

async function createInventoryItem(data) {
  return prisma.inventoryItem.create({ data });
}

async function registerMovement(itemId, movementData) {
  return prisma.$transaction([
    prisma.stockMovement.create({ data: { itemId, ...movementData } }),
    prisma.inventoryItem.update({
      where: { id: itemId },
      data: { currentQty: { increment: movementData.quantity } }
    })
  ]);
}

module.exports = { listInventory, listMovements, createInventoryItem, registerMovement };
