import { useState, useEffect, useRef } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus,
  Trash2,
  Save,
  Upload,
  Music,
  HelpCircle,
  GripVertical,
  CheckCircle,
  AlertCircle,
  Play,
  Pause
} from 'lucide-react';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

interface Question {
  questionNumber: number;
  type: 'mcq' | 'fill-blank' | 'matching' | 'short-answer' | 'multiple-selection' | 'instruction';
  questionText: string;
  instruction?: string;
  options?: string[];
  correctAnswer: string;
  autoMark?: boolean;
}

interface ListeningPart {
  partNumber: number;
  audioUrl: string;
  audioTitle: string;
  audioDescription?: string;
  questions: Question[];
}

interface ContentData {
  _id?: string;
  setName?: string;
  sectionType: string;
  isActive: boolean;
  useGeneralContent?: boolean;  // For academic: use general questions
  // Section-level audio (single 30-min clip)
  listeningAudioUrl?: string;
  listeningAudioTitle?: string;
  listeningAudioDescription?: string;
  // Parts with questions only
  listeningParts: ListeningPart[];
  totalQuestions: number;
}

interface AssessmentSet {
  _id: string;
  setName: string;
  isActive: boolean;
}

const questionTypes = [
  { value: 'instruction', label: '📋 Instruction Block' },
  { value: 'mcq', label: 'Multiple Choice (MCQ)' },
  { value: 'fill-blank', label: 'Fill in the Blank' },
  { value: 'short-answer', label: 'Short Answer' },
  { value: 'multiple-selection', label: 'Multiple Selection' },
  { value: 'matching', label: 'Matching' },
];

const ManageListeningPage = () => {
  // Get examType from URL params (default to "general")
  const urlParams = new URLSearchParams(window.location.search);
  const pathParts = window.location.pathname.split('/');
  const examType = pathParts[pathParts.length - 1] === 'academic' ? 'academic' : 'general';

  const [sets, setSets] = useState<AssessmentSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string | 'new'>('');
  const [newSetName, setNewSetName] = useState('');

  const [content, setContent] = useState<ContentData | null>(null);

  // Helper to get the correct audio URL for playback
  const getAudioPlaybackUrl = (audioUrl: string) => {
    if (!audioUrl) return '';

    // Cloudinary URLs are already absolute - use directly
    if (audioUrl.includes('cloudinary.com') || audioUrl.includes('res.cloudinary')) {
      return audioUrl;
    }

    // Remove trailing slash from API URL to prevent double slashes
    const baseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
    // If it's a relative path, prepend API URL
    if (audioUrl.startsWith('/')) {
      return `${baseUrl}${audioUrl}`;
    }
    // If it contains localhost, replace with production API URL
    if (audioUrl.includes('localhost')) {
      const path = audioUrl.replace(/https?:\/\/localhost:\d+/, '');
      return `${baseUrl}${path}`;
    }
    // Otherwise return as-is (external URL)
    return audioUrl;
  };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activePart, setActivePart] = useState('1');
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editingPartNumber, setEditingPartNumber] = useState<number>(1);
  const [useGeneralContent, setUseGeneralContent] = useState(false);

  // Form state for question dialog
  const [questionForm, setQuestionForm] = useState<Partial<Question>>({
    type: 'mcq',
    questionText: '',
    instruction: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    autoMark: true
  });

  useEffect(() => {
    fetchSets();
  }, [examType]);

  useEffect(() => {
    if (selectedSetId && selectedSetId !== 'new') {
      fetchContent(selectedSetId);
    } else if (selectedSetId === 'new') {
      // Initialize empty content for a new set
      setContent({
        sectionType: 'listening',
        isActive: false,
        setName: newSetName || 'New Set',
        listeningAudioUrl: '',
        listeningAudioTitle: '',
        listeningAudioDescription: '',
        listeningParts: [
          { partNumber: 1, audioUrl: '', audioTitle: '', questions: [] },
          { partNumber: 2, audioUrl: '', audioTitle: '', questions: [] },
          { partNumber: 3, audioUrl: '', audioTitle: '', questions: [] },
          { partNumber: 4, audioUrl: '', audioTitle: '', questions: [] },
        ],
        totalQuestions: 0
      });
    }
  }, [selectedSetId, examType]);

  const fetchSets = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/sets/listening?examType=${examType}`);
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
        ? `${import.meta.env.VITE_API_URL}/api/free-assessment-content/listening?examType=${examType}&setId=${setId}`
        : `${import.meta.env.VITE_API_URL}/api/free-assessment-content/listening?examType=${examType}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.success && data.data) {
        setContent(data.data);
        if (examType === 'academic') {
          setUseGeneralContent(data.data.useGeneralContent ?? false);
        }
      } else {
        // Initialize empty content for this exam type
        setContent({
          sectionType: 'listening',
          isActive: false,
          listeningAudioUrl: '',
          listeningAudioTitle: '',
          listeningAudioDescription: '',
          listeningParts: [
            { partNumber: 1, audioUrl: '', audioTitle: '', questions: [] },
            { partNumber: 2, audioUrl: '', audioTitle: '', questions: [] },
            { partNumber: 3, audioUrl: '', audioTitle: '', questions: [] },
            { partNumber: 4, audioUrl: '', audioTitle: '', questions: [] },
          ],
          totalQuestions: 0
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

    setSaving(true);
    try {
      const isNew = selectedSetId === 'new';
      const actualSetName = isNew ? (newSetName || 'New Set') : content.setName;

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/listening`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examType,
          setId: isNew ? undefined : content._id,
          setName: actualSetName,
          listeningParts: content.listeningParts,
          isActive: content.isActive,
          listeningAudioUrl: content.listeningAudioUrl,
          listeningAudioTitle: content.listeningAudioTitle,
          listeningAudioDescription: content.listeningAudioDescription
        })
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`${examType === 'academic' ? 'Academic' : 'General'} content saved successfully!`);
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/listening/toggle?examType=${examType}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setId: content._id })
      });
      const data = await response.json();
      if (data.success) {
        setContent(prev => prev ? { ...prev, isActive: data.data.isActive } : null);
        toast.success(data.message);
        await fetchSets(); // Refresh sets to update active badges
      }
    } catch (error) {
      toast.error('Failed to toggle status');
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/listening/toggle-use-general?examType=${examType}`, {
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

  const updatePartField = (partNumber: number, field: keyof ListeningPart, value: string) => {
    if (!content) return;

    setContent({
      ...content,
      listeningParts: content.listeningParts.map(part =>
        part.partNumber === partNumber ? { ...part, [field]: value } : part
      )
    });
  };

  const openAddQuestion = (partNumber: number) => {
    setEditingPartNumber(partNumber);
    setEditingQuestion(null);
    setQuestionForm({
      type: 'mcq',
      questionText: '',
      instruction: '',
      options: ['', '', '', ''],
      correctAnswer: '',
      autoMark: true
    });
    setQuestionDialogOpen(true);
  };

  const openAddInstruction = (partNumber: number) => {
    setEditingPartNumber(partNumber);
    setEditingQuestion(null);
    setQuestionForm({
      type: 'instruction',
      questionText: '',
      instruction: '',
      options: [],
      correctAnswer: 'N/A'
    });
    setQuestionDialogOpen(true);
  };

  const openEditQuestion = (partNumber: number, question: Question) => {
    setEditingPartNumber(partNumber);
    setEditingQuestion(question);
    setQuestionForm({
      ...question,
      options: question.options || ['', '', '', ''],
      autoMark: question.autoMark ?? true
    });
    setQuestionDialogOpen(true);
  };

  const saveQuestion = () => {
    if (!content || !questionForm.questionText) {
      toast.error('Please fill in the text');
      return;
    }

    // For non-instruction types with autoMark enabled, require correct answer
    if (questionForm.type !== 'instruction' && questionForm.autoMark && !questionForm.correctAnswer) {
      toast.error('Please fill in the correct answer');
      return;
    }

    const part = content.listeningParts.find(p => p.partNumber === editingPartNumber);
    if (!part) return;
    let questions: Question[];

    if (editingQuestion) {
      // Update existing question
      questions = part.questions.map(q =>
        q.questionNumber === editingQuestion.questionNumber
          ? { ...questionForm, questionNumber: q.questionNumber } as Question
          : q
      );
    } else {
      // Add new item
      // For instructions, use negative numbers to distinguish them from questions
      // For questions, count only non-instruction items to get the next question number
      if (questionForm.type === 'instruction') {
        const orderIndex = -(Date.now()); // Unique negative ID for instructions
        questions = [
          ...part.questions,
          { ...questionForm, questionNumber: orderIndex, correctAnswer: 'N/A' } as Question
        ];
      } else {
        const actualQuestionCount = part.questions.filter(q => q.type !== 'instruction').length;
        const newQuestionNumber = actualQuestionCount + 1;
        questions = [
          ...part.questions,
          { ...questionForm, questionNumber: newQuestionNumber } as Question
        ];
      }
    }

    setContent({
      ...content,
      listeningParts: content.listeningParts.map(p =>
        p.partNumber === editingPartNumber ? { ...p, questions } : p
      )
    });

    setQuestionDialogOpen(false);
    toast.success(editingQuestion ? 'Question updated!' : questionForm.type === 'instruction' ? 'Instruction added!' : 'Question added!');
  };

  const deleteQuestion = (partNumber: number, questionNumber: number) => {
    if (!content) return;

    setContent({
      ...content,
      listeningParts: content.listeningParts.map(part => {
        if (part.partNumber !== partNumber) return part;

        const filteredItems = part.questions.filter(q => q.questionNumber !== questionNumber);

        // Renumber only actual questions, keep instruction IDs as-is
        let questionCount = 0;
        const renumbered = filteredItems.map(q => {
          if (q.type === 'instruction') {
            return q; // Keep instruction's ID unchanged
          } else {
            questionCount++;
            return { ...q, questionNumber: questionCount };
          }
        });

        return { ...part, questions: renumbered };
      })
    });
    toast.success('Item deleted');
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...(questionForm.options || [])];
    newOptions[index] = value;
    setQuestionForm({ ...questionForm, options: newOptions });
  };

  const addOption = () => {
    setQuestionForm({
      ...questionForm,
      options: [...(questionForm.options || []), '']
    });
  };

  const removeOption = (index: number) => {
    const newOptions = (questionForm.options || []).filter((_, i) => i !== index);
    setQuestionForm({ ...questionForm, options: newOptions });
  };

  const getTotalQuestions = () => {
    if (!content) return 0;
    return content.listeningParts.reduce((acc, part) =>
      acc + part.questions.filter(q => q.type !== 'instruction').length, 0
    );
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-foreground">
                Manage {examType === 'academic' ? 'Academic' : 'General'} Listening
              </h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${examType === 'academic'
                ? 'bg-blue-500/10 text-blue-600 border border-blue-500/30'
                : 'bg-green-500/10 text-green-600 border border-green-500/30'
                }`}>
                {examType === 'academic' ? 'Academic' : 'General'}
              </span>
            </div>
            <p className="text-muted-foreground mt-1">
              Manage question sets for {examType === 'academic' ? 'IELTS Academic' : 'IELTS General'} listening test
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-muted-foreground">
              {getTotalQuestions()}/40 questions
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

            <Button onClick={saveContent} disabled={saving || (selectedSetId === 'new' && !newSetName.trim())} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save All'}
            </Button>
          </div>
        </div>

        {/* Use General Content Toggle - Only for Academic */}
        {examType === 'academic' && (
          <div className="glass rounded-xl p-4 border-2 border-blue-500/30 bg-blue-500/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Music className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Use General Listening Questions</h3>
                  <p className="text-sm text-muted-foreground">
                    Enable to use the same questions from General Listening section for Academic exams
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
                ✓ Academic Listening exam will display questions from the General Listening section.
                Content below is disabled while this is active.
              </div>
            )}
          </div>
        )}

        {/* Main Audio Section - Single 30-minute clip */}
        <div className={`glass rounded-xl p-6 space-y-4 border-2 border-primary/20 ${useGeneralContent ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-center gap-2 text-lg font-semibold">
            <Music className="h-5 w-5 text-primary" />
            Main Audio (30 Minutes)
          </div>
          <p className="text-sm text-muted-foreground">
            Upload a single continuous audio clip (~30 minutes). Students will answer questions while listening - audio cannot be paused or replayed.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Audio Title</Label>
              <Input
                value={content?.listeningAudioTitle || ''}
                onChange={(e) => setContent(prev => prev ? { ...prev, listeningAudioTitle: e.target.value } : null)}
                placeholder="IELTS Listening Test - Full Audio"
              />
            </div>
            <div className="space-y-2">
              <Label>Audio File</Label>
              <div className="flex gap-2">
                <Input
                  value={content?.listeningAudioUrl || ''}
                  onChange={(e) => setContent(prev => prev ? { ...prev, listeningAudioUrl: e.target.value } : null)}
                  placeholder="Enter URL or upload file"
                  className="flex-1"
                />
                <div className="relative">
                  <input
                    type="file"
                    accept="audio/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      const formData = new FormData();
                      formData.append('audio', file);

                      // Show appropriate loading message based on file size
                      const fileSizeMB = Math.round(file.size / 1024 / 1024);
                      const isLargeFile = file.size > 5 * 1024 * 1024; // >5MB

                      if (isLargeFile) {
                        toast.loading(`Compressing ${fileSizeMB}MB audio... (this may take 30-60 seconds)`, { id: 'upload-main', duration: 120000 });
                      } else {
                        toast.loading('Uploading audio...', { id: 'upload-main' });
                      }

                      try {
                        // Update toast after a delay for large files
                        let uploadNotified = false;
                        if (isLargeFile) {
                          setTimeout(() => {
                            if (!uploadNotified) {
                              toast.loading('Uploading to cloud storage...', { id: 'upload-main' });
                            }
                          }, 30000); // After 30 seconds, assume compression is done
                        }

                        const response = await fetch(
                          `${import.meta.env.VITE_API_URL}/api/free-assessment-content/upload/audio`,
                          { method: 'POST', body: formData }
                        );
                        uploadNotified = true;
                        const data = await response.json();

                        if (data.success) {
                          setContent(prev => prev ? { ...prev, listeningAudioUrl: data.data.audioUrl } : null);
                          const compressionInfo = data.data.originalSize && data.data.size
                            ? ` (${Math.round(data.data.originalSize / 1024 / 1024)}MB → ${Math.round(data.data.size / 1024 / 1024)}MB)`
                            : '';
                          toast.success(`Audio uploaded successfully!${compressionInfo}`, { id: 'upload-main' });
                        } else {
                          toast.error(data.message || 'Upload failed', { id: 'upload-main' });
                        }
                      } catch (error) {
                        console.error('Upload error:', error);
                        toast.error('Failed to upload audio', { id: 'upload-main' });
                      }
                    }}
                  />
                  <Button variant="outline" className="gap-2 pointer-events-none">
                    <Upload className="h-4 w-4" />
                    Upload
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Description (Optional)</Label>
            <Textarea
              value={content?.listeningAudioDescription || ''}
              onChange={(e) => setContent(prev => prev ? { ...prev, listeningAudioDescription: e.target.value } : null)}
              placeholder="Brief description of the listening test..."
              rows={2}
            />
          </div>

          {content?.listeningAudioUrl && (
            <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Audio uploaded</span>
              </div>
              <audio controls className="flex-1 h-10">
                <source src={getAudioPlaybackUrl(content.listeningAudioUrl)} type="audio/mpeg" />
              </audio>
            </div>
          )}
        </div>

        {/* Parts Tabs - Questions Only */}
        <div className={useGeneralContent ? 'opacity-50 pointer-events-none' : ''}>
          <Tabs value={activePart} onValueChange={setActivePart}>
            <TabsList className="grid w-full grid-cols-4">
              {[1, 2, 3, 4].map(num => {
                const part = content?.listeningParts.find(p => p.partNumber === num);
                const qCount = part?.questions.filter(q => q.type !== 'instruction').length || 0;
                return (
                  <TabsTrigger key={num} value={String(num)} className="gap-2">
                    Part {num}
                    <span className={`text-xs px-1.5 py-0.5 rounded ${qCount === 10 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {qCount}/10
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {[1, 2, 3, 4].map(num => {
              const part = content?.listeningParts.find(p => p.partNumber === num);
              if (!part) return null;

              return (
                <TabsContent key={num} value={String(num)} className="space-y-6">
                  {/* Questions Section */}
                  <div className="glass rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-lg font-semibold">
                        <HelpCircle className="h-5 w-5 text-primary" />
                        Questions ({part.questions.filter(q => q.type !== 'instruction').length}/10)
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => openAddInstruction(num)}
                          variant="outline"
                          size="sm"
                          className="gap-2"
                        >
                          <Plus className="h-4 w-4" />
                          Add Instruction
                        </Button>
                        <Button
                          onClick={() => openAddQuestion(num)}
                          disabled={part.questions.filter(q => q.type !== 'instruction').length >= 10}
                          size="sm"
                          className="gap-2"
                        >
                          <Plus className="h-4 w-4" />
                          Add Question
                        </Button>
                      </div>
                    </div>

                    {part.questions.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No questions added yet. Click "Add Question" or "Add Instruction" to get started.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {part.questions.map((question) => (
                          question.type === 'instruction' ? (
                            // Instruction Block
                            <div
                              key={question.questionNumber}
                              className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg"
                            >
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-500/20 text-amber-600 text-lg">
                                📋
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 font-medium">
                                  Instruction
                                </span>
                                <p className="text-sm font-medium text-foreground mt-2">
                                  {question.questionText}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditQuestion(num, question)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => deleteQuestion(num, question.questionNumber)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ) : (
                            // Regular Question
                            <div
                              key={question.questionNumber}
                              className="flex items-start gap-3 p-4 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors"
                            >
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                                {question.questionNumber}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs px-2 py-0.5 rounded bg-accent/10 text-accent capitalize">
                                    {question.type.replace('-', ' ')}
                                  </span>
                                </div>
                                <p className="text-sm text-foreground line-clamp-2">
                                  {question.questionText}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  Answer: {question.correctAnswer}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditQuestion(num, question)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => deleteQuestion(num, question.questionNumber)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          )
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </div>

      {/* Add/Edit Question Dialog */}
      <Dialog open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuestion ? 'Edit Question' : 'Add Question'} - Part {editingPartNumber}
            </DialogTitle>
            <DialogDescription>
              Create a question for the listening section
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Question Type */}
            <div className="space-y-2">
              <Label>Question Type</Label>
              <Select
                value={questionForm.type}
                onValueChange={(value) => setQuestionForm({ ...questionForm, type: value as Question['type'] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {questionTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Instruction field - hide for instruction type */}
            {questionForm.type !== 'instruction' && (
              <div className="space-y-2">
                <Label>Question Instruction (Optional)</Label>
                <Input
                  value={questionForm.instruction || ''}
                  onChange={(e) => setQuestionForm({ ...questionForm, instruction: e.target.value })}
                  placeholder="e.g., Choose the correct answer for question 1"
                />
              </div>
            )}

            {/* Text Field */}
            <div className="space-y-2">
              <Label>{questionForm.type === 'instruction' ? 'Instruction Text *' : 'Question Text *'}</Label>
              <Textarea
                value={questionForm.questionText || ''}
                onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                placeholder={questionForm.type === 'instruction'
                  ? 'e.g., Questions 11–14: Multiple Choice. Choose the correct letter, A, B, or C.'
                  : 'Enter the question...'
                }
                rows={questionForm.type === 'instruction' ? 2 : 3}
              />
            </div>

            {/* Options for MCQ/Multiple Selection */}
            {(questionForm.type === 'mcq' || questionForm.type === 'multiple-selection') && (
              <div className="space-y-2">
                <Label>Options {questionForm.type === 'mcq' && '(click to mark as correct answer)'}</Label>
                <div className="space-y-2">
                  {(questionForm.options || []).map((option, idx) => {
                    const optionLetter = String.fromCharCode(65 + idx);
                    const isCorrect = questionForm.type === 'mcq'
                      ? questionForm.correctAnswer?.toUpperCase() === optionLetter
                      : questionForm.correctAnswer?.toUpperCase().split(',').map(s => s.trim()).includes(optionLetter);

                    return (
                      <div key={idx} className="flex gap-2 items-center">
                        {/* Clickable correct answer indicator */}
                        <button
                          type="button"
                          onClick={() => {
                            if (questionForm.type === 'mcq') {
                              // Single selection - set this as the correct answer
                              setQuestionForm({ ...questionForm, correctAnswer: optionLetter });
                            } else {
                              // Multiple selection - toggle this option
                              const current = questionForm.correctAnswer?.toUpperCase().split(',').map(s => s.trim()).filter(Boolean) || [];
                              if (current.includes(optionLetter)) {
                                current.splice(current.indexOf(optionLetter), 1);
                              } else {
                                current.push(optionLetter);
                              }
                              setQuestionForm({ ...questionForm, correctAnswer: current.sort().join(', ') });
                            }
                          }}
                          className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all ${isCorrect
                            ? 'bg-green-500 border-green-500 text-white'
                            : 'border-gray-300 text-gray-400 hover:border-green-400 hover:text-green-500'
                            }`}
                          title={isCorrect ? 'This is the correct answer' : 'Click to mark as correct'}
                        >
                          {isCorrect ? (
                            <CheckCircle className="h-4 w-4" />
                          ) : (
                            <span className="text-sm font-medium">{optionLetter}</span>
                          )}
                        </button>
                        <Input
                          value={option}
                          onChange={(e) => updateOption(idx, e.target.value)}
                          placeholder={`Option ${optionLetter}`}
                          className={isCorrect ? 'border-green-500 bg-green-50' : ''}
                        />
                        {(questionForm.options?.length || 0) > 2 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeOption(idx)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addOption}
                    className="mt-2"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Option
                  </Button>
                </div>
                {questionForm.type === 'mcq' && !questionForm.correctAnswer && (
                  <p className="text-xs text-amber-600">Click on an option letter to mark it as the correct answer</p>
                )}
              </div>
            )}

            {/* Auto Marking Toggle - hide for instruction type */}
            {questionForm.type !== 'instruction' && (
              <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg">
                <div className="space-y-0.5">
                  <Label htmlFor="auto-mark">Auto Marking</Label>
                  <p className="text-xs text-muted-foreground">
                    Enable to add correct answer for automatic grading
                  </p>
                </div>
                <Switch
                  id="auto-mark"
                  checked={questionForm.autoMark ?? true}
                  onCheckedChange={(checked) => setQuestionForm({ ...questionForm, autoMark: checked })}
                />
              </div>
            )}

            {/* Correct Answer - show only if autoMark is enabled and not instruction type */}
            {questionForm.type !== 'instruction' && questionForm.autoMark && (
              <div className="space-y-2">
                <Label>Correct Answer *</Label>
                <Input
                  value={questionForm.correctAnswer || ''}
                  onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                  placeholder={
                    questionForm.type === 'mcq'
                      ? 'Enter option letter (e.g., A, B, C)'
                      : questionForm.type === 'multiple-selection'
                        ? 'Enter options separated by comma (e.g., A, C)'
                        : 'Enter the correct answer'
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {questionForm.type === 'mcq' && 'Enter the letter of the correct option (e.g., A)'}
                  {questionForm.type === 'multiple-selection' && 'Enter multiple letters separated by comma (e.g., A, C)'}
                  {questionForm.type === 'fill-blank' && 'Enter the word(s) that fill the blank'}
                  {questionForm.type === 'short-answer' && 'Enter the expected answer'}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setQuestionDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveQuestion}>
              {editingQuestion ? 'Update Question' : 'Add Question'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default ManageListeningPage;
