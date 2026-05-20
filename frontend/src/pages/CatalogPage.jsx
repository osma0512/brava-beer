import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { useAuth } from '../utils/auth';
import { useCart } from '../utils/cart';

const typeOptions = ['Lager', 'IPA', 'Stout', 'Ale', 'Sour', 'Pilsner', 'Porter', 'NE IPA', 'Blonde Ale', 'Barley Wine'];

const getStockStatus = (beer) => {
  if (!beer.available || beer.stock === 0) return { label: 'Agotado', color: 'bg-red-500 text-white' };
  if (beer.stock <= 5) return { label: 'Pocas unidades', color: 'bg-yellow-400 text-black' };
  return { label: 'Disponible', color: 'bg-brand-400 text-black' };
};

const CatalogPage = () => {
  const { logout } = useAuth();
  const { items, addItem, removeItem, updateQuantity, clearCart, itemCount, subtotal, tax, total } = useCart();
  const [beers, setBeers] = useState([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(true);
  const navigate = useNavigate();

  const fetchBeers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/beers', { params: { search, type, available: true } });
      setBeers(data);
    } catch (error) {
      toast.error('No se pudieron cargar las cervezas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeers();
  }, [search, type]);

  useEffect(() => {
    const onFocus = () => fetchBeers();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const stockLow = useMemo(() => beers.filter((beer) => beer.stock > 0 && beer.stock <= 5).length, [beers]);

  const handleAddToCart = (beer) => {
    if (!beer.available || beer.stock === 0) {
      toast.error('Este producto está agotado');
      return;
    }
    addItem(beer, 1);
    toast.success(`${beer.name} añadido al carrito`);
  };

  return (
    <div className="min-h-screen bg-surface px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="rounded-[2rem] border border-white/10 bg-[#111827] p-8 shadow-soft">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-brand-400 text-sm uppercase tracking-[0.35em]">Brava Beer</p>
              <h1 className="mt-4 text-4xl font-semibold">Catálogo de cervezas premium</h1>
              <p className="mt-3 max-w-2xl text-slate-400">Explora nuestra selección de cervezas artesanales con notas únicas, stock actualizado y detalles completos.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button onClick={() => setCartOpen((current) => !current)} className="rounded-3xl bg-white/5 px-5 py-3 text-sm text-white transition hover:bg-white/10">
                Carrito ({itemCount})
              </button>
              <button onClick={logout} className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500">
                Cerrar sesión
              </button>
            </div>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div className="flex flex-wrap items-center gap-3 sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold">Selección disponible</h2>
                <p className="text-sm text-slate-400">Filtra por tipo o busca una cerveza específica.</p>
              </div>
              <div className="rounded-3xl bg-white/5 px-4 py-2 text-sm text-slate-300">Stock bajo: {stockLow}</div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar cerveza..."
                className="rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none transition focus:border-brand-400"
              />
              <select value={type} onChange={(event) => setType(event.target.value)} className="rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none transition focus:border-brand-400">
                <option value="">Todos los estilos</option>
                {typeOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="grid gap-4">
                {[...Array(4)].map((_, index) => (
                  <div key={index} className="h-28 animate-pulse rounded-[1.5rem] bg-white/5"></div>
                ))}
              </div>
            ) : beers.length ? (
              <div className="grid gap-6 lg:grid-cols-2">
                {beers.map((beer) => (
                  <motion.article key={beer.id} whileHover={{ y: -4 }} className="rounded-[1.75rem] border border-white/10 bg-[#0f1724] p-6 shadow-soft">
                    <div className="flex items-start gap-4">
                      <img src={beer.image} alt={beer.name} className="h-24 w-24 rounded-3xl object-cover" />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-brand-400 px-3 py-1 text-xs font-semibold text-black">{beer.type}</span>
                          <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300">ABV {beer.abv}%</span>
                        </div>
                        <h3 className="mt-4 text-xl font-semibold">{beer.name}</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-400">{beer.description}</p>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
                      <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black bg-white/5">
                        <span className={`h-2.5 w-2.5 rounded-full ${getStockStatus(beer).color.includes('bg-red') ? 'bg-red-500' : beer.stock <= 5 ? 'bg-yellow-400' : 'bg-brand-400'}`} />
                        {beer.stock} unidades
                      </span>
                      <span className="text-brand-400 font-semibold">${Number(beer.price).toFixed(2)}</span>
                    </div>
                    <button
                      onClick={() => handleAddToCart(beer)}
                      disabled={!beer.available || beer.stock === 0}
                      className={`mt-5 w-full rounded-3xl px-4 py-3 text-sm font-semibold text-black transition ${beer.stock === 0 ? 'bg-red-500 hover:bg-red-600 disabled:bg-red-500/60' : 'bg-brand-400 hover:bg-brand-500'} disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      {beer.stock === 0 ? 'Agotado' : 'Agregar al carrito'}
                    </button>
                  </motion.article>
                ))}
              </div>
            ) : (
              <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-8 text-center text-slate-300">No se encontraron cervezas con ese filtro.</div>
            )}
          </motion.div>

          <motion.aside initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">Carrito de compras</h2>
                <p className="mt-2 text-slate-400">Aquí verás tus selecciones antes de pagar.</p>
              </div>
              <button onClick={() => setCartOpen((current) => !current)} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.2em] text-slate-300 hover:bg-white/10">
                {cartOpen ? 'Ocultar' : 'Ver'}
              </button>
            </div>

            {cartOpen ? (
              <div className="mt-6 space-y-4">
                {items.length ? (
                  items.map((item) => (
                    <div key={item.id} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-white">{item.name}</p>
                          <p className="text-sm text-slate-400">${Number(item.price).toFixed(2)} x {item.quantity}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="rounded-2xl bg-white/5 px-3 py-2 text-sm transition hover:bg-white/10">-</button>
                          <span className="w-8 text-center text-sm">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="rounded-2xl bg-white/5 px-3 py-2 text-sm transition hover:bg-white/10">+</button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3 text-slate-400">
                        <span>Stock disponible: {item.stock}</span>
                        <button onClick={() => removeItem(item.id)} className="text-sm text-brand-400 underline">Eliminar</button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 p-8 text-center text-slate-400">Aún no hay productos en el carrito.</div>
                )}

                <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-slate-300">
                    <span>Impuesto simulado</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xl font-semibold text-white">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="grid gap-3">
                  <button onClick={() => navigate('/checkout')} disabled={!items.length} className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:bg-white/10">
                    Ir al checkout
                  </button>
                  <button onClick={clearCart} disabled={!items.length} className="rounded-3xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-slate-200 transition hover:border-brand-400 disabled:cursor-not-allowed disabled:opacity-50">
                    Vaciar carrito
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-5 text-slate-300">El carrito está oculto. Usa el botón para ver tus productos.</div>
            )}
          </motion.aside>
        </section>
      </div>
    </div>
  );
};

export default CatalogPage;
