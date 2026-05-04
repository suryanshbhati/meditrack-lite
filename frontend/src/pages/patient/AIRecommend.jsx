import { useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Shield, Brain, AlertTriangle, User, Share2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QUICK_SYMPTOMS = [
  'Chest Pain','Shortness of Breath','Headache','Fever',
  'Fatigue','Dizziness','Nausea','Joint Pain',
  'Skin Rash','Back Pain','Cough','Palpitations',
  'Blurred Vision','Ear Pain','Stomach Pain','Anxiety',
];

const URGENCY_STYLES = {
  low:    { bg: 'bg-emerald-500/8  border-emerald-500/20', text: 'text-emerald-400', label: 'Low — Schedule within a week'     },
  medium: { bg: 'bg-amber-500/8    border-amber-500/20',   text: 'text-amber-400',   label: 'Medium — Schedule within 2-3 days' },
  high:   { bg: 'bg-red-500/8      border-red-500/20',     text: 'text-red-400',     label: 'High — Seek care soon'             },
};

export default function AIRecommend() {
  const [symptoms,   setSymptoms]   = useState('');
  const [quickTags,  setQuickTags]  = useState([]);
  const [result,     setResult]     = useState(null);
  const [loading,    setLoading]    = useState(false);
  const navigate = useNavigate();

  const toggleTag = (tag) => {
    const updated = quickTags.includes(tag)
      ? quickTags.filter(t => t !== tag)
      : [...quickTags, tag];
    setQuickTags(updated);
    setSymptoms(updated.join(', ') + (symptoms.includes(tag) ? '' : ''));
  };

  const handleRecommend = async () => {
    const fullSymptoms = [
      ...quickTags,
      ...symptoms.split(',').map(s => s.trim()).filter(Boolean)
    ].join(', ');

    if (fullSymptoms.trim().length < 5) {
      toast.error('Please describe your symptoms');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/ai/recommend-doctor', {
        symptoms: fullSymptoms
      });
      setResult(data.recommendation);
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI service unavailable');
    } finally {
      setLoading(false);
    }
  };

  const urgency = result ? URGENCY_STYLES[result.urgency] || URGENCY_STYLES.medium : null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">AI Doctor Recommendation</h1>
        <p className="page-subtitle">
          Describe your symptoms and get matched to the right specialist
        </p>
      </div>

      {/* Privacy Banner */}
      <div className="flex items-start gap-3 p-4 bg-sky-500/5 border border-sky-500/15 rounded-xl mb-6">
        <Shield size={15} className="text-sky-400 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-xs font-medium text-sky-300 mb-1">Privacy-Preserving AI</p>
          <p className="text-xs text-slate-500 leading-relaxed">
            Only your symptom text is sent to the AI model — no name, no user ID, no medical history.
            Predictions run on our backend server.
          </p>
        </div>
      </div>

      <div className={`grid gap-6 ${result ? 'grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'}`}>
        {/* Input */}
        <div className="space-y-5">
          {/* Quick Tags */}
          <div className="section-card">
            <h3 className="text-sm font-medium text-slate-400 mb-3">Quick Symptom Selector</h3>
            <div className="flex flex-wrap gap-2">
              {QUICK_SYMPTOMS.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    quickTags.includes(tag)
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'bg-white/5 text-slate-400 border border-white/8 hover:text-slate-300'
                  }`}
                >
                  {quickTags.includes(tag) ? '✓ ' : ''}{tag}
                </button>
              ))}
            </div>
          </div>

          {/* Text Input */}
          <div className="section-card">
            <h3 className="text-sm font-medium text-slate-400 mb-3">Describe in Detail</h3>
            <textarea
              className="input-field resize-none"
              rows={5}
              placeholder="e.g. I have been having chest pain on the left side for 3 days, along with shortness of breath when climbing stairs..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
            />
            <div className="text-right text-xs text-slate-600 mt-1">
              {symptoms.length}/500
            </div>
            <button
              onClick={handleRecommend}
              disabled={loading}
              className="btn-primary w-full mt-3"
            >
              {loading ? (
                <><div className="spinner" /> Analyzing symptoms...</>
              ) : (
                <><Brain size={15} /> Get AI Recommendation</>
              )}
            </button>
          </div>

          {/* How it works */}
          <div className="section-card">
            <h3 className="text-sm font-medium text-slate-400 mb-4">How the AI Works</h3>
            <div className="space-y-3">
              {[
                { n:'1', title:'TF-IDF Vectorization', desc:'Your symptom text is converted into a numerical vector. Each word gets a weight based on frequency.' },
                { n:'2', title:'Decision Tree Traversal', desc:'The trained model walks through learned decision nodes to predict the most likely specialization.' },
                { n:'3', title:'Top-3 Ranking', desc:'Predictions are ranked by confidence score. Top 3 specializations are returned with probabilities.' },
                { n:'4', title:'Doctor Matching', desc:'Our database is queried for approved doctors matching the predicted specializations.' },
              ].map(step => (
                <div key={step.n} className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-sky-500/10 flex items-center justify-center text-[10px] font-semibold text-sky-400 flex-shrink-0 mt-0.5">
                    {step.n}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-300">{step.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="space-y-4">
            {/* Success Banner */}
            <div className="flex items-center gap-3 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
              <Brain size={18} className="text-emerald-400" />
              <div>
                <p className="text-sm font-medium text-emerald-300">Analysis Complete</p>
                <p className="text-xs text-slate-500">
                  {result.specializations?.length} recommendations · Model accuracy: 92%
                </p>
              </div>
            </div>

            {/* Urgency */}
            {urgency && (
              <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${urgency.bg}`}>
                <AlertTriangle size={15} className={urgency.text} />
                <div>
                  <p className={`text-sm font-medium ${urgency.text}`}>
                    Urgency: {result.urgency?.charAt(0).toUpperCase() + result.urgency?.slice(1)}
                  </p>
                  <p className="text-xs text-slate-500">{urgency.label}</p>
                </div>
              </div>
            )}

            {/* Specializations */}
            <div className="section-card">
              <h3 className="text-sm font-medium text-slate-400 mb-4">Recommended Specializations</h3>
              <div className="space-y-3">
                {result.specializations?.map((spec, i) => (
                  <div key={spec} className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                      i === 0
                        ? 'bg-sky-500 text-white'
                        : 'bg-white/8 text-slate-400'
                    }`}>
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{spec}</p>
                      {result.confidence?.[i] !== undefined && (
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 h-1.5 bg-white/8 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${i === 0 ? 'bg-sky-500' : 'bg-slate-600'}`}
                              style={{ width: `${result.confidence[i]}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500">
                            {result.confidence[i]}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reasoning */}
            {result.reasoning && (
              <div className="p-3.5 bg-white/3 rounded-xl border border-white/5">
                <p className="text-xs text-slate-400 leading-relaxed">{result.reasoning}</p>
              </div>
            )}

            {/* Available Doctors */}
            {result.availableDoctors?.length > 0 && (
              <div className="section-card">
                <h3 className="text-sm font-medium text-slate-400 mb-4">Matching Doctors</h3>
                <div className="space-y-2">
                  {result.availableDoctors.map(doc => (
                    <div
                      key={doc._id}
                      className="flex items-center gap-3 p-3 bg-white/3 rounded-lg border border-white/5"
                    >
                      <div className="w-8 h-8 rounded-full bg-sky-500/15 flex items-center justify-center text-[11px] font-semibold text-sky-400 flex-shrink-0">
                        {doc.name.split(' ').map(n => n[0]).join('').slice(0,2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{doc.name}</p>
                        <p className="text-xs text-slate-500">{doc.specialization}</p>
                      </div>
                      <button
                        onClick={() => navigate('/patient/share')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs rounded-lg hover:bg-sky-500/15 transition-all"
                      >
                        <Share2 size={11} /> Share Record
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Disclaimer */}
            <p className="text-[11px] text-slate-600 text-center leading-relaxed px-4">
              ⚠️ {result.disclaimer}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}