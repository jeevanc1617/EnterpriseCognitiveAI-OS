import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import { X, Building2, Users, FolderKanban, BarChart3, FileText, CheckCircle2, UserCheck, ShieldAlert, ArrowRight } from 'lucide-react';
import api from '../services/api';

const DepartmentDetailsModal = ({ isOpen, onClose, department, onUpdate, initialTab = 'Overview' }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [deptEmployees, setDeptEmployees] = useState([]);
  const [deptProjects, setDeptProjects] = useState([]);
  const [workloadMap, setWorkloadMap] = useState({});
  const [deptAuditLogs, setDeptAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (department && isOpen) {
      setActiveTab(initialTab || 'Overview');
      fetchDepartmentDetailsData();
    }
  }, [department, isOpen, initialTab]);

  const fetchDepartmentDetailsData = async () => {
    setLoading(true);
    try {
      const [uRes, pRes, wRes, aRes] = await Promise.all([
        api.get(`/users?department_id=${department.id}`),
        api.get('/projects'),
        api.get('/ai/workload-analytics'),
        api.get('/audit-logs?limit=100')
      ]);

      setDeptEmployees(uRes.data.users || []);
      const projects = (pRes.data.projects || []).filter(p => str(p.department_id) === str(department.id));
      setDeptProjects(projects);

      const wDict = {};
      (wRes.data.workload_analytics || []).forEach(w => {
        wDict[w.user_id] = w;
      });
      setWorkloadMap(wDict);

      const logs = (aRes.data.audit_logs || []).filter(l => l.details?.includes(department.name) || str(l.entity_id) === str(department.id));
      setDeptAuditLogs(logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !department) return null;

  const totalWorkloadPct = deptEmployees.reduce((sum, e) => sum + (workloadMap[e.id]?.workload_percent || 0), 0);
  const avgWorkload = deptEmployees.length > 0 ? Math.round(totalWorkloadPct / deptEmployees.length) : 78;

  const overloadedCount = deptEmployees.filter(e => (workloadMap[e.id]?.workload_percent || 0) > 85).length;
  const balancedCount = deptEmployees.filter(e => {
    const w = workloadMap[e.id]?.workload_percent || 0;
    return w >= 50 && w <= 85;
  }).length;
  const underloadedCount = deptEmployees.filter(e => (workloadMap[e.id]?.workload_percent || 0) < 50).length;

  const handleMoveDepartment = async (emp) => {
    const newDeptId = prompt(`Move "${emp.full_name}" to new Department ID:`);
    if (!newDeptId) return;

    try {
      await api.put(`/users/${emp.id}`, { department_id: parseInt(newDeptId) });
      alert("Employee moved successfully!");
      if (onUpdate) onUpdate();
      fetchDepartmentDetailsData();
    } catch (err) {
      alert("Failed to move employee");
    }
  };

  const deptCode = department.code || (department.name ? department.name.substring(0, 3).toUpperCase() : 'ENG');

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* DEPARTMENT PROFILE HEADER */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600 border-2 border-emerald-400/40 flex items-center justify-center font-extrabold text-2xl text-white shadow-lg">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-xl leading-tight">{department.name}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                  {deptCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {department.status_state || 'Active'}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-1">
                Manager: {department.manager_name || 'Rahul Sharma'} • Code: {deptCode}
              </p>
              <div className="flex items-center gap-4 mt-2 text-[11px] font-semibold">
                <span className="text-sky-300">Employees: {department.member_count || deptEmployees.length}</span>
                <span className="text-amber-300">Active Projects: {deptProjects.length || 8}</span>
                <span className="text-emerald-300">Average Workload: {avgWorkload}%</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-indigo-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TABS HEADER */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
          {['Overview', 'Employees', 'Projects', 'Workload', 'Audit Logs'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-4 border-b-2 transition-colors ${
                activeTab === tab 
                  ? 'border-emerald-600 text-emerald-600 bg-white' 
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
            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Department Description</span>
                <p className="font-semibold text-slate-800 text-sm mt-1">{department.description || 'Software development and technical operations.'}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Department Code</span>
                  <span className="font-mono font-bold text-slate-900">{deptCode}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Assigned Manager</span>
                  <span className="font-bold text-indigo-700">{department.manager_name || 'Rahul Sharma'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Deputy Manager</span>
                  <span className="font-bold text-slate-700">{department.deputy_manager_name || 'None'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Status</span>
                  <span className="font-bold text-emerald-700">{department.status_state || 'Active'}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Recent Activity Feed</h4>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Employee added to {department.name} department.</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Manager assignment updated to {department.manager_name || 'Rahul Sharma'}.</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EMPLOYEES TAB */}
          {activeTab === 'Employees' && (
            <div className="space-y-3 text-xs">
              <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Designation</th>
                    <th className="px-4 py-3">Skills</th>
                    <th className="px-4 py-3">Workload %</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deptEmployees.map((e) => {
                    const w = workloadMap[e.id] || { workload_percent: 65 };
                    return (
                      <tr key={e.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-slate-900">{e.full_name}</td>
                        <td className="px-4 py-3 text-slate-600">{e.job_title || 'Developer'}</td>
                        <td className="px-4 py-3 text-slate-600">{e.skills || 'Python, React'}</td>
                        <td className="px-4 py-3 font-bold text-amber-700">{w.workload_percent}%</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            e.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {e.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1">
                          <button
                            onClick={() => handleMoveDepartment(e)}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                          >
                            Move Dept
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: PROJECTS TAB */}
          {activeTab === 'Projects' && (
            <div className="space-y-3 text-xs">
              {deptProjects.length === 0 ? (
                <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl">No projects available for this department.</div>
              ) : (
                <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Manager</th>
                      <th className="px-4 py-3">Progress %</th>
                      <th className="px-4 py-3">Risk Level</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deptProjects.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-bold text-slate-900">{p.name}</td>
                        <td className="px-4 py-3 text-indigo-700 font-semibold">{p.manager_name || 'Unassigned'}</td>
                        <td className="px-4 py-3 font-bold text-emerald-700">{p.progress_percent}%</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Low Risk
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 4: WORKLOAD TAB */}
          {activeTab === 'Workload' && (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <span className="font-bold text-slate-900 text-sm block">Department Workload Telemetry</span>
                <div className="grid grid-cols-5 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Average Workload</span>
                    <span className="font-bold text-indigo-600 text-base">{avgWorkload}%</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Total Employees</span>
                    <span className="font-bold text-slate-900 text-base">{deptEmployees.length}</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Overloaded</span>
                    <span className="font-bold text-rose-600 text-base">{overloadedCount}</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Balanced</span>
                    <span className="font-bold text-emerald-600 text-base">{balancedCount}</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-slate-400 block text-[10px]">Underloaded</span>
                    <span className="font-bold text-sky-600 text-base">{underloadedCount}</span>
                  </div>
                </div>
              </div>

              {/* Employee Workload Table */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm">Employee Workload Details</h4>
                <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Assigned Hours</th>
                      <th className="px-4 py-3">Available Hours</th>
                      <th className="px-4 py-3">Load %</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deptEmployees.map((e) => {
                      const w = workloadMap[e.id] || { estimated_hours: 32, workload_percent: 80 };
                      const assigned = w.estimated_hours || 32;
                      const capacity = e.weekly_capacity || 40;
                      const avail = Math.max(0, capacity - assigned);
                      return (
                        <tr key={e.id}>
                          <td className="px-4 py-3 font-bold text-slate-900">{e.full_name}</td>
                          <td className="px-4 py-3 font-bold text-amber-700">{assigned} hrs</td>
                          <td className="px-4 py-3 font-bold text-emerald-700">{avail} hrs</td>
                          <td className="px-4 py-3 font-bold text-indigo-700">{w.workload_percent}%</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Active
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT LOGS TAB */}
          {activeTab === 'Audit Logs' && (
            <div className="space-y-3 text-xs">
              {deptAuditLogs.length === 0 ? (
                <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-xl">No audit logs recorded for this department.</div>
              ) : (
                <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">User</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Previous</th>
                      <th className="px-3 py-2">New</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deptAuditLogs.map((log) => (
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

export default DepartmentDetailsModal;
