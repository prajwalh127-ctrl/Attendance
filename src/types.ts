export type Role = 'admin' | 'professor';

export interface User {
  name: string;
  email: string;
  role: Role;
  phone?: string;
  college?: string;
  department?: string;
  avatar?: string;
  subjectTaught?: string;
  employeeId?: string;
  subject?: string;
}

export interface Student {
  name: string;
  rollNo: string;
  phone: string;
  parentPhone: string;
  subject: string;
  attendance?: number;
}

export interface RecentActivity {
  id: string;
  date: string;
  subject: string;
  professorName: string;
  presentCount: number;
  absentCount: number;
}

export interface DashboardData {
  totalStudents: number;
  presentToday: number;
  absentToday: number;
  belowThresholdCount: number;
  pendingClassesToday?: number;
  presentYesterday?: number;
  studentAttendance: { name: string; attendance: number }[];
  atRiskStudents: Student[];
  recentActivity: RecentActivity[];
}

export interface Notification {
  id: string;
  timestamp: string;
  studentName: string;
  rollNo: string;
  attendance: number;
  message: string;
  type: 'Warning' | 'Critical' | 'Monthly Report';
  status: 'Delivered' | 'Failed';
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

export interface Professor {
  name: string;
  email: string;
  employeeId: string;
  subject: string;
  department: string;
  status: 'Active' | 'Inactive';
  phone?: string;
}

export interface ReportStudent {
  name: string;
  rollNo: string;
  totalClasses: number;
  present: number;
  absent: number;
  attendance: number;
  status: 'Safe' | 'Warning' | 'Critical';
}

export interface ReportData {
  summary: {
    totalClasses: number;
    averageAttendance: number;
  };
  students: ReportStudent[];
  dailyStats?: { date: string; percentage: number; present: number; absent: number }[];
  subjectStats?: { subject: string; percentage: number }[];
  pieData?: { name: string; value: number }[];
}
