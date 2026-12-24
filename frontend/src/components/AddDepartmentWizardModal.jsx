import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ChevronRight, ChevronLeft, Building2, UserCheck, Users, Sparkles } from 'lucide-react';
import api from '../services/api';

const AddDepartmentWizardModal = ({ isOpen, onClose, onDepartmentCreated }) => {
  const [step, setStep] = useState(1);
  const [managers, setManagers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    manager_id: '',
    deputy_manager_id: '',
    employee_ids: []
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchWizardDropdowns();
    }
  }, [isOpen]);

  const fetchWizardDropdowns = async () => {
    try {
      const [mRes, eRes] = await Promise.all([
        api.get('/users?role=Manager'),
        api.get('/users?role=Employee')
      ]);
      setManagers(mRes.data.users || []);
      setEmployees(eRes.data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const handleToggleEmployeeSelect = (empId) => {
    if (formData.employee_ids.includes(empId)) {
      setFormData({ ...formData, employee_ids: formData.employee_ids.filter(id => id !== empId) });
    } else {
      setFormData({ ...formData, employee_ids: [...formData.employee_ids, empId] });
    }
  };

  const handlePublish = async (isDraft = false) => {
    if (!formData.name) {
      alert("Please enter Department Name (*)");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        manager_id: formData.manager_id ? parseInt(formData.manager_id) : null,
        deputy_manager_id: formData.deputy_manager_id ? parseInt(formData.deputy_manager_id) : null,
        status_state: isDraft ? 'Draft' : 'Active'
      };

      await api.post('/departments', payload);
      alert(isDraft ? "Department saved as draft!" : "Department created successfully!");
      onDepartmentCreated();
      onClose();
      setStep(1);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to create department");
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
            <h3 className="font-extrabold text-slate-900 text-lg">Add Department 4-Step Wizard</h3>
            <p className="text-xs text-slate-500">Step {step} of 4 — Create Departmental Unit</p>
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
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span> Management
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 3 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span> Employees
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600" />
          <div className={`flex items-center gap-1.5 ${step >= 4 ? 'text-amber-400' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">4</span> Publish
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[70vh]">
          {/* STEP 1: DEPARTMENT INFORMATION */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" /> Step 1 — Department Information
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                    placeholder="e.g. Engineering"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono font-semibold focus:outline-none focus:border-emerald-600"
                    placeholder="e.g. ENG"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                  placeholder="e.g. Software development and technical operations."
                />
              </div>
            </div>
          )}

          {/* STEP 2: MANAGEMENT */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" /> Step 2 — Management Assignment
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department Manager *</label>
                <select
                  value={formData.manager_id}
                  onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
                >
                  <option value="">Select Manager</option>
                  {managers.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name} ({m.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deputy Manager / Backup Manager</label>
                <select
                  value={formData.deputy_manager_id}
                  onChange={(e) => setFormData({ ...formData, deputy_manager_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
                >
                  <option value="">Optional Backup Manager</option>
                  {managers.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 3: EMPLOYEES INITIAL ASSIGNMENT */}
          {step === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" /> Step 3 — Initial Employee Tagging (Optional)
              </h4>

              <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 p-2 space-y-1">
                {employees.map((emp) => (
                  <label key={emp.id} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg cursor-pointer text-xs">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.employee_ids.includes(emp.id)}
                        onChange={() => handleToggleEmployeeSelect(emp.id)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="font-bold text-slate-900">{emp.full_name}</span>
                      <span className="text-slate-400">({emp.job_title || 'Staff'})</span>
                    </div>
                    <span className="text-slate-500 font-mono">{emp.emp_id}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: PUBLISH */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" /> Step 4 — Review & Create Department
              </h4>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div><strong>Department Name:</strong> {formData.name} ({formData.code})</div>
                <div><strong>Description:</strong> {formData.description || 'N/A'}</div>
                <div><strong>Department Manager:</strong> {managers.find(m => str(m.id) === str(formData.manager_id))?.full_name || 'Unassigned'}</div>
                <div><strong>Deputy Manager:</strong> {managers.find(m => str(m.id) === str(formData.deputy_manager_id))?.full_name || 'None'}</div>
                <div><strong>Tagged Initial Employees:</strong> {formData.employee_ids.length} Employees Selected</div>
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
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1"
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
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handlePublish(false)}
                disabled={loading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" /> {loading ? 'Creating...' : 'Create Department'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddDepartmentWizardModal;
