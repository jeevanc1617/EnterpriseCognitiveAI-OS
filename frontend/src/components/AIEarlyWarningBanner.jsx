import React, { useState, useEffect } from 'react';
import { AlertTriangle, ShieldAlert, Sparkles, CheckCircle2, ChevronRight, Zap, RefreshCw } from 'lucide-react';
import api from '../services/api';

const AIEarlyWarningBanner = ({ onMitigate }) => {
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [executingId, setExecutingId] = useState(null);

  useEffect(() => {
    fetchEarlyWarnings();
  }, []);

  const fetchEarlyWarnings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ai/early-warnings');
      setWarnings(res.data.early_warnings || []);
    } catch (err) {
      console.error("Error fetching AI early warnings", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMitigateAction = async (warning) => {
    setExecutingId(warning.id);
    try {
      if (warning.action_payload?.action_type) {
        await api.post('/ai/solutions/apply', warning.action_payload);
      }
      if (onMitigate) onMitigate();
      fetchEarlyWarnings();
    } catch (err) {
      console.error(err);
    } finally {
      setExecutingId(null);
    }
  };

  if (loading || warnings.length === 0) return null;

  const criticalCount = warnings.filter(w => w.severity === 'Critical').length;

  return (
    <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-800 shadow-xl space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm uppercase tracking-wider">AI Early-Warning System</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white">
                {criticalCount} Critical Active
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">Proactive threat detection preventing milestone bottlenecks before criticality</p>
          </div>
        </div>

        <button
          onClick={fetchEarlyWarnings}
          className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-all self-start sm:self-auto"
          title="Refresh Early Warnings"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* WARNING CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {warnings.slice(0, 4).map((w) => (
          <div key={w.id} className="p-3.5 bg-slate-800/80 border border-slate-700/80 rounded-2xl space-y-2 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className={`px-2 py-0.5 rounded-md text-[9px] font-extrabold ${
                  w.severity === 'Critical' ? 'bg-rose-500/30 text-rose-300 border border-rose-500/50' : 'bg-amber-500/30 text-amber-300 border border-amber-500/50'
                }`}>
                  {w.warning_type}
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-bold">{w.severity}</span>
              </div>
              
              <strong className="font-extrabold text-xs text-white block">{w.entity_name}</strong>
              <p className="text-[11px] text-slate-300 font-medium mt-0.5 leading-snug">{w.reason}</p>
            </div>

            <div className="pt-2 border-t border-slate-700/60 flex justify-end">
              <button
                onClick={() => handleMitigateAction(w)}
                disabled={executingId === w.id}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-[11px] shadow-sm flex items-center gap-1 transition-all"
              >
                <Zap className="w-3 h-3 text-amber-400" />
                {executingId === w.id ? 'Mitigating...' : '1-Click Mitigation'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AIEarlyWarningBanner;
