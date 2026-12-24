import React, { useState, useEffect } from 'react';
import { X, Building2, UserPlus, UserMinus } from 'lucide-react';
import api from '../services/api';

const DepartmentModal = ({ isOpen, onClose, department, managers, allUsers, onDepartmentSaved }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    manager_id: ''
  });
  const [members, setMembers] = useState([]);
  const [selectedAddUserId, setSelectedAddUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (department) {
      setFormData({
        name: department.name || '',
        description: department.description || '',
        manager_id: department.manager_id || ''
      });
      fetchMembers(department.id);
    } else {
      setFormData({ name: '', description: '', manager_id: '' });
      setMembers([]);
    }
  }, [department]);

  const fetchMembers = async (deptId) => {
    try {
      const res = await api.get(`/departments/${deptId}/members`);
      setMembers(res.data.members);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (department) {
        await api.put(`/departments/${department.id}`, formData);
      } else {
        await api.post('/departments', formData);
      }
      onDepartmentSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save department');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedAddUserId || !department) return;
    try {
      await api.post(`/departments/${department.id}/add-member`, { user_id: selectedAddUserId });
      fetchMembers(department.id);
      onDepartmentSaved();
      setSelectedAddUserId('');
    } catch (err) {
      alert(err.response?.data?.error || "Failed to add member");
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!department) return;
    try {
      await api.post(`/departments/${department.id}/remove-member`, { user_id: userId });
      fetchMembers(department.id);
      onDepartmentSaved();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to remove member");
    }
  };

  const unassignedOrOtherUsers = allUsers.filter(u => u.department_id !== department?.id);

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Building2 className="w-5 h-5 text-amber-600" />
            {department ? `Edit Department: ${department.name}` : 'Create New Department'}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-600"
              placeholder="e.g. Artificial Intelligence Research"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-600"
              placeholder="Department purpose and scope..."
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Manager</label>
            <select
              value={formData.manager_id}
              onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-600"
            >
              <option value="">Unassigned</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>{m.full_name} ({m.email})</option>
              ))}
            </select>
          </div>

          {/* Manage Department Employees (If editing department) */}
          {department && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900">Department Members ({members.length})</h4>
              </div>

              {/* Add Employee Dropdown */}
              <div className="flex gap-2">
                <select
                  value={selectedAddUserId}
                  onChange={(e) => setSelectedAddUserId(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900"
                >
                  <option value="">Select Employee to Add...</option>
                  {unassignedOrOtherUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {/* Current Members List */}
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {members.map((m) => (
                  <div key={m.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-900">{m.full_name}</span>
                      <span className="text-[11px] text-slate-500 ml-2">({m.role})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="text-rose-600 hover:text-rose-700 p-1 font-semibold"
                      title="Remove from department"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              {submitting ? 'Saving...' : 'Save Department'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DepartmentModal;
