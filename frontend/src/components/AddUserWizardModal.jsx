import { str, int } from '../utils/helpers';
import React, { useState } from 'react';
import { X, CheckCircle2, ChevronRight, ChevronLeft, ShieldCheck, User, Building, Lock, Sparkles } from 'lucide-react';
import api from '../services/api';

const AddUserWizardModal = ({ isOpen, onClose, departments, onUserCreated }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'Employee',
    departmentId: '',
    jobTitle: 'Staff Member',
    password: '',
    skills: 'Development',
    modulesAccess: ['Tasks', 'Projects', 'Dashboard'],
    isActive: true
  });
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleModuleToggle = (moduleName) => {
    setFormData(prev => {
      const exists = prev.modulesAccess.includes(moduleName);
      if (exists) {
        return { ...prev, modulesAccess: prev.modulesAccess.filter(m => m !== moduleName) };
      } else {
        return { ...prev, modulesAccess: [...prev.modulesAccess, moduleName] };
      }
    });
  };

  const handlePublish = async (isDraft = false) => {
    if (!formData.fullName || !formData.email || !formData.password) {
      alert("Please complete required fields (*)");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        email: formData.email,
        password: formData.password,
        full_name: formData.fullName,
        phone: formData.phone,
        role: formData.role,
        department_id: formData.departmentId ? parseInt(formData.departmentId) : null,
        job_title: formData.jobTitle,
        skills: formData.skills,
        modules_access: formData.modulesAccess.join(','),
        is_active: isDraft ? false : formData.isActive
      };

      await api.post('/users', payload);
      alert(isDraft ? "User account saved as draft!" : "User account created successfully!");
      onUserCreated();
      onClose();
      setStep(1);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to create user");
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
            <h3 className="font-extrabold text-slate-900 text-lg">Add User Multi-Step Wizard</h3>
            <p className="text-xs text-slate-500">Step {step} of 4 — Configure Organization User Account</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Stepper Progress Bar */}
        <div className="px-6 py-3 bg-indigo-900 text-white flex items-center justify-between text-xs font-bold border-b border-indigo-800">
          <div className={`flex items-center gap-1.5 ${step >= 1 ? 'text-amber-400' : 'text-indigo-300'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span>
            Basic Info
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-400" />
          <div className={`flex items-center gap-1.5 ${step >= 2 ? 'text-amber-400' : 'text-indigo-300'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span>
            Role & Dept
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-400" />
          <div className={`flex items-center gap-1.5 ${step >= 3 ? 'text-amber-400' : 'text-indigo-300'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span>
            Module Access
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-400" />
          <div className={`flex items-center gap-1.5 ${step >= 4 ? 'text-amber-400' : 'text-indigo-300'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">4</span>
            Publish
          </div>
        </div>

        {/* Wizard Content Steps */}
        <div className="p-6 space-y-5 flex-1 overflow-y-auto">
          {/* STEP 1: BASIC INFORMATION */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600" /> Step 1 — Basic Information
              </h4>
              
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  placeholder="e.g. Eleanor Vance"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  placeholder="eleanor@enterprise.com"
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Password *</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  placeholder="••••••••••••"
                />
              </div>
            </div>
          )}

          {/* STEP 2: ROLE & DEPARTMENT */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-indigo-600" /> Step 2 — Role & Department Assignment
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Role Permission *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="Employee">Employee</option>
                    <option value="Manager">Manager</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation / Job Title</label>
                <input
                  type="text"
                  value={formData.jobTitle}
                  onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  placeholder="e.g. Senior Software Engineer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Skills Inventory</label>
                <input
                  type="text"
                  value={formData.skills}
                  onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  placeholder="e.g. Python, React, Data Pipelines"
                />
              </div>
            </div>
          )}

          {/* STEP 3: ACCESS PERMISSIONS & STATUS */}
          {step === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-indigo-600" /> Step 3 — Module Permissions & Status
              </h4>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Permitted Module Access</label>
                <div className="grid grid-cols-2 gap-3">
                  {['Tasks', 'Projects', 'Dashboard', 'Reports', 'Audit Logs'].map((m) => (
                    <label key={m} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.modulesAccess.includes(m)}
                        onChange={() => handleModuleToggle(m)}
                        className="rounded text-indigo-600"
                      />
                      {m} Module
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Activation Status</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="radio"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={() => setFormData({ ...formData, isActive: true })}
                    />
                    Active (Enabled)
                  </label>

                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="radio"
                      name="isActive"
                      checked={!formData.isActive}
                      onChange={() => setFormData({ ...formData, isActive: false })}
                    />
                    Inactive (Disabled)
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: PUBLISH & REVIEW */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" /> Step 4 — Review & Create User
              </h4>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div><strong>Full Name:</strong> {formData.fullName || 'N/A'}</div>
                <div><strong>Email:</strong> {formData.email || 'N/A'}</div>
                <div><strong>Role:</strong> {formData.role}</div>
                <div><strong>Department:</strong> {departments.find(d => str(d.id) === str(formData.departmentId))?.name || 'Unassigned'}</div>
                <div><strong>Job Title:</strong> {formData.jobTitle}</div>
                <div><strong>Module Access:</strong> {formData.modulesAccess.join(', ')}</div>
                <div><strong>Status:</strong> {formData.isActive ? 'Active' : 'Inactive'}</div>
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
                <CheckCircle2 className="w-4 h-4" /> {loading ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddUserWizardModal;
