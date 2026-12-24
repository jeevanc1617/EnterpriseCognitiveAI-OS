import React, { useState, useEffect } from 'react';
import {
  X,
  UserCheck,
  AlertTriangle,
  Sparkles,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Send
} from 'lucide-react';
import api from '../services/api';
import { str } from '../utils/helpers';

const ReassignTaskModal = ({ isOpen, onClose, task, onReassigned }) => {
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [reason, setReason] = useState('');
  const [previousEmployeeStatus, setPreviousEmployeeStatus] = useState('Missed Deadline');
  const [managerAction, setManagerAction] = useState('Warning Issued');
  const [managerActionNotes, setManagerActionNotes] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  useEffect(() => {
    if (isOpen && task) {
      setError('');
      setNewAssigneeId('');
      const isDelayed = Boolean(task.is_delayed || (task.due_date && task.due_date < new Date().toISOString().split('T')[0] && task.status !== 'Completed'));
      setReason(isDelayed ? `Task exceeded deadline (${task.due_date}) without completion.` : '');
      setPreviousEmployeeStatus(isDelayed ? 'Missed Deadline' : 'Workload Rebalanced');
      setManagerAction(isDelayed ? 'Warning Issued' : 'None');
      setManagerActionNotes('');
      setNewDueDate('');
      fetchCandidates();
    }
  }, [isOpen, task]);

  const fetchCandidates = async () => {
    setLoadingCandidates(true);
    try {
      const res = await api.get(`/tasks/${task.id}/reassignment-candidates`);
      const list = res.data.candidates || [];
      setCandidates(list);
      if (list.length > 0) {
        setNewAssigneeId(str(list[0].employee_id));
      }
    } catch (err) {
      console.error('Error loading reassignment candidates', err);
      setError('Could not load available employees for reassignment.');
    } finally {
      setLoadingCandidates(false);
    }
  };

  if (!isOpen || !task) return null;

  const isDelayed = Boolean(task.is_delayed || (task.due_date && task.due_date < new Date().toISOString().split('T')[0] && task.status !== 'Completed'));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newAssigneeId) {
      setError('Please select a suitable available employee.');
      return;
    }
    if (!reason.trim()) {
      setError('Reason for reassignment is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/tasks/${task.id}/reassign`, {
        new_assignee_id: parseInt(newAssigneeId, 10),
        reason: reason.trim(),
        previous_employee_status: previousEmployeeStatus,
        manager_action: task.assigned_to_id ? managerAction : 'None',
        manager_action_notes: managerActionNotes.trim(),
        new_due_date: newDueDate || undefined
      });
      if (onReassigned) onReassigned(res.data);
      onClose();
    } catch (err) {
      console.error('Task reassignment failed:', err);
      setError(err.response?.data?.error || 'Failed to reassign task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 font-sans">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base tracking-tight">Smart Task Reassignment & Performance Action</h2>
              <p className="text-[11px] text-slate-300">
                {task.task_code || `TSK${task.id}`} · {task.title} ({task.project_name || 'Project'})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-semibold text-center">
              {error}
            </div>
          )}

          {/* DELAY ALERT BANNER */}
          {isDelayed && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-rose-800 text-xs">
                  Deadline Missed — Delay Detected ({task.delay_days ? `${task.delay_days} day(s) overdue` : `Due ${task.due_date}`})
                </div>
                <p className="text-rose-700 text-[11px] mt-0.5">
                  Current Assignee: <strong>{task.assigned_to_name || 'Unassigned'}</strong> · Progress: <strong>{task.progress_percent}%</strong>
                </p>
              </div>
            </div>
          )}

          {/* SUITABLE AVAILABLE CANDIDATES */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Select Available & Suitable Employee *
              </label>
              <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                AI Ranked by Skill, Workload & Availability
              </span>
            </div>

            {loadingCandidates ? (
              <div className="p-4 text-center text-slate-400 border border-slate-200 rounded-2xl">
                Evaluating available employees...
              </div>
            ) : candidates.length === 0 ? (
              <div className="p-4 text-center text-rose-500 border border-rose-200 rounded-2xl bg-rose-50">
                No other active employees found for reassignment.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {candidates.map((cand, idx) => {
                  const selected = str(newAssigneeId) === str(cand.employee_id);
                  return (
                    <div
                      key={cand.employee_id}
                      onClick={() => setNewAssigneeId(str(cand.employee_id))}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20'
                          : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-slate-900 text-xs">{cand.employee_name}</span>
                          {idx === 0 && (
                            <span className="px-2 py-0.5 bg-emerald-600 text-white rounded-full text-[9px] font-extrabold">
                              Best Match
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            cand.availability === 'Available' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {cand.availability || 'Available'}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">
                          {cand.job_title} · Workload: {cand.workload_pct}% ({cand.current_workload_hrs}h/40h) · Skills: {cand.skills || 'General'}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-indigo-700">{cand.match_score}%</div>
                        <div className="text-[9px] text-slate-400 font-bold uppercase">Match</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* REASON FOR REASSIGNMENT */}
          <div>
            <label className="block font-extrabold text-slate-800 mb-1.5">Reason for Reassignment *</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {[
                'Missed deadline — immediate delivery recovery',
                'Current assignee overloaded (>100% capacity)',
                'Skill alignment with urgent task requirements'
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 rounded-lg text-[10px] font-semibold border border-slate-200 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this task is being reassigned..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>

          {/* PREVIOUS EMPLOYEE PERFORMANCE / STATUS & MANAGER ACTION */}
          {task.assigned_to_id && (
            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 font-extrabold text-amber-900 text-xs">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Previous Employee Record & Manager Action ({task.assigned_to_name})
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Performance / Status Recorded</label>
                  <select
                    value={previousEmployeeStatus}
                    onChange={(e) => setPreviousEmployeeStatus(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="Missed Deadline">Missed Deadline</option>
                    <option value="Delayed Delivery">Delayed Delivery</option>
                    <option value="Overloaded">Overloaded Capacity</option>
                    <option value="Performance Concern">Performance Concern</option>
                    <option value="Workload Rebalanced">Workload Rebalanced</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Manager Action</label>
                  <select
                    value={managerAction}
                    onChange={(e) => setManagerAction(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="Warning Issued">Issue Warning Notification</option>
                    <option value="Performance Review Scheduled">Schedule Performance Review</option>
                    <option value="None">Record Status Only (No Warning)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Manager Notes (Optional)</label>
                <input
                  type="text"
                  value={managerActionNotes}
                  onChange={(e) => setManagerActionNotes(e.target.value)}
                  placeholder="e.g. Missed API integration deadline; schedule 1-on-1 review..."
                  className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>
          )}

          {/* OPTIONAL UPDATED DEADLINE */}
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Updated Deadline for New Assignee (Optional — current: {task.due_date || 'None'})
            </label>
            <input
              type="date"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>

          {/* FOOTER */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !newAssigneeId}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Reassigning Task...' : 'Confirm Reassignment & Notify Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReassignTaskModal;
