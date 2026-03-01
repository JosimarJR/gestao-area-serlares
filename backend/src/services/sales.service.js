const salesRepo = require('../repositories/sales.repository');
const stockRepo = require('../repositories/stock.repository');
const { toNum } = require('../utils/number');

async function listSales() {
  return salesRepo.listSales();
}

async function createSale(payload) {
  const sale = await salesRepo.createSale({
    mealsQty: toNum(payload.mealsQty),
    totalValue: toNum(payload.totalValue),
    date: payload.date ? new Date(payload.date) : new Date(),
    fileName: payload.fileName || null
  });

  // Deduz estoque automaticamente com base nas regras de consumo por refeicao.
  const rules = await salesRepo.listConsumptionRules();
  for (const rule of rules) {
    const quantityUsed = toNum(rule.qtyPerMeal) * toNum(sale.mealsQty);
    if (quantityUsed > 0) {
      await stockRepo.registerMovement(rule.itemId, {
        type: 'SALE_DEDUCTION',
        quantity: -quantityUsed,
        description: `Consumo automatico da venda ${sale.id}`
      });
    }
  }

  return sale;
}

module.exports = { listSales, createSale };
