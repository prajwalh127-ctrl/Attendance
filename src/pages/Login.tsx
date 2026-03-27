import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import { Eye, EyeOff, UserCheck, ShieldCheck, GraduationCap } from 'lucide-react';
import { motion } from 'motion/react';
import { callWebhook } from '../config';

export default function Login() {
  const [role, setRole] = useState<Role>('professor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Try webhook first
      const res = await callWebhook({
        action: "login",
        email: email,
        password: password,
        role: role
      });

      if (res && res.success) {
        login({
          name: res.user?.name || email.split("@")[0],
          email: email,
          role: role,
          phone: res.user?.phone || "",
          department: res.user?.department || ""
        });
        if (role === "admin") {
          navigate("/dashboard");
        } else {
          navigate("/mark-attendance");
        }
        return;
      }
    } catch (err) {
      // Webhook failed, use fallback
    }

    // FALLBACK credentials
    const validLogins = [
      { 
        email: "admin@college.edu", 
        password: "admin123", 
        role: "admin",
        name: "Admin User"
      },
      { 
        email: "prof@college.edu", 
        password: "prof123", 
        role: "professor",
        name: "Dr. Sharma"
      }
    ];

    const match = validLogins.find(
      u => u.email === email && 
           u.password === password && 
           u.role === role
    );

    if (match) {
      login({
        name: match.name,
        email: match.email,
        role: match.role
      });
      if (match.role === "admin") {
        navigate("/dashboard");
      } else {
        navigate("/mark-attendance");
      }
    } else {
      setError("Invalid credentials. Check email, password and role.");
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl shadow-lg mb-4">
            <UserCheck className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">AttendancePro</h1>
          <p className="text-slate-500 mt-2">Smart Campus Attendance System</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 p-8 border border-slate-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Selector */}
            <div className="flex p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-semibold transition-all ${
                  role === 'admin' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <ShieldCheck size={18} />
                Admin
              </button>
              <button
                type="button"
                onClick={() => setRole('professor')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-semibold transition-all ${
                  role === 'professor' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <GraduationCap size={18} />
                Professor
              </button>
            </div>

            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg border border-red-100">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all bg-slate-50/50"
                  placeholder="name@college.edu"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all bg-slate-50/50"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-500/20 transition-all active:scale-[0.98] disabled:opacity-70"
            >
              {isLoading ? 'Logging in...' : 'Login to Account'}
            </button>

            <div className="text-center">
              <a href="#" className="text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors">
                Forgot password?
              </a>
            </div>
          </form>
        </div>

        <p className="text-center mt-8 text-slate-400 text-sm">
          &copy; 2026 AttendancePro. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
