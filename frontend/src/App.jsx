import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { LayoutDashboard, ShoppingCart, Package, Calendar, Users, FileText, RefreshCw, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const fmtDate = (d) => new Date(d).toLocaleDateString('pt-BR');
const fmtDateTime = (d) => new Date(d).toLocaleString('pt-BR');
const fmtCurrency = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const endOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
const getProductGroup = (name) => {
  if (!name) return 'Sem grupo';
  if (name.includes('-')) return name.split('-')[0].trim();
  if (name.includes(':')) return name.split(':')[0].trim();
  return name.split(' ')[0].trim();
};

function App() {
  const [tab, setTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  const [metrics, setMetrics] = useState({ mealsToday: 0, revenueToday: 0, ticketAverage: 0, criticalStockCount: 0, alerts: [] });
  const [charts, setCharts] = useState({ daily: [] });
  const [vendas, setVendas] = useState([]);
  const [estoque, setEstoque] = useState([]);
  const [movs, setMovs] = useState([]);
  const [planner, setPlanner] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);

  const [saleForm, setSaleForm] = useState({ mealsQty: '', totalValue: '', date: new Date().toISOString().slice(0, 10) });
  const [itemForm, setItemForm] = useState({ name: '', unit: 'kg', currentQty: '', minQty: '', costPrice: '' });
  const [movForm, setMovForm] = useState({ itemId: '', type: 'IN', quantity: '', description: '' });
  const [eventForm, setEventForm] = useState({ title: '', type: 'MEETING', start: '', end: '', description: '' });
  const [supForm, setSupForm] = useState({ name: '', contact: '', category: '' });
  const [orderForm, setOrderForm] = useState({ supplierId: '', totalValue: '', deliveryDate: '', status: 'PENDING' });
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfPreview, setPdfPreview] = useState(null);
  const [selectedGroups, setSelectedGroups] = useState([]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [m, c, v, e, mv, p, f] = await Promise.all([
        axios.get(`${API_BASE}/dashboard/metrics`),
        axios.get(`${API_BASE}/dashboard/charts`),
        axios.get(`${API_BASE}/vendas`),
        axios.get(`${API_BASE}/estoque`),
        axios.get(`${API_BASE}/estoque/movimentacoes`),
        axios.get(`${API_BASE}/planner`),
        axios.get(`${API_BASE}/fornecedores`)
      ]);
      setMetrics(m.data || {});
      setCharts(c.data || { daily: [] });
      setVendas(v.data || []);
      setEstoque(e.data || []);
      setMovs(mv.data || []);
      setPlanner(p.data || []);
      setFornecedores(f.data || []);
    } catch {
      setError('Falha de conexao com o backend. Verifique se o comando npm run dev esta ativo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);
  useEffect(() => {
    if (!movForm.itemId && estoque[0]?.id) setMovForm((x) => ({ ...x, itemId: estoque[0].id }));
    if (!orderForm.supplierId && fornecedores[0]?.id) setOrderForm((x) => ({ ...x, supplierId: fornecedores[0].id }));
  }, [estoque, fornecedores]);

  const orders = useMemo(() => fornecedores.flatMap((s) => (s.orders || []).map((o) => ({ ...o, supplierName: s.name }))), [fornecedores]);
  const salesView = useMemo(() => vendas.filter((v) => JSON.stringify(v).toLowerCase().includes(search.toLowerCase())), [vendas, search]);
  const stockView = useMemo(() => estoque.filter((i) => i.name.toLowerCase().includes(search.toLowerCase())), [estoque, search]);
  const plannerView = useMemo(() => planner.filter((i) => i.title.toLowerCase().includes(search.toLowerCase())), [planner, search]);
  const ordersView = useMemo(() => orders.filter((i) => i.supplierName.toLowerCase().includes(search.toLowerCase())), [orders, search]);
  const chart7 = useMemo(() => (charts.daily || []).slice(-7).map((x) => ({ dia: fmtDate(x.date), receita: Number(x.revenue || 0) })), [charts.daily]);
  const groups = useMemo(() => [...new Set(estoque.map((i) => getProductGroup(i.name)))].sort((a, b) => a.localeCompare(b)), [estoque]);

  useEffect(() => {
    if (groups.length > 0 && selectedGroups.length === 0) setSelectedGroups(groups.slice(0, Math.min(4, groups.length)));
  }, [groups, selectedGroups.length]);

  const todaySummary = useMemo(() => {
    const now = new Date();
    const from = startOfDay(now);
    const to = endOfDay(now);
    const todayEvents = planner.filter((ev) => {
      const d = new Date(ev.start);
      return d >= from && d <= to;
    });
    const done = todayEvents.filter((ev) => ev.isCompleted).length;
    return { total: todayEvents.length, done, pending: todayEvents.length - done, tasks: todayEvents.slice(0, 5) };
  }, [planner]);

  const weekEvents = useMemo(() => {
    const now = new Date();
    const limit = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return planner
      .filter((ev) => {
        const d = new Date(ev.start);
        return d >= now && d <= limit;
      })
      .sort((a, b) => new Date(a.start) - new Date(b.start))
      .slice(0, 10);
  }, [planner]);

  const stockByGroup = useMemo(() => {
    const map = new Map();
    for (const item of estoque) {
      const group = getProductGroup(item.name);
      if (selectedGroups.length > 0 && !selectedGroups.includes(group)) continue;
      const current = Number(item.currentQty || 0);
      const minimum = Number(item.minQty || 0);
      if (!map.has(group)) map.set(group, { group, atual: 0, minimo: 0 });
      const row = map.get(group);
      row.atual += current;
      row.minimo += minimum;
    }
    return Array.from(map.values());
  }, [estoque, selectedGroups]);

  const plannedVsActual = useMemo(() => {
    const daily = (charts.daily || []).slice(-7);
    return daily.map((d, idx, arr) => {
      const actual = Number(d.revenue || 0);
      const previous = arr.slice(Math.max(0, idx - 4), idx).map((x) => Number(x.revenue || 0));
      const avgPrev = previous.length > 0 ? previous.reduce((s, v) => s + v, 0) / previous.length : actual;
      const planned = avgPrev > 0 ? avgPrev * 1.08 : actual;
      return { dia: fmtDate(d.date), planejado: Math.round(planned), realizado: Math.round(actual) };
    });
  }, [charts.daily]);

  const saveSale = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/vendas`, { mealsQty: Number(saleForm.mealsQty), totalValue: Number(saleForm.totalValue), date: new Date(saleForm.date).toISOString() });
    setSaleForm({ mealsQty: '', totalValue: '', date: new Date().toISOString().slice(0, 10) });
    await loadAll();
    notify('Venda registrada.');
  };
  const saveItem = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/estoque`, { ...itemForm, currentQty: Number(itemForm.currentQty), minQty: Number(itemForm.minQty), costPrice: Number(itemForm.costPrice) });
    setItemForm({ name: '', unit: 'kg', currentQty: '', minQty: '', costPrice: '' });
    await loadAll();
    notify('Item criado.');
  };
  const saveMov = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/estoque/${movForm.itemId}/movimentacoes`, { type: movForm.type, quantity: Number(movForm.quantity), description: movForm.description || null });
    setMovForm((x) => ({ ...x, quantity: '', description: '' }));
    await loadAll();
    notify('Movimentacao registrada.');
  };
  const saveEvent = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/planner`, { ...eventForm, start: new Date(eventForm.start).toISOString(), end: eventForm.end ? new Date(eventForm.end).toISOString() : null });
    setEventForm({ title: '', type: 'MEETING', start: '', end: '', description: '' });
    await loadAll();
    notify('Evento criado.');
  };
  const concludeEvent = async (id) => {
    await axios.patch(`${API_BASE}/planner/${id}/concluir`);
    await loadAll();
    notify('Evento concluido.');
  };
  const saveSupplier = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/fornecedores`, supForm);
    setSupForm({ name: '', contact: '', category: '' });
    await loadAll();
    notify('Fornecedor criado.');
  };
  const saveOrder = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/fornecedores/${orderForm.supplierId}/pedidos`, { totalValue: Number(orderForm.totalValue || 0), deliveryDate: orderForm.deliveryDate ? new Date(orderForm.deliveryDate).toISOString() : null, status: orderForm.status });
    setOrderForm((x) => ({ ...x, totalValue: '', deliveryDate: '', status: 'PENDING' }));
    await loadAll();
    notify('Pedido criado.');
  };
  const setOrderStatus = async (id, status) => {
    await axios.patch(`${API_BASE}/pedidos/${id}/status`, { status });
    await loadAll();
    notify('Status atualizado.');
  };
  const previewPdf = async (e) => {
    e.preventDefault();
    if (!pdfFile) return;
    const fd = new FormData();
    fd.append('file', pdfFile);
    const r = await axios.post(`${API_BASE}/upload-pdf/preview`, fd);
    setPdfPreview(r.data);
  };
  const confirmPdf = async () => {
    if (!pdfPreview) return;
    await axios.post(`${API_BASE}/upload-pdf/confirm`, { date: pdfPreview.date, mealsQty: pdfPreview.mealsQty, totalValue: pdfPreview.totalValue, fileName: pdfFile?.name || 'upload.pdf' });
    setPdfFile(null);
    setPdfPreview(null);
    await loadAll();
    notify('Importacao confirmada.');
  };
  const exportCsv = async () => {
    const r = await axios.get(`${API_BASE}/relatorios/vendas.csv`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([r.data], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vendas.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const menu = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['vendas', 'Vendas', ShoppingCart],
    ['estoque', 'Estoque', Package],
    ['planner', 'Planner', Calendar],
    ['fornecedores', 'Fornecedores', Users],
    ['relatorios', 'Relatorios', FileText]
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {toast && <div className="fixed top-3 right-3 z-50 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-xl text-sm">{toast}</div>}
      <div className="flex">
        <aside className="w-64 bg-white border-r border-gray-200 h-screen sticky top-0 p-3">
          <div className="mb-4 px-2">
            <h1 className="text-xl font-bold">{'Gest\u00E3o de \u00E1rea Serlares'}</h1>
            <p className="text-xs text-gray-500">Enterprise Control Suite</p>
          </div>
          <div className="space-y-2">
            {menu.map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)} className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 ${tab === id ? 'bg-teal-50 text-teal-800' : 'hover:bg-gray-100'}`}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
        </aside>
        <main className="flex-1 p-6">
          <header className="bg-white rounded-2xl border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-gray-500">Home / {tab}</div>
              <h2 className="text-2xl font-semibold capitalize">{tab}</h2>
            </div>
            <div className="flex gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar..." className="px-3 py-2 border border-gray-200 rounded-xl text-sm" />
              <button onClick={loadAll} className="px-3 py-2 rounded-xl bg-teal-700 text-white inline-flex items-center gap-2"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Atualizar</button>
            </div>
          </header>
          {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-sm inline-flex items-center gap-2"><AlertTriangle size={14} />{error}</div>}

          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card title="Refeicoes dia" value={metrics.mealsToday} />
                <Card title="Faturamento dia" value={fmtCurrency(metrics.revenueToday)} />
                <Card title="Ticket medio" value={fmtCurrency(metrics.ticketAverage)} />
                <Card title="Estoque critico" value={metrics.criticalStockCount} />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Panel title="Resumo das tarefas de hoje">
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    <Card title="Total" value={todaySummary.total} />
                    <Card title="Concluidas" value={todaySummary.done} />
                    <Card title="Pendentes" value={todaySummary.pending} />
                  </div>
                  <div className="space-y-2">
                    {todaySummary.tasks.map((t) => (
                      <div key={t.id} className="border rounded-xl p-2 text-sm">
                        <p className="font-medium">{t.title}</p>
                        <p className="text-gray-500">{fmtDateTime(t.start)} • {t.type}</p>
                      </div>
                    ))}
                    {todaySummary.tasks.length === 0 && <Empty text="Sem tarefas para hoje." />}
                  </div>
                </Panel>

                <Panel title="Agenda da semana">
                  <div className="space-y-2">
                    {weekEvents.map((t) => (
                      <div key={t.id} className="border rounded-xl p-2 text-sm">
                        <p className="font-medium">{t.title}</p>
                        <p className="text-gray-500">{fmtDateTime(t.start)} • {t.type}</p>
                      </div>
                    ))}
                    {weekEvents.length === 0 && <Empty text="Sem compromissos na semana." />}
                  </div>
                </Panel>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Panel title="Estoque por grupos de produtos">
                  <div className="mb-3">
                    <details>
                      <summary className="cursor-pointer text-sm border rounded-xl px-3 py-2 bg-white">Selecionar grupos</summary>
                      <div className="mt-2 border rounded-xl p-2 max-h-40 overflow-auto space-y-1">
                        {groups.map((g) => (
                          <label key={g} className="block text-sm">
                            <input
                              type="checkbox"
                              className="mr-2"
                              checked={selectedGroups.includes(g)}
                              onChange={() =>
                                setSelectedGroups((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))
                              }
                            />
                            {g}
                          </label>
                        ))}
                      </div>
                    </details>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stockByGroup}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="group" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="atual" fill="#0f766e" />
                        <Bar dataKey="minimo" fill="#f97316" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>

                <Panel title="Vendas planejado vs realizado">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={plannedVsActual}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="dia" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="planejado" fill="#94a3b8" />
                        <Bar dataKey="realizado" fill="#0f766e" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
              </div>

              <Panel title="Pedidos de fornecedores">
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left border-b">
                        <th className="py-2">Fornecedor</th>
                        <th>Pedido</th>
                        <th>Entrega</th>
                        <th>Valor</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 12).map((o) => (
                        <tr key={o.id} className="border-b border-gray-50">
                          <td className="py-2">{o.supplierName}</td>
                          <td>{fmtDate(o.orderDate)}</td>
                          <td>{o.deliveryDate ? fmtDate(o.deliveryDate) : '-'}</td>
                          <td>{fmtCurrency(o.totalValue)}</td>
                          <td>{o.status}</td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-3">
                            <Empty text="Sem pedidos de fornecedores." />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}

          {tab === 'vendas' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Panel title="Nova venda"><form onSubmit={saveSale} className="space-y-2"><input type="date" value={saleForm.date} onChange={(e) => setSaleForm((x) => ({ ...x, date: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="number" placeholder="Refeicoes" value={saleForm.mealsQty} onChange={(e) => setSaleForm((x) => ({ ...x, mealsQty: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="number" step="0.01" placeholder="Valor total" value={saleForm.totalValue} onChange={(e) => setSaleForm((x) => ({ ...x, totalValue: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><button className="w-full px-3 py-2 rounded-xl bg-teal-700 text-white">Salvar</button></form></Panel>
              <Panel title="Upload PDF"><form onSubmit={previewPdf} className="space-y-2"><input type="file" accept=".pdf" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} /><button className="w-full px-3 py-2 rounded-xl border">Preview</button></form>{pdfPreview && <div className="mt-3 text-sm bg-gray-50 border rounded-xl p-3"><p>Data: {fmtDate(pdfPreview.date)}</p><p>Refeicoes: {pdfPreview.mealsQty}</p><p>Valor: {fmtCurrency(pdfPreview.totalValue)}</p><button onClick={confirmPdf} className="mt-2 w-full px-3 py-2 rounded-xl bg-emerald-700 text-white">Confirmar</button></div>}</Panel>
              <Panel title="Resumo"><p className="text-sm text-gray-600">Registros: {vendas.length}</p><p className="text-sm text-gray-600">Total: {fmtCurrency(vendas.reduce((s, x) => s + Number(x.totalValue || 0), 0))}</p></Panel>
              <Panel title="Historico" className="xl:col-span-3"><TableSales rows={salesView} /></Panel>
            </div>
          )}

          {tab === 'estoque' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Panel title="Novo item"><form onSubmit={saveItem} className="space-y-2"><input placeholder="Nome" value={itemForm.name} onChange={(e) => setItemForm((x) => ({ ...x, name: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input placeholder="Unidade" value={itemForm.unit} onChange={(e) => setItemForm((x) => ({ ...x, unit: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="number" step="0.01" placeholder="Qtd atual" value={itemForm.currentQty} onChange={(e) => setItemForm((x) => ({ ...x, currentQty: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="number" step="0.01" placeholder="Qtd minima" value={itemForm.minQty} onChange={(e) => setItemForm((x) => ({ ...x, minQty: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="number" step="0.01" placeholder="Custo" value={itemForm.costPrice} onChange={(e) => setItemForm((x) => ({ ...x, costPrice: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><button className="w-full px-3 py-2 rounded-xl bg-teal-700 text-white">Salvar</button></form></Panel>
              <Panel title="Movimentacao"><form onSubmit={saveMov} className="space-y-2"><select value={movForm.itemId} onChange={(e) => setMovForm((x) => ({ ...x, itemId: e.target.value }))} className="w-full border rounded-xl px-3 py-2">{estoque.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select><select value={movForm.type} onChange={(e) => setMovForm((x) => ({ ...x, type: e.target.value }))} className="w-full border rounded-xl px-3 py-2"><option>IN</option><option>OUT</option><option>ADJUSTMENT</option><option>SALE_DEDUCTION</option></select><input type="number" step="0.01" placeholder="Quantidade" value={movForm.quantity} onChange={(e) => setMovForm((x) => ({ ...x, quantity: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input placeholder="Descricao" value={movForm.description} onChange={(e) => setMovForm((x) => ({ ...x, description: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><button className="w-full px-3 py-2 rounded-xl bg-teal-700 text-white">Registrar</button></form></Panel>
              <Panel title="Movimentacoes recentes"><div className="space-y-2 max-h-80 overflow-auto">{movs.map((m) => <div key={m.id} className="border rounded-xl p-2 text-sm"><p className="font-medium">{m.item?.name}</p><p>{m.type} • {Number(m.quantity).toFixed(2)}</p><p className="text-gray-500">{fmtDateTime(m.date)}</p></div>)}</div></Panel>
              <Panel title="Inventario" className="xl:col-span-3"><TableStock rows={stockView} /></Panel>
            </div>
          )}

          {tab === 'planner' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Panel title="Novo evento"><form onSubmit={saveEvent} className="space-y-2"><input placeholder="Titulo" value={eventForm.title} onChange={(e) => setEventForm((x) => ({ ...x, title: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><select value={eventForm.type} onChange={(e) => setEventForm((x) => ({ ...x, type: e.target.value }))} className="w-full border rounded-xl px-3 py-2"><option>MEETING</option><option>PURCHASE</option><option>DELIVERY</option></select><input type="datetime-local" value={eventForm.start} onChange={(e) => setEventForm((x) => ({ ...x, start: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="datetime-local" value={eventForm.end} onChange={(e) => setEventForm((x) => ({ ...x, end: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><textarea placeholder="Descricao" value={eventForm.description} onChange={(e) => setEventForm((x) => ({ ...x, description: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><button className="w-full px-3 py-2 rounded-xl bg-teal-700 text-white">Criar</button></form></Panel>
              <Panel title="Agenda" className="xl:col-span-2"><div className="space-y-2">{plannerView.map((p) => <div key={p.id} className="border rounded-xl p-3 text-sm"><div className="flex justify-between gap-3"><div><p className="font-medium">{p.title}</p><p className="text-gray-500">{fmtDateTime(p.start)}</p><p className="text-gray-500">{p.type}</p></div>{!p.isCompleted && <button onClick={() => concludeEvent(p.id)} className="px-2 py-1 h-fit rounded-lg bg-emerald-700 text-white text-xs">Concluir</button>}</div></div>)}{plannerView.length === 0 && <Empty text="Sem eventos." />}</div></Panel>
            </div>
          )}

          {tab === 'fornecedores' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <Panel title="Novo fornecedor"><form onSubmit={saveSupplier} className="space-y-2"><input placeholder="Nome" value={supForm.name} onChange={(e) => setSupForm((x) => ({ ...x, name: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input placeholder="Contato" value={supForm.contact} onChange={(e) => setSupForm((x) => ({ ...x, contact: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input placeholder="Categoria" value={supForm.category} onChange={(e) => setSupForm((x) => ({ ...x, category: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><button className="w-full px-3 py-2 rounded-xl bg-teal-700 text-white">Salvar</button></form></Panel>
              <Panel title="Novo pedido"><form onSubmit={saveOrder} className="space-y-2"><select value={orderForm.supplierId} onChange={(e) => setOrderForm((x) => ({ ...x, supplierId: e.target.value }))} className="w-full border rounded-xl px-3 py-2">{fornecedores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><input type="number" step="0.01" placeholder="Valor" value={orderForm.totalValue} onChange={(e) => setOrderForm((x) => ({ ...x, totalValue: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><input type="date" value={orderForm.deliveryDate} onChange={(e) => setOrderForm((x) => ({ ...x, deliveryDate: e.target.value }))} className="w-full border rounded-xl px-3 py-2" /><select value={orderForm.status} onChange={(e) => setOrderForm((x) => ({ ...x, status: e.target.value }))} className="w-full border rounded-xl px-3 py-2"><option>PENDING</option><option>SENT</option><option>RECEIVED</option></select><button className="w-full px-3 py-2 rounded-xl bg-teal-700 text-white">Criar pedido</button></form></Panel>
              <Panel title="Fornecedores"><div className="space-y-2">{fornecedores.map((s) => <div key={s.id} className="border rounded-xl p-2 text-sm"><p className="font-medium">{s.name}</p><p className="text-gray-500">{s.contact || '-'} • {s.category || '-'}</p><p className="text-gray-500">Pedidos: {(s.orders || []).length}</p></div>)}</div></Panel>
              <Panel title="Pedidos" className="xl:col-span-3"><TableOrders rows={ordersView} onStatus={setOrderStatus} /></Panel>
            </div>
          )}

          {tab === 'relatorios' && (
            <div className="space-y-4">
              <Panel title="Exportacao CSV"><button onClick={exportCsv} className="px-3 py-2 rounded-xl bg-teal-700 text-white">Exportar vendas.csv</button></Panel>
              <Panel title="Alertas">
                {(metrics.alerts || []).length ? (
                  <ul className="list-disc list-inside text-sm">
                    {(metrics.alerts || []).map((a, idx) => (
                      <li key={`${a.type || 'ALERT'}-${idx}`}>{a.message || String(a)}</li>
                    ))}
                  </ul>
                ) : (
                  <Empty text="Sem alertas ativos." />
                )}
              </Panel>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function Panel({ title, children, className = '' }) {
  return (
    <section className={`bg-white rounded-2xl border border-gray-200 shadow-sm p-4 ${className}`}>
      <h3 className="font-semibold mb-3">{title}</h3>
      {children}
    </section>
  );
}
function Card({ title, value }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
      <p className="text-xs text-gray-500">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}
function Empty({ text }) {
  return <div className="text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl p-3">{text}</div>;
}
function TableSales({ rows }) {
  return (
    <div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="py-2">Data</th><th>Refeicoes</th><th>Valor</th><th>Arquivo</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id} className="border-b border-gray-50"><td className="py-2">{fmtDate(r.date)}</td><td>{r.mealsQty}</td><td>{fmtCurrency(r.totalValue)}</td><td>{r.fileName || '-'}</td></tr>)}{rows.length === 0 && <tr><td colSpan={4} className="py-3"><Empty text="Sem vendas." /></td></tr>}</tbody></table></div>
  );
}
function TableStock({ rows }) {
  return (
    <div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="py-2">Item</th><th>Atual</th><th>Minimo</th><th>Consumo/dia</th><th>Dias projetados</th><th>Status</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id} className="border-b border-gray-50"><td className="py-2">{r.name}</td><td>{Number(r.currentQty).toFixed(2)} {r.unit}</td><td>{Number(r.minQty).toFixed(2)}</td><td>{Number(r.avgDailyConsumption || 0).toFixed(2)}</td><td>{Number(r.projectedDaysLeft || 0).toFixed(1)}</td><td>{r.isCritical ? <span className="text-red-700">Critico</span> : <span className="text-emerald-700">OK</span>}</td></tr>)}{rows.length === 0 && <tr><td colSpan={6} className="py-3"><Empty text="Sem itens." /></td></tr>}</tbody></table></div>
  );
}
function TableOrders({ rows, onStatus }) {
  return (
    <div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="py-2">Fornecedor</th><th>Pedido</th><th>Entrega</th><th>Valor</th><th>Status</th><th>Acoes</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id} className="border-b border-gray-50"><td className="py-2">{r.supplierName}</td><td>{fmtDate(r.orderDate)}</td><td>{r.deliveryDate ? fmtDate(r.deliveryDate) : '-'}</td><td>{fmtCurrency(r.totalValue)}</td><td>{r.status}</td><td className="space-x-2"><button onClick={() => onStatus(r.id, 'SENT')} className="text-xs px-2 py-1 border rounded">Enviado</button><button onClick={() => onStatus(r.id, 'RECEIVED')} className="text-xs px-2 py-1 border rounded">Recebido</button></td></tr>)}{rows.length === 0 && <tr><td colSpan={6} className="py-3"><Empty text="Sem pedidos." /></td></tr>}</tbody></table></div>
  );
}

export default App;
