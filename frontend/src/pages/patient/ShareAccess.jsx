import { useEffect, useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Search, Share2, UserCheck, AlertCircle, CheckCircle } from 'lucide-react';

export default function ShareAccess() {
  const [doctors,      setDoctors]      = useState([]);
  const [records,      setRecords]      = useState([]);
  const [docSearch,    setDocSearch]    = useState('');
  const [filteredDocs, setFilteredDocs] = useState([]);
  const [selectedDoc,  setSelectedDoc]  = useState(null);
  const [selectedRecs, setSelectedRecs] = useState([]);
  const [canDownload,  setCanDownload]  = useState(false);
  const [accessExpiry, setAccessExpiry] = useState('');
  const [loading,      setLoading]      = useState(false);
  const [sharedList,   setSharedList]   = useState([]);
  const [revoking,     setRevoking]     = useState(''); // tracks which item is being revoked

  // ─── Fetch doctors and records ─────────────────────────────
  const fetchAll = async () => {
    try {
      const [docRes, recRes] = await Promise.all([
        api.get('/doctors'),
        api.get('/records/my-records'),
      ]);
      setDoctors(docRes.data.doctors     || []);
      setFilteredDocs(docRes.data.doctors || []);
      setRecords(recRes.data.records     || []);
      buildSharedList(recRes.data.records || []);
    } catch {
      toast.error('Failed to load data');
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ─── Build shared list from records ────────────────────────
  // Now sharedWith.doctor is a populated object { _id, name, email, specialization }
  // because we added populate in getMyRecords backend
  const buildSharedList = (recs) => {
    const list = [];
    recs.forEach(rec => {
      rec.sharedWith?.forEach(sharing => {
        list.push({ record: rec, sharing });
      });
    });
    setSharedList(list);
  };

  // ─── Doctor search filter ───────────────────────────────────
  useEffect(() => {
    if (!docSearch.trim()) {
      setFilteredDocs(doctors);
      return;
    }
    const q = docSearch.toLowerCase();
    setFilteredDocs(doctors.filter(d =>
      d.name.toLowerCase().includes(q) ||
      d.specialization?.toLowerCase().includes(q)
    ));
  }, [docSearch, doctors]);

  // ─── Toggle record selection ────────────────────────────────
  const toggleRecord = (recId) => {
    setSelectedRecs(prev =>
      prev.includes(recId)
        ? prev.filter(id => id !== recId)
        : [...prev, recId]
    );
  };

  // ─── Share records with selected doctor ─────────────────────
  const handleShare = async () => {
    if (!selectedDoc)              { toast.error('Select a doctor');            return; }
    if (selectedRecs.length === 0) { toast.error('Select at least one record'); return; }

    setLoading(true);
    try {
      await Promise.all(
        selectedRecs.map(recId =>
          api.post(`/records/${recId}/share`, {
            doctorId:     selectedDoc._id,
            canDownload,
            accessExpiry: accessExpiry || undefined,
          })
        )
      );

      toast.success(`${selectedRecs.length} record(s) shared with ${selectedDoc.name}`);

      // Reset form
      setSelectedDoc(null);
      setSelectedRecs([]);
      setCanDownload(false);
      setAccessExpiry('');

      // Refresh records to update shared list
      await fetchAll();

    } catch (err) {
      toast.error(err.response?.data?.message || 'Share failed');
    } finally {
      setLoading(false);
    }
  };

  // ─── Revoke doctor access ───────────────────────────────────
  const handleRevoke = async (recordId, doctor) => {
    // ✅ FIX: Get doctor ID correctly
    // After populate fix, doctor is an object { _id, name, ... }
    // But guard against both cases (object or plain string)
    const doctorId = doctor?._id?.toString() || doctor?.toString();

    if (!doctorId || doctorId === 'undefined') {
      toast.error('Invalid doctor ID — cannot revoke');
      return;
    }

    // Use recordId+doctorId as unique key to track loading state
    const revokeKey = `${recordId}-${doctorId}`;
    setRevoking(revokeKey);

    try {
      await api.delete(`/records/${recordId}/revoke/${doctorId}`);
      toast.success('Access revoked successfully');

      // Refresh to update the shared list immediately
      await fetchAll();

    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to revoke access');
    } finally {
      setRevoking('');
    }
  };

  // ─── Get doctor initials for avatar ────────────────────────
  const getInitials = (doctor) => {
    if (!doctor) return 'D';
    const name = typeof doctor === 'object' ? doctor.name : '';
    return name
      ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
      : 'D';
  };

  // ─── Get doctor display name ────────────────────────────────
  const getDoctorName = (doctor) => {
    if (!doctor) return 'Unknown Doctor';
    return typeof doctor === 'object' ? doctor.name : 'Unknown Doctor';
  };

  // ─── Get doctor ID safely ──────────────────────────────────
  const getDoctorId = (doctor) => {
    if (!doctor) return null;
    return typeof doctor === 'object' ? doctor._id : doctor;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Share Access</h1>
        <p className="page-subtitle">
          Selectively grant doctors access to specific records. Revoke anytime.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-5">

        {/* ── Left — Share New Record ──────────────────────── */}
        <div className="section-card space-y-5">
          <h3 className="text-sm font-medium text-slate-300 flex items-center gap-2">
            <Share2 size={14} className="text-sky-400" /> Share New Record
          </h3>

          {/* Doctor Search */}
          <div>
            <label className="label">Search Doctor</label>
            <div className="flex items-center gap-2 bg-white/5 border border-white/8 rounded-xl px-3 py-2.5 mb-2">
              <Search size={14} className="text-slate-500" />
              <input
                type="text"
                className="bg-transparent outline-none text-sm text-slate-300 placeholder-slate-600 flex-1"
                placeholder="Search by name or specialization..."
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {filteredDocs.map(doc => (
                <div
                  key={doc._id}
                  onClick={() => setSelectedDoc(doc)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
                    selectedDoc?._id === doc._id
                      ? 'bg-sky-500/10 border border-sky-500/25'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-sky-500/15 flex items-center justify-center text-[11px] font-semibold text-sky-400 flex-shrink-0">
                    {doc.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doc.name}</p>
                    <p className="text-xs text-slate-500">{doc.specialization}</p>
                  </div>
                  {selectedDoc?._id === doc._id && (
                    <CheckCircle size={14} className="text-sky-400 flex-shrink-0" />
                  )}
                </div>
              ))}
              {filteredDocs.length === 0 && (
                <p className="text-xs text-slate-600 text-center py-3">No doctors found</p>
              )}
            </div>
          </div>

          {/* Record Selection */}
          <div>
            <label className="label">Select Records to Share</label>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {records.map(rec => (
                <label
                  key={rec._id}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
                    selectedRecs.includes(rec._id)
                      ? 'bg-sky-500/8 border border-sky-500/20'
                      : 'hover:bg-white/3 border border-transparent'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedRecs.includes(rec._id)}
                    onChange={() => toggleRecord(rec._id)}
                    className="accent-sky-500 w-3.5 h-3.5"
                  />
                  <span className="text-sm flex-1 truncate">{rec.title}</span>
                  <span className="badge badge-blue text-[10px]">
                    {rec.recordType?.replace('_', ' ')}
                  </span>
                </label>
              ))}
              {records.length === 0 && (
                <p className="text-xs text-slate-600 text-center py-3">No records uploaded yet</p>
              )}
            </div>
          </div>

          {/* Access Expiry */}
          <div>
            <label className="label">Access Expiry (optional)</label>
            <input
              type="date"
              className="input-field"
              value={accessExpiry}
              onChange={(e) => setAccessExpiry(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Allow Download Toggle */}
          <div className="flex items-center justify-between p-3 bg-white/3 rounded-lg">
            <div>
              <p className="text-sm">Allow Download</p>
              <p className="text-xs text-slate-500">Doctor can download the decrypted file</p>
            </div>
            <button
              type="button"
              onClick={() => setCanDownload(!canDownload)}
              className={`w-10 h-5 rounded-full transition-all relative flex-shrink-0 ${
                canDownload ? 'bg-sky-500' : 'bg-white/10'
              }`}
            >
              <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-[3px] transition-all ${
                canDownload ? 'left-5' : 'left-[3px]'
              }`} />
            </button>
          </div>

          {/* Info note */}
          <div className="flex items-start gap-2 p-3 bg-amber-500/5 border border-amber-500/15 rounded-lg">
            <AlertCircle size={13} className="text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-300/70 leading-relaxed">
              Sharing grants decryption permission only. The encrypted file stays on
              the server — nothing is physically sent to the doctor.
            </p>
          </div>

          {/* Share Button */}
          <button
            onClick={handleShare}
            className="btn-primary w-full"
            disabled={loading || !selectedDoc || selectedRecs.length === 0}
          >
            {loading ? (
              <><div className="spinner" /> Sharing...</>
            ) : (
              <><UserCheck size={15} />
                Grant Access{selectedDoc ? ` to ${selectedDoc.name.split(' ')[0]}` : ''}</>
            )}
          </button>
        </div>

        {/* ── Right — Currently Shared With ───────────────── */}
        <div className="section-card">
          <h3 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
            <UserCheck size={14} className="text-emerald-400" />
            Currently Shared With
            <span className="ml-auto text-xs text-slate-600 font-normal">
              {sharedList.length} active
            </span>
          </h3>

          {sharedList.length === 0 ? (
            <div className="text-center py-12">
              <Share2 size={32} className="text-slate-700 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No active shares</p>
              <p className="text-slate-600 text-xs mt-1">
                Share a record with a doctor to see it here
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {sharedList.map(({ record, sharing }, i) => {
                const doctorId   = getDoctorId(sharing.doctor);
                const doctorName = getDoctorName(sharing.doctor);
                const initials   = getInitials(sharing.doctor);
                const revokeKey  = `${record._id}-${doctorId}`;
                const isRevoking = revoking === revokeKey;

                // Get specialization if populated
                const specialization = sharing.doctor?.specialization || '';

                return (
                  <div
                    key={`${record._id}-${doctorId}-${i}`}
                    className="flex items-start gap-3 p-3 bg-white/3 border border-white/5 rounded-lg hover:border-white/10 transition-all"
                  >
                    {/* Doctor Avatar */}
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-[11px] font-semibold text-emerald-400 flex-shrink-0 mt-0.5">
                      {initials}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      {/* ✅ FIX: Now shows real doctor name */}
                      <p className="text-xs font-medium truncate text-slate-200">
                        {doctorName}
                      </p>
                      {specialization && (
                        <p className="text-[10px] text-slate-500">{specialization}</p>
                      )}
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {record.title}
                      </p>
                      {sharing.accessExpiry && (
                        <p className="text-[10px] text-amber-400 mt-0.5">
                          Expires: {new Date(sharing.accessExpiry).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    {/* Access type + Revoke */}
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <span className={`badge text-[10px] ${
                        sharing.canDownload ? 'badge-amber' : 'badge-green'
                      }`}>
                        {sharing.canDownload ? 'View + DL' : 'View Only'}
                      </span>

                      {/* ✅ FIX: Now passes correct doctorId */}
                      <button
                        onClick={() => handleRevoke(record._id, sharing.doctor)}
                        disabled={isRevoking}
                        className="text-[10px] text-red-400 hover:text-red-300 transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        {isRevoking ? (
                          <>
                            <div className="w-2 h-2 border border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                            Revoking...
                          </>
                        ) : (
                          'Revoke access'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}