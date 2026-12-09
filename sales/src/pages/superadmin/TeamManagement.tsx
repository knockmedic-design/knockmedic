import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Shield,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Lock,
} from 'lucide-react';
import { get, post } from '../../lib/api';
import { SalesProfile, SalesRole } from '../../types/sales';
import { formatDate, getRoleLabel } from '../../lib/utils';
import {
  Button,
  Badge,
  Modal,
  Input,
  Select,
  Table,
  EmptyState,
} from '../../components/ui';
import toast from 'react-hot-toast';

export const TeamManagement: React.FC = () => {
  const [profiles, setProfiles] = useState<SalesProfile[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Provisioning Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [creatingUser, setCreatingUser] = useState<boolean>(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'sales_partner' as SalesRole,
    territory: '',
    password: '',
  });

  const fetchTeam = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '25');
      if (selectedRole) params.append('role', selectedRole);

      const res = await get<{
        profiles: SalesProfile[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/team?${params.toString()}`);

      if (res.success && res.data) {
        setProfiles(res.data.profiles || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err: any) {
      toast.error('Failed to load sales team directory');
    } finally {
      setLoading(false);
    }
  }, [page, selectedRole]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      toast.error('Please enter a valid 10-digit Indian phone number (starting 6-9)');
      return;
    }

    if (!form.password || form.password.length < 8) {
      toast.error('Password must be at least 8 characters long');
      return;
    }

    try {
      setCreatingUser(true);
      const res = await post<any>('/team/create', {
        fullName: form.fullName.trim(),
        email: form.email.toLowerCase().trim(),
        phone: form.phone.trim(),
        role: form.role,
        territory: form.territory.trim() || undefined,
        password: form.password,
      });

      if (res.success) {
        toast.success(`Sales user ${form.fullName} created successfully`);
        setIsCreateModalOpen(false);
        setForm({
          fullName: '',
          email: '',
          phone: '',
          role: 'sales_partner',
          territory: '',
          password: '',
        });
        fetchTeam();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create sales user');
    } finally {
      setCreatingUser(false);
    }
  };

  const filteredProfiles = profiles.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      (p.employeeCode && p.employeeCode.toLowerCase().includes(q)) ||
      (p.phone && p.phone.includes(q)) ||
      (p.email && p.email.toLowerCase().includes(q)) ||
      (p.territory && p.territory.toLowerCase().includes(q))
    );
  });

  const columns = [
    {
      header: 'Sales Officer',
      accessor: (p: SalesProfile) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#E6F4F1] text-[#0D5C53] font-bold text-xs flex items-center justify-center font-heading border border-[#0D5C53]/20">
            {p.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-slate-900 text-sm">{p.fullName}</div>
            <div className="font-mono text-xs text-slate-400">{p.employeeCode || 'KM-EMP'}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Role',
      accessor: (p: SalesProfile) => {
        let variant: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' = 'neutral';
        if (p.role === 'sales_super_admin') variant = 'danger';
        else if (p.role === 'sales_finance') variant = 'warning';
        else if (p.role === 'sales_manager') variant = 'primary';
        else if (p.role === 'sales_coordinator') variant = 'primary';
        else if (p.role === 'sales_partner') variant = 'success';

        return <Badge variant={variant}>{getRoleLabel(p.role)}</Badge>;
      },
    },
    {
      header: 'Contact Details',
      accessor: (p: SalesProfile) => (
        <div className="text-xs space-y-0.5">
          <div className="font-mono text-slate-800">{p.phone}</div>
          {p.email && <div className="text-slate-400 truncate max-w-[160px]">{p.email}</div>}
        </div>
      ),
    },
    {
      header: 'Territory',
      accessor: (p: SalesProfile) => (
        <span className="text-xs text-slate-700 font-medium">
          {p.territory || 'Global / Unrestricted'}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: (p: SalesProfile) => (
        <Badge variant={p.status === 'active' ? 'success' : 'neutral'}>
          {p.status || 'Active'}
        </Badge>
      ),
    },
    {
      header: 'Provisioned Date',
      accessor: (p: SalesProfile) => (
        <span className="text-xs text-slate-500">
          {formatDate(p.joinedAt || (p as any).createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Sales Team & Role Provisioning
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage user accounts, assign roles and territories across the 5 sales tiers.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="gap-2 bg-[#0D5C53] hover:bg-[#063B35] self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          Provision Sales User
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, employee code, email, or territory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>

        <div className="w-full md:w-64">
          <Select
            options={[
              { label: 'All Sales Roles', value: '' },
              { label: 'Sales Partner', value: 'sales_partner' },
              { label: 'Sales Coordinator', value: 'sales_coordinator' },
              { label: 'Sales Manager', value: 'sales_manager' },
              { label: 'Sales Finance', value: 'sales_finance' },
              { label: 'Sales SuperAdmin', value: 'sales_super_admin' },
            ]}
            value={selectedRole}
            onChange={(e) => {
              setSelectedRole(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Team Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : filteredProfiles.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No sales users found"
            description="Adjust your search criteria or provision a new team member."
            actionLabel="Provision User"
            onAction={() => setIsCreateModalOpen(true)}
          />
        ) : (
          <>
            <Table columns={columns} data={filteredProfiles} />

            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing {(page - 1) * 25 + 1} to{' '}
                {Math.min(page * 25, total)} of {total} accounts
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="font-semibold text-slate-700 px-2">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Provisioning Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Provision Sales User"
        description="Creates an authenticated login credential and linked SalesProfile"
        size="md"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Full Name *"
            required
            value={form.fullName}
            onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
            placeholder="e.g. Ramesh Kumar"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email Address *"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="ramesh@knockmedic.com"
            />

            <Input
              label="Phone Number (10 digits) *"
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="9876543210"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sales Role *
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as SalesRole }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
              >
                <option value="sales_partner">Sales Partner (Field Agent)</option>
                <option value="sales_coordinator">Sales Coordinator</option>
                <option value="sales_manager">Sales Manager</option>
                <option value="sales_finance">Sales Finance Officer</option>
                <option value="sales_super_admin">Sales Super Admin</option>
              </select>
            </div>

            <Input
              label="Assigned Territory / Region"
              value={form.territory}
              onChange={(e) => setForm((prev) => ({ ...prev, territory: e.target.value }))}
              placeholder="e.g. Mumbai North, Bengaluru East"
            />
          </div>

          <Input
            label="Initial Password *"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            placeholder="Minimum 8 characters"
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={creatingUser}
              className="bg-[#0D5C53] hover:bg-[#063B35]"
            >
              Create Sales User
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
