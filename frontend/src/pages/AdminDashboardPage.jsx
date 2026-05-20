import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import AdminLayout from '../components/AdminLayout';

const metricItems = [
  { key: 'totalProducts', label: 'Productos totales', accent: 'bg-brand-400' },
  { key: 'productsOutOfStock', label: 'Agotados', accent: 'bg-white/10' },
  { key: 'lowStockProducts', label: 'Bajo stock', accent: 'bg-brand-500' },
  { key: 'registeredUsers', label: 'Usuarios registrados', accent: 'bg-white/10' },
  { key: 'simulatedSales', label: 'Ventas simuladas', accent: 'bg-brand-400' },
];

const AdminDashboardPage = () => {
  const [stats, setStats] = useState({ totalProducts: 0, productsOutOfStock: 0, lowStockProducts: 0, registeredUsers: 0, simulatedSales: 0 });
  const [beers, setBeers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [statsRes, beersRes] = await Promise.all([api.get('/beers/admin/stats'), api.get('/beers')]);
      setStats(statsRes.data);
      setBeers(beersRes.data);
    } catch (error) {
      toast.error('No se pudo cargar el dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const timer = window.setInterval(loadDashboard, 20000);
    return () => window.clearInterval(timer);
  }, []);

  const chartData = useMemo(
    () => beers.slice(0, 6).map((beer) => ({ name: beer.name, stock: beer.stock })),
    [beers]
  );

  return (
    <AdminLayout>
      <div className="grid gap-6">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Visión ejecutiva</p>
                <h2 className="mt-2 text-3xl font-semibold">Estadísticas en tiempo real</h2>
              </div>
              <span className="rounded-3xl bg-brand-400 px-4 py-2 text-sm font-semibold text-black">Panel empresarial</span>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {metricItems.map((item) => (
                <div key={item.key} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-500">{item.label}</p>
                  <p className="mt-4 text-3xl font-semibold text-white">{stats[item.key]}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Gráfica de stock</p>
                <h3 className="mt-2 text-2xl font-semibold">Inventario activo</h3>
              </div>
            </div>
            <div className="mt-6 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F4B400" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#F4B400" stopOpacity={0.08} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f1724', border: '1px solid rgba(148,163,184,0.18)' }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#F4B400' }} />
                  <Area type="monotone" dataKey="stock" stroke="#F4B400" fill="url(#colorStock)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Alertas</p>
              <h3 className="mt-2 text-2xl font-semibold">Productos con bajo stock</h3>
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, index) => (
                  <div key={index} className="h-20 rounded-3xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : beers.filter((beer) => beer.stock > 0 && beer.stock <= 5).length ? (
              beers.filter((beer) => beer.stock > 0 && beer.stock <= 5).map((beer) => (
                <div key={beer.id} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{beer.name}</p>
                      <p className="text-sm text-slate-400">Stock actual: {beer.stock}</p>
                    </div>
                    <span className="rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold uppercase text-black">Atención</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-slate-300">No hay alertas críticas de stock en este momento.</div>
            )}
          </div>
        </motion.div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboardPage;
