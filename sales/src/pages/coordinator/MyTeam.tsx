import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Award,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesProfile } from '../../types/sales';
import { formatDate } from '../../lib/utils';
import { Button, Input, Table, EmptyState, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export const MyTeam: React.FC = () => {
  const navigate = useNavigate();
  const [partners, setPartners] = useState<SalesProfile[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchPartners = async () => {
      try {
        setLoading(true);
        const res = await get<{ profiles: SalesProfile[]; total: number }>(
          '/team?role=sales_partner'
        );
        if (res.success && res.data) {
          setPartners(res.data.profiles || []);
          setTotal(res.data.total || 0);
        }
      } catch (err: any) {
        toast.error('Failed to load field partners');
      } finally {
        setLoading(false);
      }
    };

    fetchPartners();
  }, []);

  const filteredPartners = partners.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      (p.employeeCode && p.employeeCode.toLowerCase().includes(q)) ||
      (p.phone && p.phone.includes(q)) ||
      (p.territory && p.territory.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Assigned Field Partners
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Directory of active field sales partners referring patients in your territory.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search partners by name, code, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>
      </div>

      {/* Partners Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : filteredPartners.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No field partners found"
          description="There are currently no active field partners registered in this territory."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPartners.map((partner) => (
            <div
              key={partner._id}
              className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#E6F4F1] text-[#0D5C53] font-bold text-sm flex items-center justify-center font-heading border border-[#0D5C53]/20">
                    {partner.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm font-heading">
                      {partner.fullName}
                    </h3>
                    <span className="font-mono text-xs text-[#0D5C53]">
                      {partner.employeeCode || 'PARTNER'}
                    </span>
                  </div>
                </div>

                <Badge variant={partner.status === 'active' ? 'success' : 'neutral'}>
                  {partner.status || 'Active'}
                </Badge>
              </div>

              <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <a href={`tel:${partner.phone}`} className="hover:text-[#0D5C53] font-mono">
                    {partner.phone}
                  </a>
                </div>
                {partner.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <a href={`mailto:${partner.email}`} className="hover:text-[#0D5C53] truncate">
                      {partner.email}
                    </a>
                  </div>
                )}
                {partner.territory && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{partner.territory}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Joined: {formatDate(partner.joinedAt || (partner as any).createdAt)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/coordinator/leads?partnerId=${partner._id}`)}
                  className="gap-1 text-xs text-[#0D5C53]"
                >
                  View Leads
                  <ChevronRight className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
