import { str, int } from '../utils/helpers';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Users, Search, Filter, Eye, BarChart3, CheckSquare, ShieldAlert } from 'lucide-react';
import EmployeeDetailsModal from '../components/EmployeeDetailsModal';

const ManagerTeamPage = () => {
  const { user } = useAuth();
  const [teamEmployees, setTeamEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [workloadMap, setWorkloadMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [designationFilter, setDesignationFilter] = useState('');
  const [workloadFilter, setWorkloadFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');

  // Details Modal
  const [selectedEmpForDetails, setSelectedEmpForDetails] = useState(null);

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    setLoading(true);
    try {
      const [uRes, pRes, wRes] = await Promise.all([
        api.get('/users?role=Employee'),
        api.get('/projects'),
        api.get('/ai/workload-analytics')
      ]);

      // Role-scoped filtering for Manager's department
      const allEmps = uRes.data.users || [];
      const mgrDeptEmps = user.department_id 
        ? allEmps.filter(e => str(e.department_id) === str(user.department_id))
        : allEmps;

      setTeamEmployees(mgrDeptEmps);
      setProjects(pRes.data.projects || []);

      const wDict = {};
      (wRes.data.workload_analytics || []).forEach(w => {
        wDict[w.user_id] = w;
      });
      setWorkloadMap(wDict);
    } catch (err) {
      console.error("Error loading manager team page", err);
    } finally {
      setLoading(false);
    }
  };

  // Filtered Employees
  const filteredEmployees = teamEmployees.filter(e => {
    const wInfo = workloadMap[e.id] || { workload_percent: 65 };
    const matchesSearch = e.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          e.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDesig = designationFilter ? (e.job_title || '').toLowerCase().includes(designationFilter.toLowerCase()) : true;
    const matchesAvail = availabilityFilter ? e.availability === availabilityFilter : true;

    const matchesWorkload = workloadFilter ? (
      workloadFilter === 'Overloaded' ? wInfo.workload_percent > 85 :
      workloadFilter === 'Balanced' ? (wInfo.workload_percent >= 50 && wInfo.workload_percent <= 85) :
      workloadFilter === 'Underloaded' ? wInfo.workload_percent < 50 : true
    ) : true;

    return matchesSearch && matchesDesig && matchesAvail && matchesWorkload;
  });

  const totalTeamMembers = teamEmployees.length;
  const totalWorkloadPct = teamEmployees.reduce((sum, e) => sum + (workloadMap[e.id]?.workload_percent || 0), 0);
  const avgWorkload = totalTeamMembers > 0 ? Math.round(totalWorkloadPct / totalTeamMembers) : 78;

  const overloadedCount = teamEmployees.filter(e => (workloadMap[e.id]?.workload_percent || 0) > 85).length;
  const underloadedCount = teamEmployees.filter(e => (workloadMap[e.id]?.workload_percent || 0) < 50).length;

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Department Team Telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">MY TEAM</h1>
          <p className="text-xs text-slate-500 mt-1">Manager scoped team directory, skills inventory, capacity monitoring, and workload reassignments</p>
        </div>
      </div>

      {/* MANAGER STATISTICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">TEAM MEMBERS</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalTeamMembers}</div>
          <span className="text-[10px] text-sky-600 font-semibold">Department Scope</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">AVG WORKLOAD</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{avgWorkload}%</div>
          <span className="text-[10px] text-indigo-700 font-semibold">Team Workload Average</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">OVERLOADED</span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{overloadedCount}</div>
          <span className="text-[10px] text-rose-700 font-semibold">&gt;85% Workload</span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase block">UNDERLOADED</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{underloadedCount}</div>
          <span className="text-[10px] text-emerald-700 font-semibold">&lt;50% Workload</span>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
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
            <input
              type="text"
              value={designationFilter}
              onChange={(e) => setDesignationFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
              placeholder="Designation (e.g. Developer)"
            />
          </div>

          <div>
            <select
              value={workloadFilter}
              onChange={(e) => setWorkloadFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Workloads</option>
              <option value="Overloaded">Overloaded (&gt;85%)</option>
              <option value="Balanced">Balanced (50-85%)</option>
              <option value="Underloaded">Underloaded (&lt;50%)</option>
            </select>
          </div>

          <div>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="">All Availability</option>
              <option value="Available">Available</option>
              <option value="Part Time">Part Time</option>
              <option value="Busy">Busy</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        </div>
      </div>

      {/* TEAM TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Skills</th>
                <th className="px-4 py-3">Workload %</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => {
                const w = workloadMap[emp.id] || { workload_percent: 65 };

                return (
                  <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 text-white font-bold flex items-center justify-center text-xs">
                        {emp.full_name?.charAt(0)}
                      </div>
                      <div>
                        <span className="block font-bold">{emp.full_name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">{emp.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">{emp.job_title || 'Developer'}</td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium max-w-xs truncate">{emp.skills || 'Python, React'}</td>
                    <td className="px-4 py-3.5 font-bold text-amber-700">{w.workload_percent || 78}%</td>
                    <td className="px-4 py-3.5 font-semibold text-emerald-700">{emp.availability || 'Available'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        emp.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {emp.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1.5">
                      <button
                        onClick={() => setSelectedEmpForDetails(emp)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold"
                        title="View Details"
                      >
                        👁 View
                      </button>
                      <button
                        onClick={() => setSelectedEmpForDetails(emp)}
                        className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-[11px] font-semibold border border-sky-200"
                        title="View Workload"
                      >
                        📊 Workload
                      </button>
                      <button
                        onClick={() => setSelectedEmpForDetails(emp)}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                        title="View Tasks"
                      >
                        📝 Tasks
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
      <EmployeeDetailsModal
        isOpen={!!selectedEmpForDetails}
        onClose={() => setSelectedEmpForDetails(null)}
        employee={selectedEmpForDetails}
        onUpdate={fetchTeamData}
      />
    </div>
  );
};

export default ManagerTeamPage;
