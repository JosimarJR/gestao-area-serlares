const prisma = require('../config/prisma');

async function listSales() {
  return prisma.sale.findMany({ orderBy: { date: 'desc' } });
}

async function createSale(data) {
  return prisma.sale.create({ data });
}

async function listConsumptionRules() {
  return prisma.recipeConsumption.findMany();
}

module.exports = { listSales, createSale, listConsumptionRules };
