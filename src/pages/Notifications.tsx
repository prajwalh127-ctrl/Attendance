import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { 
  Bell, 
  Search, 
  Download, 
  Filter, 
  Calendar, 
  ChevronLeft, 
  ChevronRight,
  AlertTriangle,
  AlertCircle,
  FileText,
  CheckCircle2,
  XCircle,
  Loader2,
  Inbox
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast, Toaster } from 'sonner';
import Papa from 'papaparse';
import { Notification } from '../types';
import { useAuth } from '../context/AuthContext';
import { callWebhook } from '../config';

type NotificationType = 'All' | 'Warning' | 'Critical' | 'Monthly Report';

export default function Notifications() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<NotificationType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (isAdmin) {
      fetchNotifications();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/mark-attendance" replace />;
  }

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const result = await callWebhook({ action: 'getNotifications' });
      setNotifications(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error('Notifications Fetch Error:', error);
      // Fallback mock data
      const mockNotifications: Notification[] = [
        {
          id: '1',
          timestamp: '2026-03-26 09:30:00',
          studentName: 'Bob Johnson',
          rollNo: 'CS002',
          attendance: 68,
          message: 'Your attendance is currently 68%, which is below the required 75%. Please attend classes regularly to avoid penalties.',
          type: 'Warning',
          status: 'Delivered'
        },
        {
          id: '2',
          timestamp: '2026-03-26 10:15:00',
          studentName: 'Charlie Brown',
          rollNo: 'CS003',
          attendance: 55,
          message: 'CRITICAL ALERT: Your attendance has dropped to 55%. Immediate action is required to maintain your enrollment status.',
          type: 'Critical',
          status: 'Delivered'
        },
        {
          id: '3',
          timestamp: '2026-03-25 14:00:00',
          studentName: 'Alice Smith',
          rollNo: 'CS001',
          attendance: 85,
          message: 'Monthly Attendance Report: Your attendance for March is 85%. Keep up the good work!',
          type: 'Monthly Report',
          status: 'Delivered'
        },
        {
          id: '4',
          timestamp: '2026-03-24 11:45:00',
          studentName: 'Frank Miller',
          rollNo: 'CS006',
          attendance: 62,
          message: 'Your attendance is currently 62%. This is a final warning before your parents are contacted regarding your absence.',
          type: 'Critical',
          status: 'Failed'
        },
        {
          id: '5',
          timestamp: '2026-03-23 16:30:00',
          studentName: 'Heidi Klum',
          rollNo: 'CS008',
          attendance: 71,
          message: 'Your attendance is 71%. You are just below the 75% threshold. One more week of full attendance will bring you back to safe levels.',
          type: 'Warning',
          status: 'Delivered'
        }
      ];
      setNotifications(mockNotifications);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredNotifications = (notifications || []).filter(n => {
    const matchesType = filterType === 'All' || n.type === filterType;
    const matchesSearch = n.studentName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         n.rollNo.toLowerCase().includes(searchQuery.toLowerCase());
    
    const notificationDate = new Date(n.timestamp).getTime();
    const matchesStart = !startDate || notificationDate >= new Date(startDate).getTime();
    const matchesEnd = !endDate || notificationDate <= new Date(endDate).getTime() + 86400000; // End of day

    return matchesType && matchesSearch && matchesStart && matchesEnd;
  });

  const exportToCSV = () => {
    const csvData = filteredNotifications.map(n => ({
      'Date & Time': n.timestamp,
      'Student Name': n.studentName,
      'Roll No': n.rollNo,
      'Attendance %': n.attendance,
      'Message': n.message,
      'Type': n.type,
      'Status': n.status
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `notification_history_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Notification history exported successfully');
  };

  const getTypeBadge = (type: Notification['type']) => {
    switch (type) {
      case 'Warning':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 bg-orange-50 text-orange-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <AlertTriangle size={10} /> Warning
          </span>
        );
      case 'Critical':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <AlertCircle size={10} /> Critical
          </span>
        );
      case 'Monthly Report':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <FileText size={10} /> Monthly Report
          </span>
        );
    }
  };

  const getStatusBadge = (status: Notification['status']) => {
    switch (status) {
      case 'Delivered':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 bg-green-50 text-green-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <CheckCircle2 size={10} /> Delivered
          </span>
        );
      case 'Failed':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <XCircle size={10} /> Failed
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 size={40} className="text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">Loading notification history...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Notification History</h1>
          <p className="text-slate-500 font-medium">Track all alerts and reports sent to students</p>
        </div>
        <button 
          onClick={exportToCSV}
          disabled={filteredNotifications.length === 0}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={18} />
          Export as CSV
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
            {(['All', 'Warning', 'Critical', 'Monthly Report'] as NotificationType[]).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  filterType === type 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex-1 min-w-[240px] relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Search by student name or roll number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-slate-50">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date Range:</span>
            <div className="flex items-center gap-2">
              <input 
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
              <span className="text-slate-300">to</span>
              <input 
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
            </div>
          </div>
          
          {(startDate || endDate || searchQuery || filterType !== 'All') && (
            <button 
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setSearchQuery('');
                setFilterType('All');
              }}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {filteredNotifications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Date & Time</th>
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Roll No</th>
                  <th className="px-6 py-4">Attendance</th>
                  <th className="px-6 py-4">Message Sent</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                <AnimatePresence mode="popLayout">
                  {filteredNotifications.map((notification) => (
                    <motion.tr 
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={notification.id} 
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-900">{notification.timestamp.split(' ')[0]}</span>
                          <span className="text-[10px] font-bold text-slate-400">{notification.timestamp.split(' ')[1]}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-bold text-slate-900">{notification.studentName}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-mono text-slate-500">{notification.rollNo}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm font-black ${notification.attendance < 75 ? 'text-red-600' : 'text-green-600'}`}>
                          {notification.attendance}%
                        </span>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <div 
                          className="text-xs text-slate-500 truncate cursor-help" 
                          title={notification.message}
                        >
                          {notification.message.length > 60 
                            ? `${notification.message.substring(0, 60)}...` 
                            : notification.message}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getTypeBadge(notification.type)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end">
                          {getStatusBadge(notification.status)}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <Inbox size={40} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">No alerts sent yet</h3>
            <p className="text-slate-500 max-w-sm mx-auto font-medium">
              Alerts will appear here when students fall below the attendance threshold or when monthly reports are generated.
            </p>
            {(startDate || endDate || searchQuery || filterType !== 'All') && (
              <button 
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setSearchQuery('');
                  setFilterType('All');
                }}
                className="mt-6 px-6 py-2 bg-blue-50 text-blue-600 rounded-xl font-bold hover:bg-blue-100 transition-all"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination Placeholder */}
      {filteredNotifications.length > 0 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Showing {filteredNotifications.length} of {notifications.length} notifications
          </p>
          <div className="flex items-center gap-2">
            <button className="p-2 border border-slate-100 rounded-xl text-slate-400 hover:bg-slate-50 transition-all disabled:opacity-30" disabled>
              <ChevronLeft size={18} />
            </button>
            <button className="p-2 border border-slate-100 rounded-xl text-slate-400 hover:bg-slate-50 transition-all disabled:opacity-30" disabled>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
