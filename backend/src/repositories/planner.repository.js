const prisma = require('../config/prisma');

async function listEvents(filters) {
  return prisma.plannerEvent.findMany({ where: filters, orderBy: { start: 'asc' } });
}

async function createEvent(data) {
  return prisma.plannerEvent.create({ data });
}

async function markDone(id) {
  return prisma.plannerEvent.update({ where: { id }, data: { isCompleted: true } });
}

module.exports = { listEvents, createEvent, markDone };
