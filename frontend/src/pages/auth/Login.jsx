import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Shield, Lock } from 'lucide-react';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      toast.success(`Welcome back, ${data.user.name}!`);
      if (data.user.role === 'admin') navigate('/admin/dashboard');
      else if (data.user.role === 'doctor') navigate('/doctor/dashboard');
      else navigate('/patient/dashboard');

    } catch (err) {
      const message = err.response?.data?.message || 'Login failed';

      // ✅ Show specific message for pending doctors
      if (message.includes('pending approval')) {
        toast(
          '⏳ Your account is pending admin approval. You will receive an email once verified.',
          {
            duration: 6000,
            style: {
              background: '#1e293b',
              color: '#fbbf24',
              border: '1px solid rgba(245,158,11,0.3)',
            }
          }
        );
      } else {
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-sky-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-sky-500 rounded-2xl mb-4 shadow-lg shadow-sky-500/25">
            <Shield size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold">MediTrack Lite</h1>
          <p className="text-slate-500 text-sm mt-1">Secure patient-driven health records</p>
        </div>

        {/* Card */}
        <div className="glass-card p-8">
          <h2 className="text-lg font-semibold mb-1">Sign in to your account</h2>
          <p className="text-slate-500 text-sm mb-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-sky-400 hover:text-sky-300">
              Register here
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                name="email"
                className="input-field"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  className="input-field pr-11"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full mt-2"
              disabled={loading}
            >
              {loading ? (
                <><div className="spinner" /> Signing in...</>
              ) : (
                <><Lock size={15} /> Sign In Securely</>
              )}
            </button>
          </form>

          {/* Security note */}
          <div className="mt-5 pt-5 border-t border-white/5">
            <div className="flex items-start gap-2">
              <Shield size={13} className="text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Protected with AES-256 encryption and JWT authentication.
                Your data is never stored in plaintext.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}