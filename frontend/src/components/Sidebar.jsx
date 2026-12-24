import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  Building2, 
  FolderKanban, 
  BarChart3, 
  CheckSquare, 
  FileText, 
  TrendingUp, 
  Bell, 
  Users2, 
  Sparkles, 
  Play, 
  Cpu, 
  Brain, 
  Activity,
  MessageSquare,
  Video
} from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();
  const role = user?.role;

  return (
    <aside className="w-64 bg-[#0d111d] text-slate-300 hidden md:flex flex-col justify-between p-4 shadow-2xl shrink-0 border-r border-slate-800/80 font-sans h-screen sticky top-0 left-0 z-40 overflow-hidden">
      {/* TOP: BRAND HEADER */}
      <div className="flex items-center gap-3 px-2 py-1 border-b border-slate-800/60 pb-3 mb-2 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-black text-white text-base shadow-md shadow-indigo-600/30">
          E
        </div>
        <div>
          <div className="font-black text-sm text-white tracking-wider flex items-center gap-1">
            ENTERPRISE.AI
          </div>
          <span className="text-[10px] font-extrabold text-indigo-400 tracking-widest uppercase block">
            AI OPERATIONS
          </span>
        </div>
      </div>

      {/* MIDDLE: NAVIGATION GROUPS */}
      <nav className="space-y-3 text-sm font-medium flex-1 overflow-y-auto custom-scrollbar pr-1">
        
        {/* GROUP 1: OVERVIEW */}
        <div className="space-y-1">
          <div className="px-2.5 pb-1 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">
            OVERVIEW
          </div>
          
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </NavLink>

          {role === 'Admin' && (
            <NavLink
              to="/employees"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                  isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
                }`
              }
            >
              <Users className="w-4 h-4" />
              Organization
            </NavLink>
          )}

          {role === 'Manager' && (
            <NavLink
              to="/team"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                  isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
                }`
              }
            >
              <Users2 className="w-4 h-4" />
              Organization
            </NavLink>
          )}

          {role === 'Employee' && (
            <NavLink
              to="/my-projects"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                  isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
                }`
              }
            >
              <FolderKanban className="w-4 h-4" />
              Organization
            </NavLink>
          )}

          <NavLink
            to={role === 'Admin' ? '/org-projects' : role === 'Manager' ? '/projects' : '/my-projects'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <FolderKanban className="w-4 h-4" />
            Projects
          </NavLink>
        </div>

        {/* GROUP 2: WORK */}
        <div className="space-y-1 pt-1">
          <div className="px-2.5 pb-1 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">
            WORK
          </div>

          <NavLink
            to={role === 'Employee' ? '/my-tasks' : '/tasks'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <CheckSquare className="w-4 h-4" />
            Tasks
          </NavLink>

          <NavLink
            to="/team-chat"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <MessageSquare className="w-4 h-4" />
            Team Chat
          </NavLink>

          <NavLink
            to="/meetings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Video className="w-4 h-4" />
            Meeting Hub
          </NavLink>

          <NavLink
            to={role === 'Employee' ? '/my-workload' : '/workload'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <BarChart3 className="w-4 h-4" />
            Workload
          </NavLink>

          <NavLink
            to="/reports"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <TrendingUp className="w-4 h-4" />
            Reports
          </NavLink>
        </div>

        {/* GROUP 3: AI & ML */}
        <div className="space-y-1 pt-1">
          <div className="px-2.5 pb-1 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">
            AI & ML
          </div>

          <NavLink
            to="/risk-delay"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Cpu className="w-4 h-4" />
            ML & AI Management
          </NavLink>

          <NavLink
            to="/risk-delay"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Sparkles className="w-4 h-4" />
            AI Control Center
          </NavLink>

          <NavLink
            to="/root-causes"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Brain className="w-4 h-4" />
            AI Analysis
          </NavLink>

          <NavLink
            to="/what-if"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Play className="w-4 h-4" />
            What-If
          </NavLink>
        </div>

        {/* GROUP 4: SYSTEM */}
        <div className="space-y-1 pt-1">
          <div className="px-2.5 pb-1 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">
            SYSTEM
          </div>

          <NavLink
            to="/bottlenecks"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Activity className="w-4 h-4" />
            System Health
          </NavLink>

          <NavLink
            to="/audit-logs"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <FileText className="w-4 h-4" />
            Security & Audit
          </NavLink>

          <NavLink
            to="/my-notifications"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all ${
                isActive ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30' : 'hover:bg-slate-800/60 hover:text-white text-slate-300'
              }`
            }
          >
            <Bell className="w-4 h-4" />
            Notifications
          </NavLink>
        </div>

      </nav>

      {/* BOTTOM: SYSTEM GOVERNANCE STATUS CHIP */}
      <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 text-xs font-bold text-emerald-400 flex items-center gap-2 mt-2 shrink-0">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>System Governance Active</span>
      </div>
    </aside>
  );
};

export default Sidebar;
