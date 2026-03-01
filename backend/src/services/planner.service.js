const plannerRepo = require('../repositories/planner.repository');

async function listEvents(query) {
  const filters = {};
  if (query.type) filters.type = String(query.type);
  if (query.completed !== undefined) filters.isCompleted = query.completed === 'true';
  return plannerRepo.listEvents(filters);
}

async function createEvent(payload) {
  return plannerRepo.createEvent({
    title: payload.title,
    type: payload.type,
    start: new Date(payload.start),
    end: payload.end ? new Date(payload.end) : null,
    description: payload.description || null,
    supplierId: payload.supplierId || null,
    orderId: payload.orderId || null
  });
}

async function markDone(id) {
  return plannerRepo.markDone(id);
}

module.exports = { listEvents, createEvent, markDone };
