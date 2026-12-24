import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import { X, User, Lock, Clock, FileText, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import api from '../services/api';

const UserDetailsModal = ({ isOpen, onClose, user }) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [userAuditLogs, setUserAuditLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      fetchUserAuditLogs();
    }
  }, [user, isOpen]);

  const fetchUserAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await api.get('/audit-logs?limit=100');
      const allLogs = res.data.audit_logs || [];
      setUserAuditLogs(allLogs.filter(l => str(l.user_id) === str(user.id)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLogs(false);
    }
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Profile Banner Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 border border-indigo-400/40 flex items-center justify-center font-extrabold text-xl text-white">
              {user.full_name?.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg leading-tight">{user.full_name}</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                  user.is_active ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {user.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-0.5">{user.email} • {user.role} ({user.department_name || 'No Dept'})</p>
            </div>
          </div>
          <button onClick={onClose} className="text-indigo-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ADMIN PAGE 4 TABS HEADER */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
          {['Overview', 'Permissions', 'Login History', 'Audit Logs'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-4 border-b-2 transition-colors ${
                activeTab === tab 
                  ? 'border-indigo-600 text-indigo-600 bg-white' 
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'Overview' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Full Name</span>
                  <span className="font-bold text-slate-900 text-sm">{user.full_name}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Email</span>
                  <span className="font-bold text-slate-900 text-sm">{user.email}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Phone</span>
                  <span className="font-bold text-slate-900 text-sm">{user.phone || '+1 (555) 019-2834'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Designation / Job Title</span>
                  <span className="font-bold text-slate-900 text-sm">{user.job_title || 'Staff Member'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Department</span>
                  <span className="font-bold text-indigo-700 text-sm">{user.department_name || 'Unassigned'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Availability</span>
                  <span className="font-bold text-emerald-700 text-sm">{user.availability || 'Available'}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] mb-1">Skills Inventory</span>
                <span className="font-bold text-slate-800">{user.skills || 'Software Development, AI Pipelines'}</span>
              </div>
            </div>
          )}

          {/* TAB 2: PERMISSIONS */}
          {activeTab === 'Permissions' && (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-900 block text-sm">Role Scope: {user.role}</span>
                <p className="text-slate-600">
                  {user.role === 'Admin' && 'Full system administration privileges across users, departments, projects, and security audit logs.'}
                  {user.role === 'Manager' && 'Department-scoped management over employees, projects, task assignments, and AI recommendations.'}
                  {user.role === 'Employee' && 'Standard staff access to view assigned tasks, update progress, log actual hours, and view personal metrics.'}
                </p>
              </div>

              <div className="space-y-2">
                <span className="font-bold text-slate-900 block">Assigned Module Access</span>
                <div className="flex flex-wrap gap-2">
                  {(user.modules_access || 'Tasks,Projects,Dashboard').split(',').map((mod, idx) => (
                    <span key={idx} className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 inline mr-1" />
                      {mod.trim()} Module
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LOGIN HISTORY */}
          {activeTab === 'Login History' && (
            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">Latest Active Login Session</span>
                  <span className="text-[10px] text-slate-400 block">IP: 127.0.0.1 • Web Dashboard</span>
                </div>
                <span className="font-mono text-emerald-700 font-bold">
                  {user.last_login ? new Date(user.last_login).toLocaleString() : 'Recent Session'}
                </span>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT LOGS */}
          {activeTab === 'Audit Logs' && (
            <div className="space-y-3 text-xs">
              {loadingLogs ? (
                <div className="text-center py-4 text-slate-400">Loading audit logs...</div>
              ) : userAuditLogs.length === 0 ? (
                <div className="text-center py-4 text-slate-400">No specific audit logs recorded for this user.</div>
              ) : (
                userAuditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{log.action}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">{log.details}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDetailsModal;
