import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../utils/auth';

const adminNavItems = [
  { path: '/admin/dashboard', label: 'Dashboard' },
  { path: '/admin/products', label: 'Inventario' },
  { path: '/admin/orders', label: 'Pedidos' },
  { path: '/admin/users', label: 'Usuarios' },
];

const inventoryNavItems = [
  { path: '/inventory/dashboard', label: 'Dashboard' },
];

const AdminLayout = ({ children }) => {
  const location = useLocation();
  const { logout, user } = useAuth();
  const navItems = user?.role === 'INVENTORY_MANAGER' ? inventoryNavItems : adminNavItems;
  const titleLabel = user?.role === 'INVENTORY_MANAGER' ? 'Panel de Inventario' : 'Panel Admin';
  const subtitle = user?.role === 'INVENTORY_MANAGER' ? 'Encargado de inventario' : 'Administrador Brava Beer';

  return (
    <div className="min-h-screen bg-surface text-white">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="w-full lg:w-72 border-r border-border bg-[#0c121d] px-6 py-8">
          <div className="mb-10 flex items-center justify-between">
            <div>
              <p className="text-brand-400 text-sm uppercase tracking-[0.3em]">Brava Beer</p>
              <h1 className="mt-2 text-2xl font-semibold">{titleLabel}</h1>
            </div>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} className={`block rounded-3xl px-4 py-3 text-sm transition ${active ? 'bg-brand-500 text-black shadow-soft' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300 shadow-soft">
            <p className="text-brand-300 uppercase tracking-[0.2em]">Acceso</p>
            <p className="mt-3 font-semibold">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <button onClick={logout} className="mt-4 w-full rounded-2xl bg-brand-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-brand-500">
              Cerrar sesión
            </button>
          </div>
        </aside>

        <main className="flex-1 px-6 py-8 lg:px-10">
          <div className="flex flex-col gap-6">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm uppercase text-slate-500">Bienvenido de nuevo</p>
                  <h2 className="text-3xl font-semibold tracking-tight">{subtitle}</h2>
                </div>
              </div>
            </motion.div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
