const prisma = require('../config/prisma');

async function listSalesForCsv() {
  return prisma.sale.findMany({ orderBy: { date: 'desc' } });
}

module.exports = { listSalesForCsv };
