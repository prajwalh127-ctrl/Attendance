import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { 
  Save, 
  School, 
  Calendar, 
  User, 
  Percent, 
  MessageSquare, 
  Moon, 
  Sun, 
  Bell,
  ArrowLeft,
  Send,
  Loader2
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { callWebhook } from '../config';

interface AppSettings {
  collegeName: string;
  academicYear: string;
  principalName: string;
  minAttendance: number;
  enableWhatsApp: boolean;
  sendParentAlerts: boolean;
  monthlyProfReport: boolean;
  theme: 'light' | 'dark';
}

const defaultSettings: AppSettings = {
  collegeName: 'Global Institute of Technology',
  academicYear: '2025-26',
  principalName: 'Dr. Robert Smith',
  minAttendance: 75,
  enableWhatsApp: true,
  sendParentAlerts: true,
  monthlyProfReport: true,
  theme: 'light',
};

export default function Settings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      const savedSettings = localStorage.getItem('appSettings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/mark-attendance" replace />;
  }

  const handleSave = () => {
    localStorage.setItem('appSettings', JSON.stringify(settings));
    toast.success('Settings saved successfully', {
      description: 'System configuration has been updated.',
      className: 'bg-green-50 text-green-900 border-green-200',
    });
  };

  const toggleSetting = (key: keyof AppSettings) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleTestWhatsApp = async () => {
    if (!user?.phone) {
      toast.error("No phone number found in your profile.");
      return;
    }

    setIsTesting(true);
    try {
      await callWebhook({ 
        action: "sendTestAlert", 
        phone: user.phone 
      });
      toast.success(`Test message sent to ${user.phone}!`, {
        className: 'bg-emerald-50 text-emerald-900 border-emerald-200',
      });
    } catch (err) {
      toast.error("Failed to send. Check WhatsApp setup.", {
        className: 'bg-rose-50 text-rose-900 border-rose-200',
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <Toaster position="top-right" />
      
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-600"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>
      </div>

      <div className="space-y-6">
        {/* Section 1: College Info */}
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <School size={20} className="text-blue-600" />
            College Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">College Name</label>
              <input
                type="text"
                value={settings.collegeName}
                onChange={(e) => setSettings({ ...settings, collegeName: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Academic Year</label>
              <div className="relative">
                <select
                  value={settings.academicYear}
                  onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all appearance-none bg-white"
                >
                  <option value="2024-25">2024-25</option>
                  <option value="2025-26">2025-26</option>
                  <option value="2026-27">2026-27</option>
                </select>
                <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
              </div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Principal Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  value={settings.principalName}
                  onChange={(e) => setSettings({ ...settings, principalName: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Attendance Rules */}
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Percent size={20} className="text-blue-600" />
            Attendance Rules
          </h2>
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-700">Minimum Attendance Percentage</label>
                <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg font-bold text-sm">
                  {settings.minAttendance}%
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="90"
                value={settings.minAttendance}
                onChange={(e) => setSettings({ ...settings, minAttendance: parseInt(e.target.value) })}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-400 px-1">
                <span>50%</span>
                <span>70%</span>
                <span>90%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: WhatsApp Alerts */}
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <MessageSquare size={20} className="text-blue-600" />
            WhatsApp Alerts
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900">Enable WhatsApp Alerts</p>
                <p className="text-xs text-slate-500">Send automated notifications via WhatsApp</p>
              </div>
              <button
                onClick={() => toggleSetting('enableWhatsApp')}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.enableWhatsApp ? 'bg-blue-600' : 'bg-slate-200'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.enableWhatsApp ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900">Send Parent Alerts</p>
                <p className="text-xs text-slate-500">Notify parents when attendance falls below 60%</p>
              </div>
              <button
                onClick={() => toggleSetting('sendParentAlerts')}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.sendParentAlerts ? 'bg-blue-600' : 'bg-slate-200'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.sendParentAlerts ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900">Monthly Professor Report</p>
                <p className="text-xs text-slate-500">Send summary reports to professors every month</p>
              </div>
              <button
                onClick={() => toggleSetting('monthlyProfReport')}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.monthlyProfReport ? 'bg-blue-600' : 'bg-slate-200'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.monthlyProfReport ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={handleTestWhatsApp}
                disabled={isTesting}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 rounded-xl font-bold hover:bg-emerald-100 transition-all disabled:opacity-50"
              >
                {isTesting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                Send Test WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* Section 4: Appearance */}
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Sun size={20} className="text-blue-600" />
            Appearance
          </h2>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">Theme Mode</p>
              <p className="text-xs text-slate-500">Switch between light and dark interface</p>
            </div>
            <div className="flex p-1 bg-slate-100 rounded-xl">
              <button
                onClick={() => setSettings({ ...settings, theme: 'light' })}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${settings.theme === 'light' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
              >
                <Sun size={16} />
                Light
              </button>
              <button
                onClick={() => setSettings({ ...settings, theme: 'dark' })}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${settings.theme === 'dark' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
              >
                <Moon size={16} />
                Dark
              </button>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-10 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95"
          >
            <Save size={20} />
            Save System Settings
          </button>
        </div>
      </div>
    </div>
  );
}
