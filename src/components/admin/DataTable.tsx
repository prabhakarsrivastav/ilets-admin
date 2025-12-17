import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T) => void;
}

export function DataTable<T>({ 
  data, 
  columns,
  onRowClick 
}: DataTableProps<T>) {
  return (
    <div className="glass rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/50">
              {columns.map((column) => (
                <th 
                  key={String(column.key)} 
                  className={cn(
                    "text-left px-6 py-4 text-sm font-medium text-muted-foreground",
                    column.className
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((item, index) => (
              <tr 
                key={(item as any).id || (item as any)._id || index}
                onClick={() => onRowClick?.(item)}
                className={cn(
                  "border-b border-border/30 last:border-0 transition-colors",
                  onRowClick && "cursor-pointer hover:bg-secondary/30"
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {columns.map((column) => (
                  <td 
                    key={String(column.key)} 
                    className={cn("px-6 py-4 text-sm", column.className)}
                  >
                    {column.render 
                      ? column.render(item) 
                      : String(item[column.key as keyof T] ?? '')
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
