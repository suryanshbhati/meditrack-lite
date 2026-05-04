import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import {
  Users, UserCheck, UserX, ShieldCheck,
  Clock, CheckCircle, XCircle, AlertCircle,
  Stethoscope, Eye
} from 'lucide-react';

export default function AdminDashboard() {
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [approvedDoctors, setApprovedDoctors] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const navigate = useNavigate();

  // ─── Fetch all data ─────────────────────────────────────────
  const fetchData = async () => {
    try {
      const [pendingRes, approvedRes, usersRes] = await Promise.all([
        api.get('/admin/pending-doctors'),
        api.get('/admin/approved-doctors'),
        api.get('/admin/users'),
      ]);
      setPendingDoctors(pendingRes.data.doctors || []);
      setApprovedDoctors(approvedRes.data.doctors || []);
      setAllUsers(usersRes.data.users || []);
    } catch (err) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ─── Approve Doctor ─────────────────────────────────────────
  const handleApprove = async (doctorId, doctorName) => {
    setActionLoading(doctorId);
    try {
      await api.patch(`/admin/approve-doctor/${doctorId}`);
      toast.success(`Dr. ${doctorName} approved successfully`);
      fetchData(); // Refresh all data
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed');
    } finally {
      setActionLoading('');
    }
  };

  // ─── Reject Doctor ──────────────────────────────────────────
  const handleReject = async (doctorId, doctorName, licenseNumber) => {
    // Give admin common rejection reasons to choose from
    const reasons = [
      `Invalid license number format — "${licenseNumber}" is not a valid MCI number`,
      'License number not found in Medical Council of India records',
      'Specialization does not match license records',
      'Duplicate registration detected',
      'Incomplete or false information provided',
    ];

    const reasonsList = reasons
      .map((r, i) => `${i + 1}. ${r}`)
      .join('\n');

    const input = window.prompt(
      `Reject Dr. ${doctorName}?\n\nChoose a reason (type 1-5) or write custom:\n\n${reasonsList}`
    );

    if (!input) return; // Admin cancelled

    // Check if number was entered — use preset reason
    const reasonIndex = parseInt(input) - 1;
    const reason = (reasonIndex >= 0 && reasonIndex < reasons.length)
      ? reasons[reasonIndex]
      : input;

    setActionLoading(doctorId);
    try {
      await api.patch(`/admin/reject-doctor/${doctorId}`, { reason });
      toast.success(`Dr. ${doctorName} rejected — email sent`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    } finally {
      setActionLoading('');
    }
  };

  // ─── Suspend Approved Doctor ────────────────────────────────
  const handleSuspend = async (doctorId, doctorName) => {
    if (!window.confirm(`Suspend Dr. ${doctorName}? They will lose access immediately.`)) return;

    setActionLoading(doctorId);
    try {
      await api.patch(`/admin/reject-doctor/${doctorId}`, {
        reason: 'Suspended by admin'
      });
      toast.success(`Dr. ${doctorName} suspended`);
      fetchData();
    } catch (err) {
      toast.error('Suspension failed');
    } finally {
      setActionLoading('');
    }
  };

  // ─── Delete User ────────────────────────────────────────────
  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Permanently delete ${userName}? This cannot be undone.`)) return;

    setActionLoading(userId);
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success(`${userName} deleted`);
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
    </div>
  );

  // Compute stats
  const patients = allUsers.filter(u => u.role === 'patient');
  const doctors = allUsers.filter(u => u.role === 'doctor');

  return (
    <div>

      {/* ── Header ────────────────────────────────────────────── */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Admin Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          Manage doctor approvals and platform users
        </p>
      </div>

      {/* ── Stats Row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          {
            label: 'Total Users',
            value: allUsers.length,
            icon: Users,
            color: 'text-sky-400',
            bg: 'bg-sky-500/10',
          },
          {
            label: 'Patients',
            value: patients.length,
            icon: Users,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10',
          },
          {
            label: 'Approved Doctors',
            value: approvedDoctors.length,
            icon: UserCheck,
            color: 'text-purple-400',
            bg: 'bg-purple-500/10',
          },
          {
            label: 'Pending Approval',
            value: pendingDoctors.length,
            icon: Clock,
            color: 'text-amber-400',
            bg: 'bg-amber-500/10',
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500">{label}</span>
              <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center`}>
                <Icon size={15} className={color} />
              </div>
            </div>
            <div className={`text-2xl font-semibold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ──────────────────────────────────────────────── */}
      <div className="flex gap-2 mb-5">
        {[
          { key: 'pending', label: `Pending Doctors (${pendingDoctors.length})` },
          { key: 'approved', label: `Approved Doctors (${approvedDoctors.length})` },
          { key: 'users', label: `All Users (${allUsers.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab.key
                ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25'
                : 'bg-white/5 text-slate-400 border border-white/5 hover:text-slate-300'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: Pending Doctors ────────────────────────────── */}
      {activeTab === 'pending' && (
        <div className="section-card">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <Clock size={14} className="text-amber-400" />
            Doctors Awaiting Approval
          </h3>

          {pendingDoctors.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle size={36} className="text-emerald-500/30 mx-auto mb-3" />
              <p className="text-slate-400 font-medium">No pending approvals</p>
              <p className="text-slate-600 text-sm mt-1">
                All doctor registrations have been reviewed
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingDoctors.map(doctor => (
                <div
                  key={doctor._id}
                  className="flex items-start gap-4 p-4 bg-amber-500/3 border border-amber-500/15 rounded-xl"
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center text-sm font-semibold text-amber-400 flex-shrink-0">
                    {doctor.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{doctor.name}</p>
                      <span className="badge badge-amber text-[10px]">Pending</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Stethoscope size={11} />
                        {doctor.specialization || 'Not specified'}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <ShieldCheck size={11} />
                        License: {doctor.licenseNumber || 'Not provided'}
                      </div>
                      <div className="text-xs text-slate-500 col-span-2">
                        📧 {doctor.email}
                      </div>
                      <div className="text-xs text-slate-600 col-span-2">
                        Registered: {new Date(doctor.createdAt).toLocaleString()}
                      </div>
                    </div>

                    {/* Verification checklist */}
                    <div className="mt-3 p-3 bg-white/3 rounded-lg">
                      <p className="text-[10px] text-slate-500 mb-2 uppercase tracking-wider">
                        Admin Verification Checklist
                      </p>
                      <div className="grid grid-cols-2 gap-1">
                        {[
                          { check: doctor.licenseNumber?.startsWith('MCI-'), label: 'License format valid (MCI-XXXXX)' },
                          { check: doctor.specialization?.length > 0, label: 'Specialization provided' },
                          { check: doctor.name?.split(' ').length >= 2, label: 'Full name provided' },
                          { check: doctor.email?.includes('@'), label: 'Email provided' },
                        ].map(({ check, label }) => (
                          <div key={label} className="flex items-center gap-1.5 text-[11px]">
                            {check
                              ? <CheckCircle size={11} className="text-emerald-400 flex-shrink-0" />
                              : <XCircle size={11} className="text-red-400 flex-shrink-0" />
                            }
                            <span className={check ? 'text-slate-400' : 'text-red-400'}>
                              {label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleApprove(doctor._id, doctor.name)}
                      disabled={actionLoading === doctor._id}
                      className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg hover:bg-emerald-500/15 transition-all disabled:opacity-50"
                    >
                      {actionLoading === doctor._id ? (
                        <div className="w-3 h-3 border border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                      ) : (
                        <CheckCircle size={12} />
                      )}
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(doctor._id, doctor.name, doctor.licenseNumber)}
                      disabled={actionLoading === doctor._id}
                      className="flex items-center gap-1.5 px-3 py-2 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg hover:bg-red-500/15 transition-all disabled:opacity-50"
                    >
                      <XCircle size={12} />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: Approved Doctors ───────────────────────────── */}
      {activeTab === 'approved' && (
        <div className="section-card">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <UserCheck size={14} className="text-emerald-400" />
            Approved Doctors
          </h3>

          {approvedDoctors.length === 0 ? (
            <div className="text-center py-12">
              <Stethoscope size={36} className="text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400">No approved doctors yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {approvedDoctors.map(doctor => (
                <div
                  key={doctor._id}
                  className="flex items-center gap-3 p-3.5 bg-slate-800/50 border border-white/5 rounded-xl hover:border-white/10 transition-all"
                >
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-emerald-500/10 flex items-center justify-center text-xs font-semibold text-emerald-400 flex-shrink-0">
                    {doctor.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{doctor.name}</p>
                      <span className="badge badge-green text-[10px]">Approved</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {doctor.specialization} · {doctor.email} · License: {doctor.licenseNumber}
                    </p>
                  </div>

                  {/* Suspend Button */}
                  <button
                    onClick={() => handleSuspend(doctor._id, doctor.name)}
                    disabled={actionLoading === doctor._id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/8 border border-red-500/15 text-red-400 text-xs rounded-lg hover:bg-red-500/15 transition-all disabled:opacity-50"
                  >
                    {actionLoading === doctor._id ? (
                      <div className="w-3 h-3 border border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                    ) : (
                      <UserX size={12} />
                    )}
                    Suspend
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: All Users ──────────────────────────────────── */}
      {activeTab === 'users' && (
        <div className="section-card">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <Users size={14} className="text-sky-400" />
            All Platform Users
          </h3>

          {/* Table Header */}
          <div className="grid grid-cols-5 gap-3 px-3 py-2 bg-white/3 rounded-lg mb-2 text-[10px] text-slate-500 uppercase tracking-wider">
            <div>Name</div>
            <div>Email</div>
            <div>Role</div>
            <div>Status</div>
            <div>Action</div>
          </div>

          {/* Table Rows */}
          <div className="space-y-1">
            {allUsers.map(user => (
              <div
                key={user._id}
                className="grid grid-cols-5 gap-3 px-3 py-3 bg-white/2 border border-white/5 rounded-lg hover:border-white/10 transition-all items-center"
              >
                {/* Name */}
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold flex-shrink-0
                    ${user.role === 'admin' ? 'bg-purple-500/15 text-purple-400' :
                      user.role === 'doctor' ? 'bg-emerald-500/15 text-emerald-400' :
                        'bg-sky-500/15 text-sky-400'}
                  `}>
                    {user.name?.charAt(0)}
                  </div>
                  <span className="text-xs font-medium truncate">{user.name}</span>
                </div>

                {/* Email */}
                <div className="text-xs text-slate-500 truncate">{user.email}</div>

                {/* Role */}
                <div>
                  <span className={`badge text-[10px] capitalize
                    ${user.role === 'admin' ? 'badge-purple' :
                      user.role === 'doctor' ? 'badge-green' :
                        'badge-blue'}
                  `}>
                    {user.role}
                  </span>
                </div>

                {/* Status */}
                <div>
                  {user.isApproved ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400">
                      <CheckCircle size={10} /> Active
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] text-amber-400">
                      <AlertCircle size={10} /> Pending
                    </span>
                  )}
                </div>

                {/* Action */}
                <div>
                  {user.role !== 'admin' && (
                    <button
                      onClick={() => handleDeleteUser(user._id, user.name)}
                      disabled={actionLoading === user._id}
                      className="text-[11px] text-red-400/60 hover:text-red-400 transition-colors disabled:opacity-50"
                    >
                      {actionLoading === user._id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                  {user.role === 'admin' && (
                    <span className="text-[11px] text-slate-600">Protected</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}