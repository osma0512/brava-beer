import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import AdminLayout from '../components/AdminLayout';

const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, logsRes] = await Promise.all([api.get('/beers/admin/users'), api.get('/beers/admin/inventory-logs')]);
      setUsers(usersRes.data);
      setLogs(logsRes.data);
    } catch (error) {
      toast.error('Fallo al cargar usuarios o registros');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <AdminLayout>
      <div className="grid gap-6">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Usuarios</p>
              <h2 className="mt-2 text-3xl font-semibold">Usuarios registrados</h2>
            </div>
            <span className="rounded-3xl bg-brand-400 px-4 py-2 text-sm font-semibold text-black">{users.length} miembros</span>
          </div>

          <div className="mt-8 overflow-x-auto rounded-[2rem] border border-white/10 bg-white/5">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm text-slate-300">
              <thead className="border-b border-white/10 bg-[#0d1119]">
                <tr>
                  <th className="px-4 py-4">Nombre</th>
                  <th className="px-4 py-4">Email</th>
                  <th className="px-4 py-4">Rol</th>
                  <th className="px-4 py-4">Registrado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-slate-500">Cargando usuarios...</td>
                  </tr>
                ) : users.length ? (
                  users.map((user) => (
                    <tr key={user.id} className="hover:bg-white/5 transition">
                      <td className="px-4 py-4 font-medium text-white">{user.name}</td>
                      <td className="px-4 py-4">{user.email}</td>
                      <td className="px-4 py-4">{user.role}</td>
                      <td className="px-4 py-4">{new Date(user.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-slate-400">No hay usuarios registrados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Inventario</p>
              <h2 className="mt-2 text-3xl font-semibold">Historial de inventario</h2>
            </div>
            <span className="rounded-3xl bg-white/5 px-4 py-2 text-sm text-slate-200">Últimas 100 acciones</span>
          </div>

          <div className="mt-8 overflow-x-auto rounded-[2rem] border border-white/10 bg-white/5">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm text-slate-300">
              <thead className="border-b border-white/10 bg-[#0d1119]">
                <tr>
                  <th className="px-4 py-4">Producto</th>
                  <th className="px-4 py-4">Tipo</th>
                  <th className="px-4 py-4">Acción</th>
                  <th className="px-4 py-4">Cambio</th>
                  <th className="px-4 py-4">Nota</th>
                  <th className="px-4 py-4">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-500">Cargando registros...</td>
                  </tr>
                ) : logs.length ? (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/5 transition">
                      <td className="px-4 py-4 font-medium text-white">{log.beer_name}</td>
                      <td className="px-4 py-4 uppercase tracking-[0.15em] text-xs text-slate-300">{log.action_type}</td>
                      <td className="px-4 py-4">{log.action}</td>
                      <td className="px-4 py-4">{log.change_amount}</td>
                      <td className="px-4 py-4">{log.note}</td>
                      <td className="px-4 py-4">{new Date(log.created_at).toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-400">No hay registros recientes.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.section>
      </div>
    </AdminLayout>
  );
};

export default AdminUsersPage;
