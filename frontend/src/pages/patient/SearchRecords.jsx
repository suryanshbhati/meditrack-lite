import { useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Search, Shield, FileText, Download, Share2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function SearchRecords() {
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 2) {
      toast.error('Enter at least 2 characters to search');
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const { data } = await api.get(`/records/search?q=${encodeURIComponent(query)}`);
      setResults(data.records || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (rec) => {
    try {
      const { data } = await api.get(`/records/${rec._id}/download`);
      const link = document.createElement('a');
      link.href     = data.record.fileData;
      link.download = data.record.fileName || 'record';
      link.click();
    } catch (err) {
      toast.error('Download failed');
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="page-header">
        <h1 className="page-title">Search Records</h1>
        <p className="page-subtitle">
          Private keyword search — your queries are hashed before being sent to the server
        </p>
      </div>

      {/* Privacy note */}
      <div className="flex items-start gap-3 p-4 bg-purple-500/5 border border-purple-500/15 rounded-xl mb-6">
        <Shield size={15} className="text-purple-400 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-xs font-medium text-purple-300 mb-1">How Private Search Works</p>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your search query is hashed with HMAC-SHA256 before being sent to the server.
            The server compares hashes — it never sees your actual search words.
          </p>
        </div>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-6">
        <div className="flex items-center gap-2 flex-1 bg-slate-900 border border-white/8 rounded-xl px-4 py-3 focus-within:border-sky-500/50 transition-colors">
          <Search size={16} className="text-slate-500 flex-shrink-0" />
          <input
            type="text"
            className="bg-transparent outline-none text-sm text-slate-200 placeholder-slate-600 flex-1"
            placeholder="Search by keyword e.g. diabetes, HbA1c, blood sugar..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary px-5" disabled={loading}>
          {loading ? <div className="spinner" /> : <Search size={15} />}
          Search
        </button>
      </form>

      {/* Results */}
      {searched && !loading && (
        <div>
          <p className="text-xs text-slate-500 mb-3">
            {results.length > 0
              ? `${results.length} result${results.length > 1 ? 's' : ''} for "${query}" · searched as HMAC-SHA256 hashes`
              : `No results for "${query}"`
            }
          </p>

          {results.length === 0 ? (
            <div className="text-center py-12 section-card">
              <Search size={36} className="text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400 font-medium">No records found</p>
              <p className="text-slate-600 text-sm mt-1">
                Try a different keyword. Note: partial word matches don't work with hash-based search.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map(rec => (
                <div
                  key={rec._id}
                  className="p-4 bg-slate-900 border border-sky-500/20 rounded-xl hover:border-sky-500/35 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 bg-sky-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText size={16} className="text-sky-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium mb-1">{rec.title}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mb-2">
                        <span>{rec.recordType?.replace('_', ' ')}</span>
                        <span>{new Date(rec.createdAt).toLocaleDateString()}</span>
                        {rec.sharedWith?.length > 0 && (
                          <span className="text-purple-400">Shared with {rec.sharedWith.length} doctor(s)</span>
                        )}
                      </div>
                      {rec.plaintextKeywords?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {rec.plaintextKeywords.map(kw => (
                            <span key={kw} className="badge badge-blue text-[10px]">{kw}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDownload(rec)}
                        className="p-2 rounded-lg bg-white/5 border border-white/8 hover:bg-white/10 transition-all"
                        title="Download"
                      >
                        <Download size={13} className="text-slate-400" />
                      </button>
                      <button
                        onClick={() => navigate('/patient/share')}
                        className="p-2 rounded-lg bg-white/5 border border-white/8 hover:bg-white/10 transition-all"
                        title="Share"
                      >
                        <Share2 size={13} className="text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}