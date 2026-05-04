import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import {
  FileText, Users, Eye, Brain,
  Upload, TrendingUp, Clock, Shield
} from 'lucide-react';

export default function PatientDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [recRes, logRes] = await Promise.all([
          api.get('/records/my-records'),
          api.get('/records/access-logs'),
        ]);
        setRecords(recRes.data.records || []);
        setLogs(logRes.data.logs || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  //const sharedCount = records.filter(r => r.sharedWith?.length > 0).length;
  // Count UNIQUE doctors across all shared records
  const uniqueDoctorIds = new Set();
  records.forEach(rec => {
    rec.sharedWith?.forEach(s => {
      // s.doctor can be populated object or plain string
      const docId = s.doctor?._id?.toString()
        || s.doctor?.toString();
      if (docId) uniqueDoctorIds.add(docId);
    });
  });
  const uniqueDoctorsCount = uniqueDoctorIds.size;

  // Count records uploaded in the CURRENT month
  const thisMonthCount = records.filter(rec => {
    const uploaded = new Date(rec.createdAt);
    const now = new Date();
    return (
      uploaded.getMonth() === now.getMonth() &&
      uploaded.getFullYear() === now.getFullYear()
    );
  }).length;

  const thisMonthBadge = thisMonthCount > 0
    ? `+${thisMonthCount} this month`
    : 'none this month';
  const recentLogs = logs.slice(0, 6);

  const actionColors = {
    upload: 'bg-sky-500/10 text-sky-400',
    view: 'bg-emerald-500/10 text-emerald-400',
    download: 'bg-amber-500/10 text-amber-400',
    share: 'bg-purple-500/10 text-purple-400',
    revoke: 'bg-red-500/10 text-red-400',
    search: 'bg-blue-500/10 text-blue-400',
    delete: 'bg-red-500/10 text-red-400',
  };

  const dotColors = {
    upload: 'bg-sky-400',
    view: 'bg-emerald-400',
    download: 'bg-amber-400',
    share: 'bg-purple-400',
    revoke: 'bg-red-400',
    search: 'bg-blue-400',
    delete: 'bg-red-400',
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="spinner w-6 h-6 border-sky-500" />
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">
            Good day, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            &nbsp;· All records are AES-256 encrypted
          </p>
        </div>
        <button
          onClick={() => navigate('/patient/upload')}
          className="btn-primary"
        >
          <Upload size={15} /> Upload Record
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Records', value: records.length, icon: FileText, color: 'text-sky-400', bg: 'bg-sky-500/10', badge: thisMonthBadge },
          { label: 'Shared With', value: uniqueDoctorsCount, icon: Users, color: 'text-emerald-400', bg: 'bg-emerald-500/10', badge: uniqueDoctorsCount === 1 ? '1 doctor' : `${uniqueDoctorsCount} doctors` },
          { label: 'Total Accesses', value: logs.length, icon: Eye, color: 'text-amber-400', bg: 'bg-amber-500/10', badge: 'all time' },
          { label: 'AI Model Accuracy', value: '92%', icon: Brain, color: 'text-purple-400', bg: 'bg-purple-500/10', badge: 'Decision Tree' },
        ].map(({ label, value, icon: Icon, color, bg, badge }) => (
          <div key={label} className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500">{label}</span>
              <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center`}>
                <Icon size={15} className={color} />
              </div>
            </div>
            <div className="text-2xl font-semibold mb-1">{value}</div>
            <span className={`badge ${bg} ${color}`}>{badge}</span>
          </div>
        ))}
      </div>

      {/* AI Strip */}
      <div className="flex items-center gap-4 p-4 bg-sky-500/5 border border-sky-500/20 rounded-xl mb-6">
        <div className="w-10 h-10 bg-sky-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
          <Brain size={20} className="text-sky-400" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">AI Doctor Recommendation</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Describe your symptoms and get specialist recommendations — your identity stays private
          </p>
        </div>
        <button
          onClick={() => navigate('/patient/ai-recommend')}
          className="btn-secondary text-sm px-4 py-2"
        >
          Try Now →
        </button>
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-2 gap-5">
        {/* Recent Records */}
        <div className="section-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-400">Recent Records</h3>
            <button
              onClick={() => navigate('/patient/records')}
              className="text-xs text-sky-400 hover:text-sky-300"
            >
              See all →
            </button>
          </div>

          {records.length === 0 ? (
            <div className="text-center py-8">
              <FileText size={32} className="text-slate-700 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No records yet</p>
              <button
                onClick={() => navigate('/patient/upload')}
                className="text-sky-400 text-xs mt-2 hover:text-sky-300"
              >
                Upload your first record →
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {records.slice(0, 5).map(rec => (
                <div
                  key={rec._id}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/3 transition-colors"
                >
                  <div className="w-8 h-8 bg-sky-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText size={14} className="text-sky-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{rec.title}</p>
                    <p className="text-xs text-slate-500">
                      {rec.recordType?.replace('_', ' ')} · {new Date(rec.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {rec.sharedWith?.length > 0 ? (
                    <span className="badge badge-green text-[10px]">Shared</span>
                  ) : (
                    <span className="badge text-[10px] bg-white/5 text-slate-500">Private</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Access Log */}
        <div className="section-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-400">Live Access Log</h3>
            <button
              onClick={() => navigate('/patient/logs')}
              className="text-xs text-sky-400 hover:text-sky-300"
            >
              Full log →
            </button>
          </div>

          {recentLogs.length === 0 ? (
            <div className="text-center py-8">
              <Clock size={32} className="text-slate-700 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No activity yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentLogs.map(log => (
                <div key={log._id} className="flex items-start gap-2.5">
                  <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${dotColors[log.action] || 'bg-slate-500'}`} />
                  <div>
                    <p className="text-xs leading-relaxed">
                      <span className="font-medium">
                        {log.accessedBy?.name || 'Unknown'}
                      </span>
                      {' '}{log.action}{' '}
                      {log.record?.title && (
                        <span className="text-slate-400">{log.record.title}</span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {new Date(log.createdAt).toLocaleString()}
                      {log.ipAddress && ` · IP: ${log.ipAddress}`}
                    </p>
                  </div>
                  <span className={`ml-auto badge text-[10px] ${actionColors[log.action] || 'bg-white/5 text-slate-500'} flex-shrink-0`}>
                    {log.action.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}