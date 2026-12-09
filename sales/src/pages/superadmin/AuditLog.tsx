import React, { useState, useEffect, useCallback } from 'react';
import {
  History,
  Search,
  Filter,
  User,
  Clock,
  ArrowRight,
  ShieldAlert,
  FileText,
} from 'lucide-react';
import { get } from '../../lib/api';
import { AuditLogItem } from '../../types/sales';
import { formatDate, formatRelativeTime, getStatusLabel, getStatusColor } from '../../lib/utils';
import { Button, Badge, Table, EmptyState } from '../../components/ui';
import toast from 'react-hot-toast';

export const AuditLog: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await get<{
        logs: AuditLogItem[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/audit?page=${page}&limit=25`);

      if (res.success && res.data) {
        setLogs(res.data.logs || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err: any) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = logs.filter((log) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (log.leadId && log.leadId.toLowerCase().includes(q)) ||
      (log.patientName && log.patientName.toLowerCase().includes(q)) ||
      (log.performedByName && log.performedByName.toLowerCase().includes(q)) ||
      (log.action && log.action.toLowerCase().includes(q)) ||
      (log.note && log.note.toLowerCase().includes(q))
    );
  });

  const columns = [
    {
      header: 'Timestamp',
      accessor: (log: AuditLogItem) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800">{formatDate(log.timestamp)}</div>
          <div className="text-slate-400 text-[11px]">{formatRelativeTime(log.timestamp)}</div>
        </div>
      ),
    },
    {
      header: 'Reference Lead',
      accessor: (log: AuditLogItem) => (
        <div>
          <span className="font-mono text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] px-1.5 py-0.5 rounded">
            {log.leadId || 'GLOBAL'}
          </span>
          {log.patientName && (
            <div className="text-xs text-slate-600 mt-0.5">{log.patientName}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Action / Event',
      accessor: (log: AuditLogItem) => (
        <span className="font-semibold text-xs text-slate-900 capitalize">
          {log.action.replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      header: 'Transition',
      accessor: (log: AuditLogItem) => (
        <div className="flex items-center gap-1.5 text-xs">
          {log.previousStatus && (
            <Badge variant="neutral">
              {getStatusLabel(log.previousStatus as any)}
            </Badge>
          )}
          {log.previousStatus && <ArrowRight className="w-3 h-3 text-slate-400" />}
          {log.newStatus ? (
            <Badge variant={getStatusColor(log.newStatus as any)}>
              {getStatusLabel(log.newStatus as any)}
            </Badge>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </div>
      ),
    },
    {
      header: 'Officer',
      accessor: (log: AuditLogItem) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-700">
          <User className="w-3.5 h-3.5 text-slate-400" />
          <span>{log.performedByName || 'System / Auto'}</span>
        </div>
      ),
    },
    {
      header: 'Audit Note',
      accessor: (log: AuditLogItem) => (
        <span className="text-xs text-slate-500 line-clamp-1 italic max-w-xs">
          {log.note || '—'}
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
            <History className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Platform Activity & Audit Trail
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Immutable log of state changes, verifications, clinical notes, and financial disbursements.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search audit trail by lead ID, officer, or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No audit entries found"
            description="Lifecycle activities and verification changes will appear in this audit log."
          />
        ) : (
          <>
            <Table columns={columns} data={filteredLogs} />

            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing {(page - 1) * 25 + 1} to{' '}
                {Math.min(page * 25, total)} of {total} audit entries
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
    </div>
  );
};

