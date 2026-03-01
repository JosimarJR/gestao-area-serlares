const reportRepo = require('../repositories/report.repository');
const { toNum } = require('../utils/number');

async function salesCsv() {
  const sales = await reportRepo.listSalesForCsv();
  const rows = ['id,data,refeicoes,valor_total,arquivo'];

  for (const sale of sales) {
    rows.push([
      sale.id,
      new Date(sale.date).toISOString(),
      toNum(sale.mealsQty),
      toNum(sale.totalValue),
      sale.fileName || ''
    ].join(','));
  }

  return rows.join('\n');
}

module.exports = { salesCsv };
