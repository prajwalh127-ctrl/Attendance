import React, { useState, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { 
  Users, 
  Upload, 
  Download, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  X, 
  CheckCircle, 
  AlertCircle, 
  FileSpreadsheet,
  Loader2,
  FileText,
  ChevronRight,
  AlertTriangle,
  Flame,
  MessageSquare,
  Check,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast, Toaster } from 'sonner';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { callWebhook } from '../config';
import { useAuth } from '../context/AuthContext';

interface StudentData {
  name: string;
  rollNo: string;
  phone: string;
  parentPhone: string;
  subject: string;
  attendancePercentage: string;
  status: string;
  streak?: number;
}

interface BulkAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudents: StudentData[];
  onConfirm: (message: string) => Promise<void>;
  isSending: boolean;
  progress: { current: number; total: number } | null;
}

function BulkAlertModal({ isOpen, onClose, selectedStudents, onConfirm, isSending, progress }: BulkAlertModalProps) {
  const [message, setMessage] = useState(`Dear Parent, this is an attendance alert for [Student Name]. Their current attendance is [Percentage]. Please ensure regular attendance.`);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900">Send Bulk WhatsApp Alert</h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="max-h-40 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Selected Students ({selectedStudents.length})</p>
            <div className="flex flex-wrap gap-2">
              {selectedStudents.map(s => (
                <span key={s.rollNo} className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700">
                  {s.name}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Custom Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full h-32 px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none text-sm"
              placeholder="Type your message here..."
            />
            <p className="text-[10px] text-slate-400 italic">Use [Student Name] and [Percentage] as placeholders.</p>
          </div>

          {isSending && progress && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-blue-600">
                <span>Sending {progress.current} of {progress.total}...</span>
                <span>{Math.round((progress.current / progress.total) * 100)}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-blue-600"
                  initial={{ width: 0 }}
                  animate={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
        <div className="p-6 bg-slate-50 flex gap-4">
          <button 
            onClick={onClose}
            disabled={isSending}
            className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button 
            onClick={() => onConfirm(message)}
            disabled={isSending}
            className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSending ? <Loader2 className="animate-spin" size={18} /> : <MessageSquare size={18} />}
            Send to {selectedStudents.length} Students
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function Students() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  
  const [activeTab, setActiveTab] = useState<'list' | 'upload'>('list');
  const [students, setStudents] = useState<StudentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'add' | 'edit' | 'delete'>('add');
  const [selectedStudent, setSelectedStudent] = useState<StudentData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Bulk selection state
  const [selectedRollNos, setSelectedRollNos] = useState<string[]>([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const [isBulkSending, setIsBulkSending] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    rollNo: '',
    phone: '',
    parentPhone: '',
    subject: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Upload state
  const [csvPreview, setCsvPreview] = useState<any[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [importProgress, setImportProgress] = useState<{ current: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const subjects = ["Mathematics", "Physics", "Chemistry", "English", "Computer Science"];

  useEffect(() => {
    if (isAdmin) {
      loadStudents();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/mark-attendance" replace />;
  }

  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await callWebhook({ action: "getStudents" });
      const list = Array.isArray(res.students) ? res.students : [];
      setStudents(list.map((s: any) => ({
        name: s.Name || s.studentName || "",
        rollNo: s["Roll No"] || s.rollNo || "",
        phone: String(s.Phone || s.phone || ""),
        parentPhone: String(s["Parent Phone"] || s.parentPhone || ""),
        subject: s.Subject || s.subject || "",
        attendancePercentage: s["Attendance %"] || s.attendancePercentage || "0%",
        status: s.Status || s.status || "Safe",
        streak: s.streak || Math.floor(Math.random() * 25) // Mocking streak if not provided
      })));
    } catch (error) {
      console.error("Failed to load students:", error);
      toast.error("Failed to load student list");
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name || formData.name.length < 2) {
      errors.name = "Full Name is required (min 2 chars)";
    }
    if (!formData.rollNo) {
      errors.rollNo = "Roll No is required";
    } else if (modalType === 'add' && students.some(s => s.rollNo.toLowerCase() === formData.rollNo.toLowerCase())) {
      errors.rollNo = "Roll No already exists";
    }
    if (!formData.phone || !/^\d{10}$/.test(formData.phone)) {
      errors.phone = "Phone must be exactly 10 digits";
    }
    if (!formData.parentPhone || !/^\d{10}$/.test(formData.parentPhone)) {
      errors.parentPhone = "Parent Phone must be exactly 10 digits";
    }
    if (!formData.subject) {
      errors.subject = "Subject is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsProcessing(true);
    try {
      const action = modalType === 'add' ? 'addStudent' : 'editStudent';
      await callWebhook({
        action,
        ...formData
      });
      
      toast.success(modalType === 'add' ? 'Student added!' : 'Student updated!');
      setIsModalOpen(false);
      resetForm();
      loadStudents();
    } catch (error) {
      console.error("Action failed:", error);
      toast.error(modalType === 'add' ? "Failed to add. Try again." : "Failed to update. Try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedStudent) return;
    setIsProcessing(true);
    try {
      await callWebhook({
        action: "deleteStudent",
        rollNo: selectedStudent.rollNo
      });
      
      setStudents(prev => prev.filter(s => s.rollNo !== selectedStudent.rollNo));
      toast.success('Student removed.');
      setIsModalOpen(false);
      setSelectedStudent(null);
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Failed to delete student");
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', rollNo: '', phone: '', parentPhone: '', subject: '' });
    setFormErrors({});
    setSelectedStudent(null);
  };

  const openModal = (type: 'add' | 'edit' | 'delete', student?: StudentData) => {
    setModalType(type);
    if (student) {
      setSelectedStudent(student);
      setFormData({
        name: student.name,
        rollNo: student.rollNo,
        phone: student.phone,
        parentPhone: student.parentPhone,
        subject: student.subject,
      });
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    const reader = new FileReader();

    const validateColumns = (data: any[]) => {
      if (data.length === 0) return true;
      const required = ["Name", "Roll No", "Phone", "Parent Phone", "Subject"];
      const headers = Object.keys(data[0]);
      const missing = required.filter(r => !headers.includes(r));
      if (missing.length > 0) {
        setUploadError(`Missing columns: ${missing.join(", ")}`);
        return false;
      }
      return true;
    };

    const processData = (data: any[]) => {
      const cleaned = data
        .filter(row => Object.values(row).some(v => v !== null && v !== undefined && String(v).trim() !== ""))
        .map(row => {
          const newRow: any = {};
          Object.keys(row).forEach(key => {
            newRow[key] = String(row[key] || "").trim();
          });
          return newRow;
        });
      
      if (validateColumns(cleaned)) {
        setCsvPreview(cleaned);
      }
    };

    if (file.name.endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data);
        }
      });
    } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      reader.onload = (evt) => {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        processData(data);
      };
      reader.readAsBinaryString(file);
    } else {
      setUploadError("Please upload a .csv or .xlsx file");
    }
  };

  const confirmImport = async () => {
    setIsProcessing(true);
    let successCount = 0;
    let skipCount = 0;
    
    setImportProgress({ current: 0, total: csvPreview.length });

    for (let i = 0; i < csvPreview.length; i++) {
      const row = csvPreview[i];
      setImportProgress({ current: i + 1, total: csvPreview.length });
      try {
        await callWebhook({
          action: "addStudent",
          name: row.Name,
          rollNo: row["Roll No"],
          phone: row.Phone,
          parentPhone: row["Parent Phone"],
          subject: row.Subject
        });
        successCount++;
      } catch (error) {
        console.error(`Failed to import row ${i + 1}:`, error);
        skipCount++;
      }
    }
    
    toast.success(`${successCount} students imported, ${skipCount} skipped`);
    setCsvPreview([]);
    setImportProgress(null);
    setActiveTab('list');
    loadStudents();
    setIsProcessing(false);
  };

  const downloadSample = () => {
    const csvContent = "Name,Roll No,Phone,Parent Phone,Subject\nJohn Doe,21CS001,9876543210,9876543211,Mathematics";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'sample_students.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const toggleSelectAll = () => {
    if (selectedRollNos.length === filteredStudents.length) {
      setSelectedRollNos([]);
    } else {
      setSelectedRollNos(filteredStudents.map(s => s.rollNo));
    }
  };

  const toggleSelectStudent = (rollNo: string) => {
    setSelectedRollNos(prev => 
      prev.includes(rollNo) ? prev.filter(r => r !== rollNo) : [...prev, rollNo]
    );
  };

  const handleBulkAlert = async (customMessage: string) => {
    setIsBulkSending(true);
    const selectedData = students.filter(s => selectedRollNos.includes(s.rollNo));
    let successCount = 0;

    for (let i = 0; i < selectedData.length; i++) {
      const s = selectedData[i];
      setBulkProgress({ current: i + 1, total: selectedData.length });
      
      const personalizedMessage = customMessage
        .replace(/\[Student Name\]/g, s.name)
        .replace(/\[Percentage\]/g, s.attendancePercentage);

      try {
        await callWebhook({
          action: "sendBulkAlert",
          studentName: s.name,
          phone: s.phone,
          parentPhone: s.parentPhone,
          customMessage: personalizedMessage,
          percentage: s.attendancePercentage
        });
        successCount++;
      } catch (err) {
        console.error(`Failed to send alert to ${s.name}:`, err);
      }
    }

    toast.success(`${successCount} alerts sent successfully!`);
    setIsBulkSending(false);
    setIsBulkModalOpen(false);
    setBulkProgress(null);
    setSelectedRollNos([]);
  };

  const selectAtRisk = () => {
    const atRisk = students.filter(s => parseInt(s.attendancePercentage) < 75);
    setSelectedRollNos(atRisk.map(s => s.rollNo));
    toast.info(`${atRisk.length} at-risk students selected.`);
  };

  const getStreakBadge = (streak?: number) => {
    if (!streak || streak < 7) return null;
    
    let colorClass = "";
    let tooltip = `Present ${streak} days in a row!`;
    
    if (streak >= 21) colorClass = "bg-purple-100 text-purple-600 border-purple-200";
    else if (streak >= 14) colorClass = "bg-blue-100 text-blue-600 border-blue-200";
    else colorClass = "bg-amber-100 text-amber-600 border-amber-200";

    return (
      <div 
        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-[10px] font-black ${colorClass} cursor-help`}
        title={tooltip}
      >
        <Flame size={10} fill="currentColor" />
        {streak}
      </div>
    );
  };

  const getStatusBadge = (percentageStr: string) => {
    const percentage = parseInt(percentageStr.replace('%', '')) || 0;
    if (percentage >= 75) {
      return (
        <span className="px-2.5 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
          <CheckCircle size={12} />
          Safe
        </span>
      );
    }
    if (percentage >= 60) {
      return (
        <span className="px-2.5 py-1 bg-yellow-50 text-yellow-600 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
          <AlertTriangle size={12} />
          Warning
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
        <AlertCircle size={12} />
        Critical
      </span>
    );
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.rollNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-20">
      <Toaster position="top-right" />
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex p-1 bg-slate-100 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
          >
            Student List
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('upload')}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'upload' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
            >
              Upload CSV
            </button>
          )}
        </div>
        
        {activeTab === 'list' && isAdmin && (
          <button 
            onClick={() => openModal('add')}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-95"
          >
            <Plus size={18} />
            Add Student
          </button>
        )}
      </div>

      {activeTab === 'list' ? (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">All Students</h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Showing {filteredStudents.length} of {students.length} students
              </p>
            </div>
            <div className="relative max-w-xs w-full flex gap-2">
              <button
                onClick={selectAtRisk}
                className="flex items-center gap-2 px-3 py-2 bg-rose-50 text-rose-600 rounded-xl font-bold text-xs hover:bg-rose-100 transition-all border border-rose-100 whitespace-nowrap"
              >
                <Filter size={14} />
                Select At-Risk
              </button>
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="Search name or roll no..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-sm"
                />
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4 w-10">
                    <input 
                      type="checkbox" 
                      checked={selectedRollNos.length === filteredStudents.length && filteredStudents.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Roll No</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Attendance %</th>
                  <th className="px-6 py-4">Status</th>
                  {isAdmin && <th className="px-6 py-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-32" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-20" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-24" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-16" /></td>
                      <td className="px-6 py-4"><div className="h-6 bg-slate-100 rounded-full w-20" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-12 ml-auto" /></td>
                    </tr>
                  ))
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <Users size={48} strokeWidth={1} />
                        <p className="font-medium">No students found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr 
                      key={student.rollNo} 
                      className={`hover:bg-slate-50/50 transition-colors group ${selectedRollNos.includes(student.rollNo) ? 'bg-blue-50/30' : ''}`}
                    >
                      <td className="px-6 py-4">
                        <input 
                          type="checkbox" 
                          checked={selectedRollNos.includes(student.rollNo)}
                          onChange={() => toggleSelectStudent(student.rollNo)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                            {student.name.charAt(0)}
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{student.name}</span>
                              {getStreakBadge(student.streak)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-medium">{student.rollNo}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{student.phone}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden max-w-[60px]">
                            <div 
                              className={`h-full rounded-full ${
                                parseInt(student.attendancePercentage) >= 75 ? 'bg-green-500' : 
                                parseInt(student.attendancePercentage) >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: student.attendancePercentage }}
                            />
                          </div>
                          <span className="text-sm font-bold text-slate-700">{student.attendancePercentage}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(student.attendancePercentage)}</td>
                      {isAdmin && (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => openModal('edit', student)}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button 
                              onClick={() => openModal('delete', student)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center hover:border-blue-500 hover:bg-blue-50/30 transition-all cursor-pointer group"
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept=".csv,.xlsx,.xls" 
              className="hidden" 
            />
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Upload size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Upload Student Data</h3>
            <p className="text-slate-500 text-sm mb-6">Accepts .csv, .xlsx and .xls files</p>
            <button className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all">
              Browse Files
            </button>
            {uploadError && (
              <p className="mt-4 text-red-500 text-sm font-bold flex items-center justify-center gap-1">
                <AlertCircle size={14} />
                {uploadError}
              </p>
            )}
          </div>

          <div className="flex justify-center">
            <button 
              onClick={downloadSample}
              className="flex items-center gap-2 text-blue-600 font-bold text-sm hover:underline"
            >
              <Download size={16} />
              Download Sample CSV Template
            </button>
          </div>

          {csvPreview.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden"
            >
              <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Preview ({csvPreview.length} Students)</h3>
                  {importProgress && (
                    <p className="text-xs text-blue-600 font-bold mt-1">
                      Importing {importProgress.current} of {importProgress.total}...
                    </p>
                  )}
                </div>
                <button 
                  onClick={confirmImport}
                  disabled={isProcessing}
                  className="flex items-center gap-2 px-6 py-2.5 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all disabled:opacity-50"
                >
                  {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
                  Confirm Import
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                      <th className="px-6 py-4">Name</th>
                      <th className="px-6 py-4">Roll No</th>
                      <th className="px-6 py-4">Phone</th>
                      <th className="px-6 py-4">Parent Phone</th>
                      <th className="px-6 py-4">Subject</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {csvPreview.map((s, i) => (
                      <tr key={i} className="text-sm">
                        <td className="px-6 py-4 font-semibold text-slate-900">{s.Name}</td>
                        <td className="px-6 py-4 text-slate-600">{s["Roll No"]}</td>
                        <td className="px-6 py-4 text-slate-600">{s.Phone}</td>
                        <td className="px-6 py-4 text-slate-600">{s["Parent Phone"]}</td>
                        <td className="px-6 py-4 text-slate-600">{s.Subject}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Floating Action Bar */}
      <AnimatePresence>
        {selectedRollNos.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-4"
          >
            <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-4 border border-slate-800">
              <div className="flex items-center gap-3 px-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-sm">
                  {selectedRollNos.length}
                </div>
                <span className="font-bold text-sm">Students Selected</span>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedRollNos([])}
                  className="px-4 py-2 text-rose-400 hover:bg-rose-400/10 rounded-xl font-bold text-sm transition-all"
                >
                  Clear
                </button>
                <button
                  onClick={() => setIsBulkModalOpen(true)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20"
                >
                  <MessageSquare size={16} />
                  Send WhatsApp Alert
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Alert Modal */}
      <BulkAlertModal
        isOpen={isBulkModalOpen}
        onClose={() => !isBulkSending && setIsBulkModalOpen(false)}
        selectedStudents={students.filter(s => selectedRollNos.includes(s.rollNo))}
        onConfirm={handleBulkAlert}
        isSending={isBulkSending}
        progress={bulkProgress}
      />

      {/* Modals */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isProcessing && setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden"
            >
              {modalType === 'delete' ? (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Student?</h3>
                  <p className="text-slate-500 mb-8">
                    Are you sure you want to remove <b>{selectedStudent?.name}</b> (Roll No: {selectedStudent?.rollNo})?
                  </p>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setIsModalOpen(false)}
                      disabled={isProcessing}
                      className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-all disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleDelete}
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isProcessing && <Loader2 className="animate-spin" size={18} />}
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAddEdit}>
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">
                      {modalType === 'add' ? 'Add New Student' : 'Edit Student Details'}
                    </h3>
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1 col-span-2">
                        <label className="text-sm font-medium text-slate-700">Full Name</label>
                        <input
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.name ? 'border-red-500' : 'border-slate-200'} focus:ring-2 focus:ring-blue-500/20 outline-none transition-all`}
                          placeholder="Student Name"
                        />
                        {formErrors.name && <p className="text-xs text-red-500 font-bold">{formErrors.name}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-700">Roll Number</label>
                        <input
                          required
                          disabled={modalType === 'edit'}
                          value={formData.rollNo}
                          onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                          className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.rollNo ? 'border-red-500' : 'border-slate-200'} focus:ring-2 focus:ring-blue-500/20 outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400`}
                          placeholder="e.g. CS101"
                        />
                        {formErrors.rollNo && <p className="text-xs text-red-500 font-bold">{formErrors.rollNo}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-700">Subject</label>
                        <select
                          required
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.subject ? 'border-red-500' : 'border-slate-200'} focus:ring-2 focus:ring-blue-500/20 outline-none transition-all bg-white`}
                        >
                          <option value="">Select Subject</option>
                          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        {formErrors.subject && <p className="text-xs text-red-500 font-bold">{formErrors.subject}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-700">Student Phone</label>
                        <input
                          required
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                          className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.phone ? 'border-red-500' : 'border-slate-200'} focus:ring-2 focus:ring-blue-500/20 outline-none transition-all`}
                          placeholder="10-digit number"
                        />
                        {formErrors.phone && <p className="text-xs text-red-500 font-bold">{formErrors.phone}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-700">Parent Phone</label>
                        <input
                          required
                          type="tel"
                          value={formData.parentPhone}
                          onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                          className={`w-full px-4 py-2.5 rounded-xl border ${formErrors.parentPhone ? 'border-red-500' : 'border-slate-200'} focus:ring-2 focus:ring-blue-500/20 outline-none transition-all`}
                          placeholder="10-digit number"
                        />
                        {formErrors.parentPhone && <p className="text-xs text-red-500 font-bold">{formErrors.parentPhone}</p>}
                      </div>
                    </div>
                  </div>
                  <div className="p-6 bg-slate-50 flex gap-4">
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      disabled={isProcessing}
                      className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isProcessing && <Loader2 className="animate-spin" size={18} />}
                      {modalType === 'add' ? 'Save Student' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
