import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import {
  FileText, Download, Trash2, Lock,
  Search, Eye, X, MessageSquare,
  ChevronDown, ChevronUp, User
} from 'lucide-react';

const TYPE_COLORS = {
  lab_report: 'badge-blue',
  prescription: 'badge-red',
  imaging: 'badge-amber',
  discharge_summary: 'badge-green',
  consultation: 'badge-purple',
  vaccination: 'badge-green',
  other: '',
};

// ─── Diagnosis Card Component ─────────────────────────────────
const DiagnosisCard = ({ diagnosis }) => (
  <div className="p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-lg">
    <div className="flex items-start gap-2.5">
      <div className="w-7 h-7 rounded-full bg-emerald-500/10 flex items-center justify-center text-[10px] font-semibold text-emerald-400 flex-shrink-0 mt-0.5">
        {diagnosis.addedBy?.name?.charAt(0) || 'D'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div>
            <span className="text-xs font-medium text-emerald-300">
              {diagnosis.addedBy?.name || 'Doctor'}
            </span>
            {diagnosis.addedBy?.specialization && (
              <span className="text-[10px] text-slate-500 ml-1.5">
                · {diagnosis.addedBy.specialization}
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-600 flex-shrink-0">
            {new Date(diagnosis.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric', month: 'short', year: 'numeric'
            })}
            {diagnosis.updatedAt !== diagnosis.createdAt && (
              <span className="text-slate-700 ml-1">(edited)</span>
            )}
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
          {diagnosis.notes}
        </p>
      </div>
    </div>
  </div>
);

// ─── View Record Modal ────────────────────────────────────────
const ViewModal = ({ record, onClose }) => {
  const [fileData, setFileData] = useState(null);
  const [diagnoses, setDiagnoses] = useState([]);
  const [fileLoading, setFileLoading] = useState(true);
  const [diagLoading, setDiagLoading] = useState(true);
  const [showDiag, setShowDiag] = useState(true);

  // Fetch file and diagnoses in parallel
  useEffect(() => {
    // ✅ KEEP BOTH — they run in parallel
    const fetchFile = async () => {
      try {
        const { data } = await api.get(
          `/records/${record._id}/download?action=view`
        );
        setFileData(data.record);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Cannot decrypt file');
      } finally {
        setFileLoading(false);
      }
    };

    const fetchDiagnoses = async () => {
      try {
        const { data } = await api.get(
          `/doctors/records/${record._id}/diagnoses`
        );
        setDiagnoses(data.diagnoses || []);
      } catch {
        setDiagnoses([]);
      } finally {
        setDiagLoading(false);
      }
    };

    // Both run simultaneously — not one after the other
    fetchFile();
    fetchDiagnoses();
  }, [record._id]);

  const handleDownload = async () => {
    try {
      // ✅ Download uses /download endpoint — correctly logs "download"
      const { data } = await api.get(`/records/${record._id}/download`);
      const link = document.createElement('a');
      link.href = data.record.fileData;
      link.download = data.record.fileName || record.title;
      link.click();
      toast.success('File downloaded');
    } catch (err) {
      toast.error('Download failed');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5 flex-shrink-0">
          <div>
            <h3 className="font-semibold text-sm">{record.title}</h3>
            <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <Lock size={9} className="text-emerald-400" />
                AES-256 Decrypted
              </span>
              <span>{record.recordType?.replace('_', ' ')}</span>
              <span>{new Date(record.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={!fileData}
              className="p-2 rounded-lg bg-white/5 border border-white/8 hover:bg-white/10 transition-all disabled:opacity-40"
              title="Download"
            >
              <Download size={14} className="text-slate-400" />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 rounded-lg transition-all"
            >
              <X size={15} className="text-slate-400" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">

          {/* File Viewer */}
          <div className="bg-black/30 rounded-xl overflow-hidden min-h-[120px]">
            {fileLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-5 h-5 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin" />
              </div>
            ) : fileData ? (
              <>
                {fileData.mimeType?.startsWith('image/') ? (
                  <img
                    src={fileData.fileData}
                    alt={record.title}
                    className="max-w-full max-h-64 object-contain mx-auto block p-2"
                  />
                ) : fileData.mimeType === 'application/pdf' ? (
                  <iframe
                    src={fileData.fileData}
                    className="w-full h-64"
                    title={record.title}
                  />
                ) : (
                  <pre className="text-xs text-slate-300 p-4 overflow-auto max-h-48 whitespace-pre-wrap leading-relaxed">
                    {atob(fileData.fileData?.split(',')[1] || '')}
                  </pre>
                )}
              </>
            ) : (
              <div className="flex items-center justify-center h-24">
                <p className="text-slate-500 text-sm">Could not load file</p>
              </div>
            )}
          </div>

          {/* Diagnoses Section */}
          <div>
            {/* Section Header */}
            <button
              onClick={() => setShowDiag(!showDiag)}
              className="w-full flex items-center justify-between p-3 bg-white/3 rounded-xl hover:bg-white/5 transition-all mb-2"
            >
              <div className="flex items-center gap-2">
                <MessageSquare size={13} className="text-emerald-400" />
                <span className="text-sm font-medium">
                  Doctor Diagnoses
                </span>
                {!diagLoading && (
                  <span className="badge badge-green text-[10px]">
                    {diagnoses.length}
                  </span>
                )}
              </div>
              {showDiag
                ? <ChevronUp size={14} className="text-slate-500" />
                : <ChevronDown size={14} className="text-slate-500" />
              }
            </button>

            {showDiag && (
              <div className="space-y-2">
                {diagLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                  </div>
                ) : diagnoses.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 bg-white/2 rounded-lg">
                    <User size={13} className="text-slate-600" />
                    <p className="text-xs text-slate-600">
                      No doctor diagnoses yet for this record
                    </p>
                  </div>
                ) : (
                  diagnoses.map(diag => (
                    <DiagnosisCard key={diag._id} diagnosis={diag} />
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────
export default function MyRecords() {
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewingRecord, setViewingRecord] = useState(null);

  const fetchRecords = useCallback(async () => {
    try {
      const { data } = await api.get('/records/my-records');
      setRecords(data.records || []);
      setFiltered(data.records || []);
    } catch {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  // Filter whenever search or type changes
  useEffect(() => {
    let result = records;
    if (typeFilter !== 'all') {
      result = result.filter(r => r.recordType === typeFilter);
    }
    if (search.trim()) {
      result = result.filter(r =>
        r.title.toLowerCase().includes(search.toLowerCase())
      );
    }
    setFiltered(result);
  }, [search, typeFilter, records]);

  const handleDelete = async (record) => {
    if (!window.confirm(`Delete "${record.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/records/${record._id}`);
      toast.success('Record deleted');
      fetchRecords();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">My Medical Records</h1>
          <p className="page-subtitle">
            {records.length} records · All AES-256 encrypted · Only you control access
          </p>
        </div>
        <div className="badge badge-green flex items-center gap-1.5">
          <Lock size={11} /> All Encrypted
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        {/* Search */}
        <div className="flex items-center gap-2 flex-1 min-w-48 bg-slate-900 border border-white/5 rounded-xl px-3 py-2.5">
          <Search size={15} className="text-slate-500 flex-shrink-0" />
          <input
            type="text"
            className="bg-transparent outline-none text-sm text-slate-300 placeholder-slate-600 flex-1"
            placeholder="Search records by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')}>
              <X size={13} className="text-slate-500 hover:text-slate-300" />
            </button>
          )}
        </div>

        {/* Type Filter */}
        <div className="flex gap-1.5 flex-wrap">
          {[
            { value: 'all', label: 'All' },
            { value: 'lab_report', label: 'Lab' },
            { value: 'imaging', label: 'Imaging' },
            { value: 'prescription', label: 'Rx' },
            { value: 'discharge_summary', label: 'Discharge' },
            { value: 'consultation', label: 'Consult' },
          ].map(f => (
            <button
              key={f.value}
              onClick={() => setTypeFilter(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${typeFilter === f.value
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                : 'bg-white/5 text-slate-400 border border-white/5 hover:text-slate-300'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Count */}
      <p className="text-xs text-slate-600 mb-3">
        Showing {filtered.length} of {records.length} records
      </p>

      {/* Records List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 section-card">
          <FileText size={40} className="text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No records found</p>
          <p className="text-slate-600 text-sm mt-1">
            {search || typeFilter !== 'all'
              ? 'Try different filters'
              : 'Upload your first medical record'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(rec => (
            <div
              key={rec._id}
              className="flex items-center gap-4 p-4 bg-slate-900 border border-white/5 rounded-xl hover:border-white/10 transition-all"
            >
              {/* Icon */}
              <div className="w-9 h-9 bg-sky-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText size={16} className="text-sky-400" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium truncate">{rec.title}</p>
                  <span className={`badge text-[10px] ${TYPE_COLORS[rec.recordType] || 'badge-blue'} flex-shrink-0`}>
                    {rec.recordType?.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                  <span>{new Date(rec.createdAt).toLocaleDateString()}</span>
                  {rec.fileSize && (
                    <span>{(rec.fileSize / 1024).toFixed(1)} KB</span>
                  )}
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Lock size={9} /> AES-256
                  </span>
                  {rec.sharedWith?.length > 0 && (
                    <span className="text-purple-400">
                      Shared · {rec.sharedWith.length} doctor{rec.sharedWith.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* View Button */}
                <button
                  onClick={() => setViewingRecord(rec)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs hover:bg-sky-500/15 transition-all"
                  title="View record and diagnoses"
                >
                  <Eye size={12} />
                  View
                </button>

                {/* Delete */}
                <button
                  onClick={() => handleDelete(rec)}
                  className="p-2 rounded-lg hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 transition-all"
                  title="Delete"
                >
                  <Trash2 size={13} className="text-slate-500 hover:text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Modal */}
      {viewingRecord && (
        <ViewModal
          record={viewingRecord}
          onClose={() => setViewingRecord(null)}
        />
      )}
    </div>
  );
}