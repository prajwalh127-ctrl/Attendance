import React, { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { 
  Users, 
  UserCheck, 
  UserX, 
  AlertTriangle, 
  Bell, 
  Calendar, 
  ArrowRight,
  Loader2,
  TrendingUp,
  Clock,
  RefreshCw,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { motion } from 'motion/react';
import { toast, Toaster } from 'sonner';
import { DashboardData, Student } from '../types';
import { callWebhook } from '../config';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingAlert, setIsSendingAlert] = useState<Record<string, 'loading' | 'success' | 'error'>>({});
  const [lastUpdated, setLastUpdated] = useState<string>(new Date().toLocaleTimeString());

  const fetchDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const result = await callWebhook({ action: 'getDashboardData' });
      setData(result);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (error) {
      console.error('Dashboard Fetch Error:', error);
      toast.error('Failed to sync dashboard data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchDashboardData();
      
      // Auto-refresh every 60 seconds
      const interval = setInterval(() => {
        fetchDashboardData(false);
      }, 60000);

      return () => clearInterval(interval);
    }
  }, [fetchDashboardData, isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/mark-attendance" replace />;
  }

  const sendAlert = async (student: Student) => {
    setIsSendingAlert(prev => ({ ...prev, [student.rollNo]: 'loading' }));
    try {
      await callWebhook({ 
        action: 'sendAlert', 
        studentName: student.name, 
        phone: student.phone, 
        parentPhone: student.parentPhone,
        percentage: student.attendance 
      });
      
      setIsSendingAlert(prev => ({ ...prev, [student.rollNo]: 'success' }));
      toast.success(`Alert sent to ${student.name}`);
      
      // Reset status after 3 seconds
      setTimeout(() => {
        setIsSendingAlert(prev => {
          const newState = { ...prev };
          delete newState[student.rollNo];
          return newState;
        });
      }, 3000);
    } catch (error) {
      console.error('Alert Error:', error);
      setIsSendingAlert(prev => ({ ...prev, [student.rollNo]: 'error' }));
      toast.error('Failed to send alert');
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, delay }: any) => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`p-6 rounded-3xl border border-slate-100 shadow-sm ${color} relative overflow-hidden group`}
    >
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="p-2.5 bg-white/80 backdrop-blur-sm rounded-xl text-slate-900 shadow-sm">
            <Icon size={20} />
          </div>
          <TrendingUp size={16} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <h3 className="text-sm font-bold text-slate-500 mb-1">{title}</h3>
        <p className="text-3xl font-black text-slate-900 tracking-tight">{value ?? 0}</p>
      </div>
      <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
        <Icon size={120} />
      </div>
    </motion.div>
  );

  const SkeletonCard = () => (
    <div className="p-6 rounded-3xl border border-slate-100 bg-white animate-pulse">
      <div className="w-10 h-10 bg-slate-100 rounded-xl mb-4" />
      <div className="h-4 bg-slate-100 rounded w-24 mb-2" />
      <div className="h-8 bg-slate-100 rounded w-16" />
    </div>
  );

  if (isLoading && !data) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
        </div>
        <div className="h-80 bg-white rounded-3xl border border-slate-100 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-64 bg-white rounded-3xl border border-slate-100 animate-pulse" />
          <div className="h-64 bg-white rounded-3xl border border-slate-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8 pb-12">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 font-medium">Overview of attendance and student performance</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col items-end mr-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Last Updated</span>
            <span className="text-xs font-bold text-slate-600">{lastUpdated}</span>
          </div>
          <button 
            onClick={() => fetchDashboardData()}
            className="p-2.5 bg-white text-slate-600 border border-slate-100 rounded-xl hover:bg-slate-50 transition-all shadow-sm active:scale-95"
            title="Refresh Data"
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm text-sm font-bold text-slate-600">
            <Calendar size={16} />
            {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Students" 
          value={data.totalStudents} 
          icon={Users} 
          color="bg-blue-50/50" 
          delay={0.1}
        />
        <StatCard 
          title="Present Today" 
          value={data.presentToday} 
          icon={UserCheck} 
          color="bg-green-50/50" 
          delay={0.2}
        />
        <StatCard 
          title="Absent Today" 
          value={data.absentToday} 
          icon={UserX} 
          color="bg-red-50/50" 
          delay={0.3}
        />
        <StatCard 
          title="Below 75%" 
          value={data.belowThresholdCount} 
          icon={AlertTriangle} 
          color="bg-orange-50/50" 
          delay={0.4}
        />
      </div>

      {/* Chart Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Monthly Attendance Overview</h2>
            <p className="text-sm text-slate-500">Percentage per student for the current month</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-green-500 rounded-full" />
              <span className="text-slate-500">Safe (≥75%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-red-500 rounded-full" />
              <span className="text-slate-500">At Risk (&lt;75%)</span>
            </div>
          </div>
        </div>
        
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.studentAttendance || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                dy={10}
                tickFormatter={(value) => value.length > 8 ? `${value.substring(0, 8)}...` : value}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                domain={[0, 100]}
              />
              <Tooltip 
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: 'none', 
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  padding: '12px 16px'
                }}
                itemStyle={{ fontWeight: 700, fontSize: '14px' }}
                labelStyle={{ fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}
                formatter={(value: any, name: any, props: any) => [`${value}%`, 'Attendance']}
              />
              <Bar dataKey="attendance" radius={[6, 6, 0, 0]} barSize={40}>
                {(data?.studentAttendance || []).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.attendance >= 75 ? '#22c55e' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* At Risk Students */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                <AlertTriangle size={20} />
              </div>
              <h2 className="text-lg font-bold text-slate-900">At-risk Students</h2>
            </div>
            <span className="px-2.5 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold">
              {data?.atRiskStudents?.length || 0} Students
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Roll No</th>
                  <th className="px-6 py-4">Attendance</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(data?.atRiskStudents || []).map((student) => (
                  <tr key={student.rollNo} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-900 text-sm">{student.name}</span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 font-mono">{student.rollNo}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-black text-red-600">{student.attendance}%</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => sendAlert(student)}
                        disabled={isSendingAlert[student.rollNo] === 'loading' || isSendingAlert[student.rollNo] === 'success'}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ml-auto ${
                          isSendingAlert[student.rollNo] === 'success' 
                            ? 'bg-green-50 text-green-600' 
                            : isSendingAlert[student.rollNo] === 'error'
                            ? 'bg-red-50 text-red-600'
                            : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                        }`}
                      >
                        {isSendingAlert[student.rollNo] === 'loading' ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : isSendingAlert[student.rollNo] === 'success' ? (
                          <CheckCircle2 size={14} />
                        ) : isSendingAlert[student.rollNo] === 'error' ? (
                          <XCircle size={14} />
                        ) : (
                          <Bell size={14} />
                        )}
                        {isSendingAlert[student.rollNo] === 'success' 
                          ? 'Sent!' 
                          : isSendingAlert[student.rollNo] === 'error'
                          ? 'Failed'
                          : 'Send Alert'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 bg-slate-50/50 border-t border-slate-50">
            <button className="w-full py-2 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors flex items-center justify-center gap-2">
              View All At-risk Students <ArrowRight size={14} />
            </button>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Clock size={20} />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
            </div>
          </div>
          <div className="p-6 space-y-6 flex-1">
            {(data?.recentActivity || []).map((activity, i) => (
              <div key={activity.id} className="flex gap-4 group">
                <div className="flex flex-col items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-blue-50" />
                  {i !== (data?.recentActivity || []).length - 1 && <div className="w-0.5 flex-1 bg-slate-100 my-1" />}
                </div>
                <div className="flex-1 pb-6">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-bold text-slate-900 text-sm">{activity.subject}</h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">{activity.date}</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">By {activity.professorName}</p>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-600 rounded-md text-[10px] font-bold">
                      <UserCheck size={10} /> {activity.presentCount} Present
                    </div>
                    <div className="flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-600 rounded-md text-[10px] font-bold">
                      <UserX size={10} /> {activity.absentCount} Absent
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 bg-slate-50/50 border-t border-slate-50">
            <button className="w-full py-2 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors flex items-center justify-center gap-2">
              View Full History <ArrowRight size={14} />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
