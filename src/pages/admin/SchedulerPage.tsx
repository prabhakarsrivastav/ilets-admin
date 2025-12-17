import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Clock, CalendarDays, Copy, Edit2 } from 'lucide-react';
import { format, addDays, isSameDay } from 'date-fns';

interface TimeSlot {
  startTime: string;
  endTime: string;
  isBooked: boolean;
  maxBookings: number;
}

interface Schedule {
  _id: string;
  date: string;
  timeSlots: TimeSlot[];
  timezone: string;
  isActive: boolean;
  createdAt: string;
}

interface BookingStats {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const SchedulerPage = () => {
  const { toast } = useToast();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [bookingStats, setBookingStats] = useState<BookingStats>({ total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  
  // Form state
  const [timeSlots, setTimeSlots] = useState<{ startTime: string; endTime: string }[]>([
    { startTime: '09:00', endTime: '10:00' }
  ]);
  const [bulkDates, setBulkDates] = useState<Date[]>([]);

  useEffect(() => {
    fetchSchedules();
    fetchBookingStats();
  }, []);

  const fetchSchedules = async () => {
    try {
      const response = await fetch(`${API_URL}/api/schedules`);
      const data = await response.json();
      if (data.success) {
        setSchedules(data.data);
      }
    } catch (error) {
      console.error('Error fetching schedules:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch schedules',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBookingStats = async () => {
    try {
      const response = await fetch(`${API_URL}/api/bookings/stats`);
      const data = await response.json();
      if (data.success) {
        setBookingStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching booking stats:', error);
    }
  };

  const addTimeSlot = () => {
    const lastSlot = timeSlots[timeSlots.length - 1];
    const [hours] = lastSlot.endTime.split(':').map(Number);
    const newStartHour = hours;
    const newEndHour = hours + 1;
    
    if (newEndHour <= 18) {
      setTimeSlots([
        ...timeSlots,
        {
          startTime: `${String(newStartHour).padStart(2, '0')}:00`,
          endTime: `${String(newEndHour).padStart(2, '0')}:00`,
        },
      ]);
    }
  };

  const removeTimeSlot = (index: number) => {
    if (timeSlots.length > 1) {
      setTimeSlots(timeSlots.filter((_, i) => i !== index));
    }
  };

  const updateTimeSlot = (index: number, field: 'startTime' | 'endTime', value: string) => {
    const updated = [...timeSlots];
    updated[index][field] = value;
    setTimeSlots(updated);
  };

  const handleCreateSchedule = async () => {
    if (!selectedDate) return;

    try {
      const response = await fetch(`${API_URL}/api/schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate.toISOString(),
          timeSlots: timeSlots.map(slot => ({
            ...slot,
            isBooked: false,
            maxBookings: 1,
          })),
          timezone: 'Canada/Eastern',
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: 'Success',
          description: 'Schedule created successfully',
        });
        fetchSchedules();
        setIsDialogOpen(false);
        resetForm();
      } else {
        throw new Error(data.message);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create schedule',
        variant: 'destructive',
      });
    }
  };

  const handleBulkCreate = async () => {
    if (bulkDates.length === 0) return;

    try {
      const response = await fetch(`${API_URL}/api/schedules/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dates: bulkDates.map(d => d.toISOString()),
          timeSlots: timeSlots.map(slot => ({
            ...slot,
            isBooked: false,
            maxBookings: 1,
          })),
          timezone: 'Canada/Eastern',
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: 'Success',
          description: data.message,
        });
        fetchSchedules();
        setIsBulkDialogOpen(false);
        resetForm();
        setBulkDates([]);
      } else {
        throw new Error(data.message);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create schedules',
        variant: 'destructive',
      });
    }
  };

  const handleToggleActive = async (schedule: Schedule) => {
    try {
      const response = await fetch(`${API_URL}/api/schedules/${schedule._id}/toggle`, {
        method: 'PATCH',
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: 'Success',
          description: data.message,
        });
        fetchSchedules();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to toggle schedule status',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    try {
      const response = await fetch(`${API_URL}/api/schedules/${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: 'Success',
          description: 'Schedule deleted successfully',
        });
        fetchSchedules();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete schedule',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setTimeSlots([{ startTime: '09:00', endTime: '10:00' }]);
    setEditingSchedule(null);
  };

  const getScheduledDates = () => {
    return schedules
      .filter(s => s.isActive)
      .map(s => new Date(s.date));
  };

  const getScheduleForDate = (date: Date) => {
    return schedules.find(s => isSameDay(new Date(s.date), date));
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      const existing = getScheduleForDate(date);
      if (existing) {
        setEditingSchedule(existing);
        setTimeSlots(existing.timeSlots.map(s => ({ startTime: s.startTime, endTime: s.endTime })));
      } else {
        setEditingSchedule(null);
        resetForm();
      }
    }
  };

  const handleBulkDateSelect = (date: Date | undefined) => {
    if (!date) return;
    
    const exists = bulkDates.some(d => isSameDay(d, date));
    if (exists) {
      setBulkDates(bulkDates.filter(d => !isSameDay(d, date)));
    } else {
      setBulkDates([...bulkDates, date]);
    }
  };

  // Quick add next week's slots with same time slots
  const handleCopyToNextWeek = async () => {
    if (schedules.length === 0) {
      toast({
        title: 'No schedules',
        description: 'Please create at least one schedule first',
        variant: 'destructive',
      });
      return;
    }

    const lastSchedule = schedules[schedules.length - 1];
    const nextWeekDates = Array.from({ length: 5 }, (_, i) => 
      addDays(new Date(lastSchedule.date), 7 + i)
    );

    try {
      const response = await fetch(`${API_URL}/api/schedules/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dates: nextWeekDates.map(d => d.toISOString()),
          timeSlots: lastSchedule.timeSlots.map(slot => ({
            startTime: slot.startTime,
            endTime: slot.endTime,
            isBooked: false,
            maxBookings: 1,
          })),
          timezone: lastSchedule.timezone,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: 'Success',
          description: 'Next week schedule created',
        });
        fetchSchedules();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy schedule',
        variant: 'destructive',
      });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Speaking Assessment Scheduler</h1>
            <p className="text-muted-foreground mt-1">Manage your available time slots for speaking assessments</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCopyToNextWeek}>
              <Copy className="w-4 h-4 mr-2" />
              Copy to Next Week
            </Button>
            <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <CalendarDays className="w-4 h-4 mr-2" />
                  Bulk Add
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Bulk Add Schedules</DialogTitle>
                  <DialogDescription>
                    Select multiple dates and add the same time slots to all of them
                  </DialogDescription>
                </DialogHeader>
                <div className="grid md:grid-cols-2 gap-6 py-4">
                  <div>
                    <Label className="mb-2 block">Select Dates (click to toggle)</Label>
                    <Calendar
                      mode="single"
                      selected={undefined}
                      onSelect={handleBulkDateSelect}
                      disabled={(date) => date < new Date()}
                      modifiers={{
                        selected: bulkDates,
                      }}
                      modifiersStyles={{
                        selected: { backgroundColor: 'hsl(var(--primary))', color: 'white' },
                      }}
                      className="rounded-md border"
                    />
                    {bulkDates.length > 0 && (
                      <p className="text-sm text-muted-foreground mt-2">
                        {bulkDates.length} date(s) selected
                      </p>
                    )}
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Time Slots</Label>
                      <Button variant="ghost" size="sm" onClick={addTimeSlot}>
                        <Plus className="w-4 h-4 mr-1" />
                        Add Slot
                      </Button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {timeSlots.map((slot, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) => updateTimeSlot(index, 'startTime', e.target.value)}
                            className="w-32"
                          />
                          <span className="text-muted-foreground">to</span>
                          <Input
                            type="time"
                            value={slot.endTime}
                            onChange={(e) => updateTimeSlot(index, 'endTime', e.target.value)}
                            className="w-32"
                          />
                          {timeSlots.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeTimeSlot(index)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setIsBulkDialogOpen(false); setBulkDates([]); }}>
                    Cancel
                  </Button>
                  <Button onClick={handleBulkCreate} disabled={bulkDates.length === 0}>
                    Create {bulkDates.length} Schedule(s)
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Schedule
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}</DialogTitle>
                  <DialogDescription>
                    Select a date and add your available time slots
                  </DialogDescription>
                </DialogHeader>
                <div className="grid md:grid-cols-2 gap-6 py-4">
                  <div>
                    <Label className="mb-2 block">Select Date</Label>
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateSelect}
                      disabled={(date) => date < new Date()}
                      className="rounded-md border"
                    />
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Time Slots</Label>
                      <Button variant="ghost" size="sm" onClick={addTimeSlot}>
                        <Plus className="w-4 h-4 mr-1" />
                        Add Slot
                      </Button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {timeSlots.map((slot, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) => updateTimeSlot(index, 'startTime', e.target.value)}
                            className="w-32"
                          />
                          <span className="text-muted-foreground">to</span>
                          <Input
                            type="time"
                            value={slot.endTime}
                            onChange={(e) => updateTimeSlot(index, 'endTime', e.target.value)}
                            className="w-32"
                          />
                          {timeSlots.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeTimeSlot(index)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateSchedule}>
                    {editingSchedule ? 'Update' : 'Create'} Schedule
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Booking Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{bookingStats.total}</p>
            <p className="text-sm text-muted-foreground">Total Bookings</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-yellow-500">{bookingStats.pending}</p>
            <p className="text-sm text-muted-foreground">Pending</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-green-500">{bookingStats.confirmed}</p>
            <p className="text-sm text-muted-foreground">Confirmed</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-blue-500">{bookingStats.completed}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
        </div>

        {/* Schedule Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{schedules.length}</p>
            <p className="text-sm text-muted-foreground">Total Schedules</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-primary">{schedules.filter(s => s.isActive).length}</p>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-warning">
              {schedules.reduce((acc, s) => acc + s.timeSlots.filter(t => !t.isBooked).length, 0)}
            </p>
            <p className="text-sm text-muted-foreground">Available Slots</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-success">
              {schedules.reduce((acc, s) => acc + s.timeSlots.filter(t => t.isBooked).length, 0)}
            </p>
            <p className="text-sm text-muted-foreground">Booked Slots</p>
          </div>
        </div>

        {/* Calendar View & List */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Mini Calendar */}
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              Calendar Overview
            </h3>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleDateSelect}
              modifiers={{
                scheduled: getScheduledDates(),
              }}
              modifiersStyles={{
                scheduled: { 
                  backgroundColor: 'hsl(var(--primary) / 0.2)', 
                  fontWeight: 'bold',
                  borderRadius: '50%'
                },
              }}
              className="rounded-md border"
            />
            <div className="mt-4 flex items-center gap-2 text-sm">
              <div className="w-4 h-4 rounded-full bg-primary/20" />
              <span className="text-muted-foreground">Has scheduled slots</span>
            </div>
          </div>

          {/* Schedules List */}
          <div className="md:col-span-2 glass rounded-xl p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Upcoming Schedules
            </h3>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : schedules.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No schedules yet. Click "Add Schedule" to create your first one.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Time Slots</TableHead>
                      <TableHead>Active</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedules
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .map((schedule) => (
                        <TableRow key={schedule._id}>
                          <TableCell className="font-medium">
                            {format(new Date(schedule.date), 'EEE, MMM d, yyyy')}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {schedule.timeSlots.map((slot, i) => (
                                <span
                                  key={i}
                                  className={`px-2 py-1 rounded text-xs ${
                                    slot.isBooked
                                      ? 'bg-destructive/20 text-destructive'
                                      : 'bg-primary/20 text-primary'
                                  }`}
                                >
                                  {slot.startTime} - {slot.endTime}
                                  {slot.isBooked && ' (Booked)'}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={schedule.isActive}
                              onCheckedChange={() => handleToggleActive(schedule)}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedDate(new Date(schedule.date));
                                  setEditingSchedule(schedule);
                                  setTimeSlots(schedule.timeSlots.map(s => ({ startTime: s.startTime, endTime: s.endTime })));
                                  setIsDialogOpen(true);
                                }}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteSchedule(schedule._id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default SchedulerPage;
