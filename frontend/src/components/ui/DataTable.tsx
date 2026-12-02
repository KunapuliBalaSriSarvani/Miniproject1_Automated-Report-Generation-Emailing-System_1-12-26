import React, { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ColumnDef<T> {
  key: string;
  label: string;
  type?: 'text' | 'number';
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
}

export function DataTable<T extends Record<string, any>>({
  caption,
  columns,
  rows,
  maxHeightClass = 'max-h-[480px]',
  emptyText = 'No records match the current filters.',
}: {
  caption: string;
  columns: ColumnDef<T>[];
  rows: T[];
  maxHeightClass?: string;
  emptyText?: string;
}) {
  const captionId = useId();
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('ascending');

  const collator = useMemo(() => new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }), []);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    const factor = sortDir === 'ascending' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (col?.type === 'number' || (typeof va === 'number' && typeof vb === 'number')) {
        return factor * (Number(va) - Number(vb));
      }
      return factor * collator.compare(String(va), String(vb));
    });
  }, [rows, sortKey, sortDir, columns, collator]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setSortKey(key);
      setSortDir('ascending');
    }
  };

  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 border border-slate-200 rounded-xl bg-slate-50/50">
        {emptyText}
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className={cn('overflow-auto border border-slate-200 rounded-xl bg-white', maxHeightClass)}
    >
      <table className="w-full text-left border-separate border-spacing-0 text-sm">
        <caption id={captionId} className="visually-hidden">
          {caption}
        </caption>
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr>
            {columns.map((col) => {
              const isSorted = sortKey === col.key;
              const isSortable = col.sortable !== false;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={isSorted ? sortDir : undefined}
                  className={cn(
                    'border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600 whitespace-nowrap',
                    isSortable ? 'p-0' : 'px-4 py-3',
                  )}
                >
                  {isSortable ? (
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort(col.key)}
                      className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-100/80 transition-colors min-h-[36px]"
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        sortDir === 'ascending' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, idx) => (
            <tr key={row.id || row.student_id || idx} className="hover:bg-slate-50/90 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 border-b border-slate-100 text-slate-700 whitespace-nowrap">
                  {col.render ? col.render(row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
