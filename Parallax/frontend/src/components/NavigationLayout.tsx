import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Dumbbell,
  Video,
  TrendingUp,
  BookOpen,
  Dna,
  FileBarChart,
  CalendarDays,
  Film,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Mic,
  Activity,
  ArrowRight,
  Shield,
  Sparkles,
} from 'lucide-react';
import { cn } from '../utils/cn';

interface NavigationLayoutProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Command Center', route: '/', icon: LayoutDashboard },
  { id: 'mock', label: 'AI Mock Interview', route: '/setup', icon: Video },
  { id: 'dna', label: 'Interview Autopsy', route: '/interview-dna', icon: Dna },
  { id: 'practice', label: 'Weakness Drills', route: '/practice', icon: Dumbbell },
  { id: 'progress', label: 'Skill Matrix', route: '/progress', icon: TrendingUp },
  { id: 'delivery', label: 'Delivery Telemetry', route: '/delivery-analysis', icon: FileBarChart },
  { id: 'risks', label: 'Vulnerability Audit', route: '/risks', icon: AlertTriangle },
  { id: 'vocabulary', label: 'Vocabulary Coach', route: '/vocabulary', icon: BookOpen },
  { id: 'replay', label: 'Session Replay', route: '/replay', icon: Film },
  { id: 'planner', label: 'Adaptive Schedule', route: '/planner', icon: CalendarDays },
];

export const NavigationLayout: React.FC<NavigationLayoutProps> = ({
  currentRoute,
  onNavigate,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#05070A] text-slate-100 flex flex-col font-sans selection:bg-[#00F0FF] selection:text-black">
      {/* Sci-Fi Minimal Translucent Top Navbar */}
      <header
        className={cn(
          'sticky top-0 z-50 flex h-16 items-center justify-between border-b border-[#151D2A] px-6 transition-all duration-300',
          scrolled ? 'bg-[#05070A]/90 backdrop-blur-xl shadow-2xl shadow-cyan-950/20' : 'bg-[#05070A]/70 backdrop-blur-md'
        )}
      >
        <button
          onClick={() => onNavigate('/')}
          className="flex items-center gap-3 group text-left"
        >
          {/* Custom Logo Image from favicon.ico */}
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#00F0FF] via-[#0066FF] to-[#7000FF] p-[1px] shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-shadow overflow-hidden">
            <div className="w-full h-full rounded-xl bg-[#05070A] flex items-center justify-center p-1 relative overflow-hidden">
              <img src="/favicon.ico" alt="APTLY Logo" className="w-full h-full object-contain relative z-10" />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#00F0FF]/20 to-[#7000FF]/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="font-display font-extrabold text-xl tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-[#00F0FF]">
              APTLY
            </span>
            <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase -mt-1">
              AI INTERVIEW PLATFORM
            </span>
          </div>
        </button>

        {/* Center / Navigation Links (Desktop) */}
        <div className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-400">
          <button onClick={() => onNavigate('/')} className="hover:text-[#00F0FF] transition-colors">
            Platform
          </button>
          <button onClick={() => onNavigate('/setup')} className="hover:text-[#00F0FF] transition-colors">
            How It Works
          </button>
          <button onClick={() => onNavigate('/interview-dna')} className="hover:text-[#00F0FF] transition-colors">
            Interview Autopsy
          </button>
          <button onClick={() => onNavigate('/practice')} className="hover:text-[#00F0FF] transition-colors">
            Practice
          </button>
        </div>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B0F17] border border-[#151D2A] text-slate-400 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-[#00F0FF] animate-pulse"></span>
            <span className="text-slate-300">SYSTEM: READY</span>
          </div>

          <button
            onClick={() => onNavigate('/setup')}
            className="relative group overflow-hidden rounded-xl px-4 py-2 font-display text-xs font-semibold text-white transition-all duration-300 bg-gradient-to-r from-[#0066FF] to-[#7000FF] hover:from-[#00F0FF] hover:to-[#0066FF] hover:text-black shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 flex items-center gap-2"
          >
            <span>Start Interview</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar Navigation */}
        <aside
          className={cn(
            'sticky top-16 z-40 flex h-[calc(100vh-4rem)] flex-col border-r border-[#151D2A] bg-[#05070A]/90 backdrop-blur-xl transition-all duration-300',
            collapsed ? 'w-16' : 'w-60'
          )}
        >
          <div className="p-3 border-b border-[#151D2A]/60 flex items-center justify-between">
            {!collapsed && (
              <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase px-2">
                // SYSTEM MODULES
              </span>
            )}
          </div>

          <nav className="flex-1 space-y-1 p-2.5 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = currentRoute === item.route;

              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.route)}
                  className={cn(
                    'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all duration-200 text-left relative group',
                    isActive
                      ? 'bg-[#0B0F17] text-[#00F0FF] border border-[#00F0FF]/30 shadow-lg shadow-cyan-500/10 font-bold'
                      : 'text-slate-400 hover:bg-[#0B0F17]/60 hover:text-slate-200 border border-transparent'
                  )}
                >
                  <Icon className={cn('w-4 h-4 shrink-0 transition-colors', isActive ? 'text-[#00F0FF]' : 'text-slate-500 group-hover:text-cyan-400')} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {isActive && (
                    <span className="absolute right-2 w-1.5 h-1.5 rounded-full bg-[#00F0FF] shadow-sm shadow-[#00F0FF]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-[#151D2A]">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="w-full flex items-center justify-center p-2 rounded-xl text-slate-500 hover:bg-[#0B0F17] hover:text-slate-200 transition-colors"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-[#05070A]/60">
          {children}
        </main>
      </div>
    </div>
  );
};
