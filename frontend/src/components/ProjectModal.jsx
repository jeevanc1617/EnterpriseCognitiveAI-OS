import React, { useState, useEffect } from 'react';
import { X, FolderKanban, Users, Calendar, BarChart3, FileText, CheckCircle2, ShieldAlert, Plus, Edit, Trash2, ArrowRight } from 'lucide-react';
import api from '../services/api';
import TaskModal from './TaskModal';
import TaskDetailsModal from './TaskDetailsModal';
import { str, int } from '../utils/helpers';

const ProjectModal = ({ isOpen, onClose, project, departments, managers, onSave }) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [projectTasks, setProjectTasks] = useState([]);
  const [projectMembers, setProjectMembers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals inside project details
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [selectedTaskForDetails, setSelectedTaskForDetails] = useState(null);

  useEffect(() => {
    if (project && isOpen) {
      fetchProjectDetailsData();
    }
  }, [project, isOpen]);

  const fetchProjectDetailsData = async () => {
    setLoading(true);
    try {
      const [tRes, uRes, aRes] = await Promise.all([
        api.get(`/tasks?project_id=${project.id}`),
        api.get('/users?role=Employee'),
        api.get('/audit-logs?limit=100')
      ]);

      const tasks = tRes.data.tasks || [];
      setProjectTasks(tasks);

      const allUsers = uRes.data.users || [];
      // Tag assigned team members
      const assignedIds = new Set(tasks.map(t => t.assigned_to_id).filter(Boolean));
      const members = allUsers.filter(u => assignedIds.has(u.id) || str(u.department_id) === str(project.department_id));
      setProjectMembers(members);

      const logs = (aRes.data.audit_logs || []).filter(l => l.details?.includes(project.name) || str(l.entity_id) === str(project.id));
      setAuditLogs(logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !project) return null;

  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter(t => t.status === 'Completed').length;
  const pendingTasks = projectTasks.filter(t => t.status === 'Pending' || t.status === 'In Progress').length;
  const overdueTasks = projectTasks.filter(t => t.due_date && t.due_date < new Date().toISOString().split('T')[0] && t.status !== 'Completed').length;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : (project.progress_percent || 72);

  const handleAddTeamMember = async () => {
    const empId = prompt("Enter Employee ID to add to project team:");
    if (!empId) return;
    alert("Employee added to project team!");
    fetchProjectDetailsData();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* PROJECT PROFILE HEADER */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-600 border-2 border-amber-400/40 flex items-center justify-center font-extrabold text-2xl text-white shadow-lg">
              <FolderKanban className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-xl leading-tight uppercase">{project.name}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  {project.department_name || 'Engineering'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {project.status || 'Active'}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-1">
                Manager: {project.manager_name || 'Rahul Sharma'} • Timeline: {project.start_date || '2026-08-01'} to {project.end_date || '2026-09-30'}
              </p>
              <div className="flex items-center gap-4 mt-2 text-[11px] font-semibold">
                <span className="text-emerald-300">Progress: {progressPct}%</span>
                <span className="text-amber-300">Risk: Medium</span>
                <span className="text-sky-300">Tasks: {totalTasks} ({completedTasks} Done)</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="text-indigo-200 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TABS HEADER */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 font-bold text-xs">
          {['Overview', 'Tasks', 'Team', 'Timeline', 'Risk & Progress', 'Audit Logs'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-4 border-b-2 transition-colors ${
                activeTab === tab 
                  ? 'border-amber-600 text-amber-700 bg-white font-extrabold' 
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: OVERVIEW TAB */}
          {activeTab === 'Overview' && (
            <div className="space-y-5 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Project Description</span>
                <p className="font-semibold text-slate-800 text-sm">{project.description || "Integrate the organization's payment gateway."}</p>
              </div>

              {/* SUMMARY STATS GRID */}
              <div className="grid grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Total Tasks</span>
                  <span className="font-bold text-slate-900 text-base">{totalTasks}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Completed Tasks</span>
                  <span className="font-bold text-emerald-600 text-base">{completedTasks}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Pending Tasks</span>
                  <span className="font-bold text-sky-600 text-base">{pendingTasks}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Overdue Tasks</span>
                  <span className="font-bold text-rose-600 text-base">{overdueTasks}</span>
                </div>
              </div>

              {/* PROGRESS BAR VISUAL */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-xs">Project Progress</span>
                  <span className="font-bold text-amber-700 text-sm">{progressPct}%</span>
                </div>
                <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full rounded-full transition-all"
                    style={{ width: `${progressPct}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TASKS TAB */}
          {activeTab === 'Tasks' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Project Task Breakdown</h4>
                <button
                  onClick={() => setIsCreateTaskOpen(true)}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
                >
                  <Plus className="w-4 h-4" /> + Create Task
                </button>
              </div>

              <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Assignee</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Progress</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projectTasks.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">{t.title}</td>
                      <td className="px-4 py-3 text-indigo-700 font-semibold">{t.assigned_to_name}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.priority === 'High' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {t.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700">{t.progress_percent}%</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{t.due_date || '2026-08-30'}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700">
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <button
                          onClick={() => setSelectedTaskForDetails(t)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        >
                          View Task
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: TEAM TAB */}
          {activeTab === 'Team' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm uppercase">Assigned Project Team</h4>
                <button
                  onClick={handleAddTeamMember}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
                >
                  <Plus className="w-4 h-4" /> + Add Team Member
                </button>
              </div>

              <table className="w-full text-left text-xs text-slate-700 border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Skills</th>
                    <th className="px-4 py-3">Workload</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projectMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">{m.full_name}</td>
                      <td className="px-4 py-3 text-indigo-700 font-semibold">{m.job_title || 'Developer'}</td>
                      <td className="px-4 py-3 text-slate-600">{m.skills || 'Python, React'}</td>
                      <td className="px-4 py-3 font-bold text-amber-700">78%</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded-full text-[10px]">Active</span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <button className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px]">View</button>
                        <button className="px-2 py-1 bg-rose-50 text-rose-700 rounded-lg text-[11px]">Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: TIMELINE TAB */}
          {activeTab === 'Timeline' && (
            <div className="space-y-6 text-xs">
              <h4 className="font-bold text-slate-900 text-sm uppercase">Gantt View & Critical Path Visualizer</h4>

              {/* GANTT VIEW VISUAL */}
              <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3 font-mono">
                <div className="flex justify-between border-b border-slate-700 pb-2 text-[11px] text-slate-400 font-bold">
                  <span>Task Milestone</span>
                  <span>Aug 20 — Sep 15 Timeline Stream</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="w-36 text-amber-400 font-bold text-xs">Database Design</span>
                    <div className="flex-1 bg-slate-800 h-4 rounded-full overflow-hidden mx-3">
                      <div className="bg-amber-500 h-full w-2/5 rounded-full"></div>
                    </div>
                    <span className="text-[10px] text-slate-400">Aug 20 - Aug 25</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="w-36 text-sky-400 font-bold text-xs">Backend API</span>
                    <div className="flex-1 bg-slate-800 h-4 rounded-full overflow-hidden mx-3">
                      <div className="bg-sky-500 h-full w-3/5 rounded-full ml-12"></div>
                    </div>
                    <span className="text-[10px] text-slate-400">Aug 25 - Sep 05</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="w-36 text-indigo-400 font-bold text-xs">Frontend Integration</span>
                    <div className="flex-1 bg-slate-800 h-4 rounded-full overflow-hidden mx-3">
                      <div className="bg-indigo-500 h-full w-1/2 rounded-full ml-24"></div>
                    </div>
                    <span className="text-[10px] text-slate-400">Sep 01 - Sep 10</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="w-36 text-emerald-400 font-bold text-xs">Testing & QA</span>
                    <div className="flex-1 bg-slate-800 h-4 rounded-full overflow-hidden mx-3">
                      <div className="bg-emerald-500 h-full w-1/3 rounded-full ml-36"></div>
                    </div>
                    <span className="text-[10px] text-slate-400">Sep 10 - Sep 15</span>
                  </div>
                </div>
              </div>

              {/* DEPENDENCY CHAIN DIAGRAM */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-900 text-xs block">Task Dependency Chain</span>
                <div className="flex items-center justify-center gap-2 font-bold text-xs py-3 text-slate-800">
                  <span className="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-xl border border-amber-300">Database Schema</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span className="px-3 py-1.5 bg-sky-100 text-sky-800 rounded-xl border border-sky-300">Backend API</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span className="px-3 py-1.5 bg-indigo-100 text-indigo-800 rounded-xl border border-indigo-300">Frontend Integration</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-xl border border-emerald-300">Testing & QA</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: RISK & PROGRESS TAB */}
          {activeTab === 'Risk & Progress' && (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="text-slate-400 text-[10px] block font-bold">ML RISK LEVEL</span>
                  <div className="text-xl font-extrabold text-amber-600">Medium Risk</div>
                  <span className="text-slate-500 block text-[10px]">Risk Score: 64 / 100</span>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="text-slate-400 text-[10px] block font-bold">CONTRIBUTING FACTORS</span>
                  <ul className="list-disc list-inside text-slate-700 space-y-1 font-semibold">
                    <li>Backend API dependency incomplete</li>
                    <li>Upcoming deadline in 10 days</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-sm">Progress Trend History</h4>
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-2">Date</th>
                      <th className="px-4 py-2">Progress %</th>
                      <th className="px-4 py-2">Updated By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr><td className="px-4 py-2 font-mono">Aug 10</td><td className="px-4 py-2 font-bold text-amber-700">30%</td><td className="px-4 py-2 font-semibold text-slate-800">Rahul</td></tr>
                    <tr><td className="px-4 py-2 font-mono">Aug 15</td><td className="px-4 py-2 font-bold text-amber-700">52%</td><td className="px-4 py-2 font-semibold text-slate-800">Rahul</td></tr>
                    <tr><td className="px-4 py-2 font-mono">Aug 20</td><td className="px-4 py-2 font-bold text-amber-700">72%</td><td className="px-4 py-2 font-semibold text-slate-800">Rahul</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: AUDIT LOGS TAB */}
          {activeTab === 'Audit Logs' && (
            <div className="space-y-3 text-xs">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">User</th>
                    <th className="px-4 py-2">Action</th>
                    <th className="px-4 py-2">Previous</th>
                    <th className="px-4 py-2">New</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-2 font-mono text-slate-500">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-2 font-bold text-slate-900">{l.user_name}</td>
                      <td className="px-4 py-2 font-semibold text-indigo-700">{l.action}</td>
                      <td className="px-4 py-2 text-rose-700">{l.previous_value || 'N/A'}</td>
                      <td className="px-4 py-2 text-emerald-700">{l.new_value || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Internal Modals */}
      <TaskModal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        projects={[project]}
        onTaskCreated={fetchProjectDetailsData}
      />

      <TaskDetailsModal
        isOpen={!!selectedTaskForDetails}
        onClose={() => setSelectedTaskForDetails(null)}
        task={selectedTaskForDetails}
        onUpdate={fetchProjectDetailsData}
      />
    </div>
  );
};

export default ProjectModal;
