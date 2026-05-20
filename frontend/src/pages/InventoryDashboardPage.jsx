import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import AdminLayout from '../components/AdminLayout';

const InventoryDashboardPage = () => {
  const [dashboard, setDashboard] = useState({
    totalModules: 0,
    totalProducts: 0,
    lowStockItems: 0,
    zeroStockItems: 0,
    transfers: 0,
  });
  const [stocks, setStocks] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [beers, setBeers] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reception, setReception] = useState({ beerId: '', receivedQuantity: '', distributions: [], note: '' });
  const [transfer, setTransfer] = useState({ beerId: '', fromModuleId: '', toModuleId: '', quantity: '', note: '' });
  const [loss, setLoss] = useState({ beerId: '', moduleId: '', quantity: '', note: '' });

  const refreshData = async () => {
    setLoading(true);
    try {
      const [dashboardRes, stocksRes, transferRes, modulesRes, beersRes] = await Promise.all([
        api.get('/inventory/dashboard'),
        api.get('/inventory/stocks'),
        api.get('/inventory/transfers'),
        api.get('/inventory/modules'),
        api.get('/beers'),
      ]);
      setDashboard(dashboardRes.data);
      setStocks(stocksRes.data);
      setTransfers(transferRes.data.slice(0, 8));
      setModules(modulesRes.data);
      setBeers(beersRes.data);
      setReception((prev) => ({ ...prev, distributions: modulesRes.data.map((module) => ({ moduleId: module.id, quantity: '' })) }));
    } catch (error) {
      toast.error('No se pudo cargar el panel de inventario');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleReceptionChange = (field, value) => {
    setReception((prev) => ({ ...prev, [field]: value }));
  };

  const handleDistributionChange = (moduleId, value) => {
    setReception((prev) => ({
      ...prev,
      distributions: prev.distributions.map((item) =>
        item.moduleId === moduleId ? { ...item, quantity: value } : item
      ),
    }));
  };

  const handleReceiveInventory = async (event) => {
    event.preventDefault();
    if (!reception.beerId || !reception.receivedQuantity) {
      return toast.error('Selecciona producto y cantidad recibida');
    }

    const receivedQuantity = Number(reception.receivedQuantity);
    const distributions = reception.distributions
      .filter((item) => Number(item.quantity) > 0)
      .map((item) => ({ moduleId: item.moduleId, quantity: Number(item.quantity) }));

    const distributedTotal = distributions.reduce((sum, item) => sum + item.quantity, 0);
    if (distributedTotal !== receivedQuantity) {
      return toast.error('La suma de las distribuciones debe coincidir con la cantidad recibida');
    }

    setSubmitting(true);
    try {
      await api.post('/inventory/reception', {
        beerId: Number(reception.beerId),
        receivedQuantity,
        distributions,
        note: reception.note,
      });
      toast.success('Recepción registrada correctamente');
      refreshData();
      setReception({ beerId: '', receivedQuantity: '', distributions: reception.distributions.map((item) => ({ ...item, quantity: '' })), note: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo registrar la recepción');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferStock = async (event) => {
    event.preventDefault();
    if (!transfer.beerId || !transfer.fromModuleId || !transfer.toModuleId || !transfer.quantity) {
      return toast.error('Completa los datos de la transferencia');
    }
    if (transfer.fromModuleId === transfer.toModuleId) {
      return toast.error('El módulo de origen y destino deben ser diferentes');
    }

    setSubmitting(true);
    try {
      await api.post('/inventory/transfer', {
        beerId: Number(transfer.beerId),
        fromModuleId: Number(transfer.fromModuleId),
        toModuleId: Number(transfer.toModuleId),
        quantity: Number(transfer.quantity),
        note: transfer.note,
      });
      toast.success('Transferencia registrada correctamente');
      refreshData();
      setTransfer({ beerId: '', fromModuleId: '', toModuleId: '', quantity: '', note: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo registrar la transferencia');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterLoss = async (event) => {
    event.preventDefault();
    if (!loss.beerId || !loss.moduleId || !loss.quantity) {
      return toast.error('Completa los datos de la pérdida');
    }

    setSubmitting(true);
    try {
      await api.post('/inventory/loss', {
        beerId: Number(loss.beerId),
        moduleId: Number(loss.moduleId),
        quantity: Number(loss.quantity),
        note: loss.note,
      });
      toast.success('Pérdida registrada correctamente');
      refreshData();
      setLoss({ beerId: '', moduleId: '', quantity: '', note: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo registrar la pérdida');
    } finally {
      setSubmitting(false);
    }
  };

  const distributionTotal = useMemo(
    () => reception.distributions.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [reception.distributions]
  );

  return (
    <AdminLayout>
      <div className="grid gap-6">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Inventario</p>
              <h1 className="mt-2 text-3xl font-semibold">Control de módulos y stock</h1>
            </div>
            <button onClick={refreshData} className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500">
              Actualizar
            </button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Módulos</p>
              <p className="mt-4 text-3xl font-semibold text-white">{dashboard.totalModules}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Productos en módulos</p>
              <p className="mt-4 text-3xl font-semibold text-white">{dashboard.totalProducts}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Transferencias</p>
              <p className="mt-4 text-3xl font-semibold text-white">{dashboard.transfers}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Items bajo stock</p>
              <p className="mt-4 text-3xl font-semibold text-white">{dashboard.lowStockItems}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Items sin stock</p>
              <p className="mt-4 text-3xl font-semibold text-white">{dashboard.zeroStockItems}</p>
            </div>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Stock por módulo</p>
              <h2 className="mt-2 text-2xl font-semibold">Inventario en tiempo real</h2>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-[2rem] border border-white/10 bg-white/5">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm text-slate-300">
              <thead className="border-b border-white/10 bg-[#0d1119]">
                <tr>
                  <th className="px-4 py-4">Módulo</th>
                  <th className="px-4 py-4">Producto</th>
                  <th className="px-4 py-4">Tipo</th>
                  <th className="px-4 py-4">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-slate-500">Cargando stock...</td>
                  </tr>
                ) : stocks.length ? (
                  stocks.map((item) => (
                    <tr key={item.id} className="hover:bg-white/5 transition">
                      <td className="px-4 py-4 font-medium text-white">{item.module_name}</td>
                      <td className="px-4 py-4">{item.beer_name}</td>
                      <td className="px-4 py-4">{item.type}</td>
                      <td className="px-4 py-4">{item.stock}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-slate-400">No hay inventario de módulos registrado.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.section>

        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.95fr]">
          <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div className="mb-6">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Operaciones</p>
              <h2 className="mt-2 text-2xl font-semibold">Recepción, transferencia y pérdidas</h2>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
                <h3 className="text-lg font-semibold text-white">Recepción</h3>
                <p className="mt-2 text-sm text-slate-400">Distribuye el lote recibido entre los módulos.</p>
                <form onSubmit={handleReceiveInventory} className="mt-4 space-y-4">
                  <label className="block text-sm text-slate-300">
                    Producto
                    <select value={reception.beerId} onChange={(event) => handleReceptionChange('beerId', event.target.value)} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none">
                      <option value="">Selecciona una cerveza</option>
                      {beers.map((beer) => (
                        <option key={beer.id} value={beer.id}>{beer.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm text-slate-300">
                    Cantidad recibida
                    <input type="number" min="1" value={reception.receivedQuantity} onChange={(event) => handleReceptionChange('receivedQuantity', event.target.value)} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" />
                  </label>
                  <div className="space-y-3">
                    <p className="text-sm text-slate-400">Distribuciones por módulo</p>
                    {reception.distributions.map((distribution) => (
                      <div key={distribution.moduleId} className="grid gap-3 rounded-3xl border border-white/10 bg-[#0f1724]/80 p-3 sm:grid-cols-[1.2fr_0.8fr] sm:items-center">
                        <div className="min-w-0 rounded-3xl bg-[#090d16] px-4 py-3 text-sm font-medium text-white shadow-sm shadow-black/20">
                          {modules.find((m) => m.id === distribution.moduleId)?.name || 'Módulo'}
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={distribution.quantity}
                          onChange={(event) => handleDistributionChange(distribution.moduleId, event.target.value)}
                          className="w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none placeholder:text-slate-500"
                          placeholder="Cantidad"
                        />
                      </div>
                    ))}
                    <p className="text-xs text-slate-400">Total distribuido: {distributionTotal} / {reception.receivedQuantity || 0}</p>
                  </div>
                  <label className="block text-sm text-slate-300">
                    Nota opcional
                    <input value={reception.note} onChange={(event) => handleReceptionChange('note', event.target.value)} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" placeholder="Descripción de la recepción" />
                  </label>
                  <button disabled={submitting} type="submit" className="w-full rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:opacity-50">
                    Registrar recepción
                  </button>
                </form>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
                <h3 className="text-lg font-semibold text-white">Transferencia</h3>
                <p className="mt-2 text-sm text-slate-400">Mueve stock entre módulos.</p>
                <form onSubmit={handleTransferStock} className="mt-4 space-y-4">
                  <label className="block text-sm text-slate-300">
                    Producto
                    <select value={transfer.beerId} onChange={(event) => setTransfer((prev) => ({ ...prev, beerId: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none">
                      <option value="">Selecciona una cerveza</option>
                      {beers.map((beer) => (
                        <option key={beer.id} value={beer.id}>{beer.name}</option>
                      ))}
                    </select>
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="block text-sm text-slate-300">
                      Origen
                      <select value={transfer.fromModuleId} onChange={(event) => setTransfer((prev) => ({ ...prev, fromModuleId: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none">
                        <option value="">Selecciona módulo</option>
                        {modules.map((module) => (
                          <option key={module.id} value={module.id}>{module.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm text-slate-300">
                      Destino
                      <select value={transfer.toModuleId} onChange={(event) => setTransfer((prev) => ({ ...prev, toModuleId: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none">
                        <option value="">Selecciona módulo</option>
                        {modules.map((module) => (
                          <option key={module.id} value={module.id}>{module.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="block text-sm text-slate-300">
                    Cantidad
                    <input type="number" min="1" value={transfer.quantity} onChange={(event) => setTransfer((prev) => ({ ...prev, quantity: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" />
                  </label>
                  <label className="block text-sm text-slate-300">
                    Nota opcional
                    <input value={transfer.note} onChange={(event) => setTransfer((prev) => ({ ...prev, note: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" placeholder="Descripción de la transferencia" />
                  </label>
                  <button disabled={submitting} type="submit" className="w-full rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:opacity-50">
                    Registrar transferencia
                  </button>
                </form>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
                <h3 className="text-lg font-semibold text-white">Pérdida</h3>
                <p className="mt-2 text-sm text-slate-400">Registra mermas o retiros no contables.</p>
                <form onSubmit={handleRegisterLoss} className="mt-4 space-y-4">
                  <label className="block text-sm text-slate-300">
                    Producto
                    <select value={loss.beerId} onChange={(event) => setLoss((prev) => ({ ...prev, beerId: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none">
                      <option value="">Selecciona una cerveza</option>
                      {beers.map((beer) => (
                        <option key={beer.id} value={beer.id}>{beer.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm text-slate-300">
                    Módulo
                    <select value={loss.moduleId} onChange={(event) => setLoss((prev) => ({ ...prev, moduleId: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none">
                      <option value="">Selecciona módulo</option>
                      {modules.map((module) => (
                        <option key={module.id} value={module.id}>{module.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm text-slate-300">
                    Cantidad
                    <input type="number" min="1" value={loss.quantity} onChange={(event) => setLoss((prev) => ({ ...prev, quantity: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" />
                  </label>
                  <label className="block text-sm text-slate-300">
                    Nota opcional
                    <input value={loss.note} onChange={(event) => setLoss((prev) => ({ ...prev, note: event.target.value }))} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" placeholder="Descripción de la pérdida" />
                  </label>
                  <button disabled={submitting} type="submit" className="w-full rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:opacity-50">
                    Registrar pérdida
                  </button>
                </form>
              </div>
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Historial</p>
              <h2 className="mt-2 text-2xl font-semibold">Últimas transferencias y movimientos</h2>
            </div>

            <div className="mt-6 overflow-x-auto rounded-[2rem] border border-white/10 bg-white/5">
              <table className="min-w-full divide-y divide-white/10 text-left text-sm text-slate-300">
                <thead className="border-b border-white/10 bg-[#0d1119]">
                  <tr>
                    <th className="px-4 py-4">Producto</th>
                    <th className="px-4 py-4">Acción</th>
                    <th className="px-4 py-4">Origen</th>
                    <th className="px-4 py-4">Destino</th>
                    <th className="px-4 py-4">Cantidad</th>
                    <th className="px-4 py-4">Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-slate-500">Cargando historial...</td>
                    </tr>
                  ) : transfers.length ? (
                    transfers.map((transferItem) => (
                      <tr key={transferItem.id} className="hover:bg-white/5 transition">
                        <td className="px-4 py-4 font-medium text-white">{transferItem.beer_name}</td>
                        <td className="px-4 py-4">{transferItem.transfer_type}</td>
                        <td className="px-4 py-4">{transferItem.from_module_name || 'Almacén'}</td>
                        <td className="px-4 py-4">{transferItem.to_module_name || 'Venta'}</td>
                        <td className="px-4 py-4">{transferItem.quantity}</td>
                        <td className="px-4 py-4">{transferItem.note || '-'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-slate-400">No hay movimientos recientes.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.section>
        </div>
      </div>
    </AdminLayout>
  );
};

export default InventoryDashboardPage;
