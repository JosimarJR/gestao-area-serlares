const salesService = require('./sales.service');
const { parsePdfSales } = require('../utils/pdfSalesParser');

async function previewSalesPdf(file) {
  if (!file) throw new Error('Arquivo PDF nao enviado.');
  return parsePdfSales(file.buffer);
}

async function confirmSalesPdf(payload) {
  return salesService.createSale({
    date: payload.date,
    mealsQty: payload.mealsQty,
    totalValue: payload.totalValue,
    fileName: payload.fileName || 'upload.pdf'
  });
}

module.exports = { previewSalesPdf, confirmSalesPdf };
