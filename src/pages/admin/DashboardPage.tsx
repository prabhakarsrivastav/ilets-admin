import { AdminLayout } from '@/components/admin/AdminLayout';
import { StatsCard } from '@/components/admin/StatsCard';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { FileText, Calendar, Users, TrendingUp } from 'lucide-react';

const recentBookings = [
  { id: '1', student: 'John Doe', assessment: 'Full IELTS Mock', date: '2024-01-15', status: 'confirmed' as const },
  { id: '2', student: 'Jane Smith', assessment: 'Speaking Test', date: '2024-01-14', status: 'pending' as const },
  { id: '3', student: 'Mike Johnson', assessment: 'Writing Task 2', date: '2024-01-14', status: 'completed' as const },
  { id: '4', student: 'Sarah Williams', assessment: 'Listening Test', date: '2024-01-13', status: 'confirmed' as const },
];

const DashboardPage = () => {
  const columns = [
    { key: 'student', header: 'Student' },
    { key: 'assessment', header: 'Assessment' },
    { key: 'date', header: 'Date' },
    { 
      key: 'status', 
      header: 'Status',
      render: (item: typeof recentBookings[0]) => <StatusBadge status={item.status} />
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your IELTS mock assessment platform</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Total Assessments"
            value={24}
            change="12% from last month"
            trend="up"
            icon={FileText}
          />
          <StatsCard
            title="Active Bookings"
            value={156}
            change="8% from last week"
            trend="up"
            icon={Calendar}
          />
          <StatsCard
            title="Registered Users"
            value={1240}
            change="23% from last month"
            trend="up"
            icon={Users}
          />
          <StatsCard
            title="Completion Rate"
            value="94%"
            change="2% from last month"
            trend="up"
            icon={TrendingUp}
          />
        </div>

        {/* Recent Bookings */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Recent Bookings</h2>
            <a href="/admin/bookings" className="text-sm text-primary hover:underline">
              View all →
            </a>
          </div>
          <DataTable data={recentBookings} columns={columns} />
        </div>
      </div>
    </AdminLayout>
  );
};

export default DashboardPage;
