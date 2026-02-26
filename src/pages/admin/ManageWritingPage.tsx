import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Plus,
  Trash2,
  Save,
  PenTool,
  CheckCircle,
  AlertCircle,
  Clock,
  Image,
  Upload,
  X
} from 'lucide-react';

// Types
interface WritingTask {
  taskNumber: number;
  taskType: 'task1' | 'task2';
  title: string;
  prompt: string;
  description?: string;
  imageUrl?: string;
  minWords: number;
  timeAllocation: number;
}

interface ContentData {
  _id?: string;
  setName?: string;
  sectionType: string;
  isActive: boolean;
  useGeneralContent?: boolean;  // For academic: use general questions
  writingTasks: WritingTask[];
}

interface AssessmentSet {
  _id: string;
  setName: string;
  isActive: boolean;
}

const DEFAULT_TASKS: WritingTask[] = [
  {
    taskNumber: 1,
    taskType: 'task1',
    title: 'Academic Writing Task 1',
    prompt: '',
    description: 'You should spend about 20 minutes on this task.',
    imageUrl: '',
    minWords: 150,
    timeAllocation: 20
  },
  {
    taskNumber: 2,
    taskType: 'task2',
    title: 'Academic Writing Task 2',
    prompt: '',
    description: 'You should spend about 40 minutes on this task.',
    imageUrl: '',
    minWords: 250,
    timeAllocation: 40
  }
];

const ManageWritingPage = () => {
  // Get examType from URL path
  const pathParts = window.location.pathname.split('/');
  const examType = pathParts[pathParts.length - 1] === 'academic' ? 'academic' : 'general';

  const [sets, setSets] = useState<AssessmentSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string | 'new'>('');
  const [newSetName, setNewSetName] = useState('');

  const [content, setContent] = useState<ContentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTask, setActiveTask] = useState('1');
  const [uploadingImage, setUploadingImage] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [useGeneralContent, setUseGeneralContent] = useState(false);

  useEffect(() => {
    fetchSets();
  }, [examType]);

  useEffect(() => {
    if (selectedSetId && selectedSetId !== 'new') {
      fetchContent(selectedSetId);
    } else if (selectedSetId === 'new') {
      // Initialize empty content for a new set
      const defaultTasks = DEFAULT_TASKS.map(task => ({
        ...task,
        title: examType === 'academic'
          ? `Academic Writing Task ${task.taskNumber}`
          : `General Writing Task ${task.taskNumber}`
      }));
      setContent({
        sectionType: 'writing',
        isActive: false,
        setName: newSetName || 'New Set',
        writingTasks: defaultTasks
      });
    }
  }, [selectedSetId, examType]);

  const fetchSets = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/sets/writing?examType=${examType}`);
      const data = await response.json();
      if (data.success) {
        setSets(data.data);
        if (data.data.length > 0) {
          const activeSet = data.data.find((s: AssessmentSet) => s.isActive);
          setSelectedSetId(activeSet ? activeSet._id : data.data[0]._id);
        } else {
          setSelectedSetId('new');
          setNewSetName('Default Set');
        }
      }
    } catch (error) {
      console.error("Error fetching sets:", error);
      toast.error("Failed to load sets");
    }
  };

  const fetchContent = async (setId?: string) => {
    try {
      setLoading(true);
      const url = setId
        ? `${import.meta.env.VITE_API_URL}/api/free-assessment-content/writing?examType=${examType}&setId=${setId}`
        : `${import.meta.env.VITE_API_URL}/api/free-assessment-content/writing?examType=${examType}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.success && data.data) {
        // Ensure writingTasks always has the default tasks if empty, while preserving document _id
        const hasTasks = data.data.writingTasks && data.data.writingTasks.length > 0;
        const writingTasks = hasTasks ? data.data.writingTasks : DEFAULT_TASKS.map(task => ({
          ...task,
          title: examType === 'academic'
            ? `Academic Writing Task ${task.taskNumber}`
            : `General Writing Task ${task.taskNumber}`
        }));

        setContent({
          ...data.data,
          writingTasks
        });

        if (examType === 'academic') {
          setUseGeneralContent(data.data.useGeneralContent ?? false);
        }
      } else {
        // Initialize with default tasks for this exam type
        const defaultTasks = DEFAULT_TASKS.map(task => ({
          ...task,
          title: examType === 'academic'
            ? `Academic Writing Task ${task.taskNumber}`
            : `General Writing Task ${task.taskNumber}`
        }));
        setContent({
          sectionType: 'writing',
          isActive: false,
          writingTasks: defaultTasks
        });
      }
    } catch (error) {
      console.error('Error fetching content:', error);
      toast.error('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const saveContent = async () => {
    if (!content) return;

    // Validate time allocation
    const totalTime = content.writingTasks.reduce((sum, task) => sum + task.timeAllocation, 0);
    if (totalTime > 60) {
      toast.error(`Total time allocation (${totalTime} minutes) exceeds 60 minutes limit. Please adjust task times.`);
      return;
    }

    // Validate tasks have prompts
    for (const task of content.writingTasks) {
      if (!task.prompt.trim()) {
        toast.error(`Task ${task.taskNumber} needs a prompt/question`);
        return;
      }
    }

    setSaving(true);
    try {
      const isNew = selectedSetId === 'new';
      const actualSetName = isNew ? (newSetName || 'New Set') : content.setName;

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/writing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examType,
          setId: isNew ? undefined : content._id,
          setName: actualSetName,
          writingTasks: content.writingTasks,
          isActive: content.isActive,
        })
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`${examType === 'academic' ? 'Academic' : 'General'} writing content saved successfully!`);
        setContent(data.data);
        if (isNew) {
          setSelectedSetId(data.data._id);
        }
        await fetchSets(); // Refresh the list of sets
      } else {
        toast.error(data.message || 'Failed to save');
      }
    } catch (error) {
      console.error('Error saving content:', error);
      toast.error('Failed to save content');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    if (!content?._id) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/writing/toggle?examType=${examType}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setId: content._id })
      });
      const data = await response.json();
      if (data.success) {
        setContent(prev => prev ? { ...prev, isActive: data.data.isActive } : null);
        toast.success(`Content ${data.data.isActive ? 'activated' : 'deactivated'}`);
        await fetchSets(); // Refresh sets to update active badges
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error('Failed to update status');
    }
  };

  const deleteSet = async () => {
    if (!content?._id) return;
    if (!window.confirm('Are you sure you want to delete this entire assessment set? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/set/${content._id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Assessment set deleted');
        await fetchSets(); // Refresh list, which will auto-select another set or 'new'
      } else {
        toast.error(data.message || 'Failed to delete set');
      }
    } catch (error) {
      console.error('Error deleting set:', error);
      toast.error('Failed to delete set');
    }
  };

  const toggleUseGeneralContentHandler = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/writing/toggle-use-general?examType=${examType}`, {
        method: 'PATCH'
      });
      const data = await response.json();
      if (data.success) {
        setUseGeneralContent(data.data.useGeneralContent);
        toast.success(data.message);
      }
    } catch (error) {
      toast.error('Failed to toggle use general content');
    }
  };

  const updateTask = (taskNumber: number, field: keyof WritingTask, value: any) => {
    if (!content) return;
    setContent({
      ...content,
      writingTasks: content.writingTasks.map(task =>
        task.taskNumber === taskNumber ? { ...task, [field]: value } : task
      )
    });
  };

  const getTotalTime = () => {
    if (!content?.writingTasks) return 0;
    return content.writingTasks.reduce((sum, task) => sum + task.timeAllocation, 0);
  };

  const handleImageUpload = async (taskNumber: number, file: File) => {
    setUploadingImage(taskNumber);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/upload/image`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();
      if (data.success) {
        updateTask(taskNumber, 'imageUrl', data.data.imageUrl);
        toast.success('Image uploaded successfully');
      } else {
        toast.error(data.message || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploadingImage(null);
    }
  };

  const removeImage = (taskNumber: number) => {
    updateTask(taskNumber, 'imageUrl', '');
    toast.success('Image removed');
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </AdminLayout>
    );
  }

  const totalTime = getTotalTime();
  const timeIsValid = totalTime <= 60;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-foreground">
                Manage {examType === 'academic' ? 'Academic' : 'General'} Writing
              </h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${examType === 'academic'
                ? 'bg-blue-500/10 text-blue-600 border border-blue-500/30'
                : 'bg-green-500/10 text-green-600 border border-green-500/30'
                }`}>
                {examType === 'academic' ? 'Academic' : 'General'}
              </span>
            </div>
            <p className="text-muted-foreground mt-1">
              Configure writing tasks for {examType === 'academic' ? 'IELTS Academic' : 'IELTS General'} writing test
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${timeIsValid
              ? 'bg-green-500/10 text-green-600'
              : 'bg-red-500/10 text-red-600'
              }`}>
              <Clock className="h-4 w-4" />
              <span className="text-sm font-medium">{totalTime}/60 mins</span>
            </div>

            {/* Set Management UI */}
            <div className="flex ml-4 items-center space-x-2">
              <Select value={selectedSetId} onValueChange={setSelectedSetId}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select a set" />
                </SelectTrigger>
                <SelectContent>
                  {sets.map((set) => (
                    <SelectItem key={set._id} value={set._id}>
                      {set.setName} {set.isActive && "(Active)"}
                    </SelectItem>
                  ))}
                  <SelectItem value="new">+ Create New Set</SelectItem>
                </SelectContent>
              </Select>

              {selectedSetId === 'new' && (
                <Input
                  placeholder="New set name..."
                  value={newSetName}
                  onChange={e => setNewSetName(e.target.value)}
                  className="w-[150px]"
                />
              )}
            </div>

            <Button
              variant={content?.isActive ? "default" : "outline"}
              onClick={toggleActive}
              className="gap-2"
              disabled={selectedSetId === 'new'}
            >
              {content?.isActive ? (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Active
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  Inactive
                </>
              )}
            </Button>

            {selectedSetId !== 'new' && (
              <Button variant="destructive" onClick={deleteSet} className="gap-2">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}

            <Button onClick={saveContent} disabled={saving || !timeIsValid || (selectedSetId === 'new' && !newSetName.trim())} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save All'}
            </Button>
          </div>
        </div>

        {/* Time Warning */}
        {!timeIsValid && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-600">
              <strong>Time exceeds limit:</strong> Total time allocation ({totalTime} minutes) exceeds 60 minutes.
              Please adjust Task 1 or Task 2 times.
            </p>
          </div>
        )}

        {/* Use General Content Toggle - Only for Academic */}
        {examType === 'academic' && (
          <div className="glass rounded-xl p-4 border-2 border-blue-500/30 bg-blue-500/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <PenTool className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Use General Writing Tasks</h3>
                  <p className="text-sm text-muted-foreground">
                    Enable to use the same writing tasks from General Writing section for Academic exams
                  </p>
                </div>
              </div>
              <Switch
                checked={useGeneralContent}
                onCheckedChange={toggleUseGeneralContentHandler}
                className="data-[state=checked]:bg-blue-600"
              />
            </div>
            {useGeneralContent && (
              <div className="mt-3 p-3 rounded-lg bg-blue-500/10 text-sm text-blue-700 dark:text-blue-300">
                ✓ Academic Writing exam will display tasks from the General Writing section.
                Content below is disabled while this is active.
              </div>
            )}
          </div>
        )}

        {/* Tasks Tabs */}
        <div className={useGeneralContent ? 'opacity-50 pointer-events-none' : ''}>
          <Tabs value={activeTask} onValueChange={setActiveTask}>
            <TabsList>
              {content?.writingTasks.map((task) => (
                <TabsTrigger key={task.taskNumber} value={String(task.taskNumber)}>
                  <PenTool className="h-4 w-4 mr-2" />
                  Task {task.taskNumber}
                  <span className="ml-2 text-xs bg-muted px-1.5 py-0.5 rounded">
                    {task.timeAllocation} min
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>

            {content?.writingTasks.map((task) => (
              <TabsContent key={task.taskNumber} value={String(task.taskNumber)} className="space-y-6">

                {/* Task Settings Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5" />
                      Task {task.taskNumber} Settings
                    </CardTitle>
                    <CardDescription>
                      Configure time allocation and word requirements
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Task Title</Label>
                        <Input
                          value={task.title}
                          onChange={(e) => updateTask(task.taskNumber, 'title', e.target.value)}
                          placeholder="e.g., Academic Writing Task 1"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Time Allocation (minutes)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={60}
                          value={task.timeAllocation}
                          onChange={(e) => updateTask(task.taskNumber, 'timeAllocation', parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Minimum Words</Label>
                        <Input
                          type="number"
                          min={50}
                          value={task.minWords}
                          onChange={(e) => updateTask(task.taskNumber, 'minWords', parseInt(e.target.value) || 150)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Instructions (displayed to student)</Label>
                      <Input
                        value={task.description || ''}
                        onChange={(e) => updateTask(task.taskNumber, 'description', e.target.value)}
                        placeholder="e.g., You should spend about 20 minutes on this task."
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Image Upload Card (for Task 1 charts/graphs) */}
                {task.taskType === 'task1' && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Image className="h-5 w-5" />
                        Chart/Graph Image (Optional)
                      </CardTitle>
                      <CardDescription>
                        Upload an image of a chart, graph, or diagram for Task 1
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {task.imageUrl ? (
                        <div className="space-y-4">
                          <div className="relative inline-block">
                            <img
                              src={task.imageUrl}
                              alt="Task chart"
                              className="max-w-full max-h-64 rounded-lg border"
                            />
                            <Button
                              variant="destructive"
                              size="icon"
                              className="absolute top-2 right-2"
                              onClick={() => removeImage(task.taskNumber)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Image uploaded to Cloudinary
                          </p>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(task.taskNumber, file);
                              }
                            }}
                          />
                          <Image className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                          <p className="text-muted-foreground mb-4">
                            Upload a chart, graph, or diagram image
                          </p>
                          <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingImage === task.taskNumber}
                            className="gap-2"
                          >
                            {uploadingImage === task.taskNumber ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4" />
                                Choose Image
                              </>
                            )}
                          </Button>
                          <p className="text-xs text-muted-foreground mt-2">
                            JPEG, PNG, GIF, WebP (max 10MB)
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Prompt Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PenTool className="h-5 w-5" />
                      Task Prompt / Question
                    </CardTitle>
                    <CardDescription>
                      Enter the writing task question or prompt
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Label>Prompt Text</Label>
                      <Textarea
                        value={task.prompt}
                        onChange={(e) => updateTask(task.taskNumber, 'prompt', e.target.value)}
                        placeholder={task.taskType === 'task1'
                          ? "e.g., The chart shows the percentage of car manufacturer's total sales in North America, South America, Europe and Asia. Write at least 150 words."
                          : "e.g., Some people think that planning for the future is a waste of time. They believe it is more important to focus on the present. To what extent do you agree or disagree? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words."
                        }
                        className="min-h-[200px]"
                      />
                      <p className="text-sm text-muted-foreground">
                        This is the main question that students will respond to
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Preview Card */}
                <Card>
                  <CardHeader>
                    <CardTitle>Preview</CardTitle>
                    <CardDescription>
                      How this task will appear to students
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-muted/50 rounded-lg p-6 space-y-4">
                      <h3 className="text-xl font-bold">{task.title}</h3>
                      {task.description && (
                        <p className="text-sm text-muted-foreground italic">{task.description}</p>
                      )}
                      {task.imageUrl && (
                        <img
                          src={task.imageUrl}
                          alt="Task visual"
                          className="max-w-md rounded-lg border"
                        />
                      )}
                      <p className="whitespace-pre-wrap">{task.prompt || '(No prompt entered)'}</p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground pt-4 border-t">
                        <span>⏱️ {task.timeAllocation} minutes</span>
                        <span>📝 Minimum {task.minWords} words</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </AdminLayout>
  );
};

export default ManageWritingPage;
