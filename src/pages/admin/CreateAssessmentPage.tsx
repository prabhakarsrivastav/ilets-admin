import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const CreateAssessmentPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    testTitle: '',
    testType: '',
    difficultyLevel: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Assessment data:', formData);
    toast.success('Assessment created successfully');
    navigate('/admin/assessments');
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/assessments')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Create New Assessment</h1>
            <p className="text-muted-foreground mt-1">Add a new IELTS mock test</p>
          </div>
        </div>

        <div className="glass rounded-2xl p-8 max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="testTitle">Test Title/ID</Label>
              <Input
                id="testTitle"
                placeholder="e.g., IELTS Mock Test 14 - October 2025"
                value={formData.testTitle}
                onChange={(e) => setFormData(prev => ({ ...prev, testTitle: e.target.value }))}
                className="bg-secondary/50"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="testType">Test Type</Label>
              <Select value={formData.testType} onValueChange={(value) => setFormData(prev => ({ ...prev, testType: value }))}>
                <SelectTrigger className="bg-secondary/50">
                  <SelectValue placeholder="Select test type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="academic">Academic</SelectItem>
                  <SelectItem value="general">General Training</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="difficultyLevel">Difficulty Level</Label>
              <Select value={formData.difficultyLevel} onValueChange={(value) => setFormData(prev => ({ ...prev, difficultyLevel: value }))}>
                <SelectTrigger className="bg-secondary/50">
                  <SelectValue placeholder="Select difficulty level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Higher education abroad">Higher education abroad</SelectItem>
                  <SelectItem value="Work/immigration">Work/immigration</SelectItem>
                  <SelectItem value="Professional registration">Professional registration</SelectItem>
                  <SelectItem value="Personal">Personal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => navigate('/admin/assessments')}>
                Cancel
              </Button>
              <Button type="submit">
                Create Assessment
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CreateAssessmentPage;
