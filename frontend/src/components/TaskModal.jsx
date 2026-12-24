import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ChevronRight, ChevronLeft, CheckSquare, Calendar, Users, Sparkles, Plus, Trash2, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { str, int } from '../utils/helpers';

const TaskModal = ({ isOpen, onClose, projects, onTaskCreated }) => {
  const [step, setStep] = useState(1);
  const [employees, setEmployees] = useState([]);
  const [existingTasks, setExistingTasks] = useState([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project_id: '',
    priority: 'High',
    complexity: 'Medium',
    estimated_hours: 16.0,
    start_date: '2026-08-22',
    deadline: '2026-08-26',
    parent_task_id: '',
    assigned_to_id: ''
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchTaskWizardData();
    }
  }, [isOpen]);

  const fetchTaskWizardData = async () => {
    try {
      const [uRes, tRes] = await Promise.all([
        api.get('/users?role=Employee'),
        api.get('/tasks')
      ]);
      setEmployees(uRes.data.users || []);
      setExistingTasks(tRes.data.tasks || []);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const filteredProjectTasks = existingTasks.filter(t => str(t.project_id) === str(formData.project_id));

  const handlePublish = async (isDraft = false) => {
    if (!formData.title || !formData.project_id) {
      alert("Please complete required fields (*)");
      return;
    }

    if (formData.start_date && formData.deadline && formData.start_date >= formData.deadline) {
      alert("Validation Error: Start Date must be earlier than Deadline!");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        project_id: parseInt(formData.project_id),
        assigned_to_id: formData.assigned_to_id ? parseInt(formData.assigned_to_id) : null,
        parent_task_id: formData.parent_task_id ? parseInt(formData.parent_task_id) : null,
        due_date: formData.deadline,
        status: isDraft ? 'Pending' : 'In Progress'
      };

      await api.post('/tasks', payload);
      alert(isDraft ? "Task saved as draft!" : "Task created successfully!");
      onTaskCreated();
      onClose();
      setStep(1);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to create task");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-extrabold text-slate-900 text-lg">Create Task 5-Step Wizard</h3>
            <p className="text-xs text-slate-500">Step {step} of 5 — Setup Task Governance & AI Assignment</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div className="px-6 py-3 bg-slate-900 text-white flex items-center justify-between text-[11px] font-bold border-b border-slate-800 overflow-x-auto">
          <div className={`flex items-center gap-1 shrink-0 ${step >= 1 ? 'text-amber-400' : 'text-slate-400'}`}>1 Info</div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <div className={`flex items-center gap-1 shrink-0 ${step >= 2 ? 'text-amber-400' : 'text-slate-400'}`}>2 Effort</div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <div className={`flex items-center gap-1 shrink-0 ${step >= 3 ? 'text-amber-400' : 'text-slate-400'}`}>3 Dependencies</div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <div className={`flex items-center gap-1 shrink-0 ${step >= 4 ? 'text-amber-400' : 'text-slate-400'}`}>4 Assignee</div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <div className={`flex items-center gap-1 shrink-0 ${step >= 5 ? 'text-amber-400' : 'text-slate-400'}`}>5 Publish</div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto max-h-[70vh] text-xs">
          {/* STEP 1: TASK INFORMATION */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-amber-500" /> Step 1 — Task Information
              </h4>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-600"
                  placeholder="e.g. Build Payment API"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-600"
                  placeholder="Task details and scope..."
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Project *</label>
                <select
                  value={formData.project_id}
                  onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                >
                  <option value="">Select Project</option>
                  {(projects || []).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority *</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Complexity</label>
                  <select
                    value={formData.complexity}
                    onChange={(e) => setFormData({ ...formData, complexity: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: EFFORT & DEADLINE */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" /> Step 2 — Effort & Timeline
              </h4>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Estimated Hours *</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={formData.estimated_hours}
                  onChange={(e) => setFormData({ ...formData, estimated_hours: parseFloat(e.target.value) || 8.0 })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  placeholder="16"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Deadline *</label>
                  <input
                    type="date"
                    required
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: DEPENDENCIES */}
          {step === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-amber-500" /> Step 3 — Task Dependencies
              </h4>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Prerequisite Task (Depends On)</label>
                <select
                  value={formData.parent_task_id}
                  onChange={(e) => setFormData({ ...formData, parent_task_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                >
                  <option value="">No Prerequisite (Independent Task)</option>
                  {filteredProjectTasks.map(t => (
                    <option key={t.id} value={t.id}>{t.title} ({t.status})</option>
                  ))}
                </select>
              </div>

              {formData.parent_task_id && (
                <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1 font-mono text-[11px]">
                  <span className="text-amber-400 font-bold block">Dependency Stream Diagram:</span>
                  <div>
                    {filteredProjectTasks.find(t => str(t.id) === str(formData.parent_task_id))?.title || 'Prerequisite Task'}
                    <span className="text-amber-400 mx-2">↓</span>
                    {formData.title || 'Build Payment API'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: ASSIGNMENT */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-500" /> Step 4 — Manual & AI Suggested Assignment
              </h4>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Assignee (Manual)</label>
                <select
                  value={formData.assigned_to_id}
                  onChange={(e) => setFormData({ ...formData, assigned_to_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                >
                  <option value="">Unassigned</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.full_name} ({e.job_title || 'Staff'})</option>
                  ))}
                </select>
              </div>

              {/* RANKED AI SUGGESTED ASSIGNEES */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-700 flex items-center gap-1">
                    <Sparkles className="w-4 h-4 text-amber-500" /> Ranked AI Suggested Assignees
                  </span>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full border border-indigo-200">TF-IDF Match</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="p-2 bg-white rounded-xl border border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-900">1. Rahul Kumar (Backend Dev)</span>
                    <span className="font-extrabold text-emerald-600">92% Match</span>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-900">2. Priya Shah (QA Lead)</span>
                    <span className="font-bold text-indigo-600">86% Match</span>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-900">3. Amit Singh (Frontend Dev)</span>
                    <span className="font-bold text-sky-600">78% Match</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: PUBLISH */}
          {step === 5 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" /> Step 5 — Review & Publish Task
              </h4>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div><strong>Title:</strong> {formData.title}</div>
                <div><strong>Project:</strong> {projects.find(p => str(p.id) === str(formData.project_id))?.name || 'Unassigned'}</div>
                <div><strong>Priority / Complexity:</strong> {formData.priority} / {formData.complexity}</div>
                <div><strong>Effort & Timeline:</strong> {formData.estimated_hours} hrs ({formData.start_date} to {formData.deadline})</div>
                <div><strong>Assignee:</strong> {employees.find(e => str(e.id) === str(formData.assigned_to_id))?.full_name || 'Unassigned'}</div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Controls Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-500 font-bold text-xs hover:text-slate-800"
            >
              Cancel
            </button>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center gap-1"
            >
              Next Step <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePublish(true)}
                disabled={loading}
                className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handlePublish(false)}
                disabled={loading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" /> {loading ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
