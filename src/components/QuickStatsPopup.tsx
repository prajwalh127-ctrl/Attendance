import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { callWebhook } from '../config';
import { DashboardData } from '../types';
import { 
  X, 
  Calendar, 
  Users, 
  AlertTriangle, 
  ArrowRight,
  LayoutDashboard,
  CheckCircle
} from 'lucide-react';

export default function QuickStatsPopup() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<DashboardData | null>(null);

  React.useEffect(() => {
    if (isAuthenticated && !sessionStorage.getItem('loginPopupSeen')) {
      const timer = setTimeout(() => {
        setIsOpen(true);
        fetchData();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await callWebhook({ action: "getDashboardData" });
      setData(res);
    } catch (err) {
      console.error("Failed to fetch quick stats:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    sessionStorage.setItem('loginPopupSeen', 'true');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    return "Good evening";
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={handleClose}>
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {getGreeting()}, {user?.name}!
              </h2>
              <p className="text-sm text-slate-500">Here's a quick overview for today.</p>
            </div>
            <button 
              onClick={handleClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-xl transition-all"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            {loading ? (
              <div className="space-y-4 animate-pulse">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-20 bg-slate-100 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4">
                {/* Orange Card: Pending Classes */}
                <div className="p-4 bg-orange-50 border border-orange-100 rounded-2xl flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
                    <Calendar size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-orange-600 uppercase tracking-wider">Pending Today</p>
                    <p className="text-2xl font-bold text-orange-900">
                      {data?.pendingClassesToday ?? 0} <span className="text-sm font-normal text-orange-700">classes</span>
                    </p>
                  </div>
                </div>

                {/* Green Card: Present Yesterday */}
                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                    <Users size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-emerald-600 uppercase tracking-wider">Present Yesterday</p>
                    <p className="text-2xl font-bold text-emerald-900">
                      {data?.presentYesterday ?? 0} <span className="text-sm font-normal text-emerald-700">students</span>
                    </p>
                  </div>
                </div>

                {/* Red Card: Below 75% */}
                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-4">
                  <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center text-rose-600">
                    <AlertTriangle size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-rose-600 uppercase tracking-wider">At Risk</p>
                    <p className="text-2xl font-bold text-rose-900">
                      {data?.belowThresholdCount ?? 0} <span className="text-sm font-normal text-rose-700">below 75%</span>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-6 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-4">
            <button
              onClick={() => {
                navigate('/mark-attendance');
                handleClose();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 group"
            >
              <CheckCircle size={18} />
              Mark Attendance
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => {
                navigate('/dashboard');
                handleClose();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-all"
            >
              <LayoutDashboard size={18} />
              Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
