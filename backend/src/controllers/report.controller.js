const reportService = require('../services/report.service');

async function salesCsv(req, res, next) {
  try {
    const csv = await reportService.salesCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="vendas.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
}

module.exports = { salesCsv };
