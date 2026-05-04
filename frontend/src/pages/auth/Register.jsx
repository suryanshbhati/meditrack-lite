import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Shield, UserPlus, AlertCircle } from 'lucide-react';

const SPECIALIZATIONS = [
  'Cardiologist', 'Neurologist', 'Dermatologist', 'Orthopedist',
  'Gastroenterologist', 'Pulmonologist', 'Psychiatrist', 'Endocrinologist',
  'Ophthalmologist', 'ENT Specialist', 'General Physician',
  'Gynecologist', 'Urologist', 'Rheumatologist', 'Oncologist',
];

export default function Register() {
  const [role, setRole] = useState('patient');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: '',
    specialization: '', licenseNumber: '',
  });
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Password strength
  const getStrength = (pass) => {
    if (pass.length === 0) return { level: 0, label: '', color: '' };
    if (pass.length < 6) return { level: 1, label: 'Weak', color: 'bg-red-500' };
    if (pass.length < 10) return { level: 2, label: 'Medium', color: 'bg-amber-500' };
    return { level: 3, label: 'Strong', color: 'bg-emerald-500' };
  };
  const strength = getStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      const data = await register({ ...form, role });

      if (role === 'doctor') {
        // ✅ Always go to login for doctors — no auto redirect
        toast.success(
          'Registration successful! Check your email for confirmation.',
          { duration: 5000 }
        );
        navigate('/login');
        return;
      }

      // Patient goes to dashboard
      toast.success(`Welcome to MediTrack, ${data.user.name}!`);
      navigate('/patient/dashboard');

    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-sky-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-sky-500 rounded-2xl mb-4 shadow-lg shadow-sky-500/25">
            <Shield size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold">Create Account</h1>
          <p className="text-slate-500 text-sm mt-1">Join MediTrack Lite today</p>
        </div>

        <div className="glass-card p-8">
          {/* Role Toggle */}
          <div className="flex gap-2 mb-6 p-1 bg-white/5 rounded-xl">
            {['patient', 'doctor'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${role === r
                    ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                    : 'text-slate-400 hover:text-slate-300'
                  }`}
              >
                {r === 'patient' ? '🩺 Patient' : '👨‍⚕️ Doctor'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                name="name"
                className="input-field"
                placeholder="Your full name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className="label">Email Address</label>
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
                  placeholder="Min 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password.length > 0 && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-all ${i <= strength.level ? strength.color : 'bg-white/10'
                          }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-slate-500">{strength.label} password</span>
                </div>
              )}
            </div>

            {/* Doctor-specific fields */}
            {role === 'doctor' && (
              <>
                <div>
                  <label className="label">Specialization</label>
                  <select
                    name="specialization"
                    className="input-field"
                    value={form.specialization}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select specialization</option>
                    {SPECIALIZATIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">License Number</label>
                  <input
                    type="text"
                    name="licenseNumber"
                    className="input-field"
                    placeholder="e.g. MCI-12345"
                    value={form.licenseNumber}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Doctor approval notice */}
                <div className="flex items-start gap-2.5 p-3 bg-amber-500/8 border border-amber-500/20 rounded-xl">
                  <AlertCircle size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-amber-300/80 leading-relaxed">
                    Doctor accounts require admin verification before activation.
                    You will be notified once approved.
                  </p>
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn-primary w-full"
              disabled={loading}
            >
              {loading ? (
                <><div className="spinner" /> Creating account...</>
              ) : (
                <><UserPlus size={15} /> Create Account</>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-sky-400 hover:text-sky-300">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}