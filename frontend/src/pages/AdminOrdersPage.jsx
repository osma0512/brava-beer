import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import AdminLayout from '../components/AdminLayout';

const statusActions = {
  PENDING: 'PAID',
  PAID: 'VERIFIED',
  VERIFIED: 'VERIFIED',
};

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders/admin');
      setOrders(data);
    } catch (error) {
      toast.error('No se pudo cargar los pedidos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (orderId, currentStatus) => {
    const nextStatus = statusActions[currentStatus];
    if (!nextStatus || nextStatus === currentStatus) return;

    try {
      await api.put(`/orders/admin/${orderId}/status`, { status: nextStatus });
      toast.success(`Pedido actualizado a ${nextStatus}`);
      loadOrders();
    } catch (error) {
      const message = error?.response?.data?.message || 'No se pudo actualizar el estado';
      toast.error(message);
    }
  };

  return (
    <AdminLayout>
      <div className="grid gap-6">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Pedidos</p>
              <h1 className="mt-2 text-3xl font-semibold">Historial y verificación</h1>
            </div>
            <button onClick={loadOrders} className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500">
              Actualizar lista
            </button>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, index) => (
                <div key={index} className="h-24 rounded-3xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : orders.length ? (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5 sm:flex sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Pedido</p>
                    <p className="text-lg font-semibold text-white">{order.order_number}</p>
                    <p className="text-sm text-slate-400">Cliente: {order.customer}</p>
                    <p className="text-sm text-slate-400">Email: {order.customer_email}</p>
                  </div>
                  <div className="mt-4 space-y-3 text-right sm:mt-0 sm:w-72">
                    <div className="rounded-3xl border border-white/10 bg-[#0f1724] p-4">
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Total</p>
                      <p className="mt-2 text-xl font-semibold text-brand-400">${Number(order.total).toFixed(2)}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-white/5 px-3 py-2 text-sm text-slate-300">Estado: {order.status}</span>
                      <span className="rounded-full bg-white/5 px-3 py-2 text-sm text-slate-300">Pago: {order.payment_status}</span>
                    </div>
                    {order.proof_image && (
                      <a href={order.proof_image} target="_blank" rel="noreferrer" className="block rounded-3xl bg-brand-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-brand-500">
                        Ver comprobante
                      </a>
                    )}
                    <button
                      onClick={() => handleStatusChange(order.id, order.status)}
                      disabled={order.status === 'VERIFIED'}
                      className="w-full rounded-3xl bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {order.status === 'PENDING' ? 'Marcar como pagado' : order.status === 'PAID' ? 'Marcar como verificado' : 'Verificado'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-8 text-center text-slate-300">No hay pedidos registrados todavía.</div>
          )}
        </motion.section>
      </div>
    </AdminLayout>
  );
};

export default AdminOrdersPage;
