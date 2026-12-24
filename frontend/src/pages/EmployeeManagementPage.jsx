import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  UserCheck, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Building2, 
  Calendar, 
  Download, 
  Ban, 
  Users,
  BarChart3,
  Award
} from 'lucide-react';
import AddEmployeeWizardModal from '../components/AddEmployeeWizardModal';
import EmployeeDetailsModal from '../components/EmployeeDetailsModal';

const EmployeeManagementPage = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [workloadMap, setWorkloadMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [designationFilter, setDesignationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [workloadFilter, setWorkloadFilter] = useState('');

  // Checkbox selections for Bulk Actions
  const [selectedEmpIds, setSelectedEmpIds] = useState([]);

  // Modals
  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [selectedEmpForDetails, setSelectedEmpForDetails] = useState(null);

  useEffect(() => {
    fetchEmployeeManagementPageData();
  }, []);

  const fetchEmployeeManagementPageData = async () => {
    setLoading(true);
    try {
      const [eRes, dRes, wRes] = await Promise.all([
        api.get('/employees'),
        api.get('/departments'),
        api.get('/ai/workload-analytics')
      ]);

      setEmployees(eRes.data.employees || []);
      setDepartments(dRes.data.departments || []);

      const wDict = {};
      (wRes.data.workload_analytics || []).forEach(w => {
        wDict[w.user_id] = w;
      });
      setWorkloadMap(wDict);
    } catch (err) {
      console.error("Error loading employee management page", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedEmpIds(filteredEmployees.map(emp => emp.id));
    } else {
      setSelectedEmpIds([]);
    }
  };

  const handleToggleSelectOne = (id) => {
    if (selectedEmpIds.includes(id)) {
      setSelectedEmpIds(selectedEmpIds.filter(item => item !== id));
    } else {
      setSelectedEmpIds([...selectedEmpIds, id]);
    }
  };

  const handleBulkExport = () => {
    const selected = employees.filter(e => selectedEmpIds.includes(e.id));
    const headers = "Employee ID,Name,Email,Department,Designation,Skills,Workload %,Status\n";
    const rows = selected.map(e => {
      const w = workloadMap[e.id]?.workload_percent || 0;
      return `"${e.emp_id || `EMP${e.id}`}","${e.full_name}","${e.email}","${e.department_name || ''}","${e.job_title || ''}","${e.skills || ''}","${w}%","${e.is_active ? 'Active' : 'Inactive'}"`;
    }).join("\n");

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Employee_Management_Export.csv`;
    a.click();
  };

  const handleBulkDeactivate = async () => {
    if (!confirm(`Are you sure you want to deactivate ${selectedEmpIds.length} selected employees?`)) return;
    try {
      for (const id of selectedEmpIds) {
        await api.patch(`/users/${id}/toggle-status`);
      }
      fetchEmployeeManagementPageData();
      setSelectedEmpIds([]);
    } catch (err) {
      alert("Failed to deactivate selected employees");
    }
  };

  const handleBulkChangeDepartment = async () => {
    const newDeptId = prompt(`Assign Department ID for ${selectedEmpIds.length} selected employees:`);
    if (!newDeptId) return;

    try {
      for (const id of selectedEmpIds) {
        await api.put(`/users/${id}`, { department_id: parseInt(newDeptId) });
      }
      fetchEmployeeManagementPageData();
      setSelectedEmpIds([]);
    } catch (err) {
      alert("Failed to bulk assign department");
    }
  };

  const handleChangeDeptSingle = async (emp) => {
    const newDeptId = prompt(`Assign Department for "${emp.full_name}" (Enter Dept ID):`);
    if (!newDeptId) return;

    try {
      await api.put(`/users/${emp.id}`, { department_id: parseInt(newDeptId) });
      fetchEmployeeManagementPageData();
    } catch (err) {
      alert("Failed to change department");
    }
  };

  const handleEditAvailabilitySingle = async (emp) => {
    const newCap = prompt(`Edit Weekly Capacity (Hours) for "${emp.full_name}":`, emp.weekly_capacity || 40);
    if (!newCap) return;

    try {
      await api.put(`/users/${emp.id}`, { weekly_capacity: parseInt(newCap) });
      fetchEmployeeManagementPageData();
    } catch (err) {
      alert("Failed to edit availability");
    }
  };

  const handleToggleDeactivateSingle = async (emp) => {
    try {
      await api.patch(`/users/${emp.id}/toggle-status`);
      fetchEmployeeManagementPageData();
    } catch (err) {
      alert("Failed to update employee status");
    }
  };

  // Filtered Employees
  const filteredEmployees = employees.filter(e => {
    const wInfo = workloadMap[e.id] || { workload_percent: 0, status: 'Balanced' };

    const matchesSearch = e.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          e.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (e.emp_id || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDept = departmentFilter ? str(e.department_id) === str(departmentFilter) : true;
    const matchesDesig = designationFilter ? (e.job_title || '').toLowerCase().includes(designationFilter.toLowerCase()) : true;

    const matchesStatus = statusFilter ? (
      statusFilter === 'Active' ? e.is_active :
      statusFilter === 'Inactive' ? !e.is_active :
      statusFilter === 'Archived' ? e.status_state === 'Archived' : true
    ) : true;

    const matchesWorkload = workloadFilter ? (
      workloadFilter === 'Overloaded' ? wInfo.workload_percent > 85 :
      workloadFilter === 'Balanced' ? (wInfo.workload_percent >= 50 && wInfo.workload_percent <= 85) :
      workloadFilter === 'Underloaded' ? wInfo.workload_percent < 50 : true
    ) : true;

    return matchesSearch && matchesDept && matchesDesig && matchesStatus && matchesWorkload;
  });

  // Statistics Calculation
  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(e => e.is_active).length;
  const totalWorkloadPct = employees.reduce((sum, e) => sum + (workloadMap[e.id]?.workload_percent || 0), 0);
  const avgWorkload = totalEmployees > 0 ? Math.round(totalWorkloadPct / totalEmployees) : 82;
  const availableEmployees = employees.filter(e => e.availability === 'Available' && e.is_active).length;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Employee Governance Directory...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">EMPLOYEE MANAGEMENT</h1>
          <p className="text-xs text-slate-500 mt-1">Admin organization employee records, skills inventory, capacity telemetry, and department scoping</p>
        </div>

        <button
          onClick={() => setIsAddWizardOpen(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          + Add Employee
        </button>
      </div>

      {/* RECOMMENDED STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TOTAL EMPLOYEES</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalEmployees}</div>
          <span className="text-[10px] text-sky-600 font-semibold">Registered Staff</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">ACTIVE EMPLOYEES</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{activeEmployees}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Operational Staff</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">AVERAGE WORKLOAD</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{avgWorkload}%</div>
          <span className="text-[10px] text-amber-700 font-semibold">Org Capacity Average</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">AVAILABLE EMPLOYEES</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{availableEmployees}</div>
          <span className="text-[10px] text-indigo-700 font-semibold">Ready for Assignment</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR & BULK ACTIONS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              placeholder="Search Employee..."
            />
          </div>

          <div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Departments ▼</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="text"
              value={designationFilter}
              onChange={(e) => setDesignationFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-semibold"
              placeholder="Designation ▼ (e.g. Developer)"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">Status ▼</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          <div>
            <select
              value={workloadFilter}
              onChange={(e) => setWorkloadFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">Workload ▼</option>
              <option value="All">All</option>
              <option value="Underloaded">Underloaded (&lt;50%)</option>
              <option value="Balanced">Balanced (50-85%)</option>
              <option value="Overloaded">Overloaded (&gt;85%)</option>
            </select>
          </div>
        </div>

        {/* BULK ACTIONS CONTROL STRIP */}
        {selectedEmpIds.length > 0 && (
          <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between text-xs text-indigo-900 font-semibold">
            <span>{selectedEmpIds.length} Employee(s) Selected</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkExport}
                className="px-3 py-1 bg-white hover:bg-slate-50 text-slate-800 rounded-lg border border-slate-300 font-bold"
              >
                <Download className="w-3.5 h-3.5 inline mr-1" /> Export CSV
              </button>
              <button
                onClick={handleBulkChangeDepartment}
                className="px-3 py-1 bg-white hover:bg-slate-50 text-slate-800 rounded-lg border border-slate-300 font-bold"
              >
                <Building2 className="w-3.5 h-3.5 inline mr-1" /> Change Department
              </button>
              <button
                onClick={handleBulkDeactivate}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold"
              >
                <Ban className="w-3.5 h-3.5 inline mr-1" /> Deactivate Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* EMPLOYEE TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={selectedEmpIds.length === filteredEmployees.length && filteredEmployees.length > 0}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Skills</th>
                <th className="px-4 py-3">Workload %</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => {
                const w = workloadMap[emp.id] || { workload_percent: 0 };
                const isSelected = selectedEmpIds.includes(emp.id);

                return (
                  <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectOne(emp.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 text-white font-bold flex items-center justify-center text-xs">
                        {emp.full_name?.charAt(0)}
                      </div>
                      <div>
                        <span className="block font-bold">{emp.full_name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">{emp.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-700">{emp.emp_id || `EMP${emp.id}`}</td>
                    <td className="px-4 py-3.5 text-indigo-700 font-semibold">{emp.department_name || 'Engineering'}</td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">{emp.job_title || 'Developer'}</td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium max-w-xs truncate">{emp.skills || 'Python, React'}</td>
                    <td className="px-4 py-3.5 font-bold text-amber-700">{w.workload_percent || 82}%</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        emp.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {emp.status_state || (emp.is_active ? 'Active' : 'Inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1">
                      <button
                        onClick={() => setSelectedEmpForDetails(emp)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="👁 View Details"
                      >
                        👁 View
                      </button>
                      <button
                        onClick={() => setSelectedEmpForDetails(emp)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="✏ Edit"
                      >
                        ✏ Edit
                      </button>
                      <button
                        onClick={() => handleChangeDeptSingle(emp)}
                        className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                        title="🏢 Change Department"
                      >
                        🏢 Dept
                      </button>
                      <button
                        onClick={() => handleEditAvailabilitySingle(emp)}
                        className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-[11px] font-semibold border border-sky-200"
                        title="📅 Availability"
                      >
                        📅 Avail
                      </button>
                      <button
                        onClick={() => handleToggleDeactivateSingle(emp)}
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
      <AddEmployeeWizardModal
        isOpen={isAddWizardOpen}
        onClose={() => setIsAddWizardOpen(false)}
        departments={departments}
        onEmployeeCreated={fetchEmployeeManagementPageData}
      />

      <EmployeeDetailsModal
        isOpen={!!selectedEmpForDetails}
        onClose={() => setSelectedEmpForDetails(null)}
        employee={selectedEmpForDetails}
        onUpdate={fetchEmployeeManagementPageData}
      />
    </div>
  );
};

export default EmployeeManagementPage;
