import React, { useState, useEffect } from 'react';
import { X, History, Activity, CheckSquare, Clock } from 'lucide-react';
import api from '../services/api';

const UserHistoryModal = ({ isOpen, onClose, user }) => {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && isOpen) {
      fetchUserHistory();
    }
  }, [user, isOpen]);

  const fetchUserHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/users/${user.id}/history`);
      setHistory(res.data);
    } catch (err) {
      console.error("Failed to load user history", err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <History className="w-5 h-5 text-indigo-600" />
            Activity & Task History: {user.full_name}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading user history log...</div>
          ) : (
            <>
              {/* Assigned Tasks History */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  Assigned Tasks History ({history?.assigned_tasks?.length || 0})
                </div>

                {history?.assigned_tasks?.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">No tasks assigned to this user yet.</p>
                ) : (
                  <div className="space-y-2">
                    {history.assigned_tasks.map((task) => (
                      <div key={task.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <span className="font-semibold text-slate-900">{task.title}</span>
                          <span className="text-slate-500 ml-2">({task.project_name})</span>
                          <p className="text-[11px] text-slate-500 mt-0.5">Status: <strong className="text-slate-800">{task.status}</strong> ({task.progress_percent}%)</p>
                        </div>
                        <span className="text-[10px] text-slate-400">Due: {task.due_date || 'N/A'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Security Audit Activity Logs */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Activity className="w-4 h-4 text-sky-600" />
                  Security & System Activity Logs ({history?.activity_logs?.length || 0})
                </div>

                {history?.activity_logs?.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">No recorded activity logs for this user.</p>
                ) : (
                  <div className="space-y-2">
                    {history.activity_logs.map((log) => (
                      <div key={log.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-sky-700">{log.action}</span>
                          <p className="text-[11px] text-slate-600 mt-0.5">{log.details}</p>
                        </div>
                        <span className="text-[10px] text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserHistoryModal;
