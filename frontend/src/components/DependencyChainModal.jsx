import React, { useState, useEffect } from 'react';
import { X, GitCommit, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../services/api';

const DependencyChainModal = ({ isOpen, onClose, task }) => {
  const [chainData, setChainData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (task && isOpen) {
      fetchDependencyChain();
    }
  }, [task, isOpen]);

  const fetchDependencyChain = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/tasks/${task.id}/dependency-chain`);
      setChainData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !task) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <GitCommit className="w-5 h-5 text-indigo-600" />
            Task Dependency Chain: #{task.id}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading dependency chain...</div>
          ) : (
            <>
              {/* Dependency Status Overview */}
              {chainData?.is_blocked ? (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm text-rose-900">Task Currently Blocked!</h4>
                    <p className="text-xs text-rose-700 mt-0.5">
                      This task cannot proceed until its prerequisite parent task is 100% completed.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm text-emerald-900">Task Unblocked & Ready</h4>
                    <p className="text-xs text-emerald-700 mt-0.5">
                      All prerequisite dependencies are completed or none required.
                    </p>
                  </div>
                </div>
              )}

              {/* Dependency Visual Chain */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Dependency Execution Sequence</h4>

                {/* Prerequisite Parent Task */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block">
                    Prerequisite Parent Task
                  </span>
                  {chainData?.prerequisite_task ? (
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{chainData.prerequisite_task.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Status: <strong className="text-slate-800">{chainData.prerequisite_task.status}</strong> ({chainData.prerequisite_task.progress_percent}%)
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic">No prerequisite parent required. Independent start.</div>
                  )}
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="w-5 h-5 text-indigo-500 rotate-90" />
                </div>

                {/* Current Target Task */}
                <div className="bg-indigo-50/70 p-4 rounded-xl border border-indigo-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200 inline-block">
                    Current Task #{task.id}
                  </span>
                  <div className="font-bold text-slate-900 text-sm">{task.title}</div>
                  <div className="text-xs text-slate-600">Assigned to: {task.assigned_to_name}</div>
                </div>

                {/* Dependent Child Tasks */}
                {chainData?.dependent_child_tasks?.length > 0 && (
                  <>
                    <div className="flex justify-center">
                      <ArrowRight className="w-5 h-5 text-indigo-500 rotate-90" />
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold uppercase text-slate-700 bg-slate-200 px-2 py-0.5 rounded inline-block">
                        Dependent Downstream Tasks ({chainData.dependent_child_tasks.length})
                      </span>
                      {chainData.dependent_child_tasks.map((child) => (
                        <div key={child.id} className="p-2.5 bg-white border border-slate-200 rounded-lg text-xs flex justify-between items-center">
                          <span className="font-semibold text-slate-900">{child.title}</span>
                          <span className="text-[11px] text-slate-500">{child.status}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DependencyChainModal;
