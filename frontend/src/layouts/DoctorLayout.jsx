import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, FileText, PenLine,
  Eye, LogOut, Stethoscope
} from 'lucide-react';

const navItems = [
  { to: '/doctor/dashboard', icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/doctor/records',   icon: FileText,        label: 'Shared Records'  },
  { to: '/doctor/diagnoses', icon: PenLine,         label: 'My Diagnoses'    },
  { to: '/doctor/logs',      icon: Eye,             label: 'Access Log'      },
];

export default function DoctorLayout() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  const initials = user?.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'DR';

  return (
    <div className="flex min-h-screen bg-slate-950">
      {/* Sidebar */}
      <aside className="w-52 bg-slate-900 border-r border-white/5 flex flex-col px-2.5 py-4 flex-shrink-0 sticky top-0 h-screen">

        {/* Brand */}
        <div className="flex items-center gap-2.5 px-2 pb-4 mb-3 border-b border-white/5">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Stethoscope size={16} className="text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-none mb-1">MediTrack</div>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              Doctor
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-0.5 flex-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `nav-item ${isActive
                  ? 'bg-emerald-500/10 text-emerald-400 font-medium border-l-2 border-emerald-500'
                  : 'nav-item-inactive'
                }`
              }
            >
              <Icon size={15} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="mt-3 pt-3 border-t border-white/5">
          <div className="flex items-center gap-2 p-2 rounded-lg bg-white/3 mb-2">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center text-[11px] font-semibold text-emerald-400 flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium truncate">{user?.name}</div>
              <div className="text-[10px] text-slate-500 truncate">{user?.specialization}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full nav-item nav-item-inactive text-red-400/70 hover:text-red-400 hover:bg-red-500/5"
          >
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 overflow-auto min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}