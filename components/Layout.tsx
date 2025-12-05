import React from 'react';
import { User } from '../types';
import { LayoutDashboard, Book, Settings, LogOut, FileText, Activity, Lock } from 'lucide-react';

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  currentView: string;
  onChangeView: (view: string) => void;
  children: React.ReactNode;
  isDemo?: boolean;
  onSignupClick?: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ 
  user, 
  onLogout, 
  currentView, 
  onChangeView, 
  children,
  isDemo = false,
  onSignupClick
}) => {
  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-teal-400">
            <Activity /> MetaAI Review
            {isDemo && <span className="text-xs bg-amber-500 text-amber-900 px-1.5 rounded">Demo</span>}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <button 
            onClick={() => onChangeView('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${currentView === 'dashboard' ? 'bg-slate-800 text-teal-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <LayoutDashboard size={20} /> Dashboard
          </button>
          <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-slate-400 hover:bg-slate-800 hover:text-white`}>
            <Book size={20} /> My Projects
          </button>
          {user?.role === 'ADMIN' && (
            <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-slate-400 hover:bg-slate-800 hover:text-white`}>
              <FileText size={20} /> User Management
            </button>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button onClick={() => onChangeView('settings')} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition">
            <Settings size={20} /> Settings
          </button>
          
          {isDemo ? (
             <div className="mt-4 pt-4 border-t border-slate-800">
               <div className="p-3 bg-slate-800 rounded-lg mb-3">
                 <p className="text-xs text-slate-300 mb-2">Like the demo?</p>
                 <button onClick={onSignupClick} className="w-full bg-teal-600 text-white text-sm py-2 rounded font-medium hover:bg-teal-700">Sign Up Free</button>
               </div>
               <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 text-slate-400 hover:text-white text-sm">
                 <LogOut size={16} /> Exit Demo
               </button>
             </div>
          ) : user && (
            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center gap-3 px-2">
              <div className="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-xs font-bold">
                {user.name.charAt(0)}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate capitalize">{user.plan} Plan</p>
              </div>
              <button onClick={onLogout} className="text-slate-400 hover:text-white">
                <LogOut size={18} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
};