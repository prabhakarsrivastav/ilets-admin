import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { StatsCard } from '@/components/admin/StatsCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Search, Users, CheckCircle, Clock, TrendingUp, User, Mail, Phone, Globe, Calendar, Activity, ChevronLeft, ChevronRight, ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';

interface FreeAssessment {
  _id: string;
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
  };
  progress: {
    currentStep: number;
    completedSections: string[];
    lastUpdatedAt: string;
  };
  status: 'in-progress' | 'completed' | 'abandoned';
  createdAt: string;
}

type FreeAssessmentWithId = FreeAssessment & { id: string };

interface Stats {
  total: number;
  completed: number;
  inProgress: number;
  completionRate: number;
  recentCount: number;
}

const stepLabels: Record<number, string> = {
  1: 'Personal Info',
  2: 'Audio Check',
  3: 'Listening',
  4: 'Reading',
  5: 'Writing',
  6: 'Speaking Disclaimer',
  7: 'Booking',
  8: 'Completed',
};

const TOTAL_STEPS = 8;
const TOTAL_SECTIONS = 6; // personal-info, listening, reading, writing, speaking, booking

const FreeAssessmentsPage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [assessments, setAssessments] = useState<FreeAssessment[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedAssessment, setSelectedAssessment] = useState<FreeAssessmentWithId | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchAssessments();
    fetchStats();
  }, [statusFilter]);

  const fetchAssessments = async () => {
    try {
      const url = `${import.meta.env.VITE_API_URL}/api/free-assessments?status=${statusFilter}`;
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setAssessments(data.data);
      }
    } catch (error) {
      console.error('Error fetching assessments:', error);
      toast.error('Failed to load assessments');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessments/stats`);
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const filteredAssessments = assessments.filter(
    (a) =>
      a.personalInfo.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.personalInfo.email.toLowerCase().includes(searchQuery.toLowerCase())
  ).map(a => ({ ...a, id: a._id }));

  // Pagination logic
  const totalPages = Math.ceil(filteredAssessments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedAssessments = filteredAssessments.slice(startIndex, startIndex + itemsPerPage);
  
  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const getProgressBadges = (completedSections: string[]) => {
    const sections = ['personal-info', 'listening', 'reading', 'writing', 'speaking', 'booking'];
    return (
      <div className="flex gap-1">
        {sections.map((section) => (
          <span
            key={section}
            className={`w-2 h-2 rounded-full ${
              completedSections.includes(section) ? 'bg-green-500' : 'bg-gray-300'
            }`}
            title={section}
          />
        ))}
      </div>
    );
  };

  const columns = [
    {
      key: 'personalInfo',
      header: 'Participant',
      render: (item: FreeAssessmentWithId) => (
        <div>
          <p className="font-medium text-foreground">{item.personalInfo.fullName}</p>
          <p className="text-xs text-muted-foreground">{item.personalInfo.email}</p>
        </div>
      ),
    },
    {
      key: 'progress',
      header: 'Current Step',
      render: (item: FreeAssessmentWithId) => (
        <div>
          <p className="font-medium">{stepLabels[item.progress.currentStep] || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">Step {Math.min(item.progress.currentStep, TOTAL_STEPS)}/{TOTAL_STEPS}</p>
        </div>
      ),
    },
    {
      key: 'sections',
      header: 'Progress',
      render: (item: FreeAssessmentWithId) => (
        <div className="flex items-center gap-2">
          {getProgressBadges(item.progress.completedSections)}
          <span className="text-xs text-muted-foreground">
            {item.progress.completedSections.length}/{TOTAL_SECTIONS}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: FreeAssessmentWithId) => (
        <StatusBadge
          status={item.status === 'completed' ? 'completed' : item.status === 'in-progress' ? 'pending' : 'cancelled'}
        />
      ),
    },
    {
      key: 'lastActivity',
      header: 'Last Activity',
      render: (item: FreeAssessmentWithId) => (
        <span className="text-sm text-muted-foreground">
          {new Date(item.progress.lastUpdatedAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Started',
      render: (item: FreeAssessmentWithId) => (
        <span className="text-sm text-muted-foreground">
          {new Date(item.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Free Assessment Submissions</h1>
          <p className="text-muted-foreground mt-1">
            View users who submitted the IELTS free assessment and their details
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Total Participants"
              value={stats.total}
              change={`${stats.recentCount} this week`}
              trend="up"
              icon={Users}
            />
            <StatsCard
              title="Completed"
              value={stats.completed}
              change={`${stats.completionRate}% completion rate`}
              trend="up"
              icon={CheckCircle}
            />
            <StatsCard
              title="In Progress"
              value={stats.inProgress}
              change="Active assessments"
              trend="up"
              icon={Clock}
            />
            <StatsCard
              title="Completion Rate"
              value={`${stats.completionRate}%`}
              change="Overall rate"
              trend={stats.completionRate > 50 ? 'up' : 'down'}
              icon={TrendingUp}
            />
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search participants..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-secondary/50"
            />
          </div>
          <div className="flex gap-2">
            {['all', 'in-progress', 'completed'].map((status) => (
              <Button
                key={status}
                variant={statusFilter === status ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(status)}
                className="capitalize"
              >
                {status === 'all' ? 'All' : status.replace('-', ' ')}
              </Button>
            ))}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading assessments...</div>
        ) : filteredAssessments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No assessments found. Users will appear here when they start the free assessment.
          </div>
        ) : (
          <>
            <DataTable 
              data={paginatedAssessments} 
              columns={columns} 
              onRowClick={(item) => {
                setSelectedAssessment(item as FreeAssessmentWithId);
                setDialogOpen(true);
              }}
            />
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 px-2">
                <p className="text-sm text-muted-foreground">
                  Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredAssessments.length)} of {filteredAssessments.length} entries
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          className="w-8 h-8 p-0"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* User Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Submission Details
            </DialogTitle>
            <DialogDescription>
              Complete information about this assessment submission
            </DialogDescription>
          </DialogHeader>
          
          {selectedAssessment && (
            <div className="space-y-6 mt-4">
              {/* Personal Info Section */}
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground border-b pb-2">Personal Information</h3>
                <div className="grid gap-3">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Full Name</p>
                      <p className="font-medium">{selectedAssessment.personalInfo.fullName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="font-medium">{selectedAssessment.personalInfo.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="font-medium">{selectedAssessment.personalInfo.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Country</p>
                      <p className="font-medium">{selectedAssessment.personalInfo.country}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Section */}
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground border-b pb-2">Assessment Progress</h3>
                <div className="grid gap-3">
                  <div className="flex items-center gap-3">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Current Step</p>
                      <p className="font-medium">{stepLabels[selectedAssessment.progress.currentStep] || 'Unknown'} (Step {Math.min(selectedAssessment.progress.currentStep, TOTAL_STEPS)}/{TOTAL_STEPS})</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Completed Sections</p>
                      <div className="flex gap-1 mt-1">
                        {['personal-info', 'listening', 'reading', 'writing', 'speaking', 'booking'].map((section) => (
                          <span
                            key={section}
                            className={`px-2 py-0.5 rounded text-xs ${
                              selectedAssessment.progress.completedSections.includes(section)
                                ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                            }`}
                          >
                            {section.replace('-', ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Started</p>
                      <p className="font-medium">{new Date(selectedAssessment.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Last Activity</p>
                      <p className="font-medium">{new Date(selectedAssessment.progress.lastUpdatedAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status & Evaluate */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <StatusBadge
                    status={selectedAssessment.status === 'completed' ? 'completed' : selectedAssessment.status === 'in-progress' ? 'pending' : 'cancelled'}
                  />
                </div>
                <Button onClick={() => navigate(`/admin/evaluate/${selectedAssessment._id}`)}>
                  <ClipboardCheck className="w-4 h-4 mr-2" />
                  Evaluate
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default FreeAssessmentsPage;
