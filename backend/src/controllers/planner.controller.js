const plannerService = require('../services/planner.service');

async function list(req, res, next) {
  try {
    const data = await plannerService.listEvents(req.query);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    if (!req.body.title || !req.body.type || !req.body.start) {
      return res.status(400).json({ error: 'title, type e start sao obrigatorios' });
    }
    const data = await plannerService.createEvent(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function conclude(req, res, next) {
  try {
    const data = await plannerService.markDone(req.params.id);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = { list, create, conclude };
