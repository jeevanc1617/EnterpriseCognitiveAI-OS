import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import { X, User, BarChart3, CheckSquare, Clock, FileText, Award, Layers, Building2, Edit, UserCheck, ShieldAlert } from 'lucide-react';
import api from '../services/api';

import { useAuth } from '../context/AuthContext';

const EmployeeDetailsModal = ({ isOpen, onClose, employee, onUpdate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [workloadInfo, setWorkloadInfo] = useState(null);
  const [employeeLogs, setEmployeeLogs] = useState([]);
  const [performanceRecords, setPerformanceRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (employee && isOpen) {
      fetchEmployeeDetailsData();
    }
  }, [employee, isOpen]);

  const fetchEmployeeDetailsData = async () => {
    setLoading(true);
    try {
      const [tRes, wRes, aRes, pRes] = await Promise.allSettled([
        api.get('/tasks'),
        api.get('/ai/workload-analytics'),
        api.get('/audit-logs?limit=100'),
        api.get(`/employees/${employee.id}/performance`)
      ]);

      const rawTasks = tRes.status === 'fulfilled' ? (tRes.value.data.tasks || []) : [];
      const tasks = rawTasks.filter(t => str(t.assigned_to_id) === str(employee.id));
      setAssignedTasks(tasks);

      const rawW = wRes.status === 'fulfilled' ? (wRes.value.data.workload_analytics || []) : [];
      const wAnalytics = rawW.find(w => str(w.user_id) === str(employee.id));
      setWorkloadInfo(wAnalytics || { estimated_hours: 0, workload_percent: 0, status: 'Normal' });

      const rawLogs = aRes.status === 'fulfilled' ? (aRes.value.data.audit_logs || []) : [];
      const logs = rawLogs.filter(l => str(l.entity_id) === str(employee.id) || l.details?.includes(employee.full_name));
      setEmployeeLogs(logs);

      setPerformanceRecords(pRes.status === 'fulfilled' ? (pRes.value.data.performance_records || []) : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleIssuePerformanceAction = async (eventType) => {
    const notes = prompt(`Enter details/notes for ${eventType} (${employee.full_name}):`);
    if (!notes || !notes.trim()) return;
    try {
      await api.post(`/employees/${employee.id}/performance-action`, {
        event_type: eventType,
        notes: notes.trim()
      });
      alert(`${eventType} recorded and employee notified.`);
      fetchEmployeeDetailsData();
      if (onUpdate) onUpdate();
    } catch (err) {
      alert(err.response?.data?.error || `Failed to issue ${eventType}`);
    }
  };

  if (!isOpen || !employee) return null;

  // Skills Proficiency Parsing
  let skillsProficiencyList = [];
  try {
    skillsProficiencyList = typeof employee.skills_proficiency === 'string' ? JSON.parse(employee.skills_proficiency) : (employee.skills_proficiency || []);
  } catch (e) {
    skillsProficiencyList = (employee.skills || 'Python, React').split(',').map(s => ({ skill: s.trim(), proficiency: 'Intermediate' }));
  }

  const assignedHrs = workloadInfo?.estimated_hours || assignedTasks.reduce((sum, t) => sum + (t.estimated_hours || 8.0), 0);
  const capacityHrs = employee.weekly_capacity || 40;
  const availHrs = Math.max(0, capacityHrs - assignedHrs);
  const workloadPct = workloadInfo?.workload_percent || Math.round((assignedHrs / capacityHrs) * 100);

  const completedTasks = assignedTasks.filter(t => t.status === 'Completed');
  const completionRate = assignedTasks.length > 0 ? Math.round((completedTasks.length / assignedTasks.length) * 100) : 92;

  const handleChangeDepartment = async () => {
    const newDeptId = prompt(`Assign new Department for "${employee.full_name}" (Enter Dept ID):`);
    if (!newDeptId) return;

    try {
      await api.put(`/users/${employee.id}`, { department_id: parseInt(newDeptId) });
      alert("Department assigned successfully!");
      if (onUpdate) onUpdate();
      fetchEmployeeDetailsData();
    } catch (err) {
      alert("Failed to change department");
    }
  };

  const handleToggleDeactivate = async () => {
    try {
      await api.patch(`/users/${employee.id}/toggle-status`);
      alert("Employee status updated successfully!");
      if (onUpdate) onUpdate();
      onClose();
    } catch (err) {
      alert("Failed to update status");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* EMPLOYEE PROFILE HEADER */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 border-2 border-indigo-400/40 flex items-center justify-center font-extrabold text-2xl text-white shadow-lg">
              {employee.full_name?.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-xl leading-tight">{employee.full_name}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/20 border border-indigo-400/40 text-indigo-200">
                  {employee.emp_id || `EMP${employee.id}`}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  employee.is_active ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {employee.status_state || (employee.is_active ? 'Active' : 'Inactive')}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-1">
                {employee.job_title || 'Software Staff'} • {employee.department_name || 'Engineering'} • Joining Date: {employee.joining_date || '2026-01-15'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleChangeDepartment}
              className="px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl border border-indigo-400/40 flex items-center gap-1"
            >
              <Building2 className="w-3.5 h-3.5" /> Dept
            </button>
            <button
              onClick={handleToggleDeactivate}
              className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold rounded-xl border border-rose-400/40"
            >
              {employee.is_active ? 'Deactivate' : 'Reactivate'}
            </button>
            <button onClick={onClose} className="text-indigo-200 hover:text-white ml-2">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TABS HEADER */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
          {['Overview', 'Workload', 'Performance History', 'Assigned Tasks', 'Audit Logs'].map((tab) => (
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
          {/* TAB 1: OVERVIEW TAB */}
          {activeTab === 'Overview' && (
            <div className="space-y-5 text-xs">
              {/* Personal Information */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Personal Information</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Employee ID</span>
                    <span className="font-mono font-bold text-slate-900">{employee.emp_id || `EMP${employee.id}`}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Email Address</span>
                    <span className="font-bold text-slate-900">{employee.email}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Phone</span>
                    <span className="font-bold text-slate-900">{employee.phone || '+1 (555) 019-2834'}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Joining Date</span>
                    <span className="font-bold text-slate-900">{employee.joining_date || '2026-01-15'}</span>
                  </div>
                </div>
              </div>

              {/* Organization */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Organization Scoping</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Department</span>
                    <span className="font-bold text-indigo-700">{employee.department_name || 'Engineering'}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Designation</span>
                    <span className="font-bold text-slate-900">{employee.job_title || 'Software Developer'}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Assigned Manager</span>
                    <span className="font-bold text-indigo-700">{employee.manager_name || 'Manager Staff'}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Status</span>
                    <span className="font-bold text-emerald-700">{employee.status_state || 'Active'}</span>
                  </div>
                </div>
              </div>

              {/* Skills Table */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Skills & Proficiency Matrix</h4>
                <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2">Skill Tag</th>
                      <th className="px-4 py-2">Proficiency Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {skillsProficiencyList.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-bold text-slate-900">{item.skill}</td>
                        <td className="px-4 py-2.5">
                          <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-full font-bold text-[10px] border border-indigo-200">
                            {item.proficiency}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Availability */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Availability Telemetry</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Weekly Capacity</span>
                    <span className="font-bold text-slate-900">{capacityHrs} hrs</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Working Days</span>
                    <span className="font-bold text-slate-900">{employee.working_days || 'Mon-Fri'}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Available Hours</span>
                    <span className="font-bold text-emerald-700">{availHrs} hrs</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Leave Dates</span>
                    <span className="font-bold text-slate-700">{employee.leave_dates || 'None'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: WORKLOAD TAB */}
          {activeTab === 'Workload' && (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <span className="font-bold text-slate-900 text-sm block">Current Workload Telemetry</span>
                <div className="grid grid-cols-4 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Assigned Hours</span>
                    <span className="font-bold text-amber-700 text-base">{assignedHrs} hrs</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Available Hours</span>
                    <span className="font-bold text-emerald-700 text-base">{availHrs} hrs</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Capacity</span>
                    <span className="font-bold text-slate-900 text-base">{capacityHrs} hrs</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Workload %</span>
                    <span className="font-bold text-indigo-600 text-base">{workloadPct}%</span>
                  </div>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-3.5 mt-2">
                  <div
                    className={`h-3.5 rounded-full ${workloadPct > 90 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, workloadPct)}%` }}
                  ></div>
                </div>
              </div>

              {/* Task Breakdown */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm">Task Breakdown</h4>
                {assignedTasks.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-xl">No tasks currently assigned to this employee.</div>
                ) : (
                  <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">Task</th>
                        <th className="px-3 py-2">Project</th>
                        <th className="px-3 py-2">Estimated Hours</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assignedTasks.map((t) => (
                        <tr key={t.id}>
                          <td className="px-3 py-2 font-bold text-slate-900">{t.title}</td>
                          <td className="px-3 py-2 text-slate-600">{t.project_name}</td>
                          <td className="px-3 py-2 font-bold text-amber-700">{t.estimated_hours} hrs</td>
                          <td className="px-3 py-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PERFORMANCE HISTORY TAB */}
          {activeTab === 'Performance History' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Task Completion Rate</span>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-1">{completionRate}%</div>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Warnings & Reviews</span>
                  <div className="text-2xl font-extrabold text-rose-600 mt-1">{performanceRecords.length}</div>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Standing Status</span>
                  <div className={`text-lg font-extrabold mt-1 ${performanceRecords.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {performanceRecords.length > 0 ? 'Under Review / Flagged' : 'Good Standing'}
                  </div>
                </div>
              </div>

              {(user?.role === 'Admin' || user?.role === 'Manager') && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleIssuePerformanceAction('Warning Issued')}
                    className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-xs"
                  >
                    ⚠ Issue Warning
                  </button>
                  <button
                    onClick={() => handleIssuePerformanceAction('Performance Review Scheduled')}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs"
                  >
                    📋 Schedule Performance Review
                  </button>
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-900 block">Performance & Manager Action Log</span>
                {performanceRecords.length === 0 ? (
                  <div className="text-slate-400 py-4 text-center">No deadline misses, warnings, or review actions recorded.</div>
                ) : (
                  <div className="space-y-2">
                    {performanceRecords.map((rec) => (
                      <div key={rec.id} className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            rec.severity === 'Critical' ? 'bg-rose-100 text-rose-800' :
                            rec.severity === 'Warning' ? 'bg-amber-100 text-amber-800' :
                            'bg-sky-100 text-sky-800'
                          }`}>
                            {rec.event_type}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {rec.created_at ? new Date(rec.created_at).toLocaleString() : ''}
                          </span>
                        </div>
                        <p className="text-slate-800 font-semibold">{rec.notes}</p>
                        <div className="text-[10px] text-slate-500">Issued by: {rec.issued_by_name}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: ASSIGNED TASKS TAB */}
          {activeTab === 'Assigned Tasks' && (
            <div className="space-y-3 text-xs">
              {assignedTasks.length === 0 ? (
                <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl">No tasks assigned yet.</div>
              ) : (
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Task</th>
                      <th className="px-3 py-2">Project</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Deadline</th>
                      <th className="px-3 py-2">Progress %</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignedTasks.map((t) => (
                      <tr key={t.id}>
                        <td className="px-3 py-2 font-bold text-slate-900">{t.title}</td>
                        <td className="px-3 py-2 text-slate-600">{t.project_name}</td>
                        <td className="px-3 py-2 font-semibold text-amber-700">{t.priority}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{t.due_date || 'N/A'}</td>
                        <td className="px-3 py-2 font-bold text-emerald-700">{t.progress_percent}%</td>
                        <td className="px-3 py-2 font-semibold text-sky-700">{t.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 5: AUDIT LOGS TAB */}
          {activeTab === 'Audit Logs' && (
            <div className="space-y-3 text-xs">
              {employeeLogs.length === 0 ? (
                <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-xl">No employee audit logs recorded.</div>
              ) : (
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">User</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Previous Value</th>
                      <th className="px-3 py-2">New Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employeeLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-3 py-2 font-mono text-slate-500">{new Date(log.created_at).toLocaleDateString()}</td>
                        <td className="px-3 py-2 font-bold text-slate-900">{log.user_name}</td>
                        <td className="px-3 py-2 font-semibold text-indigo-700">{log.action}</td>
                        <td className="px-3 py-2 text-rose-700 font-medium">{log.previous_value || 'N/A'}</td>
                        <td className="px-3 py-2 text-emerald-700 font-medium">{log.new_value || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDetailsModal;
