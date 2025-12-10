import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { toast } from 'sonner';

interface Submission {
  _id: string;
  userId: {
    fullName: string;
    email: string;
  };
  assessmentType: string;
  score?: number;
  status: 'pending' | 'graded' | 'reviewed';
  submittedAt: string;
}

const SubmissionsPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/submissions`);
      const data = await response.json();
      setSubmissions(data.submissions);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const filteredSubmissions = submissions.filter(sub =>
    sub.userId?.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sub.assessmentType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    { 
      key: 'userId', 
      header: 'Student',
      render: (item: Submission) => (
        <div>
          <p className="font-medium text-foreground">{item.userId?.fullName || 'N/A'}</p>
          <p className="text-xs text-muted-foreground">{item.userId?.email || 'N/A'}</p>
        </div>
      )
    },
    { key: 'assessmentType', header: 'Assessment Type' },
    { 
      key: 'score', 
      header: 'Score',
      render: (item: Submission) => item.score ? `${item.score}%` : 'N/A'
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (item: Submission) => <StatusBadge status={item.status === 'pending' ? 'pending' : item.status === 'graded' ? 'confirmed' : 'completed'} />
    },
    { 
      key: 'submittedAt', 
      header: 'Submitted',
      render: (item: Submission) => new Date(item.submittedAt).toLocaleString()
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Submissions</h1>
          <p className="text-muted-foreground mt-1">View all user test submissions</p>
        </div>

        <div className="glass rounded-lg p-4 inline-block">
          <p className="text-2xl font-bold text-foreground">{submissions.length}</p>
          <p className="text-sm text-muted-foreground">Total Submissions</p>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search submissions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-secondary/50"
          />
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading submissions...</div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No submissions found</div>
        ) : (
          <DataTable data={filteredSubmissions} columns={columns} />
        )}
      </div>
    </AdminLayout>
  );
};

export default SubmissionsPage;
