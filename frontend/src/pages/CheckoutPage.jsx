import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { useCart } from '../utils/cart';
import qrImage from '../assets/nequi-qr.png';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { items, subtotal, tax, total, clearCart, itemCount } = useCart();
  const [proofFile, setProofFile] = useState(null);

  const validateCartStock = async () => {
    const { data: latestBeers } = await api.get('/beers');
    const beerMap = new Map(latestBeers.map((beer) => [beer.id, beer]));

    for (const item of items) {
      const beer = beerMap.get(item.id);
      if (!beer || !beer.available || beer.stock === 0) {
        toast.error(`Producto agotado: ${item.name}`);
        return false;
      }
      if (item.quantity > beer.stock) {
        toast.error(`No hay suficiente stock para ${item.name}`);
        return false;
      }
    }

    return true;
  };
  const [loading, setLoading] = useState(false);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      setProofFile(file);
    }
  };

  const handleCheckout = async () => {
    if (!items.length) {
      toast.error('Agrega productos antes de continuar');
      return;
    }

    setLoading(true);
    try {
      const valid = await validateCartStock();
      if (!valid) {
        setLoading(false);
        return;
      }

      const orderPayload = items.map((item) => ({ beerId: item.id, quantity: item.quantity }));
      const { data: newOrder } = await api.post('/orders', { items: orderPayload, taxRate: 0.1 });

      const formData = new FormData();
      if (proofFile) {
        formData.append('proof', proofFile);
      }

      await api.post(`/orders/${newOrder.id}/payment`, formData);

      clearCart();
      navigate(`/checkout/confirmation?orderId=${newOrder.id}`);
    } catch (error) {
      const message = error?.response?.data?.message || 'No se pudo procesar el pedido';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="rounded-[2rem] border border-white/10 bg-[#111827] p-8 shadow-soft">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-brand-400 text-sm uppercase tracking-[0.35em]">Checkout</p>
              <h1 className="mt-4 text-4xl font-semibold">Pago con Nequi</h1>
              <p className="mt-3 max-w-2xl text-slate-400">Confirma tu compra con un pago QR rápido y seguro. Adjunta el comprobante si lo deseas.</p>
            </div>
            <button onClick={() => navigate('/catalog')} className="rounded-3xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-slate-200 transition hover:border-brand-400 hover:text-white">
              Volver al catálogo
            </button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
          <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <h2 className="text-2xl font-semibold">Resumen del pedido</h2>
            <p className="mt-2 text-slate-400">Revisa las cantidades, el precio y la referencia antes de ir al pago.</p>

            <div className="mt-6 space-y-4">
              {items.length ? (
                items.map((item) => (
                  <div key={item.id} className="rounded-3xl border border-white/10 bg-white/5 p-4 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-lg font-semibold">{item.name}</p>
                      <p className="text-sm text-slate-400">{item.quantity} x ${Number(item.price).toFixed(2)}</p>
                    </div>
                    <div className="mt-4 text-right sm:mt-0">
                      <p className="text-sm text-slate-400">Sub total</p>
                      <p className="text-xl font-semibold text-brand-400">${(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 p-8 text-center text-slate-400">Tu carrito está vacío, agrega cervezas para continuar.</div>
              )}
            </div>

            <div className="mt-8 grid gap-3 rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
              <div className="flex items-center justify-between text-slate-300">
                <span>Productos</span>
                <span>{itemCount}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Impuesto simulado (10%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-xl font-semibold text-white">
                <span>Total a pagar</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-6 rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
              <label className="block text-sm font-semibold text-slate-200">Subir comprobante (opcional)</label>
              <input type="file" accept="image/*" onChange={handleFileChange} className="mt-3 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none" />
              {proofFile && <p className="mt-3 text-sm text-slate-400">Archivo listo: {proofFile.name}</p>}
            </div>

            <button
              onClick={handleCheckout}
              disabled={!items.length || loading}
              className="mt-6 w-full rounded-3xl bg-brand-400 px-5 py-4 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:bg-white/10"
            >
              {loading ? 'Procesando pago...' : 'Ya realicé el pago'}
            </button>
          </motion.section>

          <motion.aside initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div className="rounded-[1.5rem] bg-white/5 p-5 text-center">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Pago QR Nequi</p>
              <h3 className="mt-4 text-3xl font-semibold">Escanea y paga</h3>
            </div>
            <div className="mt-6 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0f1724] p-6 text-center">
              <img src={qrImage} alt="QR Nequi" className="mx-auto max-h-72 object-contain" />
            </div>
            <div className="mt-6 space-y-4">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-400">Referencia de pago</p>
                <p className="mt-2 text-xl font-semibold text-brand-400">NEQUI-BRAVA</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-400">Valor exacto</p>
                <p className="mt-2 text-2xl font-semibold">${total.toFixed(2)}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5 text-left text-slate-300">
                <p className="font-semibold">Instrucciones</p>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6">
                  <li>Abre Nequi y escanea el QR.</li>
                  <li>Envía el valor exacto y la referencia mostrada.</li>
                  <li>Si lo deseas, adjunta el comprobante aquí.</li>
                  <li>Presiona “Ya realicé el pago” para terminar tu compra.</li>
                </ol>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
