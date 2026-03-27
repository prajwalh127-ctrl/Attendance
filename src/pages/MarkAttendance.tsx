import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Calendar as CalendarIcon, 
  BookOpen, 
  Send, 
  Loader2,
  Check,
  Search,
  X,
  RotateCcw,
  AlertCircle,
  User,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast, Toaster } from 'sonner';
import { callWebhook } from "../config";
import { useAuth } from '../context/AuthContext';

const SUBJECTS = [
  'Math',
  'Physics',
  'Chemistry',
  'English',
  'CS'
];

interface Student {
  Name?: string;
  studentName?: string;
  "Roll No"?: string;
  rollNo?: string;
  Phone?: string;
  phone?: string;
  "Parent Phone"?: string;
  parentPhone?: string;
  "Attendance %"?: string;
  attendancePercentage?: string;
}

interface UndoState {
  rollNo: string;
  name: string;
  status: 'Present' | 'Absent';
  timestamp: number;
}

export default function MarkAttendance() {
  const { user } = useAuth();
  const isProfessor = user?.role === 'professor';
  
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [total, setTotal] = useState(0);
  const [selectedSubject, setSelectedSubject] = useState(user?.subject || SUBJECTS[0]);
  const [markedStatus, setMarkedStatus] = useState<Record<string, 'Present' | 'Absent'>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoState | null>(null);
  
  const todayDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).split('/').join('-');

  const loadStudents = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await callWebhook({ action: "getStudents" });
      const list = Array.isArray(data.students) ? data.students : [];
      setStudents(list);
      setTotal(list.length);
    } catch (err) {
      console.error("Load students error:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (user?.subject) {
      setSelectedSubject(user.subject);
    }
  }, [user]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const name = (s.Name || s.studentName || '').toLowerCase();
      const roll = (s["Roll No"] || s.rollNo || '').toLowerCase();
      const query = searchQuery.toLowerCase();
      return name.includes(query) || roll.includes(query);
    });
  }, [students, searchQuery]);

  const counts = useMemo(() => {
    const present = Object.values(markedStatus).filter(v => v === 'Present').length;
    const absent = Object.values(markedStatus).filter(v => v === 'Absent').length;
    const marked = present + absent;
    return { present, absent, marked, pending: total - marked };
  }, [markedStatus, total]);

  const handleMark = (rollNo: string, name: string, status: 'Present' | 'Absent') => {
    setMarkedStatus(prev => ({ ...prev, [rollNo]: status }));
    setUndoToast({ rollNo, name, status, timestamp: Date.now() });
  };

  const handleUndo = () => {
    if (undoToast) {
      setMarkedStatus(prev => {
        const next = { ...prev };
        delete next[undoToast.rollNo];
        return next;
      });
      setUndoToast(null);
    }
  };

  const markAllPresent = () => {
    const next: Record<string, 'Present' | 'Absent'> = {};
    students.forEach(s => {
      const roll = s["Roll No"] || s.rollNo || '';
      if (roll) next[roll] = 'Present';
    });
    setMarkedStatus(next);
  };

  const handleSubmit = async () => {
    if (counts.marked < total) return;
    
    setIsSubmitting(true);
    try {
      await callWebhook({
        action: "markAttendance",
        date: todayDate,
        subject: selectedSubject,
        professor: user?.name || "Professor",
        students: students.map(s => {
          const roll = s["Roll No"] || s.rollNo || '';
          return {
            studentName: s.Name || s.studentName,
            rollNo: roll,
            phone: String(s.Phone || s.phone || ""),
            parentPhone: String(s["Parent Phone"] || s.parentPhone || ""),
            status: markedStatus[roll],
            attendancePercentage: s["Attendance %"] || "0%"
          };
        })
      });
      setShowSuccess(true);
      setTimeout(() => {
        resetPage();
      }, 3000);
    } catch (err) {
      console.error("Submit error:", err);
      toast.error("Submission failed. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPage = () => {
    setShowSuccess(false);
    setMarkedStatus({});
    setSearchQuery('');
    setUndoToast(null);
  };

  if (showSuccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed inset-0 z-50 bg-green-600 flex items-center justify-center p-6"
      >
        <div className="bg-white rounded-[2.5rem] p-10 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check size={40} strokeWidth={3} />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Submitted!</h2>
          <p className="text-slate-500 font-bold mb-8">
            {counts.present} Present, {counts.absent} Absent
          </p>
          <button 
            onClick={resetPage}
            className="w-full py-4 bg-green-600 text-white rounded-2xl font-black text-lg hover:bg-green-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-200"
          >
            Mark Another Class
            <ArrowRight size={20} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-32">
      <Toaster position="bottom-center" />
      
      {/* Header Section */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 mb-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <BookOpen size={12} /> Subject
            </label>
            <select 
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              disabled={isProfessor && !!user?.subject}
              className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all appearance-none disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <CalendarIcon size={12} /> Date
            </label>
            <div className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-bold text-slate-400 cursor-not-allowed">
              {todayDate}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <User size={12} /> Professor
            </label>
            <div className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-bold text-slate-400 cursor-not-allowed overflow-hidden text-ellipsis whitespace-nowrap">
              {user?.name || "Professor"}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Counter Bar */}
      <div className="sticky top-4 z-30 mb-6">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl border border-white shadow-xl shadow-slate-200/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-black text-slate-900">
              {counts.marked} <span className="text-slate-300">/</span> {total} <span className="text-slate-400 text-sm font-bold ml-2">Marked</span>
            </h3>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-black">Present: {counts.present}</span>
              <span className="px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-black">Absent: {counts.absent}</span>
              <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-black">Pending: {counts.pending}</span>
            </div>
          </div>
          
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden flex">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(counts.present / total) * 100}%` }}
              className="h-full bg-green-500"
            />
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(counts.absent / total) * 100}%` }}
              className="h-full bg-red-500"
            />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <button 
          onClick={markAllPresent}
          disabled={loading || error || students.length === 0}
          className="flex-shrink-0 px-6 py-4 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200"
        >
          <CheckCircle size={18} />
          Mark All Present
        </button>
        
        <div className="relative flex-grow group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
          <input 
            type="text"
            placeholder="Search by name or roll number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-12 py-4 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-all"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 px-2">
        <p className="text-sm font-bold text-slate-500">
          Showing <span className="text-slate-900">{filteredStudents.length}</span> of <span className="text-slate-900">{students.length}</span> students
        </p>
      </div>

      {/* Student List */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-50">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="p-6 flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl" />
                  <div className="space-y-2">
                    <div className="w-32 h-4 bg-slate-100 rounded-full" />
                    <div className="w-20 h-3 bg-slate-50 rounded-full" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="w-24 h-10 bg-slate-50 rounded-xl" />
                  <div className="w-24 h-10 bg-slate-50 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">Could not load students</h3>
            <p className="text-slate-500 font-bold mb-6">There was an error fetching the student list.</p>
            <button 
              onClick={loadStudents}
              className="px-8 py-3 bg-red-600 text-white rounded-xl font-black text-sm hover:bg-red-700 transition-all flex items-center gap-2 mx-auto"
            >
              <RotateCcw size={18} />
              Retry
            </button>
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <User size={32} />
            </div>
            <p className="text-slate-500 font-black">No students found. Add students first.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filteredStudents.map((s) => {
              const roll = s["Roll No"] || s.rollNo || '';
              const name = s.Name || s.studentName || '';
              const status = markedStatus[roll];
              
              return (
                <div 
                  key={roll}
                  className={`p-6 flex items-center justify-between transition-all duration-300 ${
                    status === 'Present' ? 'bg-green-50/50' : 
                    status === 'Absent' ? 'bg-red-50/50' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm transition-colors ${
                      status === 'Present' ? 'bg-green-100 text-green-600' :
                      status === 'Absent' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {roll.slice(-2)}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900">{name}</h4>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{roll}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleMark(roll, name, 'Present')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                        status === 'Present' 
                          ? 'bg-green-600 text-white border-2 border-green-800 shadow-lg shadow-green-200' 
                          : 'bg-slate-50 text-slate-400 hover:bg-green-50 hover:text-green-600'
                      }`}
                    >
                      <CheckCircle size={14} />
                      Present
                    </button>
                    <button 
                      onClick={() => handleMark(roll, name, 'Absent')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                        status === 'Absent' 
                          ? 'bg-red-600 text-white border-2 border-red-800 shadow-lg shadow-red-200' 
                          : 'bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-600'
                      }`}
                    >
                      <XCircle size={14} />
                      Absent
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div className="fixed bottom-8 left-0 right-0 px-6 z-40">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={handleSubmit}
            disabled={counts.marked < total || isSubmitting || loading || error}
            className={`w-full py-5 rounded-[2rem] font-black text-xl transition-all flex items-center justify-center gap-3 shadow-2xl ${
              counts.marked === total && !isSubmitting
                ? 'bg-slate-900 text-white hover:scale-[1.02] active:scale-95 shadow-slate-300' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" size={24} />
                Submitting...
              </>
            ) : (
              <>
                <Send size={24} />
                Submit Attendance ({counts.marked}/{total})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Undo Toast */}
      <AnimatePresence>
        {undoToast && (
          <UndoToast 
            key={undoToast.timestamp}
            name={undoToast.name}
            status={undoToast.status}
            onUndo={handleUndo}
            onClose={() => setUndoToast(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const UndoToast: React.FC<{ 
  name: string; 
  status: string; 
  onUndo: () => void; 
  onClose: () => void;
}> = ({ name, status, onUndo, onClose }) => {
  const [progress, setProgress] = useState(100);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const start = Date.now();
    const duration = 5000;
    
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      
      if (remaining === 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        onClose();
      }
    }, 10);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [onClose]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="fixed bottom-32 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-sm bg-slate-900 text-white rounded-2xl overflow-hidden shadow-2xl z-50"
    >
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            status === 'Present' ? 'bg-green-500' : 'bg-red-500'
          }`}>
            {status === 'Present' ? <Check size={16} /> : <XCircle size={16} />}
          </div>
          <p className="text-sm font-bold">
            <span className="text-slate-400">{name} marked</span> {status}
          </p>
        </div>
        <button 
          onClick={onUndo}
          className="text-xs font-black uppercase tracking-widest text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
        >
          <RotateCcw size={12} />
          Undo
        </button>
      </div>
      <div className="h-1 bg-slate-800">
        <motion.div 
          className="h-full bg-blue-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  );
};
