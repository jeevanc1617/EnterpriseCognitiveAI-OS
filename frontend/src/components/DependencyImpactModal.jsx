import React, { useState, useEffect } from 'react';
import { X, GitFork, AlertTriangle, Clock, Users, FolderKanban, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../services/api';

const DependencyImpactModal = ({ isOpen, onClose, taskId }) => {
  const [impactData, setImpactData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && taskId) {
      fetchImpactAnalysis();
    }
  }, [isOpen, taskId]);

  const fetchImpactAnalysis = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/ai/tasks/${taskId}/dependency-impact`);
      setImpactData(res.data.impact_analysis || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* MODAL HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
              <GitFork className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base uppercase tracking-tight">Dependency Impact Analysis</h3>
              <p className="text-xs text-slate-300">Downstream cascade evaluation for task delay/blocker</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {loading ? (
            <div className="p-8 text-center text-slate-500">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              Performing Graph Traversal Cascade Analysis...
            </div>
          ) : !impactData ? (
            <div className="p-6 text-center text-slate-400">No impact analysis data available.</div>
          ) : (
            <>
              {/* TARGET TASK BANNER */}
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-1">
                <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider block">TARGET DELAYED TASK</span>
                <h4 className="font-extrabold text-sm text-slate-900">{impactData.target_task.title}</h4>
                <p className="text-slate-600 font-medium">{impactData.summary}</p>
              </div>

              {/* CASCADE METRICS */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Impacted Tasks</span>
                  <div className="text-xl font-black text-rose-600 mt-0.5">{impactData.impacted_tasks_count}</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Impacted Projects</span>
                  <div className="text-xl font-black text-indigo-600 mt-0.5">{impactData.impacted_projects_count}</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Cascade Delay</span>
                  <div className="text-xl font-black text-amber-600 mt-0.5">+{impactData.estimated_cascade_delay_days} Days</div>
                </div>
              </div>

              {/* DOWNSTREAM IMPACTED TASKS LIST */}
              <div className="space-y-2">
                <span className="font-extrabold text-slate-900 text-xs block">Downstream Blocked Tasks:</span>
                {impactData.impacted_tasks.length === 0 ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-bold text-center">
                    ✓ No downstream tasks are dependent on this task!
                  </div>
                ) : (
                  impactData.impacted_tasks.map((t) => (
                    <div key={t.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
                        <div>
                          <strong className="font-bold text-slate-900 block">{t.title}</strong>
                          <span className="text-[10px] text-slate-500 font-medium">Assignee: {t.assignee_name || 'Unassigned'} • Status: {t.status}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-700 font-extrabold text-[10px] rounded-md">BLOCKED</span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DependencyImpactModal;
