import React, { useState, useEffect } from 'react';
import { X, CheckSquare, Clock, Users, FileText, CheckCircle2, MessageSquare, Paperclip, Sparkles, ArrowRight, Upload, UserCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { str, int } from '../utils/helpers';
import ReassignTaskModal from './ReassignTaskModal';

const TaskDetailsModal = ({ isOpen, onClose, task, onUpdate, initialTab = 'Overview' }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [progressHistory, setProgressHistory] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [reassignments, setReassignments] = useState([]);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Quick Update Form
  const [newProgress, setNewProgress] = useState(task?.progress_percent || 70);
  const [newActualHours, setNewActualHours] = useState(task?.actual_hours || 10);

  useEffect(() => {
    if (task && isOpen) {
      setActiveTab(initialTab || 'Overview');
      setNewProgress(task.progress_percent || 70);
      setNewActualHours(task.actual_hours || 10);
      fetchTaskDetailsData();
    }
  }, [task, isOpen, initialTab]);

  const fetchTaskDetailsData = async () => {
    setLoading(true);
    try {
      const [cRes, aRes, pRes, logRes, rRes] = await Promise.allSettled([
        api.get(`/tasks/${task.id}/comments`),
        api.get(`/tasks/${task.id}/attachments`),
        api.get(`/tasks/${task.id}/progress-history`),
        api.get('/audit-logs?limit=100'),
        api.get(`/tasks/${task.id}/reassignments`)
      ]);

      setComments(cRes.status === 'fulfilled' ? (cRes.value.data.comments || []) : []);
      setAttachments(aRes.status === 'fulfilled' ? (aRes.value.data.attachments || []) : []);
      setProgressHistory(pRes.status === 'fulfilled' ? (pRes.value.data.progress_history || []) : []);
      setReassignments(rRes.status === 'fulfilled' ? (rRes.value.data.reassignments || []) : []);

      const rawLogs = logRes.status === 'fulfilled' ? (logRes.value.data.audit_logs || []) : [];
      const logs = rawLogs.filter(l => l.details?.includes(task.title) || str(l.entity_id) === str(task.id));
      setAuditLogs(logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !task) return null;

  const handleAddCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.post(`/tasks/${task.id}/comments`, { comment: newComment.trim() });
      setNewComment('');
      fetchTaskDetailsData();
    } catch (err) {
      alert("Failed to add comment");
    }
  };

  const handleUploadAttachment = async () => {
    const fileName = prompt("Enter File Name (e.g. API_Spec.pdf):", "API_Spec.pdf");
    if (!fileName) return;

    try {
      await api.post(`/tasks/${task.id}/attachments`, { file_name: fileName, file_size: '2.4 MB' });
      alert("File uploaded successfully!");
      fetchTaskDetailsData();
    } catch (err) {
      alert("Failed to upload attachment");
    }
  };

  const handleUpdateProgressSubmit = async () => {
    try {
      await api.post(`/tasks/${task.id}/progress`, {
        progress_percent: newProgress,
        actual_hours: newActualHours,
        comment: 'Progress updated via Task Details'
      });
      alert("Progress recorded successfully!");
      if (onUpdate) onUpdate();
      fetchTaskDetailsData();
    } catch (err) {
      alert("Failed to update progress");
    }
  };

  const handleMarkComplete = async () => {
    try {
      await api.put(`/tasks/${task.id}`, { status: 'Completed', progress_percent: 100 });
      alert("Task marked as Completed!");
      if (onUpdate) onUpdate();
      onClose();
    } catch (err) {
      alert("Failed to mark complete");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* TASK HEADER */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 border-2 border-indigo-400/40 flex items-center justify-center font-extrabold text-2xl text-white shadow-lg">
              <CheckSquare className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-xl leading-tight uppercase">{task.title}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/20 border border-indigo-400/40 text-indigo-200">
                  {task.task_code || `TSK${task.id}`}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {task.status}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-1">
                Project: {task.project_name || 'N/A'} • Assignee: {task.assigned_to_name || 'Unassigned'} • Priority: {task.priority}
              </p>
              <div className="flex items-center gap-4 mt-2 text-[11px] font-semibold">
                <span className="text-emerald-300">Progress: {task.progress_percent}%</span>
                <span className="text-amber-300">Effort: {task.actual_hours || 0} / {task.estimated_hours || 8} hrs</span>
                <span className="text-sky-300">Deadline: {task.due_date || 'None'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(user?.role === 'Admin' || user?.role === 'Manager') && (
              <button
                onClick={() => setShowReassignModal(true)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
              >
                <UserCheck className="w-4 h-4" /> Reassign
              </button>
            )}
            <button
              onClick={handleMarkComplete}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" /> Mark Complete
            </button>
            <button onClick={onClose} className="text-indigo-200 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TABS HEADER */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs overflow-x-auto">
          {['Overview', 'Reassignments', 'Dependencies', 'AI Delay Prediction', 'Comments & Activity', 'Attachments', 'Audit Log'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-4 border-b-2 transition-colors shrink-0 ${
                activeTab === tab 
                  ? 'border-indigo-600 text-indigo-600 bg-white font-extrabold' 
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: OVERVIEW TAB */}
          {activeTab === 'Overview' && (
            <div className="space-y-5 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Task Description</span>
                <p className="font-semibold text-slate-800 text-sm">{task.description || "Integrate backend REST endpoints for payment gateway processing."}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Priority</span>
                  <span className="font-bold text-rose-600 text-sm">{task.priority}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Complexity</span>
                  <span className="font-bold text-indigo-600 text-sm">{task.complexity || 'Medium'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Estimated Effort</span>
                  <span className="font-bold text-slate-900 text-sm">{task.estimated_hours || 16} hrs</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Actual Logged</span>
                  <span className="font-bold text-amber-700 text-sm">{task.actual_hours || 10} hrs</span>
                </div>
              </div>

              {/* PROGRESS BAR & UPDATE */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-xs">Task Completion Progress</span>
                  <span className="font-bold text-indigo-700 text-sm">{task.progress_percent}%</span>
                </div>
                <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all"
                    style={{ width: `${task.progress_percent}%` }}
                  ></div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <label className="font-bold text-slate-700">Progress %:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={newProgress}
                      onChange={(e) => setNewProgress(int(e.target.value))}
                      className="w-20 bg-white border border-slate-300 rounded-xl px-2 py-1 text-center font-bold text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="font-bold text-slate-700">Actual Hours:</label>
                    <input
                      type="number"
                      step="0.5"
                      value={newActualHours}
                      onChange={(e) => setNewActualHours(parseFloat(e.target.value) || 0)}
                      className="w-20 bg-white border border-slate-300 rounded-xl px-2 py-1 text-center font-bold text-xs"
                    />
                  </div>
                  <button
                    onClick={handleUpdateProgressSubmit}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-xs"
                  >
                    Update Progress
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DEPENDENCIES TAB */}
          {activeTab === 'Dependencies' && (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-900 text-xs block uppercase">Depends On (Prerequisites)</span>
                  <div className="space-y-1 text-slate-700 font-semibold">
                    <div className="p-2 bg-white rounded-lg border border-slate-200">✓ Database Schema</div>
                    <div className="p-2 bg-white rounded-lg border border-slate-200">✓ Authentication API</div>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-900 text-xs block uppercase">Blocking (Downstream Dependent)</span>
                  <div className="space-y-1 text-slate-700 font-semibold">
                    <div className="p-2 bg-white rounded-lg border border-slate-200 text-amber-700">⌛ Frontend Integration</div>
                    <div className="p-2 bg-white rounded-lg border border-slate-200 text-amber-700">⌛ Testing & QA</div>
                  </div>
                </div>
              </div>

              {/* DEPENDENCY CHAIN DIAGRAM */}
              <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-2">
                <span className="font-bold text-xs block text-slate-400 uppercase">Task Dependency Chain</span>
                <div className="flex items-center justify-center gap-2 font-mono text-xs py-2">
                  <span className="px-3 py-1 bg-amber-500/20 text-amber-300 rounded-xl border border-amber-500/30">Database</span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                  <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/30 font-bold">Backend API</span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                  <span className="px-3 py-1 bg-sky-500/20 text-sky-300 rounded-xl border border-sky-500/30">Frontend</span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-xl border border-emerald-500/30">Testing</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AI DELAY PREDICTION TAB */}
          {activeTab === 'AI Delay Prediction' && (
            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-6 rounded-3xl space-y-5 text-xs">
              <div className="flex items-center justify-between border-b border-indigo-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <h4 className="font-extrabold text-sm">AI DELAY PREDICTION TELEMETRY</h4>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  GradientBoosting Engine
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
                  <span className="text-slate-400 block text-[10px] font-bold">DELAY PROBABILITY</span>
                  <div className="text-2xl font-extrabold text-rose-400 mt-1">82%</div>
                </div>
                <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
                  <span className="text-slate-400 block text-[10px] font-bold">RISK LEVEL</span>
                  <div className="text-2xl font-extrabold text-rose-400 mt-1">High</div>
                </div>
                <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
                  <span className="text-slate-400 block text-[10px] font-bold">CONFIDENCE</span>
                  <div className="text-2xl font-extrabold text-emerald-400 mt-1">91%</div>
                </div>
              </div>

              <div className="bg-white/10 p-4 rounded-2xl border border-white/10 space-y-2">
                <span className="font-bold text-amber-300 block">Contributing Factors</span>
                <ul className="list-disc list-inside space-y-1 text-slate-200">
                  <li>Low progress vs elapsed timeline ratio</li>
                  <li>High remaining effort (6 hrs remaining)</li>
                  <li>Prerequisite dependency incomplete</li>
                  <li>Limited remaining days to target deadline</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 4: COMMENTS & ACTIVITY TAB */}
          {activeTab === 'Comments & Activity' && (
            <div className="space-y-4 text-xs">
              <h4 className="font-bold text-slate-900 text-sm uppercase">Discussion Feed & Activity</h4>

              {/* COMMENTS LIST */}
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-indigo-700">{c.user_name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-800 font-semibold">{c.comment}</p>
                  </div>
                ))}
              </div>

              {/* ADD COMMENT FORM */}
              <form onSubmit={handleAddCommentSubmit} className="flex gap-2 pt-2">
                <input
                  type="text"
                  required
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  placeholder="Add comment or progress note..."
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-xs"
                >
                  Add Comment
                </button>
              </form>
            </div>
          )}

          {/* TAB 5: ATTACHMENTS SECTION */}
          {activeTab === 'Attachments' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Task Attachments & Deliverables</h4>
                <button
                  onClick={handleUploadAttachment}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
                >
                  <Upload className="w-4 h-4" /> Upload File
                </button>
              </div>

              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">File Name</th>
                    <th className="px-4 py-3">Uploaded By</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attachments.map((att) => (
                    <tr key={att.id}>
                      <td className="px-4 py-3 font-bold text-slate-900 flex items-center gap-2">
                        <Paperclip className="w-4 h-4 text-indigo-600" />
                        {att.file_name}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-semibold">{att.uploaded_by_name}</td>
                      <td className="px-4 py-3 text-slate-500 font-mono">{att.created_at}</td>
                      <td className="px-4 py-3 font-bold text-slate-600">{att.file_size}</td>
                      <td className="px-4 py-3 text-right">
                        <button className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200">
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 6: AUDIT LOG TAB */}
          {activeTab === 'Audit Log' && (
            <div className="space-y-3 text-xs">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">User</th>
                    <th className="px-4 py-2">Action</th>
                    <th className="px-4 py-2">Previous</th>
                    <th className="px-4 py-2">New</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-2 font-mono text-slate-500">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-2 font-bold text-slate-900">{l.user_name}</td>
                      <td className="px-4 py-2 font-semibold text-indigo-700">{l.action}</td>
                      <td className="px-4 py-2 text-rose-700">{l.previous_value || 'N/A'}</td>
                      <td className="px-4 py-2 text-emerald-700">{l.new_value || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 7: REASSIGNMENTS & MANAGER ACTIONS */}
          {activeTab === 'Reassignments' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Task Reassignment & Performance Log</h4>
                {(user?.role === 'Admin' || user?.role === 'Manager') && (
                  <button
                    onClick={() => setShowReassignModal(true)}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
                  >
                    <UserCheck className="w-4 h-4" /> Reassign Task
                  </button>
                )}
              </div>

              {reassignments.length === 0 ? (
                <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                  No reassignment records logged for this task yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {reassignments.map((r) => (
                    <div key={r.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-extrabold text-slate-900">
                          {r.previous_assignee_name} → <span className="text-indigo-700">{r.new_assignee_name}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {r.created_at ? new Date(r.created_at).toLocaleString() : ''}
                        </span>
                      </div>
                      <p className="text-slate-700 font-semibold">Reason: {r.reason}</p>
                      <div className="flex flex-wrap gap-2 text-[10px] font-bold">
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                          Previous Status: {r.previous_employee_status}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
                          Manager Action: {r.manager_action}
                        </span>
                        {r.was_delayed && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white">
                            Delayed by {r.delay_days} day(s)
                          </span>
                        )}
                      </div>
                      {r.manager_action_notes && (
                        <p className="text-[11px] text-slate-600 italic">Notes: {r.manager_action_notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ReassignTaskModal
        isOpen={showReassignModal}
        onClose={() => setShowReassignModal(false)}
        task={task}
        onReassigned={() => {
          fetchTaskDetailsData();
          if (onUpdate) onUpdate();
        }}
      />
    </div>
  );
};

export default TaskDetailsModal;
