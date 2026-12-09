import React from 'react';
import { cn } from '../../lib/utils';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  key?: string;
  header: React.ReactNode;
  render?: (item: T, index: number) => React.ReactNode;
  accessor?: (item: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  loading?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  emptyActionText?: string;
  onEmptyAction?: () => void;
  keyExtractor?: (item: T, index: number) => string | number;
  onRowClick?: (item: T) => void;
  className?: string;
}

export function Table<T extends Record<string, any>>({
  columns,
  data,
  isLoading = false,
  loading = false,
  emptyTitle = 'No records found',
  emptySubtitle = 'There are no items to display in this list.',
  emptyActionText,
  onEmptyAction,
  keyExtractor = (item, idx) => item._id || item.id || idx,
  onRowClick,
  className,
}: TableProps<T>) {
  const showLoading = isLoading || loading;
  return (
    <div
      className={cn(
        'w-full bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden',
        className
      )}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600 border-collapse">
          <thead className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] uppercase font-semibold text-slate-500 tracking-wider">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={col.key || String(idx)}
                  className={cn('px-6 py-3.5 select-none', col.headerClassName)}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {showLoading ? (
              // 5 skeleton rows with shimmer animation
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={rIdx} className="animate-pulse">
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-6 py-4">
                      <div className="h-4 rounded-md animate-shimmer w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8">
                  <EmptyState
                    title={emptyTitle}
                    subtitle={emptySubtitle}
                    actionText={emptyActionText}
                    onAction={onEmptyAction}
                  />
                </td>
              </tr>
            ) : (
              data.map((item, idx) => (
                <tr
                  key={keyExtractor(item, idx)}
                  onClick={() => onRowClick?.(item)}
                  className={cn(
                    'transition-colors duration-150',
                    onRowClick ? 'hover:bg-slate-50/80 cursor-pointer' : 'hover:bg-slate-50/40'
                  )}
                >
                  {columns.map((col, cIdx) => (
                    <td key={col.key || String(cIdx)} className={cn('px-6 py-4 align-middle', col.className)}>
                      {col.accessor
                        ? col.accessor(item, idx)
                        : col.render
                        ? col.render(item, idx)
                        : col.key
                        ? item[col.key] ?? '-'
                        : '-'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

