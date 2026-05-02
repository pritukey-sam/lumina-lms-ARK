'use client';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Ban, PlayCircle, Clock, AlertTriangle, CheckCircle2, Settings, Building2, DollarSign } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function SACompaniesPage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<any>(null);
  const [newCompany, setNewCompany] = useState({ name: '', plan_type: 'free', plan_price: 0, admin_name: '', admin_email: '', admin_password: '', expiry_date: '' });

  const fetchCompanies = async () => {
    try { setCompanies(await api.superAdmin.getCompanies()); }
    catch { toast.error('Failed to load companies'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchCompanies(); }, []);

  const handleCreate = async () => {
    try {
      await api.superAdmin.createCompany(newCompany);
      toast.success('Company onboarded');
      setIsDialogOpen(false);
      setNewCompany({ name: '', plan_type: 'free', plan_price: 0, admin_name: '', admin_email: '', admin_password: '', expiry_date: '' });
      fetchCompanies();
    } catch (e: any) { toast.error(e.message || 'Failed'); }
  };

  const handleUpdate = async () => {
    try {
      await api.superAdmin.updateCompany(editingCompany.id, {
        name: editingCompany.name, plan_type: editingCompany.plan_type,
        plan_price: editingCompany.plan_price, is_suspended: editingCompany.is_suspended,
        expiry_date: editingCompany.expiry_date
      });
      toast.success('Updated');
      setEditingCompany(null);
      fetchCompanies();
    } catch (e: any) { toast.error(e.message || 'Failed'); }
  };

  const getHealth = (c: any) => {
    if (c.is_suspended) return { label: 'Suspended', cls: 'bg-red-50 text-red-600 border-red-100', icon: Ban };
    if (!c.employee_count) return { label: 'Low Activity', cls: 'bg-amber-50 text-amber-600 border-amber-100', icon: AlertTriangle };
    return { label: 'Healthy', cls: 'bg-emerald-50 text-emerald-600 border-emerald-100', icon: CheckCircle2 };
  };

  const getExpiryDays = (d: string) => {
    if (!d) return null;
    return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
  };

  const filtered = companies.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.company_code?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-500 saas-glow-bg -m-6 p-6 md:-m-12 md:p-12 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-[10px] font-bold text-[#F26522] uppercase tracking-widest mb-2">Super Admin / Organizations</p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[#111]">Lumina Tenants</h1>
          <p className="text-[#6A6F73] mt-2 font-medium">{companies.length} active organizations registered</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger render={
            <Button className="bg-[#F26522] hover:bg-[#D54D10] h-12 px-8 rounded-2xl font-bold shadow-lg shadow-[#F26522]/20">
              <Plus className="w-5 h-5 mr-2" /> Add Company
            </Button>
          } />
          <DialogContent className="bg-white border-[#EAEAEA] text-[#111] max-w-2xl rounded-[2rem] shadow-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Onboard New Company</DialogTitle>
              <DialogDescription className="text-[#6A6F73] font-medium">Deploy a new tenant and provision its administrative account.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Company Name</Label><Input value={newCompany.name} onChange={e => setNewCompany({...newCompany, name: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Subscription Plan</Label>
                  <Select value={newCompany.plan_type} onValueChange={(v: any) => setNewCompany({...newCompany, plan_type: v})}>
                    <SelectTrigger className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-white border-[#EAEAEA] text-[#111]"><SelectItem value="free">Free Starter</SelectItem><SelectItem value="paid">Premium Enterprise</SelectItem></SelectContent>
                  </Select>
                </div>
                {newCompany.plan_type === 'paid' && <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Price (₹/mo)</Label><Input type="number" value={newCompany.plan_price} onChange={e => setNewCompany({...newCompany, plan_price: Number(e.target.value)})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>}
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">License Expiry</Label><Input type="date" value={newCompany.expiry_date} onChange={e => setNewCompany({...newCompany, expiry_date: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Root Admin Name</Label><Input value={newCompany.admin_name} onChange={e => setNewCompany({...newCompany, admin_name: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Root Admin Email</Label><Input type="email" value={newCompany.admin_email} onChange={e => setNewCompany({...newCompany, admin_email: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
                <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Temporary Password</Label><Input type="password" value={newCompany.admin_password} onChange={e => setNewCompany({...newCompany, admin_password: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
              </div>
            </div>
            <DialogFooter className="gap-2"><Button variant="ghost" onClick={() => setIsDialogOpen(false)} className="text-[#6A6F73] font-bold">Cancel</Button><Button onClick={handleCreate} className="bg-[#F26522] hover:bg-[#D54D10] px-10 h-12 rounded-xl font-bold">DEPLOY TENANT</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-md group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73] group-focus-within:text-[#F26522] transition-colors" />
        <Input placeholder="Filter by name or company code..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-11 bg-white border-[#EAEAEA] h-14 rounded-2xl shadow-sm focus:ring-[#F26522]/5" />
      </div>

      {/* Companies Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <AnimatePresence>
          {loading ? Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 bg-white rounded-[2rem] animate-pulse border border-[#EAEAEA]" />
          )) : filtered.map((company, i) => {
            const health = getHealth(company);
            const expiryDays = getExpiryDays(company.expiry_date);
            return (
              <motion.div key={company.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="saas-card saas-card-glow saas-hover-lift group border-b-4 border-b-transparent hover:border-b-[#F26522]">
                  <CardContent className="p-8">
                    <div className="flex items-start justify-between mb-8">
                      <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-[#F26522]/5 border border-[#F26522]/10 flex items-center justify-center text-[#F26522] text-xl font-bold">{company.name[0]}</div>
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold text-[#111] tracking-tight">{company.name}</h3>
                            <Badge className={cn("text-[9px] px-2 py-0.5 rounded-lg font-bold tracking-widest", company.plan_type === 'paid' ? "bg-emerald-50 text-emerald-600" : "bg-[#F8F9FA] text-[#6A6F73]")}>{company.plan_type.toUpperCase()}</Badge>
                          </div>
                          <p className="text-[10px] text-[#6A6F73] font-bold uppercase tracking-widest mt-1">Tenant ID: {company.company_code || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-full border shadow-sm", health.cls)}>
                          <health.icon className="w-3 h-3" /><span className="text-[10px] font-bold uppercase tracking-tight">{health.label}</span>
                        </Badge>
                        {expiryDays !== null && <span className={cn("text-[10px] font-bold flex items-center gap-1.5 px-2 py-1 rounded-lg", expiryDays < 15 ? "bg-red-50 text-red-600" : "bg-[#F8F9FA] text-[#6A6F73]")}><Clock className="w-3.5 h-3.5" />{expiryDays <= 0 ? 'Expired' : `${expiryDays} days remaining`}</span>}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 mb-8">
                      {[['Users', company.employee_count || 0], ['Revenue', `₹${company.plan_price || 0}`], ['Efficiency', '94%']].map(([l, v]) => (
                        <div key={String(l)} className="bg-[#F8F9FA] rounded-2xl p-4 text-center border border-[#EAEAEA]/50">
                          <div className="text-[9px] font-bold text-[#6A6F73] uppercase tracking-widest mb-1">{l}</div>
                          <div className="text-lg font-bold text-[#111]">{v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-6 border-t border-[#EAEAEA]">
                      <p className="text-[10px] text-[#6A6F73] font-bold ">Last Telemetry: <span className="text-[#111]">Active 2h ago</span></p>
                      <div className="flex items-center gap-3">
                        <Button size="sm" variant="outline" onClick={() => setEditingCompany(company)} className="border-[#EAEAEA] bg-white h-9 rounded-xl px-5 text-xs font-bold hover:bg-[#F8F9FA]">Edit Details</Button>
                        <Button size="sm" variant="ghost" className={cn("h-9 w-9 p-0 rounded-xl", company.is_suspended ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100" : "text-red-600 bg-red-50 hover:bg-red-100")}
                          onClick={async () => {
                            if (confirm(`${company.is_suspended ? 'Activate' : 'Suspend'} ${company.name}?`)) {
                              try { await api.superAdmin.updateCompany(company.id, { is_suspended: !company.is_suspended }); toast.success('Status updated'); fetchCompanies(); }
                              catch (e: any) { toast.error(e.message); }
                            }
                          }}>
                          {company.is_suspended ? <PlayCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {!loading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-32 bg-white rounded-[2rem] border border-dashed border-[#EAEAEA] shadow-sm">
          <div className="w-16 h-16 bg-[#F8F9FA] rounded-full flex items-center justify-center mb-6">
            <Building2 className="w-8 h-8 text-[#EAEAEA]" />
          </div>
          <p className="text-[#6A6F73] font-bold">No organizations found</p>
          <p className="text-[#EAEAEA] text-xs font-medium mt-1">Try adjusting your filters or onboard a new company</p>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingCompany} onOpenChange={open => !open && setEditingCompany(null)}>
        <DialogContent className="bg-white border-[#EAEAEA] text-[#111] max-w-lg rounded-[2rem] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Edit Organization Details</DialogTitle>
            <DialogDescription className="text-[#6A6F73] font-medium">Modify settings for {editingCompany?.name}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-5 py-6">
            <div className="col-span-2 space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Company Name</Label><Input value={editingCompany?.name || ''} onChange={e => setEditingCompany({...editingCompany, name: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
            <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Plan</Label>
              <Select value={editingCompany?.plan_type || 'free'} onValueChange={(v: any) => setEditingCompany({...editingCompany, plan_type: v})}>
                <SelectTrigger className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-white border-[#EAEAEA] text-[#111]"><SelectItem value="free">Free Starter</SelectItem><SelectItem value="paid">Premium Enterprise</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Monthly Price (₹)</Label><Input type="number" value={editingCompany?.plan_price || 0} onChange={e => setEditingCompany({...editingCompany, plan_price: Number(e.target.value)})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
            <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Status</Label>
              <Select value={editingCompany?.is_suspended ? 'suspended' : 'active'} onValueChange={(v: any) => setEditingCompany({...editingCompany, is_suspended: v === 'suspended'})}>
                <SelectTrigger className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-white border-[#EAEAEA] text-[#111]"><SelectItem value="active">Active Operation</SelectItem><SelectItem value="suspended">Suspended Service</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">License Expiry</Label><Input type="date" value={editingCompany?.expiry_date ? new Date(editingCompany.expiry_date).toISOString().split('T')[0] : ''} onChange={e => setEditingCompany({...editingCompany, expiry_date: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
          </div>
          <DialogFooter className="gap-2"><Button variant="ghost" onClick={() => setEditingCompany(null)} className="text-[#6A6F73] font-bold">Cancel</Button><Button onClick={handleUpdate} className="bg-[#F26522] hover:bg-[#D54D10] px-10 h-12 rounded-xl font-bold">SAVE CHANGES</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
