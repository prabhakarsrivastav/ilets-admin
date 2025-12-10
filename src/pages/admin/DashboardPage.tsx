import { AdminLayout } from '@/components/admin/AdminLayout';
import { StatsCard } from '@/components/admin/StatsCard';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { FileText, Calendar, Users, TrendingUp } from 'lucide-react';

const recentBookings: Array<{ id: string; student: string; assessment: string; date: string; status: 'confirmed' | 'pending' | 'completed' }> = [];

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
            value={0}
            change="0% from last month"
            trend="up"
            icon={FileText}
          />
          <StatsCard
            title="Active Bookings"
            value={0}
            change="0% from last week"
            trend="up"
            icon={Calendar}
          />
          <StatsCard
            title="Registered Users"
            value={0}
            change="0% from last month"
            trend="up"
            icon={Users}
          />
          <StatsCard
            title="Completion Rate"
            value="0%"
            change="0% from last month"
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
