const dashboardRepo = require('../repositories/dashboard.repository');
const { toNum } = require('../utils/number');
const { startOfDay, endOfDay, monthKey } = require('../utils/date');

async function getMetrics() {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayStart = startOfDay(yesterday);
  const yesterdayEnd = endOfDay(yesterday);

  const [todaySales, yesterdaySales, stockItems, pendingOrders] = await Promise.all([
    dashboardRepo.getSalesBetween(todayStart, todayEnd),
    dashboardRepo.getSalesBetween(yesterdayStart, yesterdayEnd),
    dashboardRepo.getStockItems(),
    dashboardRepo.getPendingOrdersCount()
  ]);

  const mealsToday = todaySales.reduce((sum, s) => sum + toNum(s.mealsQty), 0);
  const revenueToday = todaySales.reduce((sum, s) => sum + toNum(s.totalValue), 0);
  const revenueYesterday = yesterdaySales.reduce((sum, s) => sum + toNum(s.totalValue), 0);
  const ticketAverage = mealsToday > 0 ? revenueToday / mealsToday : 0;
  const revenueGrowthPct = revenueYesterday > 0 ? ((revenueToday - revenueYesterday) / revenueYesterday) * 100 : 0;

  const criticalStockCount = stockItems.filter((item) => toNum(item.currentQty) <= toNum(item.minQty)).length;
  const cmvEstimated = stockItems.reduce((sum, item) => {
    const avgDailyConsumption = Math.max(toNum(item.minQty) * 0.3, 0.1);
    return sum + avgDailyConsumption * toNum(item.costPrice);
  }, 0);
  const cpvEstimated = revenueToday > 0 ? (cmvEstimated / revenueToday) * 100 : 0;

  const alerts = [];
  if (revenueGrowthPct < -2) alerts.push({ type: 'SALES_DROP', message: 'Queda de vendas acima de 2% vs ontem.' });
  if (criticalStockCount > 0) alerts.push({ type: 'CRITICAL_STOCK', message: `${criticalStockCount} item(ns) com estoque critico.` });
  if (pendingOrders > 0) alerts.push({ type: 'PENDING_ORDER', message: `${pendingOrders} pedido(s) pendente(s) de recebimento.` });

  return {
    mealsToday,
    revenueToday,
    ticketAverage,
    cpvEstimated,
    cmvEstimated,
    criticalStockCount,
    revenueGrowthPct,
    trend: revenueGrowthPct >= 0 ? 'up' : 'down',
    alerts
  };
}

async function getCharts() {
  const sales = await dashboardRepo.getAllSalesAsc();

  const daily = sales.map((sale) => ({
    date: sale.date,
    mealsQty: toNum(sale.mealsQty),
    revenue: toNum(sale.totalValue)
  }));

  const monthlyRevenueMap = new Map();
  let monthRunningMap = new Map();

  for (const sale of sales) {
    const key = monthKey(new Date(sale.date));
    monthlyRevenueMap.set(key, (monthlyRevenueMap.get(key) || 0) + toNum(sale.totalValue));
    monthRunningMap.set(key, (monthRunningMap.get(key) || 0) + toNum(sale.totalValue));
  }

  const monthly = Array.from(monthlyRevenueMap.entries()).map(([month, revenue]) => ({ month, revenue }));
  const monthAccumulated = Array.from(monthRunningMap.entries()).map(([month, accumulated]) => ({ month, accumulated }));

  return { daily, monthly, monthAccumulated };
}

module.exports = { getMetrics, getCharts };
