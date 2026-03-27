import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { 
  Users, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Key, 
  X, 
  Loader2,
  CheckCircle,
  AlertCircle,
  Mail,
  Briefcase,
  Phone,
  BookOpen,
  Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast, Toaster } from 'sonner';
import { Professor } from '../types';
import { useAuth } from '../context/AuthContext';
import { callWebhook } from '../config';

const INITIAL_PROFESSORS: Professor[] = [
  { name: 'Dr. Smith', email: 'smith@college.edu', employeeId: 'EMP001', subject: 'Computer Science', department: 'Engineering', status: 'Active', phone: '9876543210' },
  { name: 'Prof. Jones', email: 'jones@college.edu', employeeId: 'EMP002', subject: 'Mathematics', department: 'Science', status: 'Active', phone: '9876543211' },
  { name: 'Dr. Brown', email: 'brown@college.edu', employeeId: 'EMP003', subject: 'Physics', department: 'Science', status: 'Inactive', phone: '9876543212' },
];

export default function ManageProfessors() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [professors, setProfessors] = useState<Professor[]>(INITIAL_PROFESSORS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'add' | 'edit' | 'delete' | 'reset'>('add');
  const [selectedProfessor, setSelectedProfessor] = useState<Professor | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState<Partial<Professor>>({
    name: '',
    email: '',
    employeeId: '',
    subject: '',
    department: '',
    phone: '',
    status: 'Active'
  });

  useEffect(() => {
    if (isAdmin) {
      fetchProfessors();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/mark-attendance" replace />;
  }

  const fetchProfessors = async () => {
    setIsLoading(true);
    try {
      const result = await callWebhook({ action: 'getProfessors' });
      setProfessors(result.professors || INITIAL_PROFESSORS);
    } catch (error) {
      console.error('Fetch Professors Error:', error);
      toast.error('Failed to load professors');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    
    const action = modalType === 'add' ? 'addProfessor' : 'editProfessor';
    try {
      await callWebhook({ action, ...formData });
      
      if (modalType === 'add') {
        setProfessors([...professors, formData as Professor]);
        toast.success('Professor added successfully. Default password: Prof@123');
      } else {
        setProfessors(professors.map(p => p.employeeId === formData.employeeId ? formData as Professor : p));
        toast.success('Professor updated successfully');
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error('Professor Action Error:', error);
      toast.error(`Failed to ${modalType === 'add' ? 'add' : 'update'} professor`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProfessor) return;
    setIsProcessing(true);
    
    try {
      await callWebhook({ action: 'deleteProfessor', employeeId: selectedProfessor.employeeId });
      setProfessors(professors.filter(p => p.employeeId !== selectedProfessor.employeeId));
      toast.success('Professor deleted successfully');
      setIsModalOpen(false);
    } catch (error) {
      console.error('Delete Professor Error:', error);
      toast.error('Failed to delete professor');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetPassword = async () => {
    if (!selectedProfessor) return;
    setIsProcessing(true);
    
    try {
      await callWebhook({ action: 'resetPassword', employeeId: selectedProfessor.employeeId });
      toast.success(`Password reset for ${selectedProfessor.name}. New password: Prof@123`);
      setIsModalOpen(false);
    } catch (error) {
      console.error('Reset Password Error:', error);
      toast.error('Failed to reset password');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', email: '', employeeId: '', subject: '', department: '', phone: '', status: 'Active' });
    setSelectedProfessor(null);
  };

  const openModal = (type: 'add' | 'edit' | 'delete' | 'reset', professor?: Professor) => {
    setModalType(type);
    if (professor) {
      setSelectedProfessor(professor);
      setFormData(professor);
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const filteredProfessors = (professors || []).filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12">
      <Toaster position="top-right" />
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Manage Professors</h1>
          <p className="text-slate-500 font-medium">Add, edit, and manage faculty accounts</p>
        </div>
        <button 
          onClick={() => openModal('add')}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-500/20 hover:bg-blue-700 hover:-translate-y-0.5 transition-all active:scale-95"
        >
          <Plus size={20} />
          Add Professor
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Users size={20} />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Faculty Directory</h2>
          </div>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search name, ID or subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-sm"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Professor</th>
                <th className="px-6 py-4">Employee ID</th>
                <th className="px-6 py-4">Subject</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <Loader2 className="animate-spin mx-auto mb-4 text-blue-600" size={32} />
                    <p className="text-slate-500 font-bold">Loading faculty list...</p>
                  </td>
                </tr>
              ) : filteredProfessors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <p className="text-slate-400 font-bold">No professors found matching your search.</p>
                  </td>
                </tr>
              ) : (
                filteredProfessors.map((prof) => (
                  <tr key={prof.employeeId} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-black text-xs">
                          {(prof.name || '').split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{prof.name}</p>
                          <p className="text-xs text-slate-500">{prof.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 font-mono font-bold">{prof.employeeId}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-slate-700">{prof.subject}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-600">{prof.department}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        prof.status === 'Active' ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {prof.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => openModal('edit', prof)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => openModal('reset', prof)}
                          className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-all"
                          title="Reset Password"
                        >
                          <Key size={16} />
                        </button>
                        <button 
                          onClick={() => openModal('delete', prof)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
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
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Remove Professor?</h3>
                  <p className="text-slate-500 mb-8">Are you sure you want to remove <b>{selectedProfessor?.name}</b>? This will revoke their access immediately.</p>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleDelete}
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isProcessing && <Loader2 className="animate-spin" size={18} />}
                      Remove Now
                    </button>
                  </div>
                </div>
              ) : modalType === 'reset' ? (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-slate-50 text-slate-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Key size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Reset Password?</h3>
                  <p className="text-slate-500 mb-8">Reset password for <b>{selectedProfessor?.name}</b>? The new password will be <b>Prof@123</b>.</p>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleResetPassword}
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isProcessing && <Loader2 className="animate-spin" size={18} />}
                      Reset Now
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAddEdit}>
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">
                      {modalType === 'add' ? 'Add New Professor' : 'Edit Professor Details'}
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
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                          <Users size={12} /> Full Name
                        </label>
                        <input
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          placeholder="Dr. John Doe"
                        />
                      </div>
                      <div className="space-y-1 col-span-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                          <Mail size={12} /> Email Address
                        </label>
                        <input
                          required
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          placeholder="john.doe@college.edu"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                          <Briefcase size={12} /> Employee ID
                        </label>
                        <input
                          required
                          disabled={modalType === 'edit'}
                          value={formData.employeeId}
                          onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all disabled:bg-slate-50 disabled:text-slate-400"
                          placeholder="EMP001"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                          <BookOpen size={12} /> Subject
                        </label>
                        <input
                          required
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          placeholder="e.g. Physics"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                          <Phone size={12} /> Phone Number
                        </label>
                        <input
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          placeholder="10-digit number"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                          <Building2 size={12} /> Department
                        </label>
                        <input
                          required
                          value={formData.department}
                          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          placeholder="e.g. Science"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="p-6 bg-slate-50 flex gap-4">
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isProcessing && <Loader2 className="animate-spin" size={18} />}
                      {modalType === 'add' ? 'Add Professor' : 'Save Changes'}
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
