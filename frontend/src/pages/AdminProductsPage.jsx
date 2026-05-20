import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../utils/api';
import AdminLayout from '../components/AdminLayout';

const defaultForm = {
  name: '',
  description: '',
  type: '',
  abv: 5.0,
  price: 5.0,
  stock: 0,
  image: '',
  available: true,
};

const AdminProductsPage = () => {
  const [beers, setBeers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [stockValue, setStockValue] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadBeers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/beers');
      setBeers(data);
    } catch (error) {
      toast.error('Error cargando inventario');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBeers();
  }, []);

  const resetForm = () => {
    setSelected(null);
    setForm(defaultForm);
    setStockValue('');
    setNote('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, available: !!form.available };
      if (selected) {
        await api.put(`/beers/${selected.id}`, payload);
        toast.success('Producto actualizado');
      } else {
        await api.post('/beers', payload);
        toast.success('Producto creado');
      }
      resetForm();
      loadBeers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error guardando producto');
    } finally {
      setSaving(false);
    }
  };

  const handleSelect = (beer) => {
    setSelected(beer);
    setForm({
      name: beer.name,
      description: beer.description,
      type: beer.type,
      abv: beer.abv,
      price: beer.price,
      stock: beer.stock,
      image: beer.image,
      available: beer.available === 1 || beer.available === true,
    });
    setStockValue('');
    setNote('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try {
      await api.delete(`/beers/${id}`);
      toast.success('Producto eliminado');
      loadBeers();
      if (selected?.id === id) resetForm();
    } catch (error) {
      toast.error('No se pudo eliminar');
    }
  };

  const handleStock = async (event) => {
    event.preventDefault();
    if (!selected) {
      toast.warning('Selecciona una cerveza para ajustar stock');
      return;
    }
    const parsedStock = Number(stockValue);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      toast.error('Escribe un valor de stock válido');
      return;
    }
    try {
      await api.put(`/beers/${selected.id}/stock`, { stock: parsedStock, note: note || 'Ajuste manual' });
      toast.success('Stock actualizado');
      loadBeers();
      setStockValue('');
      setNote('');
    } catch (error) {
      toast.error('No se pudo actualizar stock');
    }
  };

  return (
    <AdminLayout>
      <div className="grid gap-6 xl:grid-cols-[0.95fr_0.6fr]">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Inventario</p>
              <h2 className="mt-2 text-3xl font-semibold">Gestión de cervezas</h2>
            </div>
            <p className="rounded-3xl bg-brand-400 px-4 py-2 text-sm font-semibold text-black">{beers.length} productos</p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-[2rem] border border-white/10 bg-white/5">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm text-slate-300">
              <thead className="border-b border-white/10 bg-[#0d1119]">
                <tr>
                  <th className="px-4 py-4">Nombre</th>
                  <th className="px-4 py-4">Tipo</th>
                  <th className="px-4 py-4">Stock</th>
                  <th className="px-4 py-4">Precio</th>
                  <th className="px-4 py-4">Estado</th>
                  <th className="px-4 py-4">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-500">Cargando productos...</td>
                  </tr>
                ) : beers.length ? (
                  beers.map((beer) => (
                    <tr key={beer.id} className="hover:bg-white/5 transition">
                      <td className="px-4 py-4 font-medium text-white">{beer.name}</td>
                      <td className="px-4 py-4">{beer.type}</td>
                      <td className="px-4 py-4">{beer.stock}</td>
                      <td className="px-4 py-4">${Number(beer.price).toFixed(2)}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${beer.available ? 'bg-brand-400 text-black' : 'bg-white/10 text-slate-300'}`}>
                          {beer.available ? 'Disponible' : 'Desactivada'}
                        </span>
                      </td>
                      <td className="px-4 py-4 space-x-2">
                        <button onClick={() => handleSelect(beer)} className="rounded-2xl bg-white/5 px-3 py-2 text-sm text-slate-200 hover:bg-white/10">Editar</button>
                        <button onClick={() => handleDelete(beer.id)} className="rounded-2xl bg-red-500/10 px-3 py-2 text-sm text-red-300 hover:bg-red-500/20">Eliminar</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-400">No hay productos disponibles.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-[#111827] p-6 shadow-soft">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Formulario</p>
              <h2 className="mt-2 text-2xl font-semibold">Crear / editar</h2>
            </div>
            {selected && (
              <button onClick={resetForm} className="rounded-3xl bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10">Nuevo producto</button>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-4">
              <label className="block text-sm text-slate-300">
                Nombre
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
              </label>
              <label className="block text-sm text-slate-300">
                Descripción
                <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-2 h-24 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm text-slate-300">
                  Tipo
                  <input value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
                </label>
                <label className="block text-sm text-slate-300">
                  Imagen URL
                  <input value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-sm text-slate-300">
                  ABV
                  <input type="number" step="0.1" value={form.abv} onChange={(event) => setForm({ ...form, abv: Number(event.target.value) })} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
                </label>
                <label className="block text-sm text-slate-300">
                  Precio
                  <input type="number" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: Number(event.target.value) })} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
                </label>
                <label className="block text-sm text-slate-300">
                  Stock
                  <input type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: Number(event.target.value) })} className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" required />
                </label>
              </div>
              <label className="inline-flex items-center gap-3 text-sm text-slate-300">
                <input type="checkbox" checked={form.available} onChange={(event) => setForm({ ...form, available: event.target.checked })} className="h-5 w-5 rounded-lg border border-white/10 bg-[#090d16] text-brand-400 outline-none" />
                Disponible para venta
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={saving} className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60">
                {selected ? 'Actualizar producto' : 'Agregar producto'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-3xl bg-white/5 px-5 py-3 text-sm text-slate-200 hover:bg-white/10">
                Limpiar formulario
              </button>
            </div>
          </form>

          <div className="mt-8 rounded-[2rem] border border-white/10 bg-[#0d1119] p-5">
            <h3 className="text-lg font-semibold">Ajuste de stock rápido</h3>
            <p className="mt-2 text-sm text-slate-400">Selecciona una cerveza y actualiza el stock directamente desde aquí.</p>
            <form onSubmit={handleStock} className="mt-5 grid gap-4">
              <input type="number" placeholder="Stock total" value={stockValue} onChange={(event) => setStockValue(event.target.value)} className="w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" />
              <input type="text" placeholder="Nota de inventario" value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none focus:border-brand-400" />
              <button type="submit" className="rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500">
                Actualizar stock
              </button>
            </form>
          </div>
        </motion.section>
      </div>
    </AdminLayout>
  );
};

export default AdminProductsPage;
