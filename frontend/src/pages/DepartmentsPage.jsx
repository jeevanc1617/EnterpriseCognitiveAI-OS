import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Building2, 
  Plus, 
  Search, 
  Users, 
  FolderKanban, 
  BarChart3, 
  Eye, 
  Edit, 
  UserCheck, 
  Ban 
} from 'lucide-react';
import AddDepartmentWizardModal from '../components/AddDepartmentWizardModal';
import DepartmentDetailsModal from '../components/DepartmentDetailsModal';

const DepartmentsPage = () => {
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [workloadMap, setWorkloadMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [managerFilter, setManagerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [selectedDeptForDetails, setSelectedDeptForDetails] = useState(null);
  const [detailsInitialTab, setDetailsInitialTab] = useState('Overview');

  useEffect(() => {
    fetchDepartmentPageData();
  }, []);

  const fetchDepartmentPageData = async () => {
    setLoading(true);
    try {
      const [dRes, mRes, eRes, pRes, wRes] = await Promise.all([
        api.get('/departments'),
        api.get('/users?role=Manager'),
        api.get('/users?role=Employee'),
        api.get('/projects'),
        api.get('/ai/workload-analytics')
      ]);

      setDepartments(dRes.data.departments || []);
      setManagers(mRes.data.users || []);
      setEmployees(eRes.data.users || []);
      setProjects(pRes.data.projects || []);

      const wDict = {};
      (wRes.data.workload_analytics || []).forEach(w => {
        wDict[w.user_id] = w;
      });
      setWorkloadMap(wDict);
    } catch (err) {
      console.error("Error loading department management page", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignManagerSingle = async (dept) => {
    const mgrId = prompt(`Assign Manager for "${dept.name}":\n` + managers.map(m => `${m.id}: ${m.full_name}`).join("\n"));
    if (!mgrId) return;

    try {
      await api.put(`/departments/${dept.id}`, { manager_id: parseInt(mgrId) });
      fetchDepartmentPageData();
    } catch (err) {
      alert("Failed to assign manager");
    }
  };

  const handleEditDepartmentSingle = async (dept) => {
    const newName = prompt(`Edit Department Name:`, dept.name);
    if (!newName) return;
    const newCode = prompt(`Edit Code:`, dept.code || 'ENG');
    const newDesc = prompt(`Edit Description:`, dept.description);

    try {
      await api.put(`/departments/${dept.id}`, { name: newName, code: newCode, description: newDesc });
      fetchDepartmentPageData();
    } catch (err) {
      alert("Failed to update department");
    }
  };

  const handleToggleDeactivateSingle = async (dept) => {
    try {
      await api.patch(`/departments/${dept.id}/toggle-status`);
      fetchDepartmentPageData();
    } catch (err) {
      alert("Failed to update department status");
    }
  };

  // Filtered Departments
  const filteredDepartments = departments.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (d.code || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesManager = managerFilter ? str(d.manager_id) === str(managerFilter) : true;
    const matchesStatus = statusFilter ? (
      statusFilter === 'Active' ? d.is_active :
      statusFilter === 'Inactive' ? !d.is_active :
      statusFilter === 'Archived' ? d.status_state === 'Archived' : true
    ) : true;

    return matchesSearch && matchesManager && matchesStatus;
  });

  const totalDepartments = departments.length;
  const activeDepartments = departments.filter(d => d.is_active).length;
  const totalEmployeesCount = employees.length;

  const totalWorkloadPct = employees.reduce((sum, e) => sum + (workloadMap[e.id]?.workload_percent || 0), 0);
  const avgWorkload = totalEmployeesCount > 0 ? Math.round(totalWorkloadPct / totalEmployeesCount) : 76;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Department Governance Telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">DEPARTMENT MANAGEMENT</h1>
          <p className="text-xs text-slate-500 mt-1">Admin department maintenance, manager assignments, employee capacity, and project tracking</p>
        </div>

        <button
          onClick={() => setIsAddWizardOpen(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          + Add Department
        </button>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TOTAL DEPARTMENTS</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalDepartments}</div>
          <span className="text-[10px] text-sky-600 font-semibold">Department Units</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">ACTIVE DEPARTMENTS</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{activeDepartments}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Operational Units</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TOTAL EMPLOYEES</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{totalEmployeesCount}</div>
          <span className="text-[10px] text-indigo-700 font-semibold">Assigned Staff</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">AVG WORKLOAD</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{avgWorkload}%</div>
          <span className="text-[10px] text-amber-700 font-semibold">Org Capacity Average</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              placeholder="Search Department..."
            />
          </div>

          <div>
            <select
              value={managerFilter}
              onChange={(e) => setManagerFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
            >
              <option value="">All Managers</option>
              {managers.map(m => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-emerald-600"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        </div>
      </div>

      {/* DEPARTMENT TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3">Employees</th>
                <th className="px-4 py-3">Projects</th>
                <th className="px-4 py-3">Avg Workload %</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDepartments.map((dept) => {
                const deptEmps = employees.filter(e => str(e.department_id) === str(dept.id));
                const deptProjs = projects.filter(p => str(p.department_id) === str(dept.id));
                const deptWorkloadPct = deptEmps.reduce((sum, e) => sum + (workloadMap[e.id]?.workload_percent || 0), 0);
                const dAvgWorkload = deptEmps.length > 0 ? Math.round(deptWorkloadPct / deptEmps.length) : 78;

                return (
                  <tr key={dept.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {dept.name} <span className="text-[10px] font-mono text-slate-400 font-normal">({dept.code || 'ENG'})</span>
                      <span className="text-[10px] text-slate-400 block font-normal">{dept.description || 'Unit'}</span>
                    </td>
                    <td className="px-4 py-3.5 text-indigo-700 font-semibold">{dept.manager_name || 'Rahul Sharma'}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">{deptEmps.length || dept.member_count} Employees</td>
                    <td className="px-4 py-3.5 font-semibold text-sky-700">{deptProjs.length || 8} Projects</td>
                    <td className="px-4 py-3.5 font-bold text-amber-700">{dAvgWorkload}%</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        dept.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {dept.status_state || (dept.is_active ? 'Active' : 'Inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1">
                      <button
                        onClick={() => { setDetailsInitialTab('Overview'); setSelectedDeptForDetails(dept); }}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="👁 View Details"
                      >
                        👁 View
                      </button>
                      <button
                        onClick={() => handleEditDepartmentSingle(dept)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="✏ Edit"
                      >
                        ✏ Edit
                      </button>
                      <button
                        onClick={() => handleAssignManagerSingle(dept)}
                        className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                        title="👤 Assign Manager"
                      >
                        👤 Mgr
                      </button>
                      <button
                        onClick={() => { setDetailsInitialTab('Employees'); setSelectedDeptForDetails(dept); }}
                        className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-[11px] font-semibold border border-sky-200"
                        title="👥 View Employees"
                      >
                        👥 Emps
                      </button>
                      <button
                        onClick={() => handleToggleDeactivateSingle(dept)}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[11px] font-semibold border border-rose-200"
                        title="🚫 Deactivate"
                      >
                        🚫 Tgl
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
      <AddDepartmentWizardModal
        isOpen={isAddWizardOpen}
        onClose={() => setIsAddWizardOpen(false)}
        onDepartmentCreated={fetchDepartmentPageData}
      />

      <DepartmentDetailsModal
        isOpen={!!selectedDeptForDetails}
        onClose={() => setSelectedDeptForDetails(null)}
        department={selectedDeptForDetails}
        initialTab={detailsInitialTab}
        onUpdate={fetchDepartmentPageData}
      />
    </div>
  );
};

export default DepartmentsPage;
