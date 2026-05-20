import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';

const OrderConfirmationPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const orderId = searchParams.get('orderId');

  useEffect(() => {
    if (!orderId) {
      navigate('/catalog');
      return;
    }

    const loadOrder = async () => {
      try {
        const { data } = await api.get(`/orders/${orderId}`);
        setOrder(data.order);
      } catch (error) {
        toast.error('No se pudo cargar el pedido');
        navigate('/catalog');
      } finally {
        setLoading(false);
      }
    };

    loadOrder();
  }, [orderId, navigate]);

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-brand-400">Cargando pedido...</div>;
  }

  if (!order) {
    return null;
  }

  return (
    <div className="min-h-screen bg-surface px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-8 shadow-soft">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-brand-400 text-sm uppercase tracking-[0.35em]">Confirmación</p>
              <h1 className="mt-4 text-4xl font-semibold">Pedido registrado</h1>
              <p className="mt-3 max-w-2xl text-slate-400">Tu pedido fue recibido y espera verificación del administrador.</p>
            </div>
            <button onClick={() => navigate('/catalog')} className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500">
              Volver al catálogo
            </button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Número de pedido</p>
              <p className="mt-3 text-xl font-semibold text-brand-400">{order.order_number}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Estado</p>
              <p className="mt-3 text-xl font-semibold text-white">{order.status}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Total pagado</p>
              <p className="mt-3 text-xl font-semibold text-brand-400">${Number(order.total).toFixed(2)}</p>
            </div>
          </div>

          <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <h2 className="text-2xl font-semibold">Resumen</h2>
            <p className="mt-2 text-slate-400">Tu pedido se registró correctamente. El administrador podrá ver el comprobante y verificar el pago.</p>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
