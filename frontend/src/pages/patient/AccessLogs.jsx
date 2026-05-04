import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Eye, Upload, Share2, Download, X, Search, Brain } from 'lucide-react';

const ACTION_CONFIG = {
  view: { icon: Eye, color: 'text-sky-400', bg: 'bg-sky-500/10', dot: 'bg-sky-400', label: 'VIEW' },
  upload: { icon: Upload, color: 'text-emerald-400', bg: 'bg-emerald-500/10', dot: 'bg-emerald-400', label: 'UPLOAD' },
  share: { icon: Share2, color: 'text-purple-400', bg: 'bg-purple-500/10', dot: 'bg-purple-400', label: 'SHARE' },
  download: { icon: Download, color: 'text-amber-400', bg: 'bg-amber-500/10', dot: 'bg-amber-400', label: 'DOWNLOAD' },
  revoke: { icon: X, color: 'text-red-400', bg: 'bg-red-500/10', dot: 'bg-red-400', label: 'REVOKE' },
  search: { icon: Search, color: 'text-blue-400', bg: 'bg-blue-500/10', dot: 'bg-blue-400', label: 'SEARCH' },
  delete: { icon: X, color: 'text-red-400', bg: 'bg-red-500/10', dot: 'bg-red-400', label: 'DELETE' },
};

export default function AccessLogs() {
  const [logs, setLogs] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const { data } = await api.get('/records/access-logs');
        setLogs(data.logs || []);
        setFiltered(data.logs || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  useEffect(() => {
    if (filter === 'all') { setFiltered(logs); return; }
    setFiltered(logs.filter(l => l.action === filter));
  }, [filter, logs]);

  // Group logs by date
  const grouped = filtered.reduce((acc, log) => {
    const date = new Date(log.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(log);
    return acc;
  }, {});

  const stats = {
    total: logs.length,
    unauthorized: logs.filter(l => !l.success).length,
    doctors: [...new Set(logs.filter(l => l.accessedByRole === 'doctor').map(l => l.accessedBy?._id))].length,
    downloads: logs.filter(l => l.action === 'download').length,
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Access Logs</h1>
        <p className="page-subtitle">
          Complete audit trail of every action on your medical records
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Events', value: stats.total, color: 'text-sky-400', bg: 'bg-sky-500/10' },
          { label: 'Unique Doctors', value: stats.doctors, color: 'text-purple-400', bg: 'bg-purple-500/10' },
          { label: 'Unauthorized', value: stats.unauthorized, color: 'text-red-400', bg: 'bg-red-500/10' },
          { label: 'Downloads', value: stats.downloads, color: 'text-amber-400', bg: 'bg-amber-500/10' },
        ].map(s => (
          <div key={s.label} className="stat-card flex items-center gap-3">
            <div className={`text-2xl font-semibold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'view', 'upload', 'share', 'download', 'revoke', 'search'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${filter === f
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                : 'bg-white/5 text-slate-400 border border-white/5 hover:text-slate-300'
              }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Timeline */}
      {Object.keys(grouped).length === 0 ? (
        <div className="text-center py-16 section-card">
          <Eye size={36} className="text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400">No activity logged yet</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([date, dayLogs]) => (
            <div key={date}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-2 rounded-full bg-slate-600" />
                <span className="text-xs text-slate-500 font-medium">{date}</span>
                <div className="flex-1 h-px bg-white/5" />
              </div>

              <div className="space-y-2 pl-4">
                {dayLogs.map(log => {
                  const config = ACTION_CONFIG[log.action] || ACTION_CONFIG.view;
                  const Icon = config.icon;
                  return (
                    <div
                      key={log._id}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all
                        ${log.success
                          ? 'bg-slate-900 border-white/5 hover:border-white/10'
                          : 'bg-red-500/3 border-red-500/15'
                        }`}
                    >
                      {/* Action icon */}
                      <div className={`w-8 h-8 ${config.bg} rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <Icon size={14} className={config.color} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">
                            {log.accessedBy?.name || 'Unknown'}
                          </span>
                          {' '}
                          <span className="text-slate-400">
                            {
                              {
                                view: 'viewed',
                                upload: 'uploaded',
                                download: 'downloaded',
                                share: 'shared',
                                revoke: 'revoked',
                                search: 'searched',
                                delete: 'deleted',
                              }[log.action] || log.action
                            }
                          </span>
                          {log.record && (
                            <> <span className="text-slate-300">{log.record.title}</span></>
                          )}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-600">
                          <span>{new Date(log.createdAt).toLocaleTimeString()}</span>
                          <span className="capitalize">{log.accessedByRole}</span>
                          {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                        </div>
                        {!log.success && log.notes && (
                          <p className="text-xs text-red-400 mt-1">{log.notes}</p>
                        )}
                      </div>

                      {/* Badge */}
                      <span className={`badge text-[10px] ${config.bg} ${config.color} flex-shrink-0`}>
                        {log.success ? config.label : 'DENIED'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}