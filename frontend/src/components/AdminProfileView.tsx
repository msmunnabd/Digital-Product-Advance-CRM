import React, { useState, useEffect } from 'react';
import { 
  User, 
  Lock, 
  ShieldCheck, 
  KeyRound, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Sparkles, 
  Clock, 
  Mail, 
  Shield, 
  Camera, 
  Check, 
  X,
  ArrowRight
} from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

interface AdminProfileViewProps {
  onLogout?: () => void;
  adminUsername?: string;
  onUpdateAdminName?: (newName: string) => void;
}

export function AdminProfileView({ onLogout, adminUsername, onUpdateAdminName }: AdminProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'permissions'>('profile');
  
  // Profile State
  const [adminData, setAdminData] = useState<{
    id?: number;
    name: string;
    email: string;
    role: string;
    avatar_url?: string;
    last_login?: string;
    created_at?: string;
  }>({
    name: adminUsername || 'Munna Islam',
    email: 'munnaislam22022@gmail.com',
    role: 'SuperAdmin',
    avatar_url: ''
  });

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch admin profile
  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoadingProfile(true);
    try {
      const res = await fetchWithAuth('/api/admin/profile');
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setAdminData({
            id: data.user.id,
            name: data.user.name || 'Munna Islam',
            email: data.user.email || 'munnaislam22022@gmail.com',
            role: data.user.role || 'SuperAdmin',
            avatar_url: data.user.avatar_url || '',
            last_login: data.user.last_login,
            created_at: data.user.created_at
          });
        }
      }
    } catch (err) {
      console.error('Error loading admin profile:', err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);

    try {
      const res = await fetchWithAuth('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminData.name.trim(),
          email: adminData.email.trim(),
          avatar_url: adminData.avatar_url
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setProfileMsg({ type: 'success', text: 'Admin profile updated successfully!' });
        if (onUpdateAdminName) {
          onUpdateAdminName(adminData.name.trim());
        }
        setTimeout(() => setProfileMsg(null), 4000);
      } else {
        setProfileMsg({ type: 'error', text: data.error || 'Failed to update profile.' });
      }
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: 'Server communication error.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!currentPassword) {
      setPasswordMsg({ type: 'error', text: 'Please enter your current password.' });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match! Please check and try again.' });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetchWithAuth('/api/admin/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setPasswordMsg({ type: 'success', text: data.message || 'Password updated successfully!' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordMsg(null), 5000);
      } else {
        setPasswordMsg({ type: 'error', text: data.error || 'Failed to change password.' });
      }
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: 'Failed to reach server. Please try again.' });
    } finally {
      setSavingPassword(false);
    }
  };

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 6) score += 25;
    if (pass.length >= 10) score += 25;
    if (/[A-Z]/.test(pass)) score += 25;
    if (/[0-9]/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score += 25;
    return score;
  };

  const passStrength = getPasswordStrength(newPassword);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-fadeIn">
      {/* Breadcrumb & Header Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
            <span>Admin Control</span>
            <span>/</span>
            <span className="text-blue-400">Admin Profile & Security</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <User className="w-8 h-8 text-blue-500" />
            Admin Profile & Security
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            SuperAdmin Active
          </span>
        </div>
      </div>

      {/* Top Profile Card Summary */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950/40 border border-slate-800 p-6 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="relative group">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-blue-500/40 shadow-lg shadow-blue-500/10 bg-slate-800 flex items-center justify-center">
              {adminData.avatar_url ? (
                <img src={adminData.avatar_url} alt={adminData.name} className="w-full h-full object-cover" />
              ) : (
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuC_GwvVxaojtMiDvS-XzeXFJdRbr_KGvoNKkNgrEJ28R5FjZe8fyilmwkO7L3Ufx79QDZY2pNJdvwL-IZaXCXjsyuWz6-VGZGO0u1MYGmSCkgrmEZLIXZoFnve2IUS15S1SoAZfvZe2bLk_bJZwJZtbcowBfkeO---fWMZFUjJnmpVhyo5PoHCaBSXO_JmFbHx95PhlIeXd5RbdVnMY-ho33NiS6aA8E6GZoJvWqV9JVCu6A8pK6cXR"
                  alt={adminData.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 p-1.5 bg-blue-600 rounded-lg text-white shadow-md border border-slate-900">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {adminData.name}
                </h2>
                <p className="text-sm text-gray-400 flex items-center justify-center sm:justify-start gap-1.5 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-gray-500" />
                  {adminData.email}
                </p>
              </div>

              <div className="flex items-center justify-center sm:justify-end gap-2">
                <span className="px-3 py-1 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-semibold">
                  {adminData.role}
                </span>
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold">
                  Master Account
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-gray-400">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                {adminData.last_login ? `Last Login: ${new Date(adminData.last_login).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : 'Session Active'}
              </span>
              <span className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-purple-400" />
                Full System Control & Billing Access
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 font-semibold'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <User className="w-4 h-4" />
          Profile Details
        </button>

        <button
          onClick={() => setActiveTab('password')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'password'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 font-semibold'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Lock className="w-4 h-4" />
          Change Password (পাসওয়ার্ড পরিবর্তন)
        </button>

        <button
          onClick={() => setActiveTab('permissions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
            activeTab === 'permissions'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 font-semibold'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Shield className="w-4 h-4" />
          Permissions & Access
        </button>
      </div>

      {/* Tab 1: Profile Details */}
      {activeTab === 'profile' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <User className="w-5 h-5 text-blue-400" />
              General Profile Information
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              Update your administrative display name and avatar image.
            </p>
          </div>

          {profileMsg && (
            <div className={`p-4 rounded-xl flex items-center gap-3 text-sm ${
              profileMsg.type === 'success' 
                ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300' 
                : 'bg-rose-950/40 border border-rose-500/30 text-rose-300'
            }`}>
              {profileMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
              <span>{profileMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                  Admin Full Name
                </label>
                <input
                  type="text"
                  value={adminData.name}
                  onChange={(e) => setAdminData({ ...adminData, name: e.target.value })}
                  placeholder="e.g. Munna Islam"
                  className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  value={adminData.email}
                  onChange={(e) => setAdminData({ ...adminData, email: e.target.value })}
                  placeholder="admin@msdigitalstore.com"
                  className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Custom Avatar URL (Optional)
              </label>
              <input
                type="url"
                value={adminData.avatar_url || ''}
                onChange={(e) => setAdminData({ ...adminData, avatar_url: e.target.value })}
                placeholder="https://your-site.com/avatar.jpg"
                className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
              />
              <p className="text-[11px] text-gray-500 mt-1.5">
                Paste any direct image URL for your profile picture.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-blue-600/30 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving Changes...' : 'Save Profile Details'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Change Password */}
      {activeTab === 'password' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-400" />
                Change Account Password
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                আপনার অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করতে বর্তমান পাসওয়ার্ড দিয়ে নতুন পাসওয়ার্ড সেট করুন।
              </p>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-amber-400 bg-amber-400/10 px-3 py-1 rounded-lg border border-amber-400/20">
              <Sparkles className="w-3.5 h-3.5" />
              Bcrypt 256-bit Encrypted
            </span>
          </div>

          {passwordMsg && (
            <div className={`p-4 rounded-xl flex items-center gap-3 text-sm ${
              passwordMsg.type === 'success' 
                ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300' 
                : 'bg-rose-950/40 border border-rose-500/30 text-rose-300'
            }`}>
              {passwordMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
              <span>{passwordMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-xl">
            {/* Current Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Current Password (বর্তমান পাসওয়ার্ড)
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full px-4 py-2.5 pr-10 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                New Password (নতুন পাসওয়ার্ড)
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-2.5 pr-10 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {newPassword && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-gray-400">Password Strength:</span>
                    <span className={`font-semibold ${
                      passStrength <= 25 ? 'text-rose-400' :
                      passStrength <= 50 ? 'text-amber-400' :
                      passStrength <= 75 ? 'text-blue-400' : 'text-emerald-400'
                    }`}>
                      {passStrength <= 25 ? 'Weak' :
                       passStrength <= 50 ? 'Fair' :
                       passStrength <= 75 ? 'Good' : 'Strong & Secure'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        passStrength <= 25 ? 'bg-rose-500' :
                        passStrength <= 50 ? 'bg-amber-500' :
                        passStrength <= 75 ? 'bg-blue-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${passStrength}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Confirm New Password (নতুন পাসওয়ার্ড নিশ্চিত করুন)
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={`w-full px-4 py-2.5 pr-10 bg-slate-800/80 border rounded-xl text-white placeholder-gray-500 focus:outline-none text-sm ${
                    confirmPassword && newPassword !== confirmPassword
                      ? 'border-rose-500 focus:border-rose-500'
                      : confirmPassword && newPassword === confirmPassword
                      ? 'border-emerald-500 focus:border-emerald-500'
                      : 'border-slate-700 focus:border-blue-500'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {confirmPassword && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  {newPassword === confirmPassword ? (
                    <span className="text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3.5 h-3.5" /> Passwords match perfectly
                    </span>
                  ) : (
                    <span className="text-rose-400 flex items-center gap-1 font-medium">
                      <X className="w-3.5 h-3.5" /> Passwords do not match
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={savingPassword || (confirmPassword && newPassword !== confirmPassword)}
                className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-blue-600/30 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {savingPassword ? 'Updating Password...' : 'Update Password (পাসওয়ার্ড পরিবর্তন করুন)'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Permissions & Access */}
      {activeTab === 'permissions' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              Role-Based Access Control (RBAC)
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              Your account has unrestricted SuperAdmin privileges over all CRM subsystems.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: 'Customer & Supplier Management', desc: 'Full create, edit, due calculation and delete permissions.', active: true },
              { title: 'Orders & Sales Management', desc: 'Manage order workflows, assign service slots, and issue invoices.', active: true },
              { title: 'WhatsApp Live Chat & Bot', desc: 'Connect WhatsApp sessions, run automations, AI chatbot & reminders.', active: true },
              { title: 'Facebook Page Automation', desc: 'Manage Page webhooks, incoming Messenger leads, and automated replies.', active: true },
              { title: 'Finance & Invoices', desc: 'Generate high-res PDF invoices, record payments, and manage due balances.', active: true },
              { title: 'Database & System Settings', desc: 'Configure company branding, API keys, AI model prompts, and FTP backups.', active: true },
            ].map((p, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-white">{p.title}</h4>
                  <span className="p-1 rounded-full bg-emerald-500/10 text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProfileView;
