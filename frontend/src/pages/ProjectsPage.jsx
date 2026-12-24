import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  FolderKanban, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Users, 
  BarChart3, 
  Calendar, 
  Archive,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import AddProjectWizardModal from '../components/AddProjectWizardModal';
import ProjectModal from '../components/ProjectModal';
import { str, int } from '../utils/helpers';

const ProjectsPage = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [riskMap, setRiskMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [managerFilter, setManagerFilter] = useState('');

  // Modals
  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [selectedProjectForEdit, setSelectedProjectForEdit] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    fetchProjectsPageData();
  }, [user]);

  const fetchProjectsPageData = async () => {
    setLoading(true);
    try {
      const [pRes, dRes, mRes] = await Promise.all([
        api.get('/projects'),
        api.get('/departments'),
        api.get('/users?role=Manager')
      ]);

      const allProjs = pRes.data.projects || [];
      // Role-scoped filtering for Manager
      const scopedProjs = (user?.role === 'Manager' && user?.department_id)
        ? allProjs.filter(p => str(p.department_id) === str(user.department_id) || str(p.manager_id) === str(user.id))
        : allProjs;

      setProjects(scopedProjs);
      setDepartments(dRes.data.departments || []);
      setManagers(mRes.data.users || []);

      // Calculate Scikit-Learn Risk Scores
      const rDict = {};
      for (const p of scopedProjs) {
        try {
          const rRes = await api.get(`/ai/project-risk/${p.id}`);
          rDict[p.id] = rRes.data.risk_analysis || { risk_category: 'Low', risk_score: 0.2 };
        } catch (e) {
          rDict[p.id] = { risk_category: 'Low', risk_score: 0.15 };
        }
      }
      setRiskMap(rDict);
    } catch (err) {
      console.error("Error loading projects page", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleArchive = async (p) => {
    try {
      await api.patch(`/projects/${p.id}/archive`);
      fetchProjectsPageData();
    } catch (err) {
      alert("Failed to update project archive status");
    }
  };

  // Filtered Projects
  const filteredProjects = projects.filter(p => {
    const rInfo = riskMap[p.id] || { risk_category: 'Low' };
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (p.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDept = deptFilter ? str(p.department_id) === str(deptFilter) : true;
    const matchesStatus = statusFilter ? p.status === statusFilter : true;
    const matchesRisk = riskFilter ? rInfo.risk_category === riskFilter : true;
    const matchesManager = managerFilter ? str(p.manager_id) === str(managerFilter) : true;

    return matchesSearch && matchesDept && matchesStatus && matchesRisk && matchesManager;
  });

  const totalProjects = projects.length;
  const activeProjects = projects.filter(p => p.status === 'In Progress' || p.status === 'Active').length;
  const completedProjects = projects.filter(p => p.status === 'Completed').length;
  const atRiskProjects = Object.values(riskMap).filter(r => r.risk_category === 'High' || r.risk_category === 'Medium').length;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Project Control Directory...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">PROJECT MANAGEMENT</h1>
          <p className="text-xs text-slate-500 mt-1">Authorized project governance, progress tracking, milestone timelines, and ML risk evaluation</p>
        </div>

        <button
          onClick={() => setIsAddWizardOpen(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-amber-600/20 flex items-center gap-2 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          + Create Project
        </button>
      </div>

      {/* DYNAMIC STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TOTAL PROJECTS</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalProjects}</div>
          <span className="text-[10px] text-sky-600 font-semibold">Authorized Scope</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">ACTIVE PROJECTS</span>
          <div className="text-2xl font-extrabold text-sky-600 mt-1">{activeProjects}</div>
          <span className="text-[10px] text-sky-700 font-semibold">In Execution</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">COMPLETED</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{completedProjects}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Milestones Delivered</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">AT RISK</span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{atRiskProjects}</div>
          <span className="text-[10px] text-rose-700 font-semibold">ML Risk Flagged</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-600"
              placeholder="Search Project..."
            />
          </div>

          <div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
            >
              <option value="">Department</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
            >
              <option value="">Status</option>
              <option value="In Progress">In Progress</option>
              <option value="Planning">Planning</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
            >
              <option value="">Risk</option>
              <option value="High">High Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="Low">Low Risk</option>
            </select>
          </div>

          <div>
            <select
              value={managerFilter}
              onChange={(e) => setManagerFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
            >
              <option value="">Manager</option>
              {managers.map(m => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* PROJECT DIRECTORY TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3">Progress %</th>
                <th className="px-4 py-3">Risk Level</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProjects.map((p) => {
                const r = riskMap[p.id] || { risk_category: 'Low', risk_score: 0.15 };
                return (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {p.name}
                      <span className="text-[10px] text-slate-400 block font-normal max-w-xs truncate">{p.description}</span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">{p.department_name}</td>
                    <td className="px-4 py-3.5 text-indigo-700 font-semibold">{p.manager_name || 'Rahul Sharma'}</td>
                    <td className="px-4 py-3.5 font-bold text-emerald-700">{p.progress_percent}%</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        r.risk_category === 'High' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                        r.risk_category === 'Medium' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {r.risk_category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 font-mono text-[11px]">
                      {p.end_date || '30 Sep'}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1">
                      <button
                        onClick={() => { setSelectedProjectForEdit(p); setIsEditModalOpen(true); }}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="👁 View Details"
                      >
                        👁 View
                      </button>
                      <button
                        onClick={() => { setSelectedProjectForEdit(p); setIsEditModalOpen(true); }}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="✏ Edit"
                      >
                        ✏ Edit
                      </button>
                      <button
                        onClick={() => { setSelectedProjectForEdit(p); setIsEditModalOpen(true); }}
                        className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                        title="👥 Manage Team"
                      >
                        👥 Team
                      </button>
                      <button
                        onClick={() => { setSelectedProjectForEdit(p); setIsEditModalOpen(true); }}
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold border border-emerald-200"
                        title="📊 View Progress"
                      >
                        📊 Progress
                      </button>
                      <button
                        onClick={() => { setSelectedProjectForEdit(p); setIsEditModalOpen(true); }}
                        className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-[11px] font-semibold border border-sky-200"
                        title="📅 View Timeline"
                      >
                        📅 Timeline
                      </button>
                      <button
                        onClick={() => handleToggleArchive(p)}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[11px] font-semibold border border-rose-200"
                        title="🗃 Archive"
                      >
                        🗃 Archive
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <AddProjectWizardModal
        isOpen={isAddWizardOpen}
        onClose={() => setIsAddWizardOpen(false)}
        departments={departments}
        managers={managers}
        onProjectCreated={fetchProjectsPageData}
      />

      <ProjectModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        project={selectedProjectForEdit}
        departments={departments}
        managers={managers}
        onSave={fetchProjectsPageData}
      />
    </div>
  );
};

export default ProjectsPage;
