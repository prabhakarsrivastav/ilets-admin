import { cn } from '@/lib/utils';

type Status = 'active' | 'inactive' | 'pending' | 'confirmed' | 'cancelled' | 'completed';

interface StatusBadgeProps {
  status: Status;
}

const statusStyles: Record<Status, string> = {
  active: 'bg-success/20 text-success border-success/30',
  inactive: 'bg-muted text-muted-foreground border-muted',
  pending: 'bg-warning/20 text-warning border-warning/30',
  confirmed: 'bg-primary/20 text-primary border-primary/30',
  cancelled: 'bg-destructive/20 text-destructive border-destructive/30',
  completed: 'bg-success/20 text-success border-success/30',
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  return (
    <span className={cn(
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize",
      statusStyles[status]
    )}>
      {status}
    </span>
  );
};
