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

function parseBrDate(value) {
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
}

async function main() {
  const inputPath = process.argv[2] || path.resolve(__dirname, '..', '..', 'Acompanhamento_de_refeicoes.html');
  const html = fs.readFileSync(inputPath, 'utf8');

  const rowRegex = /<tr class="sl-r-(?:odd|even)"[^>]*>([\s\S]*?)<\/tr>/g;
  const rows = [];
  let match;

  while ((match = rowRegex.exec(html)) !== null) {
    const rowHtml = match[1];
    const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => cleanCell(m[1]));
    if (cells.length < 14) continue;

    const programacao = cells[7];
    const quantidade = parseBrNumber(cells[12]);
    const total = parseBrNumber(cells[13]);
    const dt = parseBrDate(programacao);

    if (!dt) continue;
    if (quantidade <= 0 || total <= 0) continue;

    rows.push({ date: dt, quantidade, total });
  }

  const aggregate = new Map();
  for (const r of rows) {
    const key = r.date.toISOString().slice(0, 10);
    const cur = aggregate.get(key) || { quantidade: 0, total: 0 };
    cur.quantidade += r.quantidade;
    cur.total += r.total;
    aggregate.set(key, cur);
  }

  const payload = [...aggregate.entries()]
    .map(([date, v]) => ({
      date: new Date(`${date}T12:00:00`),
      mealsQty: Math.round(v.quantidade),
      totalValue: Number(v.total.toFixed(2)),
      fileName: path.basename(inputPath)
    }))
    .sort((a, b) => a.date - b.date);

  await prisma.sale.deleteMany({});
  await prisma.sale.createMany({ data: payload });

  const count = await prisma.sale.count();
  console.log(`Importacao concluida: ${count} dia(s) de venda carregados de ${path.basename(inputPath)}.`);
}

main()
  .catch((error) => {
    console.error('Falha ao importar vendas:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
