const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function decodeHtml(str) {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

function cleanCell(cell) {
  return decodeHtml(cell.replace(/<[^>]*>/g, '').trim());
}

function parseBrNumber(value) {
  if (!value) return 0;
  const normalized = value.replace(/\./g, '').replace(',', '.').replace(/\s+/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

function normalizeUnit(unit) {
  const u = (unit || '').toLowerCase();
  if (u.includes('kg')) return 'kg';
  if (u === 'l' || u.includes('lt')) return 'lt';
  if (u.includes('un') || u.includes('pct') || u.includes('cx') || u.includes('bb') || u.includes('bd')) return 'un';
  return 'un';
}

async function main() {
  const inputPath = process.argv[2] || path.resolve(__dirname, '..', '..', 'Saldos_de_recursos.html');
  const html = fs.readFileSync(inputPath, 'utf8');

  const rowRegex = /<tr class="sl-r-(?:odd|even)"[^>]*>([\s\S]*?)<\/tr>/g;
  const parsed = [];
  let match;

  while ((match = rowRegex.exec(html)) !== null) {
    const rowHtml = match[1];
    const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => cleanCell(m[1]));
    if (cells.length < 6) continue;

    const code = cells[1];
    const name = cells[2];
    const unitRaw = cells[3];
    const saldo = parseBrNumber(cells[4]);
    const total = parseBrNumber(cells[5]);

    if (!code || !name) continue;
    if (saldo <= 0) continue;

    const unit = normalizeUnit(unitRaw);
    const costPrice = total > 0 ? total / saldo : 0;
    const minQty = Math.max(saldo * 0.2, unit === 'un' ? 1 : 0.5);

    parsed.push({
      name: `${code} - ${name}`,
      unit,
      currentQty: Number(saldo.toFixed(3)),
      minQty: Number(minQty.toFixed(3)),
      costPrice: Number(costPrice.toFixed(4))
    });
  }

  const dedup = new Map();
  for (const item of parsed) {
    if (!dedup.has(item.name)) dedup.set(item.name, item);
  }

  const data = [...dedup.values()];

  await prisma.stockMovement.deleteMany({});
  await prisma.recipeConsumption.deleteMany({});
  await prisma.inventoryItem.deleteMany({});

  if (data.length > 0) {
    await prisma.inventoryItem.createMany({ data });
  }

  const count = await prisma.inventoryItem.count();
  console.log(`Importacao de estoque concluida: ${count} item(ns) carregado(s) de ${path.basename(inputPath)}.`);
}

main()
  .catch((error) => {
    console.error('Falha ao importar estoque:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
