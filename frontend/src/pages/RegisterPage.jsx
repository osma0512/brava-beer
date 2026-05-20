import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../utils/auth';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success('Registro exitoso');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo registrar');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-3xl rounded-[2rem] border border-white/10 bg-[#0f1724]/95 p-8 shadow-soft backdrop-blur-xl">
        <div className="mb-8 grid gap-6 md:grid-cols-2 md:items-end">
          <div className="space-y-3">
            <p className="text-brand-400 text-sm uppercase tracking-[0.28em]">Brava Beer</p>
            <h1 className="text-4xl font-semibold sm:text-5xl">Crea tu cuenta</h1>
            <p className="max-w-xl text-slate-400">Regístrate como usuario para explorar el catálogo o para habilitar permisos de administrador con credenciales predefinidas.</p>
          </div>
          <div className="rounded-[2rem] bg-[#111827] p-6 shadow-soft">
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Diseño moderno</p>
            <p className="mt-3 text-lg font-semibold">Panel administrativo</p>
            <p className="text-slate-500">Experiencia web premium</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block text-sm text-slate-300">
            Nombre completo
            <input
              type="text"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none transition focus:border-brand-400"
              required
            />
          </label>

          <label className="block text-sm text-slate-300">
            Correo electrónico
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none transition focus:border-brand-400"
              required
            />
          </label>

          <label className="block text-sm text-slate-300">
            Contraseña
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              className="mt-2 w-full rounded-3xl border border-white/10 bg-[#090d16] px-4 py-3 text-white outline-none transition focus:border-brand-400"
              required
            />
          </label>

          <button type="submit" disabled={submitting} className="w-full rounded-3xl bg-brand-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? 'Creando cuenta...' : 'Registrar cuenta'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-brand-300 hover:text-brand-100">
            Inicia sesión aquí
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
