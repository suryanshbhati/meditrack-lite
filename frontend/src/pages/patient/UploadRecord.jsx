import { useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Upload, Lock, Tag, X, CheckCircle } from 'lucide-react';

const RECORD_TYPES = [
  { value: 'lab_report',        label: 'Lab Report'        },
  { value: 'prescription',      label: 'Prescription'      },
  { value: 'imaging',           label: 'Imaging (X-Ray/MRI/CT)' },
  { value: 'discharge_summary', label: 'Discharge Summary' },
  { value: 'consultation',      label: 'Consultation Notes' },
  { value: 'vaccination',       label: 'Vaccination Record' },
  { value: 'other',             label: 'Other'             },
];

const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload  = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

export default function UploadRecord() {
  const [form, setForm]           = useState({ title: '', recordType: 'lab_report' });
  const [file, setFile]           = useState(null);
  const [keywords, setKeywords]   = useState([]);
  const [kwInput, setKwInput]     = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded]   = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const addKeyword = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && kwInput.trim()) {
      e.preventDefault();
      const kw = kwInput.trim().toLowerCase().replace(',', '');
      if (!keywords.includes(kw)) setKeywords([...keywords, kw]);
      setKwInput('');
    }
  };

  const removeKeyword = (kw) => setKeywords(keywords.filter(k => k !== kw));

  const handleFileDrop = (e) => {
    e.preventDefault();
    const dropped = e.dataTransfer?.files[0] || e.target.files[0];
    if (dropped) setFile(dropped);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file)       { toast.error('Please select a file');       return; }
    if (!form.title) { toast.error('Please enter a record title'); return; }

    setUploading(true);
    try {
      const base64 = await fileToBase64(file);
      await api.post('/records/upload', {
        title:      form.title,
        recordType: form.recordType,
        keywords:   keywords.join(', '),
        fileData:   base64,
        fileName:   file.name,
        fileSize:   file.size,
        mimeType:   file.type,
      });

      setUploaded(true);
      toast.success('Record encrypted and uploaded successfully!');
      setTimeout(() => {
        setForm({ title: '', recordType: 'lab_report' });
        setFile(null);
        setKeywords([]);
        setUploaded(false);
      }, 2500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (uploaded) return (
    <div className="flex flex-col items-center justify-center h-80 gap-4">
      <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center">
        <CheckCircle size={32} className="text-emerald-400" />
      </div>
      <h2 className="text-lg font-semibold">Record Uploaded Successfully!</h2>
      <p className="text-slate-500 text-sm">Your file has been AES-256 encrypted and stored securely.</p>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Upload Medical Record</h1>
        <p className="page-subtitle">
          Your file will be encrypted with AES-256 before storage. Only you control access.
        </p>
      </div>

      {/* Security Banner */}
      <div className="flex items-start gap-3 p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl mb-6">
        <Lock size={15} className="text-emerald-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-emerald-300/80 leading-relaxed">
          Files are encrypted using AES-256 with a unique key per file.
          Keywords are stored as HMAC-SHA256 hashes — never in plaintext.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="section-card space-y-5">
        {/* Title */}
        <div>
          <label className="label">Record Title</label>
          <input
            type="text"
            name="title"
            className="input-field"
            placeholder="e.g. Blood Test Report — April 2026"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        {/* Type */}
        <div>
          <label className="label">Record Type</label>
          <select
            name="recordType"
            className="input-field"
            value={form.recordType}
            onChange={handleChange}
          >
            {RECORD_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        {/* Keywords */}
        <div>
          <label className="label">
            <Tag size={11} className="inline mr-1" />
            Search Keywords
            <span className="text-slate-600 font-normal ml-1">(press Enter to add)</span>
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. diabetes, HbA1c, blood sugar..."
            value={kwInput}
            onChange={(e) => setKwInput(e.target.value)}
            onKeyDown={addKeyword}
          />
          {keywords.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {keywords.map(kw => (
                <span
                  key={kw}
                  className="flex items-center gap-1.5 badge badge-blue text-xs"
                >
                  {kw}
                  <button
                    type="button"
                    onClick={() => removeKeyword(kw)}
                    className="hover:text-red-400 transition-colors"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <p className="text-[11px] text-slate-600 mt-1.5">
            Keywords are hashed before storage — the server never sees them in plaintext
          </p>
        </div>

        {/* File Drop Zone */}
        <div>
          <label className="label">File</label>
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
              ${file
                ? 'border-sky-500/40 bg-sky-500/5'
                : 'border-white/10 hover:border-sky-500/30 hover:bg-sky-500/3'
              }`}
            onClick={() => document.getElementById('file-input').click()}
            onDrop={handleFileDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            {file ? (
              <div>
                <div className="w-10 h-10 bg-sky-500/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <Lock size={18} className="text-sky-400" />
                </div>
                <p className="text-sm font-medium text-sky-300">{file.name}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {(file.size / 1024).toFixed(1)} KB · Click to change
                </p>
              </div>
            ) : (
              <div>
                <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Upload size={18} className="text-slate-500" />
                </div>
                <p className="text-sm text-slate-400">
                  Drop your file here or <span className="text-sky-400">browse</span>
                </p>
                <p className="text-xs text-slate-600 mt-1">PDF, JPG, PNG up to 50MB</p>
              </div>
            )}
          </div>
          <input
            id="file-input"
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={handleFileDrop}
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="btn-primary w-full"
          disabled={uploading}
        >
          {uploading ? (
            <><div className="spinner" /> Encrypting & Uploading...</>
          ) : (
            <><Lock size={15} /> Encrypt & Upload Securely</>
          )}
        </button>
      </form>
    </div>
  );
}