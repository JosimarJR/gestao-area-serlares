const pdfParse = require('pdf-parse');

function extractSalesFromText(text) {
  const dateMatch = text.match(/(\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{4}[\/\-]\d{2}[\/\-]\d{2})/);
  const mealsMatch = text.match(/(?:refei(?:c|ç)(?:o|õ)es|meals|quantidade)\s*[:\-]?\s*(\d+)/i);
  const valueMatch = text.match(/(?:total|faturamento|valor)\s*[:\-]?\s*(?:R\$\s*)?([\d\.\,]+)/i);

  const parsedDate = dateMatch ? normalizeDate(dateMatch[1]) : new Date();
  const mealsQty = mealsMatch ? Number(mealsMatch[1]) : 0;
  const totalValue = valueMatch ? normalizeMoney(valueMatch[1]) : 0;

  return {
    date: parsedDate,
    mealsQty,
    totalValue,
    confidence: mealsQty > 0 && totalValue > 0 ? 'high' : 'low'
  };
}

function normalizeDate(raw) {
  if (!raw) return new Date();
  if (/^\d{4}[\/\-]\d{2}[\/\-]\d{2}$/.test(raw)) {
    return new Date(raw.replace(/\//g, '-'));
  }
  const [d, m, y] = raw.split(/[\/\-]/).map(Number);
  return new Date(y, m - 1, d);
}

function normalizeMoney(raw) {
  if (!raw) return 0;
  const clean = raw.replace(/\./g, '').replace(',', '.');
  return Number(clean);
}

async function parsePdfSales(buffer) {
  const content = await pdfParse(buffer);
  const extracted = extractSalesFromText(content.text || '');
  return {
    ...extracted,
    rawTextSample: (content.text || '').slice(0, 500)
  };
}

module.exports = { parsePdfSales };
