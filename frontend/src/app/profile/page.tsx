'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  User, Mail, Shield, Building, Calendar, 
  Settings, Lock, Save, Loader2, Camera,
  Key, Bell, ShieldCheck, Eye, EyeOff, LogOut,
  Trash2, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────
type Section = 'profile' | 'account' | 'security' | 'notifications' | 'preferences';

interface NavItem {
  id: Section;
  label: string;
  icon: React.ElementType;
  description: string;
}

// ─── Nav config ───────────────────────────────────────────────────────────────
const navItems: NavItem[] = [
  { id: 'profile',       label: 'Profile',       icon: User,      description: 'Your public profile info' },
  { id: 'account',       label: 'Account',       icon: Settings,  description: 'Email & organization' },
  { id: 'security',      label: 'Security',      icon: Shield,    description: 'Password & login' },
  { id: 'notifications', label: 'Notifications', icon: Bell,      description: 'Alerts & updates' },
  { id: 'preferences',   label: 'Preferences',   icon: Settings,  description: 'Display & language' },
];

// ─── Toggle Component ─────────────────────────────────────────────────────────
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none',
        checked ? 'bg-[#F26522]' : 'bg-gray-200'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────
function SectionCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">
      <div className="pb-4 border-b border-gray-100">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

// ─── Field Row ────────────────────────────────────────────────────────────────
function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-gray-700">{label}</Label>
      {children}
    </div>
  );
}

// ─── Notification Row ─────────────────────────────────────────────────────────
function NotifRow({ label, description, checked, onChange }: {
  label: string; description: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
      <div className="pr-4">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>('profile');

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  // Notification prefs (local state only — no backend for these)
  const [notif, setNotif] = useState({
    emailNotifications: true,
    courseUpdates: true,
    assignmentAlerts: true,
    weeklyDigest: false,
  });

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await api.common.getProfile();
      setProfile(data);
      updateUser(data);
      setName(data.name || '');
      setEmail(data.email || '');
    } catch { toast.error('Failed to load profile'); }
    finally { setLoading(false); }
  };

  // Save profile (name + email)
  const handleProfileSave = async () => {
    try {
      setUpdating(true);
      await api.common.updateProfile({ name, email });
      toast.success('Profile updated');
      fetchProfile();
    } catch (e: any) { toast.error(e.message || 'Update failed'); }
    finally { setUpdating(false); }
  };

  // Save password
  const handlePasswordSave = async () => {
    if (!newPassword) return toast.error('Enter a new password');
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match');
    try {
      setUpdating(true);
      await api.common.updateProfile({ password: newPassword });
      toast.success('Password changed successfully');
      setPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (e: any) { toast.error(e.message || 'Update failed'); }
    finally { setUpdating(false); }
  };

  if (loading || !profile) return (
    <Layout>
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#F26522]" />
      </div>
    </Layout>
  );

  const initials = profile?.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || '??';

  const roleColors: any = {
    super_admin: 'bg-amber-50 text-amber-700 border-amber-200',
    admin: 'bg-orange-50 text-[#F26522] border-orange-200',
    hr: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    employee: 'bg-blue-50 text-blue-700 border-blue-200',
  };

  // ── Section content ──────────────────────────────────────────────────────────
  const renderContent = () => {
    switch (activeSection) {

      // ── PROFILE ──────────────────────────────────────────────────────────────
      case 'profile': return (
        <div className="space-y-5">
          <SectionCard title="Public Profile" description="This is how others see you on Lumina.">
            {/* Avatar */}
            <div className="flex items-center gap-5 pb-5 border-b border-gray-100">
              <div className="relative group shrink-0">
                <input
                  type="file" id="avatar-upload" className="hidden" accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const fd = new FormData();
                    fd.append('file', file);
                    try {
                      setUpdating(true);
                      await api.common.uploadAvatar(fd);
                      toast.success('Photo updated');
                      fetchProfile();
                    } catch (err: any) { toast.error(err.message || 'Upload failed'); }
                    finally { setUpdating(false); }
                  }}
                />
                <div
                  onClick={() => document.getElementById('avatar-upload')?.click()}
                  className="w-16 h-16 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-lg font-semibold text-gray-600 cursor-pointer overflow-hidden relative"
                >
                  {profile?.avatar_url
                    ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Avatar" />
                    : <span>{initials}</span>
                  }
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{profile?.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{profile?.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className={cn('text-xs border px-2 py-0.5 rounded font-medium', roleColors[profile?.role || 'employee'])}>
                    {(profile?.role || 'employee').replace('_', ' ')}
                  </Badge>
                  {profile?.company_name && (
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Building className="w-3 h-3" /> {profile.company_name}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <Button
                  size="sm" variant="outline"
                  onClick={() => document.getElementById('avatar-upload')?.click()}
                  className="text-xs h-8"
                >
                  Change photo
                </Button>
                {profile?.avatar_url && (
                  <Button
                    size="sm" variant="ghost"
                    onClick={async () => {
                      if (!confirm('Remove your photo?')) return;
                      try {
                        setUpdating(true);
                        await api.common.deleteAvatar();
                        toast.success('Photo removed');
                        fetchProfile();
                      } catch (err: any) { toast.error(err.message || 'Failed'); }
                      finally { setUpdating(false); }
                    }}
                    className="text-xs h-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
            </div>

            {/* Name */}
            <FieldRow label="Full name">
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                className="h-9 text-sm border-gray-200 focus:border-[#F26522] focus:ring-[#F26522]/10"
              />
            </FieldRow>

            <div className="flex justify-end pt-1">
              <Button
                size="sm"
                onClick={handleProfileSave}
                disabled={updating}
                className="bg-[#F26522] hover:bg-[#D54D10] text-white h-9 px-5 text-sm gap-2"
              >
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save changes
              </Button>
            </div>
          </SectionCard>

          {/* Account meta */}
          <SectionCard title="Account Info">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Employee ID', value: profile?.employee_id || '—' },
                { label: 'Member since', value: profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—' },
                { label: 'Organization', value: profile?.company_name || '—' },
                { label: 'Plan', value: profile?.plan_type || 'Free' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <p className="text-xs text-gray-500 font-medium">{label}</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5 capitalize">{value}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      );

      // ── ACCOUNT ───────────────────────────────────────────────────────────────
      case 'account': return (
        <div className="space-y-5">
          <SectionCard title="Account Settings" description="Update your email address and organization details.">
            <FieldRow label="Email address">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="h-9 pl-9 text-sm border-gray-200 focus:border-[#F26522] focus:ring-[#F26522]/10"
                />
              </div>
            </FieldRow>

            {profile?.company_name && (
              <FieldRow label="Organization">
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    value={profile.company_name}
                    disabled
                    className="h-9 pl-9 text-sm border-gray-200 bg-gray-50 text-gray-500"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Contact your administrator to change your organization.</p>
              </FieldRow>
            )}

            <div className="flex justify-end pt-1">
              <Button
                size="sm"
                onClick={handleProfileSave}
                disabled={updating}
                className="bg-[#F26522] hover:bg-[#D54D10] text-white h-9 px-5 text-sm gap-2"
              >
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save changes
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Danger Zone">
            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm font-medium text-gray-900">Sign out</p>
                <p className="text-xs text-gray-500 mt-0.5">Sign out of your account on this device.</p>
              </div>
              <Button
                size="sm" variant="outline"
                onClick={() => logout()}
                className="text-xs h-8 text-red-500 border-red-200 hover:bg-red-50"
              >
                <LogOut className="w-3.5 h-3.5 mr-1.5" /> Sign out
              </Button>
            </div>
          </SectionCard>
        </div>
      );

      // ── SECURITY ──────────────────────────────────────────────────────────────
      case 'security': return (
        <div className="space-y-5">
          <SectionCard title="Change Password" description="Use a strong password that you don't use elsewhere.">
            <FieldRow label="Current password">
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 pl-9 pr-9 text-sm border-gray-200 focus:border-[#F26522] focus:ring-[#F26522]/10"
                />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FieldRow>

            <FieldRow label="New password">
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 pl-9 pr-9 text-sm border-gray-200 focus:border-[#F26522] focus:ring-[#F26522]/10"
                />
                <button type="button" onClick={() => setShowNewPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FieldRow>

            <FieldRow label="Confirm new password">
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 pl-9 pr-9 text-sm border-gray-200 focus:border-[#F26522] focus:ring-[#F26522]/10"
                />
                <button type="button" onClick={() => setShowConfirmPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
              )}
            </FieldRow>

            {/* Password tips */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
              <p className="text-xs font-medium text-gray-600 mb-2">Password requirements</p>
              <ul className="space-y-1 text-xs text-gray-500">
                {['At least 8 characters', 'Mix of letters and numbers', 'At least one special character'].map(tip => (
                  <li key={tip} className="flex items-center gap-2">
                    <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', newPassword.length >= 8 && tip.includes('8') ? 'bg-emerald-500' : 'bg-gray-300')} />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                size="sm"
                onClick={handlePasswordSave}
                disabled={updating || !newPassword || newPassword !== confirmPassword}
                className="bg-[#F26522] hover:bg-[#D54D10] text-white h-9 px-5 text-sm gap-2"
              >
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                Update password
              </Button>
            </div>
          </SectionCard>
        </div>
      );

      // ── NOTIFICATIONS ─────────────────────────────────────────────────────────
      case 'notifications': return (
        <div className="space-y-5">
          <SectionCard title="Notification Preferences" description="Choose what you want to be notified about.">
            <NotifRow
              label="Email notifications"
              description="Receive important updates directly to your inbox."
              checked={notif.emailNotifications}
              onChange={v => setNotif(n => ({ ...n, emailNotifications: v }))}
            />
            <NotifRow
              label="Course updates"
              description="Get notified when new content is added to your courses."
              checked={notif.courseUpdates}
              onChange={v => setNotif(n => ({ ...n, courseUpdates: v }))}
            />
            <NotifRow
              label="Assignment alerts"
              description="Reminders for upcoming and overdue assignments."
              checked={notif.assignmentAlerts}
              onChange={v => setNotif(n => ({ ...n, assignmentAlerts: v }))}
            />
            <NotifRow
              label="Weekly digest"
              description="A weekly summary of your learning progress."
              checked={notif.weeklyDigest}
              onChange={v => setNotif(n => ({ ...n, weeklyDigest: v }))}
            />
            <div className="flex justify-end pt-2">
              <Button
                size="sm"
                onClick={() => toast.success('Notification preferences saved')}
                className="bg-[#F26522] hover:bg-[#D54D10] text-white h-9 px-5 text-sm gap-2"
              >
                <Save className="w-4 h-4" /> Save preferences
              </Button>
            </div>
          </SectionCard>
        </div>
      );

      // ── PREFERENCES ───────────────────────────────────────────────────────────
      case 'preferences': return (
        <div className="space-y-5">
          <SectionCard title="Display Preferences" description="Customize your Lumina experience.">
            <FieldRow label="Theme">
              <div className="flex items-center gap-3">
                {['Light', 'Dark', 'System'].map(t => (
                  <button
                    key={t}
                    className={cn(
                      'flex-1 h-9 rounded-lg border text-sm font-medium transition-colors',
                      t === 'Light'
                        ? 'bg-[#F26522]/5 border-[#F26522] text-[#F26522]'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-1">Dark mode coming soon.</p>
            </FieldRow>

            <FieldRow label="Language">
              <select className="w-full h-9 rounded-lg border border-gray-200 text-sm px-3 text-gray-700 bg-white focus:outline-none focus:border-[#F26522]">
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
              </select>
            </FieldRow>

            <div className="flex justify-end pt-1">
              <Button
                size="sm"
                onClick={() => toast.success('Preferences saved')}
                className="bg-[#F26522] hover:bg-[#D54D10] text-white h-9 px-5 text-sm gap-2"
              >
                <Save className="w-4 h-4" /> Save preferences
              </Button>
            </div>
          </SectionCard>
        </div>
      );

      default: return null;
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your account and preferences.</p>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* ── LEFT SIDEBAR ─────────────────────────────────────────────────── */}
          <aside className="w-full md:w-52 shrink-0">
            <nav className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {navItems.map((item, i) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors text-sm border-b border-gray-100 last:border-0',
                      isActive
                        ? 'bg-orange-50 text-[#F26522] font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    )}
                  >
                    <item.icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-[#F26522]' : 'text-gray-400')} />
                    <span className="flex-1">{item.label}</span>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#F26522]" />}
                  </button>
                );
              })}
            </nav>

            {/* User card at bottom of sidebar */}
            <div className="mt-4 bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-xs font-semibold text-gray-600 overflow-hidden shrink-0">
                  {profile?.avatar_url
                    ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
                    : initials
                  }
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{profile?.name}</p>
                  <p className="text-xs text-gray-400 truncate">{profile?.email}</p>
                </div>
              </div>
            </div>
          </aside>

          {/* ── RIGHT CONTENT ────────────────────────────────────────────────── */}
          <main className="flex-1 min-w-0">
            {renderContent()}
          </main>
        </div>
      </div>
    </Layout>
  );
}
