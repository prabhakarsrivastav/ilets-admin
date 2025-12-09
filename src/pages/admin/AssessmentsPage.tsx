import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface Assessment {
  id: string;
  title: string;
  type: string;
  duration: string;
  price: string;
  status: 'active' | 'inactive';
}

const initialAssessments: Assessment[] = [
  { id: '1', title: 'Full IELTS Mock Test', type: 'Full Test', duration: '2h 45m', price: '$49', status: 'active' },
  { id: '2', title: 'Speaking Practice', type: 'Speaking', duration: '15m', price: '$15', status: 'active' },
  { id: '3', title: 'Writing Task 1 & 2', type: 'Writing', duration: '1h', price: '$25', status: 'active' },
  { id: '4', title: 'Listening Practice', type: 'Listening', duration: '40m', price: '$20', status: 'inactive' },
  { id: '5', title: 'Reading Comprehension', type: 'Reading', duration: '1h', price: '$20', status: 'active' },
];

const AssessmentsPage = () => {
  const [assessments, setAssessments] = useState<Assessment[]>(initialAssessments);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<Assessment | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    type: '',
    duration: '',
    price: '',
    description: '',
  });

  const filteredAssessments = assessments.filter(a => 
    a.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingAssessment) {
      setAssessments(prev => prev.map(a => 
        a.id === editingAssessment.id 
          ? { ...a, ...formData, status: a.status }
          : a
      ));
      toast.success('Assessment updated successfully');
    } else {
      const newAssessment: Assessment = {
        id: Date.now().toString(),
        ...formData,
        status: 'active',
      };
      setAssessments(prev => [...prev, newAssessment]);
      toast.success('Assessment created successfully');
    }
    
    setIsDialogOpen(false);
    setEditingAssessment(null);
    setFormData({ title: '', type: '', duration: '', price: '', description: '' });
  };

  const handleEdit = (assessment: Assessment) => {
    setEditingAssessment(assessment);
    setFormData({
      title: assessment.title,
      type: assessment.type,
      duration: assessment.duration,
      price: assessment.price,
      description: '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setAssessments(prev => prev.filter(a => a.id !== id));
    toast.success('Assessment deleted successfully');
  };

  const columns = [
    { key: 'title', header: 'Title' },
    { key: 'type', header: 'Type' },
    { key: 'duration', header: 'Duration' },
    { key: 'price', header: 'Price' },
    { 
      key: 'status', 
      header: 'Status',
      render: (item: Assessment) => <StatusBadge status={item.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (item: Assessment) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => handleEdit(item)}>
            <Pencil className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}>
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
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
            <h1 className="text-3xl font-bold text-foreground">Mock Assessments</h1>
            <p className="text-muted-foreground mt-1">Manage your IELTS mock tests</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditingAssessment(null); setFormData({ title: '', type: '', duration: '', price: '', description: '' }); }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Assessment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md glass border-border/50">
              <DialogHeader>
                <DialogTitle>{editingAssessment ? 'Edit Assessment' : 'Create New Assessment'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="bg-secondary/50"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger className="bg-secondary/50">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full Test">Full Test</SelectItem>
                      <SelectItem value="Speaking">Speaking</SelectItem>
                      <SelectItem value="Writing">Writing</SelectItem>
                      <SelectItem value="Listening">Listening</SelectItem>
                      <SelectItem value="Reading">Reading</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration</Label>
                    <Input
                      id="duration"
                      value={formData.duration}
                      onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                      placeholder="e.g., 2h 45m"
                      className="bg-secondary/50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Price</Label>
                    <Input
                      id="price"
                      value={formData.price}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      placeholder="e.g., $49"
                      className="bg-secondary/50"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="bg-secondary/50"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingAssessment ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search assessments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-secondary/50"
          />
        </div>

        {/* Table */}
        <DataTable data={filteredAssessments} columns={columns} />
      </div>
    </AdminLayout>
  );
};

export default AssessmentsPage;
