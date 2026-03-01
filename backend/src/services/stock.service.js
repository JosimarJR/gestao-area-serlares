const stockRepo = require('../repositories/stock.repository');
const { toNum } = require('../utils/number');

async function listInventory() {
  const items = await stockRepo.listInventory();
  return items.map((item) => {
    const currentQty = toNum(item.currentQty);
    const minQty = toNum(item.minQty);
    const avgDailyConsumption = Math.max(minQty * 0.3, 0.1);
    const projectedDaysLeft = currentQty / avgDailyConsumption;

    return {
      ...item,
      isCritical: currentQty <= minQty,
      avgDailyConsumption: Number(avgDailyConsumption.toFixed(2)),
      projectedDaysLeft: Number(projectedDaysLeft.toFixed(1))
    };
  });
}

async function listMovements(query) {
  const filters = {};
  if (query.itemId) filters.itemId = String(query.itemId);
  return stockRepo.listMovements(filters);
}

async function createInventoryItem(payload) {
  return stockRepo.createInventoryItem({
    name: payload.name,
    unit: payload.unit,
    currentQty: toNum(payload.currentQty),
    minQty: toNum(payload.minQty),
    costPrice: toNum(payload.costPrice)
  });
}

async function createMovement(itemId, payload) {
  const qty = toNum(payload.quantity);
  const direction = ['OUT', 'SALE_DEDUCTION'].includes(payload.type) ? -1 : 1;
  const [movement] = await stockRepo.registerMovement(itemId, {
    type: payload.type,
    quantity: qty * direction,
    description: payload.description || null
  });

  return movement;
}

module.exports = { listInventory, listMovements, createInventoryItem, createMovement };
