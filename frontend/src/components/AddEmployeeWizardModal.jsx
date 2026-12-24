import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ChevronRight, ChevronLeft, User, Building2, Award, Clock, Sparkles, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';

const AddEmployeeWizardModal = ({ isOpen, onClose, departments, onEmployeeCreated }) => {
  const [step, setStep] = useState(1);
  const [managers, setManagers] = useState([]);

  const [formData, setFormData] = useState({
    full_name: '',
    emp_id: '',
    email: '',
    phone: '',
    photo_url: '',
    department_id: '',
    job_title: 'Developer',
    manager_id: '',
    employment_status: 'Full-Time',
    password: 'Employee@123456',
    weekly_capacity: 40,
    working_days: 'Mon-Fri',
    availability: 'Available',
    leave_dates: ''
  });

  const [skillsProficiency, setSkillsProficiency] = useState([
    { skill: 'Python', proficiency: 'Advanced' },
    { skill: 'React', proficiency: 'Intermediate' }
  ]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchManagers();
    }
  }, [isOpen]);

  const fetchManagers = async () => {
    try {
      const res = await api.get('/users?role=Manager');
      setManagers(res.data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const handleAddSkillRow = () => {
    setSkillsProficiency([...skillsProficiency, { skill: '', proficiency: 'Intermediate' }]);
  };

  const handleRemoveSkillRow = (idx) => {
    setSkillsProficiency(skillsProficiency.filter((_, i) => i !== idx));
  };

  const handleSkillChange = (idx, field, val) => {
    const updated = [...skillsProficiency];
    updated[idx][field] = val;
    setSkillsProficiency(updated);
  };

  const handlePublish = async (isDraft = false) => {
    if (!formData.full_name || !formData.emp_id || !formData.email) {
      alert("Please complete all required fields (*)");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        department_id: formData.department_id ? parseInt(formData.department_id) : null,
        skills_proficiency: skillsProficiency,
        status_state: isDraft ? 'Draft' : 'Active'
      };

      await api.post('/employees', payload);
      alert(isDraft ? "Employee record saved as draft!" : "Employee record created successfully!");
      onEmployeeCreated();
      onClose();
      setStep(1);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to create employee");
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
            <h3 className="font-extrabold text-slate-900 text-lg">Add Employee 4-Step Wizard</h3>
            <p className="text-xs text-slate-500">Step {step} of 4 — Create Organization Staff Record</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Stepper Progress Bar */}
        <div className="px-6 py-3 bg-slate-900 text-white flex items-center justify-between text-xs font-bold border-b border-slate-800">
          <div className={`flex items-center gap-1.5 ${step >= 1 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span> Basic Info
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 2 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span> Organization
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 3 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span> Skills & Availability
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 4 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">4</span> Publish
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[70vh]">
          {/* STEP 1: BASIC INFORMATION */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600" /> Step 1 — Basic Information
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    placeholder="e.g. Rahul Kumar"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Employee ID * (Unique)</label>
                  <input
                    type="text"
                    required
                    value={formData.emp_id}
                    onChange={(e) => setFormData({ ...formData, emp_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono font-semibold focus:outline-none focus:border-indigo-600"
                    placeholder="e.g. EMP001"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    placeholder="rahul@enterprise.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    placeholder="+1 (555) 019-2834"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Password</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  placeholder="Employee@123456"
                />
              </div>
            </div>
          )}

          {/* STEP 2: ORGANIZATION */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" /> Step 2 — Organization Scoping
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                  <select
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                  <input
                    type="text"
                    required
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                    placeholder="e.g. Developer, QA Engineer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Manager</label>
                  <select
                    value={formData.manager_id}
                    onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">Select Manager</option>
                    {managers.map(m => (
                      <option key={m.id} value={m.id}>{m.full_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Status</label>
                  <select
                    value={formData.employment_status}
                    onChange={(e) => setFormData({ ...formData, employment_status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SKILLS & AVAILABILITY */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-600" /> Step 3 — Skills Tags & Proficiency
                </h4>
                <button
                  type="button"
                  onClick={handleAddSkillRow}
                  className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs flex items-center gap-1 border border-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Skill
                </button>
              </div>

              <div className="space-y-2">
                {skillsProficiency.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.skill}
                      onChange={(e) => handleSkillChange(idx, 'skill', e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                      placeholder="Skill tag (e.g. Python, React, SQL)"
                    />
                    <select
                      value={item.proficiency}
                      onChange={(e) => handleSkillChange(idx, 'proficiency', e.target.value)}
                      className="w-40 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                      <option value="Expert">Expert</option>
                    </select>
                    {skillsProficiency.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSkillRow(idx)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-3">
                <h5 className="font-bold text-xs text-slate-900 uppercase">Availability & Capacity</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Weekly Capacity (Hours)</label>
                    <input
                      type="number"
                      value={formData.weekly_capacity}
                      onChange={(e) => setFormData({ ...formData, weekly_capacity: parseInt(e.target.value) || 40 })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Status</label>
                    <select
                      value={formData.availability}
                      onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                    >
                      <option value="Available">Available</option>
                      <option value="Part Time">Part Time</option>
                      <option value="Busy">Busy</option>
                      <option value="On Leave">On Leave</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Leave / Unavailable Dates</label>
                  <input
                    type="text"
                    value={formData.leave_dates}
                    onChange={(e) => setFormData({ ...formData, leave_dates: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    placeholder="e.g. 2026-09-01 to 2026-09-05"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: PUBLISH */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" /> Step 4 — Review & Create Employee
              </h4>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div><strong>Employee Name:</strong> {formData.full_name}</div>
                <div><strong>Employee ID:</strong> {formData.emp_id}</div>
                <div><strong>Email:</strong> {formData.email}</div>
                <div><strong>Department:</strong> {departments.find(d => str(d.id) === str(formData.department_id))?.name || 'Unassigned'}</div>
                <div><strong>Designation:</strong> {formData.job_title}</div>
                <div><strong>Skills:</strong> {skillsProficiency.map(s => `${s.skill} (${s.proficiency})`).join(', ')}</div>
                <div><strong>Weekly Capacity:</strong> {formData.weekly_capacity} hrs/wk</div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Controls */}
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
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1"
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
                <CheckCircle2 className="w-4 h-4" /> {loading ? 'Creating...' : 'Create Employee'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddEmployeeWizardModal;
