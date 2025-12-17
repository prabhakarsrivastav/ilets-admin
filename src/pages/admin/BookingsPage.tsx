import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Search, Filter, Download, Check, X, Eye, MessageSquare, Calendar, FileText } from 'lucide-react';
import { format } from 'date-fns';

interface BookingUser {
  _id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
}

interface GuestInfo {
  fullName: string;
  email: string;
  phone: string;
}

interface Booking {
  _id: string;
  user: BookingUser | null;
  guestInfo?: GuestInfo;
  date: string;
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  bookingType: 'scheduled' | 'custom';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  customRequest?: {
    requestedDates: string[];
    requestedTimes: string[];
    message: string;
  };
  details: {
    country: string;
    age: string;
    preferredLanguage: string;
    purpose: string;
    consultationType: string;
  };
  createdAt: string;
  assessmentId?: string;
}

interface BookingStats {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  customPending: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const BookingsPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('all');
  const [bookingsData, setBookingsData] = useState<Booking[]>([]);
  const [stats, setStats] = useState<BookingStats>({
    total: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    customPending: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  useEffect(() => {
    fetchBookings();
    fetchStats();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/bookings`);
      const data = await response.json();
      if (data.success) {
        setBookingsData(data.data);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch bookings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/api/bookings/stats`);
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleStatusUpdate = async (bookingId: string, newStatus: string) => {
    try {
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: 'Success',
          description: `Booking ${newStatus} successfully`,
        });
        fetchBookings();
        fetchStats();
        setIsDetailsOpen(false);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update booking status',
        variant: 'destructive',
      });
    }
  };

  const getFilteredBookings = () => {
    let filtered = bookingsData;

    // Tab filter
    if (activeTab === 'custom') {
      filtered = filtered.filter(b => b.bookingType === 'custom');
    } else if (activeTab === 'pending') {
      filtered = filtered.filter(b => b.status === 'pending');
    }

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (booking) => {
          const name = booking.user?.fullName || booking.guestInfo?.fullName || '';
          const email = booking.user?.email || booking.guestInfo?.email || '';
          return name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            email.toLowerCase().includes(searchQuery.toLowerCase());
        }
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((booking) => booking.status === statusFilter);
    }

    return filtered;
  };

  const filteredBookings = getFilteredBookings();

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (item: Booking) => (
        <div>
          <p className="font-medium">{item.user?.fullName || item.guestInfo?.fullName || 'N/A'}</p>
          <p className="text-sm text-muted-foreground">{item.user?.email || item.guestInfo?.email || 'N/A'}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date & Time',
      render: (item: Booking) => (
        <div>
          <p>{format(new Date(item.date), 'MMM d, yyyy')}</p>
          <p className="text-sm text-muted-foreground">
            {item.timeSlot.startTime} - {item.timeSlot.endTime}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (item: Booking) => (
        <span
          className={`px-2 py-1 rounded text-xs font-medium ${
            item.bookingType === 'custom'
              ? 'bg-purple-500/20 text-purple-500'
              : 'bg-blue-500/20 text-blue-500'
          }`}
        >
          {item.bookingType === 'custom' ? 'Custom Request' : 'Scheduled'}
        </span>
      ),
    },
    {
      key: 'purpose',
      header: 'Purpose',
      render: (item: Booking) => (
        <p className="text-sm max-w-xs truncate">{item.details?.purpose || 'N/A'}</p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: Booking) => <StatusBadge status={item.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (item: Booking) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setSelectedBooking(item);
              setIsDetailsOpen(true);
            }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          {item.status === 'pending' && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="text-green-500 hover:text-green-600"
                onClick={() => handleStatusUpdate(item._id, 'confirmed')}
              >
                <Check className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                onClick={() => handleStatusUpdate(item._id, 'cancelled')}
              >
                <X className="w-4 h-4" />
              </Button>
            </>
          )}
          {item.status === 'confirmed' && (
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive"
              onClick={() => handleStatusUpdate(item._id, 'cancelled')}
            >
              <X className="w-4 h-4" />
            </Button>
          )}
          {item.assessmentId && (
            <Button
              variant="ghost"
              size="icon"
              title="View Submission"
              onClick={() => navigate(`/admin/evaluations/${item.assessmentId}`)}
            >
              <FileText className="w-4 h-4 text-primary" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Bookings</h1>
            <p className="text-muted-foreground mt-1">Manage all speaking assessment bookings</p>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">All Bookings</TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({stats.pending})
            </TabsTrigger>
            <TabsTrigger value="custom">
              Custom Requests ({stats.customPending})
            </TabsTrigger>
          </TabsList>
        </Tabs>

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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{stats.total}</p>
            <p className="text-sm text-muted-foreground">Total</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-warning">{stats.pending}</p>
            <p className="text-sm text-muted-foreground">Pending</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-primary">{stats.confirmed}</p>
            <p className="text-sm text-muted-foreground">Confirmed</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-success">{stats.completed}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-purple-500">{stats.customPending}</p>
            <p className="text-sm text-muted-foreground">Custom Pending</p>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : (
          <DataTable data={filteredBookings} columns={columns} />
        )}

        {/* Booking Details Dialog */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Booking Details</DialogTitle>
              <DialogDescription>
                {selectedBooking?.bookingType === 'custom'
                  ? 'Custom appointment request details'
                  : 'Scheduled booking details'}
              </DialogDescription>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-6 py-4">
                {/* Student Info */}
                <div className="glass rounded-lg p-4">
                  <h4 className="font-semibold mb-3">Student Information</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Name</p>
                      <p className="font-medium">{selectedBooking.user?.fullName || selectedBooking.guestInfo?.fullName || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Email</p>
                      <p className="font-medium">{selectedBooking.user?.email || selectedBooking.guestInfo?.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Phone</p>
                      <p className="font-medium">{selectedBooking.user?.phoneNumber || selectedBooking.guestInfo?.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Country</p>
                      <p className="font-medium">{selectedBooking.details?.country || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Booking Info */}
                <div className="glass rounded-lg p-4">
                  <h4 className="font-semibold mb-3">Booking Information</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Date</p>
                      <p className="font-medium flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(selectedBooking.date), 'EEEE, MMMM d, yyyy')}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Time</p>
                      <p className="font-medium">
                        {selectedBooking.timeSlot.startTime} - {selectedBooking.timeSlot.endTime}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Purpose</p>
                      <p className="font-medium">{selectedBooking.details?.purpose || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Preferred Language</p>
                      <p className="font-medium">{selectedBooking.details?.preferredLanguage || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Custom Request Details */}
                {selectedBooking.bookingType === 'custom' && selectedBooking.customRequest && (
                  <div className="glass rounded-lg p-4 bg-purple-500/10 border border-purple-500/20">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-purple-500" />
                      Custom Request Details
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Preferred Dates</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {selectedBooking.customRequest.requestedDates.map((date, i) => (
                            <span key={i} className="px-2 py-1 bg-purple-500/20 rounded text-xs">
                              {format(new Date(date), 'MMM d, yyyy')}
                            </span>
                          ))}
                        </div>
                      </div>
                      {selectedBooking.customRequest.requestedTimes.length > 0 && (
                        <div>
                          <p className="text-muted-foreground">Preferred Times</p>
                          <p className="font-medium">{selectedBooking.customRequest.requestedTimes.join(', ')}</p>
                        </div>
                      )}
                      {selectedBooking.customRequest.message && (
                        <div>
                          <p className="text-muted-foreground">Message</p>
                          <p className="font-medium bg-secondary/50 p-3 rounded mt-1">
                            {selectedBooking.customRequest.message}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Status */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Current Status</p>
                    <StatusBadge status={selectedBooking.status} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Created: {format(new Date(selectedBooking.createdAt), 'MMM d, yyyy h:mm a')}
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              {selectedBooking?.status === 'pending' && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => handleStatusUpdate(selectedBooking._id, 'cancelled')}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Decline
                  </Button>
                  <Button onClick={() => handleStatusUpdate(selectedBooking._id, 'confirmed')}>
                    <Check className="w-4 h-4 mr-2" />
                    Confirm Booking
                  </Button>
                </>
              )}
              {selectedBooking?.status === 'confirmed' && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => handleStatusUpdate(selectedBooking._id, 'cancelled')}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel Booking
                  </Button>
                  <Button onClick={() => handleStatusUpdate(selectedBooking._id, 'completed')}>
                    <Check className="w-4 h-4 mr-2" />
                    Mark as Completed
                  </Button>
                </>
              )}
              {selectedBooking?.assessmentId && (
                 <Button variant="outline" onClick={() => navigate(`/admin/evaluations/${selectedBooking.assessmentId}`)}>
                  <FileText className="w-4 h-4 mr-2 text-primary" />
                  View Submission
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default BookingsPage;
