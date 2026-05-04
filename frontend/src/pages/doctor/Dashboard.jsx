import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  FileText, Users, PenLine, Lock,
  Eye, X, CheckCircle, MessageSquare,
  ChevronDown, ChevronUp, Edit3, Save,
  Download
} from 'lucide-react';

// ─── Single Diagnosis Item (editable by the author) ───────────
const DiagnosisItem = ({ diagnosis, currentDoctorId, onUpdate }) => {
  const [editing, setEditing] = useState(false);
  const [noteText, setNoteText] = useState(diagnosis.notes);
  const [saving, setSaving] = useState(false);

  const diagDoctorId = diagnosis.addedBy?._id?.toString()
    || diagnosis.addedBy?.id?.toString()
    || '';
  const currentDoctorIdStr = currentDoctorId?.toString() || '';

  const isAuthor = diagDoctorId !== '' &&
    currentDoctorIdStr !== '' &&
    diagDoctorId === currentDoctorIdStr;

  const handleSave = async () => {
    if (noteText.trim().length < 5) {
      toast.error('Write at least 5 characters');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put(
        `/doctors/diagnoses/${diagnosis._id}`,
        { notes: noteText.trim() }
      );
      toast.success('Diagnosis updated');
      setEditing(false);
      onUpdate(data.diagnosis); // Update parent state immediately
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-3 bg-white/3 border border-white/5 rounded-lg">
      <div className="flex items-start gap-2.5">
        {/* Avatar */}
        <div className="w-7 h-7 rounded-full bg-emerald-500/10 flex items-center justify-center text-[10px] font-semibold text-emerald-400 flex-shrink-0 mt-0.5">
          {diagnosis.addedBy?.name?.charAt(0) || 'D'}
        </div>

        <div className="flex-1 min-w-0">
          {/* Author info */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div>
              <span className="text-xs font-medium text-slate-200">
                {diagnosis.addedBy?.name || 'Doctor'}
              </span>
              {diagnosis.addedBy?.specialization && (
                <span className="text-[10px] text-slate-500 ml-1.5">
                  · {diagnosis.addedBy.specialization}
                </span>
              )}
              {isAuthor && (
                <span className="text-[10px] text-sky-400 ml-1.5">(You)</span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[10px] text-slate-600">
                {new Date(diagnosis.createdAt).toLocaleDateString()}
              </span>
              {/* Edit button — only for the author */}
              {isAuthor && !editing && (
                <button
                  onClick={() => setEditing(true)}
                  className="p-1 rounded hover:bg-white/10 transition-all"
                  title="Edit diagnosis"
                >
                  <Edit3 size={11} className="text-slate-500 hover:text-sky-400" />
                </button>
              )}
            </div>
          </div>

          {/* Notes — view or edit */}
          {editing ? (
            <div className="space-y-2">
              <textarea
                className="input-field resize-none text-xs"
                rows={4}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg hover:bg-emerald-500/15 transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <div className="w-3 h-3 border border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                  ) : (
                    <Save size={11} />
                  )}
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  onClick={() => { setEditing(false); setNoteText(diagnosis.notes); }}
                  className="px-3 py-1.5 bg-white/5 text-slate-400 text-xs rounded-lg hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
              {diagnosis.notes}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Main Doctor Dashboard ────────────────────────────────────
export default function DoctorDashboard() {
  const { user } = useAuth();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [selectedShare, setSelectedShare] = useState(null);

  // File viewer state
  const [viewData, setViewData] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Diagnosis state
  const [diagnoses, setDiagnoses] = useState([]);
  const [diagLoading, setDiagLoading] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [showDiag, setShowDiag] = useState(true);

  // Live stats — tracked locally to avoid page refresh
  const [diagnosisCount, setDiagnosisCount] = useState(0);

  // ─── Fetch shared records ─────────────────────────────────
  const fetchRecords = useCallback(async () => {
    try {
      const { data } = await api.get('/records/shared-with-me');
      setRecords(data.records || []);
    } catch {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Fetch stats once on mount ────────────────────────────
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/doctors/dashboard/stats');
        setDiagnosisCount(data.stats?.diagnosesAdded || 0);
      } catch {
        // Stats failure is non-critical
      }
    };
    fetchStats();
    fetchRecords();
  }, [fetchRecords]);

  // ─── Fetch diagnoses for selected record ──────────────────
  const fetchDiagnoses = useCallback(async (recordId) => {
    setDiagLoading(true);
    try {
      const { data } = await api.get(`/doctors/records/${recordId}/diagnoses`);
      setDiagnoses(data.diagnoses || []);
    } catch {
      setDiagnoses([]);
    } finally {
      setDiagLoading(false);
    }
  }, []);

  // ─── Select a record to view ──────────────────────────────
  const handleSelectRecord = async (rec) => {
    setSelected(rec);
    setNewNote('');
    setViewData(null);
    setDiagnoses([]);

    // Fetch file and diagnoses in parallel
    setViewLoading(true);
    fetchDiagnoses(rec._id);

    const myShare = getMyShare(rec);
    setSelectedShare(myShare || null);

    try {
      const { data } = await api.get(`/records/${rec._id}/download?action=view`);
      setViewData(data.record);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot access this record');
    } finally {
      setViewLoading(false);
    }
  };

  // ─── Add new diagnosis ────────────────────────────────────
  const handleAddDiagnosis = async () => {
    if (!selected) return;
    if (newNote.trim().length < 5) {
      toast.error('Write at least 5 characters');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post(
        `/doctors/records/${selected._id}/diagnosis`,
        { notes: newNote.trim() }
      );

      // ✅ Update diagnosis list immediately without page refresh
      const populated = await api.get(`/doctors/records/${selected._id}/diagnoses`);
      setDiagnoses(populated.data.diagnoses || []);

      // ✅ Update diagnosis count in real-time
      setDiagnosisCount(prev => prev + 1);

      setNewNote('');
      toast.success('Diagnosis added successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // ─── Handle diagnosis update from child ───────────────────
  const handleDiagnosisUpdate = useCallback((updatedDiag) => {
    setDiagnoses(prev =>
      prev.map(d => d._id === updatedDiag._id ? updatedDiag : d)
    );
  }, []);

  const handleDownload = async () => {
    if (!selected || !viewData) return;
    try {
      // Call without ?action=view so it logs "download"
      const { data } = await api.get(`/records/${selected._id}/download`);
      const link = document.createElement('a');
      link.href = data.record.fileData;
      link.download = data.record.fileName || selected.title;
      link.click();
      toast.success('File downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed');
    }
  };

  // ─── Find myShare for expiry check ───────────────────────
  const getMyShare = (rec) => {
    return rec.sharedWith?.find(s => {
      const id = s.doctor?._id?.toString() || s.doctor?.toString();
      return id === user?._id?.toString();
    });
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
    </div>
  );

  // Unique patients count
  const uniquePatients = [...new Set(
    records.map(r => r.patient?._id?.toString())
  )].length;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">
            Good day, {user?.name?.split(' ').slice(0, 2).join(' ')} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {user?.specialization} · Verified Doctor
          </p>
        </div>
        <div className="badge badge-green flex items-center gap-1.5">
          <CheckCircle size={11} /> Admin Verified
        </div>
      </div>

      {/* Access Warning */}
      <div className="flex items-start gap-3 p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl mb-6">
        <Eye size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-amber-300/80 leading-relaxed">
          You can only view records that patients have explicitly shared with you.
          Every access you make is logged and visible to the patient.
        </p>
      </div>

      {/* Stats — diagnosisCount updates in real-time */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          {
            label: 'Patients Sharing',
            value: uniquePatients,
            icon: Users,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10'
          },
          {
            label: 'Shared Records',
            value: records.length,
            icon: FileText,
            color: 'text-sky-400',
            bg: 'bg-sky-500/10'
          },
          {
            // ✅ Uses local state — updates instantly when diagnosis added
            label: 'Diagnoses Added',
            value: diagnosisCount,
            icon: PenLine,
            color: 'text-amber-400',
            bg: 'bg-amber-500/10'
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

      <div className="grid grid-cols-2 gap-5">

        {/* ── Left: Shared Records List ────────────────────── */}
        <div className="section-card">
          <h3 className="text-sm font-medium text-slate-400 mb-4">
            Shared Records ({records.length})
          </h3>

          {records.length === 0 ? (
            <div className="text-center py-10">
              <FileText size={32} className="text-slate-700 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No records shared with you yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {records.map(rec => {
                const myShare = getMyShare(rec);
                const isExpired = myShare?.accessExpiry &&
                  new Date(myShare.accessExpiry) < new Date();

                return (
                  <div
                    key={rec._id}
                    onClick={() => !isExpired && handleSelectRecord(rec)}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${isExpired
                      ? 'opacity-40 cursor-not-allowed border-white/5 bg-white/2'
                      : selected?._id === rec._id
                        ? 'border-emerald-500/35 bg-emerald-500/5 cursor-pointer'
                        : 'border-white/5 hover:border-white/15 bg-white/2 cursor-pointer'
                      }`}
                  >
                    <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText size={14} className="text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{rec.title}</p>
                      <p className="text-xs text-slate-500">
                        {rec.patient?.name} · {new Date(rec.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {isExpired ? (
                      <span className="badge badge-red text-[10px]">Expired</span>
                    ) : (
                      <span className="badge badge-green text-[10px]">Active</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Right: Record Viewer + Diagnoses ─────────────── */}
        <div className="section-card overflow-y-auto max-h-[700px]">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <Lock size={32} className="text-slate-700 mb-3" />
              <p className="text-slate-400 text-sm font-medium">Select a Record</p>
              <p className="text-slate-600 text-xs mt-1">
                Click a record on the left to view and add diagnosis
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              {/* Title bar */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-emerald-300 truncate">
                    📂 {selected.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Patient: {selected.patient?.name}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* ✅ Download button — only shows if canDownload is true */}
                  {selectedShare?.canDownload && viewData && (
                    <button
                      onClick={handleDownload}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs rounded-lg hover:bg-sky-500/15 transition-all"
                      title="Download record"
                    >
                      <Download size={12} />
                      Download
                    </button>
                  )}

                  {/* Access type badge */}
                  <span className={`badge text-[10px] ${selectedShare?.canDownload ? 'badge-amber' : 'badge-green'
                    }`}>
                    {selectedShare?.canDownload ? 'View + Download' : 'View Only'}
                  </span>

                  {/* Close button */}
                  <button
                    onClick={() => {
                      setSelected(null);
                      setViewData(null);
                      setDiagnoses([]);
                      setSelectedShare(null);
                    }}
                    className="p-1.5 hover:bg-white/5 rounded-lg transition-all"
                  >
                    <X size={14} className="text-slate-500" />
                  </button>
                </div>
              </div>

              {/* Record meta */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Record Type', value: selected.recordType?.replace('_', ' ') },
                  { label: 'Uploaded', value: new Date(selected.createdAt).toLocaleDateString() },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white/3 rounded-lg p-2.5">
                    <p className="text-[10px] text-slate-500 mb-0.5">{label}</p>
                    <p className="text-xs font-medium capitalize">{value}</p>
                  </div>
                ))}
              </div>

              {/* File Viewer */}
              <div className="bg-black/30 rounded-xl overflow-hidden">
                {viewLoading ? (
                  <div className="flex items-center justify-center h-28">
                    <div className="w-5 h-5 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                  </div>
                ) : viewData ? (
                  <>
                    {viewData.mimeType?.startsWith('image/') ? (
                      <img
                        src={viewData.fileData}
                        alt={viewData.title}
                        className="max-w-full max-h-40 object-contain mx-auto block p-2"
                      />
                    ) : viewData.mimeType === 'application/pdf' ? (
                      <iframe
                        src={viewData.fileData}
                        className="w-full h-40"
                        title={viewData.title}
                      />
                    ) : (
                      <pre className="text-xs text-slate-400 p-4 overflow-auto max-h-40 whitespace-pre-wrap">
                        {atob(viewData.fileData?.split(',')[1] || '')}
                      </pre>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center h-20">
                    <p className="text-slate-600 text-xs">Could not load file</p>
                  </div>
                )}
              </div>

              {/* ── Diagnoses Section ──────────────────────── */}
              <div>
                {/* Toggle header */}
                <button
                  onClick={() => setShowDiag(!showDiag)}
                  className="w-full flex items-center justify-between p-2.5 bg-white/3 rounded-xl hover:bg-white/5 transition-all mb-2"
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare size={13} className="text-emerald-400" />
                    <span className="text-sm font-medium">All Diagnoses</span>
                    {!diagLoading && (
                      <span className="badge badge-green text-[10px]">
                        {diagnoses.length}
                      </span>
                    )}
                  </div>
                  {showDiag
                    ? <ChevronUp size={13} className="text-slate-500" />
                    : <ChevronDown size={13} className="text-slate-500" />
                  }
                </button>

                {showDiag && (
                  <div className="space-y-2 mb-3">
                    {diagLoading ? (
                      <div className="flex items-center justify-center py-4">
                        <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                      </div>
                    ) : diagnoses.length === 0 ? (
                      <p className="text-xs text-slate-600 text-center py-3">
                        No diagnoses yet — be the first to add one
                      </p>
                    ) : (
                      diagnoses.map(diag => (
                        <DiagnosisItem
                          key={diag._id}
                          diagnosis={diag}
                          currentDoctorId={user?._id || user?.id}
                          onUpdate={handleDiagnosisUpdate}
                        />
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* ── Add New Diagnosis ──────────────────────── */}
              <div className="border-t border-white/5 pt-4">
                <label className="label flex items-center gap-1.5">
                  <PenLine size={11} /> Add Your Diagnosis
                </label>
                <textarea
                  className="input-field resize-none"
                  rows={4}
                  placeholder="Write your clinical diagnosis or notes here..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                />
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[11px] text-slate-600">
                    {newNote.length}/1000
                  </span>
                  <button
                    onClick={handleAddDiagnosis}
                    disabled={saving || newNote.trim().length < 5}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-lg hover:bg-emerald-500/15 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? (
                      <>
                        <div className="w-3 h-3 border border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <><PenLine size={13} /> Add Diagnosis</>
                    )}
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// import { useEffect, useState, useCallback } from 'react';
// import api from '../../api/axios';
// import toast from 'react-hot-toast';
// import { useAuth } from '../../context/AuthContext';
// import {
//   FileText, Users, PenLine, Lock,
//   Eye, X, CheckCircle, MessageSquare,
//   ChevronDown, ChevronUp, Edit3, Save,
//   Download
// } from 'lucide-react';

// // ─── Single Diagnosis Item (editable by the author) ───────────
// const DiagnosisItem = ({ diagnosis, currentDoctorId, onUpdate }) => {
//   const [editing, setEditing] = useState(false);
//   const [noteText, setNoteText] = useState(diagnosis.notes);
//   const [saving, setSaving] = useState(false);
//   const [selectedShare, setSelectedShare] = useState(null);

//   const diagDoctorId = diagnosis.addedBy?._id?.toString()
//     || diagnosis.addedBy?.id?.toString()
//     || '';
//   const currentDoctorIdStr = currentDoctorId?.toString() || '';

//   const isAuthor = diagDoctorId !== '' &&
//     currentDoctorIdStr !== '' &&
//     diagDoctorId === currentDoctorIdStr;

//   const handleSave = async () => {
//     if (noteText.trim().length < 5) {
//       toast.error('Write at least 5 characters');
//       return;
//     }
//     setSaving(true);
//     try {
//       const { data } = await api.put(
//         `/doctors/diagnoses/${diagnosis._id}`,
//         { notes: noteText.trim() }
//       );
//       toast.success('Diagnosis updated');
//       setEditing(false);
//       onUpdate(data.diagnosis); // Update parent state immediately
//     } catch (err) {
//       toast.error(err.response?.data?.message || 'Update failed');
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <div className="p-3 bg-white/3 border border-white/5 rounded-lg">
//       <div className="flex items-start gap-2.5">
//         {/* Avatar */}
//         <div className="w-7 h-7 rounded-full bg-emerald-500/10 flex items-center justify-center text-[10px] font-semibold text-emerald-400 flex-shrink-0 mt-0.5">
//           {diagnosis.addedBy?.name?.charAt(0) || 'D'}
//         </div>

//         <div className="flex-1 min-w-0">
//           {/* Author info */}
//           <div className="flex items-center justify-between gap-2 mb-1.5">
//             <div>
//               <span className="text-xs font-medium text-slate-200">
//                 {diagnosis.addedBy?.name || 'Doctor'}
//               </span>
//               {diagnosis.addedBy?.specialization && (
//                 <span className="text-[10px] text-slate-500 ml-1.5">
//                   · {diagnosis.addedBy.specialization}
//                 </span>
//               )}
//               {isAuthor && (
//                 <span className="text-[10px] text-sky-400 ml-1.5">(You)</span>
//               )}
//             </div>
//             <div className="flex items-center gap-2 flex-shrink-0">
//               <span className="text-[10px] text-slate-600">
//                 {new Date(diagnosis.createdAt).toLocaleDateString()}
//               </span>
//               {/* Edit button — only for the author */}
//               {isAuthor && !editing && (
//                 <button
//                   onClick={() => setEditing(true)}
//                   className="p-1 rounded hover:bg-white/10 transition-all"
//                   title="Edit diagnosis"
//                 >
//                   <Edit3 size={11} className="text-slate-500 hover:text-sky-400" />
//                 </button>
//               )}
//             </div>
//           </div>

//           {/* Notes — view or edit */}
//           {editing ? (
//             <div className="space-y-2">
//               <textarea
//                 className="input-field resize-none text-xs"
//                 rows={4}
//                 value={noteText}
//                 onChange={(e) => setNoteText(e.target.value)}
//                 autoFocus
//               />
//               <div className="flex gap-2">
//                 <button
//                   onClick={handleSave}
//                   disabled={saving}
//                   className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg hover:bg-emerald-500/15 transition-all disabled:opacity-50"
//                 >
//                   {saving ? (
//                     <div className="w-3 h-3 border border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
//                   ) : (
//                     <Save size={11} />
//                   )}
//                   {saving ? 'Saving...' : 'Save'}
//                 </button>
//                 <button
//                   onClick={() => { setEditing(false); setNoteText(diagnosis.notes); }}
//                   className="px-3 py-1.5 bg-white/5 text-slate-400 text-xs rounded-lg hover:bg-white/10 transition-all"
//                 >
//                   Cancel
//                 </button>
//               </div>
//             </div>
//           ) : (
//             <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
//               {diagnosis.notes}
//             </p>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

// // ─── Main Doctor Dashboard ────────────────────────────────────
// export default function DoctorDashboard() {
//   const { user } = useAuth();

//   const [records, setRecords] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [selected, setSelected] = useState(null);

//   // File viewer state
//   const [viewData, setViewData] = useState(null);
//   const [viewLoading, setViewLoading] = useState(false);

//   // Diagnosis state
//   const [diagnoses, setDiagnoses] = useState([]);
//   const [diagLoading, setDiagLoading] = useState(false);
//   const [newNote, setNewNote] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [showDiag, setShowDiag] = useState(true);

//   // Live stats — tracked locally to avoid page refresh
//   const [diagnosisCount, setDiagnosisCount] = useState(0);

//   // ─── Fetch shared records ─────────────────────────────────
//   const fetchRecords = useCallback(async () => {
//     try {
//       const { data } = await api.get('/records/shared-with-me');
//       setRecords(data.records || []);
//     } catch {
//       toast.error('Failed to load records');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   // ─── Fetch stats once on mount ────────────────────────────
//   useEffect(() => {
//     const fetchStats = async () => {
//       try {
//         const { data } = await api.get('/doctors/dashboard/stats');
//         setDiagnosisCount(data.stats?.diagnosesAdded || 0);
//       } catch {
//         // Stats failure is non-critical
//       }
//     };
//     fetchStats();
//     fetchRecords();
//   }, [fetchRecords]);

//   // ─── Fetch diagnoses for selected record ──────────────────
//   const fetchDiagnoses = useCallback(async (recordId) => {
//     setDiagLoading(true);
//     try {
//       const { data } = await api.get(`/doctors/records/${recordId}/diagnoses`);
//       setDiagnoses(data.diagnoses || []);
//     } catch {
//       setDiagnoses([]);
//     } finally {
//       setDiagLoading(false);
//     }
//   }, []);

//   // ─── Select a record to view ──────────────────────────────
//   const handleSelectRecord = async (rec) => {
//     setSelected(rec);
//     setNewNote('');
//     setViewData(null);
//     setDiagnoses([]);

//     // Fetch file and diagnoses in parallel
//     setViewLoading(true);
//     fetchDiagnoses(rec._id);

//     const myShare = getMyShare(rec);
//     setSelectedShare(myShare || null);

//     try {
//       const { data } = await api.get(`/records/${rec._id}/download?action=view`);
//       setViewData(data.record);
//     } catch (err) {
//       toast.error(err.response?.data?.message || 'Cannot access this record');
//     } finally {
//       setViewLoading(false);
//     }
//   };

//   // ─── Add new diagnosis ────────────────────────────────────
//   const handleAddDiagnosis = async () => {
//     if (!selected) return;
//     if (newNote.trim().length < 5) {
//       toast.error('Write at least 5 characters');
//       return;
//     }
//     setSaving(true);
//     try {
//       const { data } = await api.post(
//         `/doctors/records/${selected._id}/diagnosis`,
//         { notes: newNote.trim() }
//       );

//       // ✅ Update diagnosis list immediately without page refresh
//       const populated = await api.get(`/doctors/records/${selected._id}/diagnoses`);
//       setDiagnoses(populated.data.diagnoses || []);

//       // ✅ Update diagnosis count in real-time
//       setDiagnosisCount(prev => prev + 1);

//       setNewNote('');
//       toast.success('Diagnosis added successfully');
//     } catch (err) {
//       toast.error(err.response?.data?.message || 'Save failed');
//     } finally {
//       setSaving(false);
//     }
//   };

//   // ─── Handle diagnosis update from child ───────────────────
//   const handleDiagnosisUpdate = useCallback((updatedDiag) => {
//     setDiagnoses(prev =>
//       prev.map(d => d._id === updatedDiag._id ? updatedDiag : d)
//     );
//   }, []);

//   const handleDownload = async () => {
//     if (!selected || !viewData) return;
//     try {
//       // Call without ?action=view so it logs "download"
//       const { data } = await api.get(`/records/${selected._id}/download`);
//       const link = document.createElement('a');
//       link.href = data.record.fileData;
//       link.download = data.record.fileName || selected.title;
//       link.click();
//       toast.success('File downloaded');
//     } catch (err) {
//       toast.error(err.response?.data?.message || 'Download failed');
//     }
//   };

//   // ─── Find myShare for expiry check ───────────────────────
//   const getMyShare = (rec) => {
//     return rec.sharedWith?.find(s => {
//       const id = s.doctor?._id?.toString() || s.doctor?.toString();
//       return id === user?._id?.toString();
//     });
//   };

//   if (loading) return (
//     <div className="flex items-center justify-center h-64">
//       <div className="w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
//     </div>
//   );

//   // Unique patients count
//   const uniquePatients = [...new Set(
//     records.map(r => r.patient?._id?.toString())
//   )].length;

//   return (
//     <div>
//       {/* Header */}
//       <div className="flex items-center justify-between mb-6">
//         <div>
//           <h1 className="text-xl font-semibold">
//             Good day, {user?.name?.split(' ').slice(0, 2).join(' ')} 👋
//           </h1>
//           <p className="text-slate-500 text-sm mt-1">
//             {user?.specialization} · Verified Doctor
//           </p>
//         </div>
//         <div className="badge badge-green flex items-center gap-1.5">
//           <CheckCircle size={11} /> Admin Verified
//         </div>
//       </div>

//       {/* Access Warning */}
//       <div className="flex items-start gap-3 p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl mb-6">
//         <Eye size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
//         <p className="text-xs text-amber-300/80 leading-relaxed">
//           You can only view records that patients have explicitly shared with you.
//           Every access you make is logged and visible to the patient.
//         </p>
//       </div>

//       {/* Stats — diagnosisCount updates in real-time */}
//       <div className="grid grid-cols-3 gap-4 mb-6">
//         {[
//           {
//             label: 'Patients Sharing',
//             value: uniquePatients,
//             icon: Users,
//             color: 'text-emerald-400',
//             bg: 'bg-emerald-500/10'
//           },
//           {
//             label: 'Shared Records',
//             value: records.length,
//             icon: FileText,
//             color: 'text-sky-400',
//             bg: 'bg-sky-500/10'
//           },
//           {
//             // ✅ Uses local state — updates instantly when diagnosis added
//             label: 'Diagnoses Added',
//             value: diagnosisCount,
//             icon: PenLine,
//             color: 'text-amber-400',
//             bg: 'bg-amber-500/10'
//           },
//         ].map(({ label, value, icon: Icon, color, bg }) => (
//           <div key={label} className="stat-card">
//             <div className="flex items-center justify-between mb-3">
//               <span className="text-xs text-slate-500">{label}</span>
//               <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center`}>
//                 <Icon size={15} className={color} />
//               </div>
//             </div>
//             <div className={`text-2xl font-semibold ${color}`}>{value}</div>
//           </div>
//         ))}
//       </div>

//       <div className="grid grid-cols-2 gap-5">

//         {/* ── Left: Shared Records List ────────────────────── */}
//         <div className="section-card">
//           <h3 className="text-sm font-medium text-slate-400 mb-4">
//             Shared Records ({records.length})
//           </h3>

//           {records.length === 0 ? (
//             <div className="text-center py-10">
//               <FileText size={32} className="text-slate-700 mx-auto mb-2" />
//               <p className="text-slate-500 text-sm">No records shared with you yet</p>
//             </div>
//           ) : (
//             <div className="space-y-2">
//               {records.map(rec => {
//                 const myShare = getMyShare(rec);
//                 const isExpired = myShare?.accessExpiry &&
//                   new Date(myShare.accessExpiry) < new Date();

//                 return (
//                   <div
//                     key={rec._id}
//                     onClick={() => !isExpired && handleSelectRecord(rec)}
//                     className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${isExpired
//                       ? 'opacity-40 cursor-not-allowed border-white/5 bg-white/2'
//                       : selected?._id === rec._id
//                         ? 'border-emerald-500/35 bg-emerald-500/5 cursor-pointer'
//                         : 'border-white/5 hover:border-white/15 bg-white/2 cursor-pointer'
//                       }`}
//                   >
//                     <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
//                       <FileText size={14} className="text-emerald-400" />
//                     </div>
//                     <div className="flex-1 min-w-0">
//                       <p className="text-sm font-medium truncate">{rec.title}</p>
//                       <p className="text-xs text-slate-500">
//                         {rec.patient?.name} · {new Date(rec.createdAt).toLocaleDateString()}
//                       </p>
//                     </div>
//                     {isExpired ? (
//                       <span className="badge badge-red text-[10px]">Expired</span>
//                     ) : (
//                       <span className="badge badge-green text-[10px]">Active</span>
//                     )}
//                   </div>
//                 );
//               })}
//             </div>
//           )}
//         </div>

//         {/* ── Right: Record Viewer + Diagnoses ─────────────── */}
//         <div className="section-card overflow-y-auto max-h-[700px]">
//           {!selected ? (
//             <div className="flex flex-col items-center justify-center h-full text-center py-16">
//               <Lock size={32} className="text-slate-700 mb-3" />
//               <p className="text-slate-400 text-sm font-medium">Select a Record</p>
//               <p className="text-slate-600 text-xs mt-1">
//                 Click a record on the left to view and add diagnosis
//               </p>
//             </div>
//           ) : (
//             <div className="space-y-4">

//               {/* Title bar */}
//               <div className="flex items-center justify-between">
//                 <div>
//                   <h3 className="text-sm font-medium text-emerald-300 truncate">
//                     📂 {selected.title}
//                   </h3>
//                   <p className="text-[11px] text-slate-500 mt-0.5">
//                     Patient: {selected.patient?.name}
//                   </p>
//                 </div>

//                 <div className="flex items-center gap-2 flex-shrink-0">
//                   {/* ✅ Download button — only shows if canDownload is true */}
//                   {selectedShare?.canDownload && viewData && (
//                     <button
//                       onClick={handleDownload}
//                       className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs rounded-lg hover:bg-sky-500/15 transition-all"
//                       title="Download record"
//                     >
//                       <Download size={12} />
//                       Download
//                     </button>
//                   )}

//                   {/* Access type badge */}
//                   <span className={`badge text-[10px] ${selectedShare?.canDownload ? 'badge-amber' : 'badge-green'
//                     }`}>
//                     {selectedShare?.canDownload ? 'View + Download' : 'View Only'}
//                   </span>

//                   {/* Close button */}
//                   <button
//                     onClick={() => {
//                       setSelected(null);
//                       setViewData(null);
//                       setDiagnoses([]);
//                       setSelectedShare(null);
//                     }}
//                     className="p-1.5 hover:bg-white/5 rounded-lg transition-all"
//                   >
//                     <X size={14} className="text-slate-500" />
//                   </button>
//                 </div>
//               </div>

//               {/* Record meta */}
//               <div className="grid grid-cols-2 gap-2">
//                 {[
//                   { label: 'Record Type', value: selected.recordType?.replace('_', ' ') },
//                   { label: 'Uploaded', value: new Date(selected.createdAt).toLocaleDateString() },
//                 ].map(({ label, value }) => (
//                   <div key={label} className="bg-white/3 rounded-lg p-2.5">
//                     <p className="text-[10px] text-slate-500 mb-0.5">{label}</p>
//                     <p className="text-xs font-medium capitalize">{value}</p>
//                   </div>
//                 ))}
//               </div>

//               {/* File Viewer */}
//               <div className="bg-black/30 rounded-xl overflow-hidden">
//                 {viewLoading ? (
//                   <div className="flex items-center justify-center h-28">
//                     <div className="w-5 h-5 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
//                   </div>
//                 ) : viewData ? (
//                   <>
//                     {viewData.mimeType?.startsWith('image/') ? (
//                       <img
//                         src={viewData.fileData}
//                         alt={viewData.title}
//                         className="max-w-full max-h-40 object-contain mx-auto block p-2"
//                       />
//                     ) : viewData.mimeType === 'application/pdf' ? (
//                       <iframe
//                         src={viewData.fileData}
//                         className="w-full h-40"
//                         title={viewData.title}
//                       />
//                     ) : (
//                       <pre className="text-xs text-slate-400 p-4 overflow-auto max-h-40 whitespace-pre-wrap">
//                         {atob(viewData.fileData?.split(',')[1] || '')}
//                       </pre>
//                     )}
//                   </>
//                 ) : (
//                   <div className="flex items-center justify-center h-20">
//                     <p className="text-slate-600 text-xs">Could not load file</p>
//                   </div>
//                 )}
//               </div>

//               {/* ── Diagnoses Section ──────────────────────── */}
//               <div>
//                 {/* Toggle header */}
//                 <button
//                   onClick={() => setShowDiag(!showDiag)}
//                   className="w-full flex items-center justify-between p-2.5 bg-white/3 rounded-xl hover:bg-white/5 transition-all mb-2"
//                 >
//                   <div className="flex items-center gap-2">
//                     <MessageSquare size={13} className="text-emerald-400" />
//                     <span className="text-sm font-medium">All Diagnoses</span>
//                     {!diagLoading && (
//                       <span className="badge badge-green text-[10px]">
//                         {diagnoses.length}
//                       </span>
//                     )}
//                   </div>
//                   {showDiag
//                     ? <ChevronUp size={13} className="text-slate-500" />
//                     : <ChevronDown size={13} className="text-slate-500" />
//                   }
//                 </button>

//                 {showDiag && (
//                   <div className="space-y-2 mb-3">
//                     {diagLoading ? (
//                       <div className="flex items-center justify-center py-4">
//                         <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
//                       </div>
//                     ) : diagnoses.length === 0 ? (
//                       <p className="text-xs text-slate-600 text-center py-3">
//                         No diagnoses yet — be the first to add one
//                       </p>
//                     ) : (
//                       diagnoses.map(diag => (
//                         <DiagnosisItem
//                           key={diag._id}
//                           diagnosis={diag}
//                           currentDoctorId={user?._id || user?.id}
//                           onUpdate={handleDiagnosisUpdate}
//                         />
//                       ))
//                     )}
//                   </div>
//                 )}
//               </div>

//               {/* ── Add New Diagnosis ──────────────────────── */}
//               <div className="border-t border-white/5 pt-4">
//                 <label className="label flex items-center gap-1.5">
//                   <PenLine size={11} /> Add Your Diagnosis
//                 </label>
//                 <textarea
//                   className="input-field resize-none"
//                   rows={4}
//                   placeholder="Write your clinical diagnosis or notes here..."
//                   value={newNote}
//                   onChange={(e) => setNewNote(e.target.value)}
//                 />
//                 <div className="flex items-center justify-between mt-2">
//                   <span className="text-[11px] text-slate-600">
//                     {newNote.length}/1000
//                   </span>
//                   <button
//                     onClick={handleAddDiagnosis}
//                     disabled={saving || newNote.trim().length < 5}
//                     className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-lg hover:bg-emerald-500/15 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
//                   >
//                     {saving ? (
//                       <>
//                         <div className="w-3 h-3 border border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
//                         Saving...
//                       </>
//                     ) : (
//                       <><PenLine size={13} /> Add Diagnosis</>
//                     )}
//                   </button>
//                 </div>
//               </div>

//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }