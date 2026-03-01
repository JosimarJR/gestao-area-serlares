const { parse } = require('csv-parse/sync');

function parseOrdersCsv(buffer) {
  const text = buffer.toString('utf-8');
  const rows = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  return rows.map((row) => ({
    supplierName: row.supplierName || row.fornecedor || row.supplier || '',
    totalValue: Number(row.totalValue || row.valor || 0),
    status: (row.status || 'PENDING').toUpperCase(),
    deliveryDate: row.deliveryDate || row.entrega || null
  }));
}

module.exports = { parseOrdersCsv };
