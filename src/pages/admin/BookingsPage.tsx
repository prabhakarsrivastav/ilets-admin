import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Filter, Download } from 'lucide-react';

interface Booking {
  id: string;
  student: string;
  email: string;
  assessment: string;
  date: string;
  time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

const bookingsData: Booking[] = [
  { id: '1', student: 'John Doe', email: 'john@example.com', assessment: 'Full IELTS Mock', date: '2024-01-15', time: '10:00 AM', status: 'confirmed' },
  { id: '2', student: 'Jane Smith', email: 'jane@example.com', assessment: 'Speaking Test', date: '2024-01-14', time: '2:30 PM', status: 'pending' },
  { id: '3', student: 'Mike Johnson', email: 'mike@example.com', assessment: 'Writing Task 2', date: '2024-01-14', time: '9:00 AM', status: 'completed' },
  { id: '4', student: 'Sarah Williams', email: 'sarah@example.com', assessment: 'Listening Test', date: '2024-01-13', time: '11:00 AM', status: 'confirmed' },
  { id: '5', student: 'Alex Brown', email: 'alex@example.com', assessment: 'Reading Test', date: '2024-01-12', time: '3:00 PM', status: 'cancelled' },
  { id: '6', student: 'Emily Davis', email: 'emily@example.com', assessment: 'Full IELTS Mock', date: '2024-01-12', time: '10:00 AM', status: 'completed' },
  { id: '7', student: 'Chris Wilson', email: 'chris@example.com', assessment: 'Speaking Test', date: '2024-01-11', time: '4:00 PM', status: 'confirmed' },
  { id: '8', student: 'Lisa Anderson', email: 'lisa@example.com', assessment: 'Writing Task 1', date: '2024-01-10', time: '1:00 PM', status: 'pending' },
];

const BookingsPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredBookings = bookingsData.filter(booking => {
    const matchesSearch = 
      booking.student.toLowerCase().includes(searchQuery.toLowerCase()) ||
      booking.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || booking.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    { key: 'student', header: 'Student' },
    { key: 'email', header: 'Email', className: 'text-muted-foreground' },
    { key: 'assessment', header: 'Assessment' },
    { key: 'date', header: 'Date' },
    { key: 'time', header: 'Time' },
    { 
      key: 'status', 
      header: 'Status',
      render: (item: Booking) => <StatusBadge status={item.status} />
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Bookings</h1>
            <p className="text-muted-foreground mt-1">Manage all assessment bookings</p>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-secondary/50"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 bg-secondary/50">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{bookingsData.length}</p>
            <p className="text-sm text-muted-foreground">Total</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-warning">{bookingsData.filter(b => b.status === 'pending').length}</p>
            <p className="text-sm text-muted-foreground">Pending</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-primary">{bookingsData.filter(b => b.status === 'confirmed').length}</p>
            <p className="text-sm text-muted-foreground">Confirmed</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-success">{bookingsData.filter(b => b.status === 'completed').length}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
        </div>

        {/* Table */}
        <DataTable data={filteredBookings} columns={columns} />
      </div>
    </AdminLayout>
  );
};

export default BookingsPage;
