import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Award,
  Filter,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesProfile } from '../../types/sales';
import { formatDate, getRoleLabel } from '../../lib/utils';
import { Button, Input, Table, EmptyState, Badge, Select } from '../../components/ui';
import toast from 'react-hot-toast';

export const TeamManagement: React.FC = () => {
  const [teamMembers, setTeamMembers] = useState<SalesProfile[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('');

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (selectedRole) params.append('role', selectedRole);

        const res = await get<{ profiles: SalesProfile[]; total: number }>(
          `/team?${params.toString()}`
        );
        if (res.success && res.data) {
          setTeamMembers(res.data.profiles || []);
          setTotal(res.data.total || 0);
        }
      } catch (err: any) {
        toast.error('Failed to load territory team');
      } finally {
        setLoading(false);
      }
    };

    fetchTeam();
  }, [selectedRole]);

  const filteredTeam = teamMembers.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.fullName.toLowerCase().includes(q) ||
      (m.employeeCode && m.employeeCode.toLowerCase().includes(q)) ||
      (m.phone && m.phone.includes(q)) ||
      (m.territory && m.territory.toLowerCase().includes(q))
    );
  });

  const columns = [
    {
      header: 'Member / Employee',
      accessor: (m: SalesProfile) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#E6F4F1] text-[#0D5C53] font-bold text-xs flex items-center justify-center font-heading border border-[#0D5C53]/20">
            {m.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-slate-900 text-sm">{m.fullName}</div>
            <div className="font-mono text-xs text-slate-400">{m.employeeCode || 'KM-EMP'}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Role',
      accessor: (m: SalesProfile) => (
        <Badge
          variant={
            m.role === 'sales_coordinator'
              ? 'primary'
              : m.role === 'sales_partner'
              ? 'success'
              : 'neutral'
          }
        >
          {getRoleLabel(m.role)}
        </Badge>
      ),
    },
    {
      header: 'Contact Info',
      accessor: (m: SalesProfile) => (
        <div className="text-xs space-y-0.5">
          <div className="font-mono text-slate-700">{m.phone}</div>
          {m.email && <div className="text-slate-400">{m.email}</div>}
        </div>
      ),
    },
    {
      header: 'Territory',
      accessor: (m: SalesProfile) => (
        <span className="text-xs font-medium text-slate-700 flex items-center gap-1">
          <MapPin className="w-3 h-3 text-slate-400" />
          {m.territory || 'Assigned Territory'}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: (m: SalesProfile) => (
        <Badge variant={m.status === 'active' ? 'success' : 'neutral'}>
          {m.status || 'Active'}
        </Badge>
      ),
    },
    {
      header: 'Joined Date',
      accessor: (m: SalesProfile) => (
        <span className="text-xs text-slate-500">
          {formatDate(m.joinedAt || (m as any).createdAt)}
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
              Territory Team Management
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Performance oversight of assigned field sales partners and regional coordinators.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search team member by name, code, phone, or territory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>

        <div className="w-full md:w-56">
          <Select
            options={[
              { label: 'All Roles', value: '' },
              { label: 'Sales Partners', value: 'sales_partner' },
              { label: 'Sales Coordinators', value: 'sales_coordinator' },
            ]}
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
          />
        </div>
      </div>

      {/* Team Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : filteredTeam.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No team members found"
            description="Adjust your search or filter to see registered team members."
          />
        ) : (
          <Table columns={columns} data={filteredTeam} />
        )}
      </div>
    </div>
  );
};
