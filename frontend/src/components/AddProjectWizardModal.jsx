import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ChevronRight, ChevronLeft, FolderKanban, Calendar, Users, Sparkles, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import { str } from '../utils/helpers';

const AddProjectWizardModal = ({ isOpen, onClose, departments, managers, onProjectCreated }) => {
  const [step, setStep] = useState(1);
  const [employees, setEmployees] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    department_id: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    manager_id: '',
    status: 'In Progress'
  });

  const [teamAssignments, setTeamAssignments] = useState([
    { user_id: '', role: 'Backend Developer' }
  ]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchEmployees();
    }
  }, [isOpen]);

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/users?role=Employee');
      setEmployees(res.data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const handleAddTeamMemberRow = () => {
    setTeamAssignments([...teamAssignments, { user_id: '', role: 'Developer' }]);
  };

  const handleRemoveTeamMemberRow = (idx) => {
    setTeamAssignments(teamAssignments.filter((_, i) => i !== idx));
  };

  const handleTeamMemberChange = (idx, field, val) => {
    const updated = [...teamAssignments];
    updated[idx][field] = val;
    setTeamAssignments(updated);
  };

  const handlePublish = async (isDraft = false) => {
    if (!formData.name || !formData.department_id) {
      alert("Please complete required fields (*)");
      return;
    }

    if (formData.start_date && formData.end_date && formData.start_date >= formData.end_date) {
      alert("Validation Error: Start Date must be earlier than Target End Date!");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        department_id: parseInt(formData.department_id),
        manager_id: formData.manager_id ? parseInt(formData.manager_id) : null,
        status: isDraft ? 'Planning' : 'In Progress'
      };

      await api.post('/projects', payload);
      alert(isDraft ? "Project saved as draft!" : "Project created successfully!");
      onProjectCreated();
      onClose();
      setStep(1);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to create project");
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
            <h3 className="font-extrabold text-slate-900 text-lg">Create Project 4-Step Wizard</h3>
            <p className="text-xs text-slate-500">Step {step} of 4 — Setup Project Governance & Team</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Stepper Progress Bar */}
        <div className="px-6 py-3 bg-slate-900 text-white flex items-center justify-between text-xs font-bold border-b border-slate-800">
          <div className={`flex items-center gap-1.5 ${step >= 1 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span> Info
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 2 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span> Timeline
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 3 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span> Team
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 4 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">4</span> Publish
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[70vh]">
          {/* STEP 1: PROJECT INFORMATION */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-amber-500" /> Step 1 — Project Information
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-600"
                  placeholder="e.g. Payment Gateway Integration"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-600"
                  placeholder="e.g. Integrate the organization's payment gateway."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                <select
                  value={formData.department_id}
                  onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                >
                  <option value="">Select Department</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 2: TIMELINE */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" /> Step 2 — Timeline & Duration
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target End Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              {formData.start_date && formData.end_date && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold">
                  Validation Check: {formData.start_date < formData.end_date ? '✓ Valid Timeline' : '⚠️ Warning: Start Date must be earlier than Target End Date'}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: TEAM ASSIGNMENT */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500" /> Step 3 — Team Members & Roles
                </h4>
                <button
                  type="button"
                  onClick={handleAddTeamMemberRow}
                  className="px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold rounded-lg text-xs flex items-center gap-1 border border-amber-200"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Member
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Manager</label>
                <select
                  value={formData.manager_id}
                  onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                >
                  <option value="">Select Project Manager</option>
                  {managers.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold text-slate-500 uppercase block">Team Members</span>
                {teamAssignments.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={item.user_id}
                      onChange={(e) => handleTeamMemberChange(idx, 'user_id', e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                    >
                      <option value="">Select Employee</option>
                      {employees.map(e => (
                        <option key={e.id} value={e.id}>{e.full_name} ({e.job_title || 'Staff'})</option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={item.role}
                      onChange={(e) => handleTeamMemberChange(idx, 'role', e.target.value)}
                      className="w-48 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                      placeholder="Role (e.g. Backend Developer)"
                    />

                    {teamAssignments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTeamMemberRow(idx)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: PUBLISH */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" /> Step 4 — Review & Create Project
              </h4>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div><strong>Project Name:</strong> {formData.name}</div>
                <div><strong>Department:</strong> {departments.find(d => str(d.id) === str(formData.department_id))?.name || 'Unassigned'}</div>
                <div><strong>Timeline:</strong> {formData.start_date} to {formData.end_date}</div>
                <div><strong>Project Manager:</strong> {managers.find(m => str(m.id) === str(formData.manager_id))?.full_name || 'Unassigned'}</div>
                <div><strong>Assigned Team Members:</strong> {teamAssignments.length} Members</div>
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

          {step < 4 ? (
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
                <CheckCircle2 className="w-4 h-4" /> {loading ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddProjectWizardModal;
