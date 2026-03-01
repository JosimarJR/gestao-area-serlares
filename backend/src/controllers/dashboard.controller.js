const dashboardService = require('../services/dashboard.service');

async function metrics(req, res, next) {
  try {
    const data = await dashboardService.getMetrics();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function charts(req, res, next) {
  try {
    const data = await dashboardService.getCharts();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = { metrics, charts };
