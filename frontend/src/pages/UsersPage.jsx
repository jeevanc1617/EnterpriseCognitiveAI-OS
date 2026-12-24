import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  KeyRound, 
  UserX, 
  UserCheck, 
  Download, 
  Trash2,
  Building2,
  ShieldAlert
} from 'lucide-react';
import AddUserWizardModal from '../components/AddUserWizardModal';
import UserDetailsModal from '../components/UserDetailsModal';

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Bulk Selection
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // Modals
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedUserForDetails, setSelectedUserForDetails] = useState(null);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState(null);

  useEffect(() => {
    fetchUsersAndDepartments();
  }, []);

  const fetchUsersAndDepartments = async () => {
    setLoading(true);
    try {
      const [uRes, dRes] = await Promise.all([
        api.get('/users'),
        api.get('/departments')
      ]);
      setUsers(uRes.data.users || []);
      setDepartments(dRes.data.departments || []);
    } catch (err) {
      console.error("Error loading users page", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDeactivate = async (u) => {
    const action = u.is_active ? 'deactivate' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${action} user "${u.full_name}"?`)) return;

    try {
      await api.patch(`/users/${u.id}/deactivate`);
      fetchUsersAndDepartments();
    } catch (err) {
      alert("Failed to update user account status");
    }
  };

  const handleResetPassword = async (u) => {
    const newPass = prompt(`Enter new password for ${u.full_name}:`, "User@123456");
    if (!newPass) return;

    try {
      await api.patch(`/users/${u.id}/reset-password`, { new_password: newPass });
      alert(`Password for ${u.full_name} reset successfully!`);
    } catch (err) {
      alert("Failed to reset password");
    }
  };

  // Bulk Action Execution
  const handleBulkDeactivate = async () => {
    if (selectedUserIds.length === 0) return;
    if (!window.confirm(`Deactivate ${selectedUserIds.length} selected users?`)) return;

    for (const uid of selectedUserIds) {
      try { await api.patch(`/users/${uid}/deactivate`); } catch (err) {}
    }
    setSelectedUserIds([]);
    fetchUsersAndDepartments();
  };

  const handleExportCSV = () => {
    const headers = "ID,Full Name,Email,Role,Department,Status\n";
    const rows = filteredUsers.map(u => `${u.id},"${u.full_name}",${u.email},${u.role},"${u.department_name || ''}",${u.is_active ? 'Active' : 'Inactive'}`).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `User_Management_Report.csv`;
    a.click();
  };

  // Filtered Users
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter ? u.role === roleFilter : true;
    const matchesDept = deptFilter ? str(u.department_id) === str(deptFilter) : true;
    const matchesStatus = statusFilter ? (statusFilter === 'Active' ? u.is_active : !u.is_active) : true;
    return matchesSearch && matchesRole && matchesDept && matchesStatus;
  });

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.is_active).length;
  const inactiveUsers = totalUsers - activeUsers;
  const adminsCount = users.filter(u => u.role === 'Admin').length;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading User Management Portal...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">User Management</h1>
          <p className="text-xs text-slate-500 mt-1">Manage enterprise accounts, role assignments, permissions, and status</p>
        </div>

        <button
          onClick={() => setIsWizardOpen(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-sky-600/20 flex items-center gap-2 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* ADMIN PAGE 2 STATISTICS GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Total Users</span>
          <div className="text-xl font-bold text-slate-900 mt-1">{totalUsers}</div>
          <span className="text-[10px] text-sky-600 font-semibold">Registered Accounts</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Active Users</span>
          <div className="text-xl font-bold text-emerald-600 mt-1">{activeUsers}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Enabled Accounts</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Inactive Users</span>
          <div className="text-xl font-bold text-rose-600 mt-1">{inactiveUsers}</div>
          <span className="text-[10px] text-rose-700 font-semibold">Disabled Accounts</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">System Admins</span>
          <div className="text-xl font-bold text-indigo-600 mt-1">{adminsCount}</div>
          <span className="text-[10px] text-indigo-700 font-semibold">Admin Credentials</span>
        </div>
      </div>

      {/* FILTERS & BULK ACTIONS BAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-600"
              placeholder="Search user or email..."
            />
          </div>

          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-sky-600"
            >
              <option value="">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Manager">Manager</option>
              <option value="Employee">Employee</option>
            </select>
          </div>

          <div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-sky-600"
            >
              <option value="">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-sky-600"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* BULK ACTIONS TOOLBAR */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs text-slate-500 font-semibold">
            Showing {filteredUsers.length} of {totalUsers} users • {selectedUserIds.length} Selected
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>

            {selectedUserIds.length > 0 && (
              <button
                onClick={handleBulkDeactivate}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold flex items-center gap-1 border border-rose-200 transition-colors"
              >
                <UserX className="w-3.5 h-3.5" /> Deactivate Selected ({selectedUserIds.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* USER MANAGEMENT DIRECTORY TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedUserIds.length === filteredUsers.length && filteredUsers.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedUserIds(filteredUsers.map(u => u.id));
                      else setSelectedUserIds([]);
                    }}
                    className="rounded text-sky-600"
                  />
                </th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={selectedUserIds.includes(u.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedUserIds([...selectedUserIds, u.id]);
                        else setSelectedUserIds(selectedUserIds.filter(id => id !== u.id));
                      }}
                      className="rounded text-sky-600"
                    />
                  </td>
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {u.full_name}
                    <span className="text-[10px] text-slate-400 block font-normal">{u.job_title || 'Staff Member'}</span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3.5 font-semibold text-indigo-700">{u.role}</td>
                  <td className="px-4 py-3.5 text-slate-700">{u.department_name || 'Unassigned'}</td>
                  <td className="px-4 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      u.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 text-[11px] font-mono">
                    {u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Recent'}
                  </td>
                  <td className="px-4 py-3.5 text-right space-x-1.5">
                    <button
                      onClick={() => setSelectedUserForDetails(u)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                      title="View Details"
                    >
                      <Eye className="w-3.5 h-3.5 inline" />
                    </button>
                    <button
                      onClick={() => handleResetPassword(u)}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                      title="Reset Password"
                    >
                      <KeyRound className="w-3.5 h-3.5 inline" />
                    </button>
                    <button
                      onClick={() => handleToggleDeactivate(u)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        u.is_active 
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' 
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {u.is_active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <AddUserWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        departments={departments}
        onUserCreated={fetchUsersAndDepartments}
      />

      <UserDetailsModal
        isOpen={!!selectedUserForDetails}
        onClose={() => setSelectedUserForDetails(null)}
        user={selectedUserForDetails}
      />
    </div>
  );
};

export default UsersPage;
