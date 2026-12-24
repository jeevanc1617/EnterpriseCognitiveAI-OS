import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FolderKanban, Search, Eye, Users, Calendar, CheckCircle2, Clock } from 'lucide-react';
import ProjectModal from '../components/ProjectModal';
import { str, int } from '../utils/helpers';

const MyProjectsPage = () => {
  const { user } = useAuth();
  const [myProjects, setMyProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Details Modal
  const [selectedProjectForView, setSelectedProjectForView] = useState(null);

  useEffect(() => {
    fetchMyProjects();
  }, [user]);

  const fetchMyProjects = async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects');
      const allProjects = res.data.projects || [];
      // Employee sees projects in their department or projects where they have assigned tasks
      const empProjects = allProjects.filter(p => str(p.department_id) === str(user?.department_id) || (p.assigned_members || []).includes(user?.full_name));

      setMyProjects(empProjects);
    } catch (err) {
      console.error("Error loading employee projects", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = myProjects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading Assigned Projects Directory...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">MY PROJECTS</h1>
          <p className="text-xs text-slate-500 mt-1">Assigned departmental project portfolio, team members, tasks, and milestone timelines</p>
        </div>
      </div>

      {/* SEARCH TOOLBAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            placeholder="Search Project..."
          />
        </div>
      </div>

      {/* PROJECT TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">My Role</th>
                <th className="px-4 py-3">Progress %</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProjects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {p.name}
                    <span className="text-[10px] text-slate-400 block font-normal max-w-xs truncate">{p.description}</span>
                  </td>
                  <td className="px-4 py-3.5 text-indigo-700 font-semibold">{user?.job_title || 'Team Contributor'}</td>
                  <td className="px-4 py-3.5 font-bold text-emerald-700">{p.progress_percent}%</td>
                  <td className="px-4 py-3.5 text-slate-500 font-mono text-[11px]">{p.end_date || 'N/A'}</td>
                  <td className="px-4 py-3.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => setSelectedProjectForView(p)}
                      className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200"
                    >
                      👁 View Project
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <ProjectModal
        isOpen={!!selectedProjectForView}
        onClose={() => setSelectedProjectForView(null)}
        project={selectedProjectForView}
        departments={[]}
        managers={[]}
        onSave={fetchMyProjects}
      />
    </div>
  );
};

export default MyProjectsPage;
