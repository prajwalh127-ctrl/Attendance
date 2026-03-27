import React, { useState, useEffect, useMemo } from 'react';
import { Navigate } from 'react-router-dom';
import { 
  Calendar as CalendarIcon, 
  Download, 
  Filter, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  FileText,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  Printer,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  BookOpen
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { toast, Toaster } from 'sonner';
import Papa from 'papaparse';
import { ReportData } from '../types';
import { useAuth } from '../context/AuthContext';
import { callWebhook } from '../config';

const SUBJECTS = [
  'All Subjects',
  'Computer Science',
  'Mathematics',
  'Physics',
  'Chemistry',
  'English'
];

export default function Reports() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Date range defaults to current month
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);
  const [selectedSubject, setSelectedSubject] = useState(isAdmin ? 'All Subjects' : (user?.subject || 'All Subjects'));
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');

  useEffect(() => {
    if (isAdmin) {
      fetchReport();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/mark-attendance" replace />;
  }

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const data = await callWebhook({ 
        action: 'getReports', 
        startDate, 
        endDate, 
        subject: selectedSubject === 'All Subjects' ? undefined : selectedSubject 
      });
      setReportData(data);
    } catch (error) {
      console.error('Report Fetch Error:', error);
      toast.error('Failed to fetch report data');
      
      // Fallback mock data for development
      const mockData: ReportData = {
        summary: {
          totalClasses: 45,
          averageAttendance: 78,
        },
        students: [
          { name: 'Alice Smith', rollNo: 'CS001', totalClasses: 45, present: 42, absent: 3, attendance: 93, status: 'Safe' },
          { name: 'Bob Johnson', rollNo: 'CS002', totalClasses: 45, present: 31, absent: 14, attendance: 68, status: 'Warning' },
          { name: 'Charlie Brown', rollNo: 'CS003', totalClasses: 45, present: 25, absent: 20, attendance: 55, status: 'Critical' },
          { name: 'David Wilson', rollNo: 'CS004', totalClasses: 45, present: 41, absent: 4, attendance: 91, status: 'Safe' },
          { name: 'Eve Davis', rollNo: 'CS005', totalClasses: 45, present: 38, absent: 7, attendance: 84, status: 'Safe' },
        ],
      } as any;
      setReportData(mockData);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRecords = useMemo(() => {
    if (!reportData) return [];
    let records = reportData?.students || [];
    
    if (searchQuery) {
      records = records.filter(r => 
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        r.rollNo.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return records;
  }, [reportData, searchQuery]);

  const exportToCSV = () => {
    if (!reportData) return;
    const csvData = filteredRecords.map(r => ({
      'Student Name': r.name,
      'Roll No': r.rollNo,
      'Total Classes': r.totalClasses,
      'Present': r.present,
      'Absent': r.absent,
      'Attendance %': r.attendance
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendance_report_${startDate}_to_${endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report exported successfully');
  };

  const handlePrint = () => {
    window.print();
  };

  const COLORS = ['#22c55e', '#ef4444'];

  const pieData = reportData?.summary ? [
    { name: 'Present', value: reportData?.summary?.averageAttendance || 0 },
    { name: 'Absent', value: 100 - (reportData?.summary?.averageAttendance || 0) },
  ] : [];

  // Calendar Logic
  const calendarDays = useMemo(() => {
    if (!reportData?.dailyStats) return [];
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = [];
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const stats = reportData.dailyStats.find(s => s.date === dateStr);
      days.push({
        date: dateStr,
        percentage: stats?.percentage || 0,
        present: stats?.present || 0,
        absent: stats?.absent || 0
      });
    }
    return days;
  }, [reportData, startDate, endDate]);

  const getCalendarColor = (percentage: number) => {
    if (percentage === 0) return 'bg-slate-50 text-slate-300';
    if (percentage >= 85) return 'bg-green-500 text-white';
    if (percentage >= 75) return 'bg-green-400 text-white';
    if (percentage >= 60) return 'bg-orange-400 text-white';
    return 'bg-red-500 text-white';
  };

  return (
    <div className="space-y-8 pb-12 print:p-0">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { background: white !important; }
          .main-content { padding: 0 !important; margin: 0 !important; }
          .sidebar { display: none !important; }
        }
      `}} />
      
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 no-print">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Attendance Reports</h1>
          <p className="text-slate-500 font-medium">Analyze and export attendance data</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 px-6 py-3 bg-white text-slate-900 border border-slate-200 rounded-2xl font-bold hover:bg-slate-50 transition-all shadow-sm"
          >
            <Printer size={18} />
            Print PDF
          </button>
          <button 
            onClick={exportToCSV}
            className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
          >
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 no-print">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <CalendarIcon size={14} /> Start Date
            </label>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <CalendarIcon size={14} /> End Date
            </label>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <BookOpen size={14} /> Subject
            </label>
            <select 
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all appearance-none disabled:opacity-50"
            >
              {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button 
              onClick={fetchReport}
              className="w-full py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2"
            >
              <Filter size={18} />
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      {reportData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Avg. Attendance</p>
              <p className={`text-3xl font-black ${(reportData?.summary?.averageAttendance || 0) >= 75 ? 'text-green-600' : 'text-red-600'}`}>
                {reportData?.summary?.averageAttendance || 0}%
              </p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Classes</p>
              <p className="text-3xl font-black text-slate-900">{reportData?.summary?.totalClasses || 0}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Students At Risk</p>
              <p className="text-3xl font-black text-orange-500">{(reportData?.students || []).filter(s => (s.attendance || 0) < 75).length}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Top Performer</p>
              <p className="text-lg font-black text-blue-600 truncate">
                {(reportData?.students || []).length > 0 
                  ? [...(reportData?.students || [])].sort((a, b) => (b.attendance || 0) - (a.attendance || 0))[0].name 
                  : 'N/A'}
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 no-print">
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm lg:col-span-1">
              <div className="flex items-center gap-3 mb-8">
                <PieChartIcon className="text-blue-600" />
                <h2 className="text-xl font-bold text-slate-900">Distribution</h2>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm lg:col-span-2">
              <div className="flex items-center gap-3 mb-8">
                <BarChartIcon className="text-blue-600" />
                <h2 className="text-xl font-bold text-slate-900">Subject-wise Analysis</h2>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportData?.subjectStats || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="subject" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600 }} />
                    <Tooltip />
                    <Bar dataKey="percentage" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* View Toggle & Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button 
                onClick={() => setViewMode('table')}
                className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Table View
              </button>
              <button 
                onClick={() => setViewMode('calendar')}
                className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Calendar View
              </button>
            </div>
            
            {viewMode === 'table' && (
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text"
                  placeholder="Search student..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>
            )}
          </div>

          {/* Main Content Area */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden relative min-h-[400px]">
            <AnimatePresence mode="wait">
              {isLoading && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex items-center justify-center"
                >
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="text-blue-600 animate-spin" size={40} />
                    <p className="text-sm font-bold text-slate-600">Generating report...</p>
                  </div>
                </motion.div>
              )}

              {viewMode === 'table' ? (
                <motion.div 
                  key="table"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="overflow-x-auto"
                >
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                        <th className="px-6 py-4">Student Name</th>
                        <th className="px-6 py-4">Roll No</th>
                        <th className="px-6 py-4">Classes</th>
                        <th className="px-6 py-4">Present</th>
                        <th className="px-6 py-4">Absent</th>
                        <th className="px-6 py-4 text-right">Attendance %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredRecords.map((record) => (
                        <tr 
                          key={record.rollNo} 
                          className={`hover:bg-slate-50/50 transition-colors ${record.attendance < 75 ? 'bg-red-50/30' : ''}`}
                        >
                          <td className="px-6 py-4">
                            <span className="text-sm font-bold text-slate-900">{record.name}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-xs font-mono text-slate-500">{record.rollNo}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-medium text-slate-600">{record.totalClasses}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-bold text-green-600">{record.present}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-bold text-red-600">{record.absent}</span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`text-sm font-black ${record.attendance < 75 ? 'text-red-600' : 'text-green-600'}`}>
                              {record.attendance}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              ) : (
                <motion.div 
                  key="calendar"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-8"
                >
                  <div className="grid grid-cols-7 gap-4">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        {day}
                      </div>
                    ))}
                    {calendarDays.map((day, i) => (
                      <div 
                        key={day.date}
                        className={`aspect-square rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105 shadow-sm group relative ${getCalendarColor(day.percentage)}`}
                      >
                        <span className="text-xs font-bold opacity-60">{new Date(day.date).getDate()}</span>
                        {day.percentage > 0 && (
                          <span className="text-sm font-black">{day.percentage}%</span>
                        )}
                        
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 p-2 bg-slate-900 text-white rounded-xl text-[10px] font-bold opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-20 shadow-xl">
                          <p className="border-b border-white/10 pb-1 mb-1">{day.date}</p>
                          <div className="flex justify-between">
                            <span>Present:</span>
                            <span className="text-green-400">{day.present}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Absent:</span>
                            <span className="text-red-400">{day.absent}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-12 flex flex-wrap items-center justify-center gap-6">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-md bg-green-500" />
                      <span className="text-xs font-bold text-slate-500">Excellent (≥85%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-md bg-green-400" />
                      <span className="text-xs font-bold text-slate-500">Good (75-84%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-md bg-orange-400" />
                      <span className="text-xs font-bold text-slate-500">Warning (60-74%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-md bg-red-500" />
                      <span className="text-xs font-bold text-slate-500">Critical (&lt;60%)</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
}
