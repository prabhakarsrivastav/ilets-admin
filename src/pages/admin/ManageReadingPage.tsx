import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import {
  Plus,
  Trash2,
  Save,
  BookOpen,
  CheckCircle,
  AlertCircle,
  GripVertical,
  FileText,
  HelpCircle,
  Image,
  Upload,
  X,
  Settings
} from 'lucide-react';

// Types
interface Question {
  questionNumber: number;
  type: 'mcq' | 'fill-blank' | 'true-false-ng' | 'matching-sections' | 'summary-completion' | 'multiple-selection' | 'instruction';
  questionText: string;
  instruction?: string;
  options?: string[];
  correctAnswer: string;
  autoMark?: boolean;
  sectionOptions?: string[];
  summaryText?: string;
  selectCount?: number;
}

interface Passage {
  passageNumber: number;
  title: string;
  content: string;
  imageUrl?: string;
  isActive?: boolean;
  sectionLabels?: string[];
  questions: Question[];
}

interface ContentData {
  _id?: string;
  setName?: string;
  sectionType: string;
  isActive: boolean;
  useGeneralContent?: boolean;  // For academic: use general questions
  readingPassages: Passage[];
  totalQuestions: number;
}

interface AssessmentSet {
  _id: string;
  setName: string;
  isActive: boolean;
}

const questionTypes = [
  { value: 'instruction', label: '📋 Instruction Block' },
  { value: 'mcq', label: 'Multiple Choice (A/B/C/D)' },
  { value: 'true-false-ng', label: 'True / False / Not Given' },
  { value: 'fill-blank', label: 'Fill in the Blank' },
  { value: 'matching-sections', label: 'Match to Section (A-H)' },
  { value: 'summary-completion', label: 'Summary Completion' },
  { value: 'multiple-selection', label: 'Multiple Selection (Choose 2+)' },
];

const ManageReadingPage = () => {
  // Get examType from URL path
  const pathParts = window.location.pathname.split('/');
  const examType = pathParts[pathParts.length - 1] === 'academic' ? 'academic' : 'general';

  const [sets, setSets] = useState<AssessmentSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string | 'new'>('');
  const [newSetName, setNewSetName] = useState('');
  const [isCreateSetDialogOpen, setIsCreateSetDialogOpen] = useState(false);

  const [content, setContent] = useState<ContentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activePassage, setActivePassage] = useState('1');
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editingPassageNumber, setEditingPassageNumber] = useState<number>(1);
  const [uploadingImage, setUploadingImage] = useState<number | null>(null);
  const [useGeneralContent, setUseGeneralContent] = useState(false);

  // Form state for question dialog
  const [questionForm, setQuestionForm] = useState<Partial<Question>>({
    type: 'mcq',
    questionText: '',
    instruction: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    autoMark: true,
    sectionOptions: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    selectCount: 2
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
        sectionType: 'reading',
        isActive: false,
        setName: newSetName || 'New Set',
        readingPassages: [
          { passageNumber: 1, title: '', content: '', questions: [] },
        ],
        totalQuestions: 0
      });
    }
  }, [selectedSetId, examType]);

  const fetchSets = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/sets/reading?examType=${examType}`);
      const data = await response.json();
      if (data.success) {
        setSets(data.data);
        if (data.data.length > 0) {
          // Select the active set by default, or the first one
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
        ? `${import.meta.env.VITE_API_URL}/api/free-assessment-content/reading?examType=${examType}&setId=${setId}`
        : `${import.meta.env.VITE_API_URL}/api/free-assessment-content/reading?examType=${examType}`;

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
          sectionType: 'reading',
          isActive: false,
          readingPassages: [
            { passageNumber: 1, title: '', content: '', questions: [] },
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

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/reading`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examType,
          setId: isNew ? undefined : content._id,
          setName: actualSetName,
          readingPassages: content.readingPassages,
          isActive: content.isActive,
        })
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`${examType === 'academic' ? 'Academic' : 'General'} reading content saved successfully!`);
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/reading/toggle?examType=${examType}`, {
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/reading/toggle-use-general?examType=${examType}`, {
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

  const getTotalQuestions = () => {
    if (!content?.readingPassages) return 0;
    return content.readingPassages.reduce((total, passage) => {
      return total + (passage.questions?.filter(q => q.type !== 'instruction').length || 0);
    }, 0);
  };

  // Passage management
  const addPassage = () => {
    if (!content) return;
    const newPassageNumber = content.readingPassages.length + 1;
    setContent({
      ...content,
      readingPassages: [
        ...content.readingPassages,
        { passageNumber: newPassageNumber, title: '', content: '', imageUrl: '', isActive: true, questions: [] }
      ]
    });
    setActivePassage(String(newPassageNumber));
  };

  const removePassage = (passageNumber: number) => {
    if (!content) return;
    if (content.readingPassages.length <= 1) {
      toast.error('You must have at least one passage');
      return;
    }

    const updatedPassages = content.readingPassages
      .filter(p => p.passageNumber !== passageNumber)
      .map((p, idx) => ({ ...p, passageNumber: idx + 1 }));

    setContent({ ...content, readingPassages: updatedPassages });
    setActivePassage('1');
    toast.success('Passage removed');
  };

  const updatePassage = (passageNumber: number, field: keyof Passage, value: any) => {
    if (!content) return;
    setContent({
      ...content,
      readingPassages: content.readingPassages.map(p =>
        p.passageNumber === passageNumber ? { ...p, [field]: value } : p
      )
    });
  };

  // Image upload handler
  const handleImageUpload = async (passageNumber: number, file: File) => {
    setUploadingImage(passageNumber);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/free-assessment-content/upload/image`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();
      if (data.success && data.data?.imageUrl) {
        updatePassage(passageNumber, 'imageUrl', data.data.imageUrl);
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

  const removeImage = (passageNumber: number) => {
    updatePassage(passageNumber, 'imageUrl', '');
    toast.success('Image removed');
  };

  // Question management
  const openAddQuestionDialog = (passageNumber: number) => {
    setEditingPassageNumber(passageNumber);
    setEditingQuestion(null);

    // Calculate next question number
    const passage = content?.readingPassages.find(p => p.passageNumber === passageNumber);
    const existingQuestions = passage?.questions || [];
    const allQuestionNumbers = content?.readingPassages.flatMap(p =>
      p.questions?.map(q => q.questionNumber) || []
    ) || [];
    const nextNumber = allQuestionNumbers.length > 0
      ? Math.max(...allQuestionNumbers) + 1
      : 1;

    setQuestionForm({
      type: 'mcq',
      questionText: '',
      instruction: '',
      options: ['', '', '', ''],
      correctAnswer: '',
      autoMark: true,
      sectionOptions: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
      selectCount: 2
    });
    setQuestionDialogOpen(true);
  };

  const openEditQuestionDialog = (passageNumber: number, question: Question) => {
    setEditingPassageNumber(passageNumber);
    setEditingQuestion(question);
    setQuestionForm({
      ...question,
      options: question.options || ['', '', '', ''],
      sectionOptions: question.sectionOptions || ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
    });
    setQuestionDialogOpen(true);
  };

  const saveQuestion = () => {
    if (!content) return;

    // Validate
    if (!questionForm.questionText && questionForm.type !== 'instruction') {
      toast.error('Question text is required');
      return;
    }

    // Calculate question number
    const allQuestionNumbers = content.readingPassages.flatMap(p =>
      p.questions?.filter(q => q.type !== 'instruction').map(q => q.questionNumber) || []
    );

    const questionNumber = editingQuestion?.questionNumber
      || (allQuestionNumbers.length > 0 ? Math.max(...allQuestionNumbers) + 1 : 1);

    const newQuestion: Question = {
      questionNumber: questionForm.type === 'instruction' ? 0 : questionNumber,
      type: questionForm.type as Question['type'],
      questionText: questionForm.questionText || '',
      instruction: questionForm.instruction,
      options: questionForm.options?.filter(o => o.trim() !== ''),
      correctAnswer: questionForm.correctAnswer || '',
      autoMark: questionForm.autoMark,
      sectionOptions: questionForm.sectionOptions,
      summaryText: questionForm.summaryText,
      selectCount: questionForm.selectCount
    };

    setContent({
      ...content,
      readingPassages: content.readingPassages.map(p => {
        if (p.passageNumber !== editingPassageNumber) return p;

        if (editingQuestion) {
          // Update existing
          return {
            ...p,
            questions: p.questions.map(q =>
              q.questionNumber === editingQuestion.questionNumber ? newQuestion : q
            )
          };
        } else {
          // Add new
          return {
            ...p,
            questions: [...(p.questions || []), newQuestion]
          };
        }
      })
    });

    setQuestionDialogOpen(false);
    toast.success(editingQuestion ? 'Question updated' : 'Question added');
  };

  const removeQuestion = (passageNumber: number, questionNumber: number) => {
    if (!content) return;
    setContent({
      ...content,
      readingPassages: content.readingPassages.map(p =>
        p.passageNumber === passageNumber
          ? { ...p, questions: p.questions.filter(q => q.questionNumber !== questionNumber) }
          : p
      )
    });
    toast.success('Question removed');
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-foreground">
                Manage {examType === 'academic' ? 'Academic' : 'General'} Reading
              </h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${examType === 'academic'
                ? 'bg-blue-500/10 text-blue-600 border border-blue-500/30'
                : 'bg-green-500/10 text-green-600 border border-green-500/30'
                }`}>
                {examType === 'academic' ? 'Academic' : 'General'}
              </span>
            </div>
            <p className="text-muted-foreground mt-1">
              Manage question sets for {examType === 'academic' ? 'IELTS Academic' : 'IELTS General'} reading test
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
                  <BookOpen className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Use General Reading Questions</h3>
                  <p className="text-sm text-muted-foreground">
                    Enable to use the same passages and questions from General Reading section for Academic exams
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
                ✓ Academic Reading exam will display passages and questions from the General Reading section.
                Content below is disabled while this is active.
              </div>
            )}
          </div>
        )}

        {/* Passages Tabs */}
        <div className={useGeneralContent ? 'opacity-50 pointer-events-none' : ''}>
          <Tabs value={activePassage} onValueChange={setActivePassage}>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex-1 overflow-x-auto pb-2">
                <TabsList className="h-auto w-max justify-start">
                  {content?.readingPassages.map((passage) => (
                    <TabsTrigger key={passage.passageNumber} value={String(passage.passageNumber)}>
                      <FileText className="h-4 w-4 mr-2" />
                      Passage {passage.passageNumber}
                      <span className="ml-2 text-xs bg-muted px-1.5 py-0.5 rounded">
                        {passage.questions?.filter(q => q.type !== 'instruction').length || 0}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
              <Button onClick={addPassage} variant="outline" size="sm" className="gap-2 flex-shrink-0">
                <Plus className="h-4 w-4" />
                Add Passage
              </Button>
            </div>

            {content?.readingPassages.map((passage) => (
              <TabsContent key={passage.passageNumber} value={String(passage.passageNumber)} className="space-y-6">
                {/* Passage Content Card */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <BookOpen className="h-5 w-5" />
                          Passage {passage.passageNumber}
                        </CardTitle>
                        <CardDescription>Enter the reading passage title and content</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 bg-secondary/30 px-3 py-1.5 rounded-md border text-sm mr-2">
                          <Label htmlFor={`active-switch-${passage.passageNumber}`} className="cursor-pointer">Active</Label>
                          <Switch
                            id={`active-switch-${passage.passageNumber}`}
                            checked={passage.isActive !== false}
                            onCheckedChange={(checked) => updatePassage(passage.passageNumber, 'isActive', checked)}
                          />
                        </div>
                        {content.readingPassages.length > 1 && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removePassage(passage.passageNumber)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove Passage
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Passage Title</Label>
                      <Input
                        value={passage.title}
                        onChange={(e) => updatePassage(passage.passageNumber, 'title', e.target.value)}
                        placeholder="e.g., Why we need to protect polar bears"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Passage Content</Label>
                      <Textarea
                        value={passage.content}
                        onChange={(e) => updatePassage(passage.passageNumber, 'content', e.target.value)}
                        placeholder="Enter the full passage text here..."
                        className="min-h-[300px] font-mono text-sm"
                      />
                    </div>

                    {/* Image Upload Section */}
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Image className="h-4 w-4" />
                        Passage Image (optional)
                      </Label>
                      {passage.imageUrl ? (
                        <div className="relative inline-block">
                          <img
                            src={passage.imageUrl}
                            alt="Passage image"
                            className="max-w-md h-auto rounded-lg border"
                          />
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2 h-8 w-8"
                            onClick={() => removeImage(passage.passageNumber)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-4">
                          <label className="cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(passage.passageNumber, file);
                                }
                              }}
                            />
                            <div className={`flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-muted transition-colors ${uploadingImage === passage.passageNumber ? 'opacity-50 cursor-not-allowed' : ''
                              }`}>
                              <Upload className="h-4 w-4" />
                              {uploadingImage === passage.passageNumber ? 'Uploading...' : 'Upload Image'}
                            </div>
                          </label>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Upload an image, chart, or diagram related to the passage (e.g., for map or diagram questions)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Switch
                        checked={!!passage.sectionLabels?.length}
                        onCheckedChange={(checked) => {
                          updatePassage(
                            passage.passageNumber,
                            'sectionLabels',
                            checked ? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] : []
                          );
                        }}
                      />
                      <Label>This passage has labeled sections (A, B, C, etc.)</Label>
                    </div>
                  </CardContent>
                </Card>

                {/* Questions Card */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <HelpCircle className="h-5 w-5" />
                          Questions for Passage {passage.passageNumber}
                        </CardTitle>
                        <CardDescription>
                          {passage.questions?.filter(q => q.type !== 'instruction').length || 0} questions
                        </CardDescription>
                      </div>
                      <Button onClick={() => openAddQuestionDialog(passage.passageNumber)} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Add Question
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {!passage.questions?.length ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No questions added yet. Click "Add Question" to get started.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {passage.questions.map((question, idx) => (
                          <div
                            key={`${passage.passageNumber}-${question.questionNumber}-${idx}`}
                            className={`flex items-start gap-3 p-4 rounded-lg border ${question.type === 'instruction'
                              ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                              : 'bg-card'
                              }`}
                          >
                            <div className="flex-shrink-0 pt-1">
                              <GripVertical className="h-4 w-4 text-muted-foreground" />
                            </div>
                            {question.type !== 'instruction' && (
                              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold">
                                {question.questionNumber}
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-xs px-2 py-0.5 rounded-full ${question.type === 'instruction'
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                                  : 'bg-muted text-muted-foreground'
                                  }`}>
                                  {questionTypes.find(t => t.value === question.type)?.label || question.type}
                                </span>
                              </div>
                              <p className="text-sm text-foreground line-clamp-2">
                                {question.questionText}
                              </p>
                              {question.correctAnswer && (
                                <p className="text-xs text-green-600 mt-1">
                                  Answer: {question.correctAnswer}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditQuestionDialog(passage.passageNumber, question)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => removeQuestion(passage.passageNumber, question.questionNumber)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Question Dialog */}
        <Dialog open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingQuestion ? 'Edit Question' : 'Add Question'}
              </DialogTitle>
              <DialogDescription>
                Configure the question type and details
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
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
                    {questionTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Instruction Block */}
              {questionForm.type === 'instruction' && (
                <div className="space-y-2">
                  <Label>Instruction Text</Label>
                  <Textarea
                    value={questionForm.questionText}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                    placeholder="e.g., Questions 1-7: Do the following statements agree with the information given in the passage? Write TRUE, FALSE, or NOT GIVEN."
                    className="min-h-[100px]"
                  />
                </div>
              )}

              {/* Question Text (for non-instruction types) */}
              {questionForm.type !== 'instruction' && (
                <div className="space-y-2">
                  <Label>Question Text</Label>
                  <Textarea
                    value={questionForm.questionText}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                    placeholder="Enter the question..."
                    className="min-h-[80px]"
                  />
                </div>
              )}

              {/* MCQ Options */}
              {questionForm.type === 'mcq' && (
                <div className="space-y-2">
                  <Label>Options (click to mark as correct answer)</Label>
                  {questionForm.options?.map((option, idx) => {
                    const optionLetter = String.fromCharCode(65 + idx);
                    const isCorrect = questionForm.correctAnswer?.toUpperCase() === optionLetter;

                    return (
                      <div key={idx} className="flex items-center gap-2">
                        {/* Clickable correct answer indicator */}
                        <button
                          type="button"
                          onClick={() => setQuestionForm({ ...questionForm, correctAnswer: optionLetter })}
                          className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all flex-shrink-0 ${isCorrect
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
                          onChange={(e) => {
                            const newOptions = [...(questionForm.options || [])];
                            newOptions[idx] = e.target.value;
                            setQuestionForm({ ...questionForm, options: newOptions });
                          }}
                          placeholder={`Option ${optionLetter}`}
                          className={isCorrect ? 'border-green-500 bg-green-50' : ''}
                        />
                        {(questionForm.options?.length || 0) > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              const newOptions = questionForm.options?.filter((_, i) => i !== idx);
                              setQuestionForm({ ...questionForm, options: newOptions });
                            }}
                            className="text-destructive flex-shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setQuestionForm({
                      ...questionForm,
                      options: [...(questionForm.options || []), '']
                    })}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Option
                  </Button>
                  {!questionForm.correctAnswer && (
                    <p className="text-xs text-amber-600">Click on an option letter to mark it as the correct answer</p>
                  )}
                </div>
              )}

              {/* True/False/Not Given */}
              {questionForm.type === 'true-false-ng' && (
                <div className="space-y-2">
                  <Label>Correct Answer</Label>
                  <Select
                    value={questionForm.correctAnswer}
                    onValueChange={(value) => setQuestionForm({ ...questionForm, correctAnswer: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select correct answer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TRUE">TRUE</SelectItem>
                      <SelectItem value="FALSE">FALSE</SelectItem>
                      <SelectItem value="NOT GIVEN">NOT GIVEN</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Fill in Blank */}
              {questionForm.type === 'fill-blank' && (
                <div className="space-y-2">
                  <Label>Correct Answer (one word only)</Label>
                  <Input
                    value={questionForm.correctAnswer}
                    onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                    placeholder="e.g., violent"
                  />
                </div>
              )}

              {/* Matching Sections */}
              {questionForm.type === 'matching-sections' && (
                <div className="space-y-2">
                  <Label>Correct Section</Label>
                  <Select
                    value={questionForm.correctAnswer}
                    onValueChange={(value) => setQuestionForm({ ...questionForm, correctAnswer: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select correct section" />
                    </SelectTrigger>
                    <SelectContent>
                      {questionForm.sectionOptions?.map((section) => (
                        <SelectItem key={section} value={section}>
                          Section {section}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Multiple Selection */}
              {questionForm.type === 'multiple-selection' && (
                <>
                  <div className="space-y-2">
                    <Label>How many to select?</Label>
                    <Select
                      value={String(questionForm.selectCount || 2)}
                      onValueChange={(value) => setQuestionForm({ ...questionForm, selectCount: parseInt(value) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">Choose TWO</SelectItem>
                        <SelectItem value="3">Choose THREE</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Options (click to toggle correct answers)</Label>
                    {questionForm.options?.map((option, idx) => {
                      const optionLetter = String.fromCharCode(65 + idx);
                      const currentAnswers = questionForm.correctAnswer?.toUpperCase().split(',').map(s => s.trim()).filter(Boolean) || [];
                      const isCorrect = currentAnswers.includes(optionLetter);

                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const current = [...currentAnswers];
                              if (current.includes(optionLetter)) {
                                current.splice(current.indexOf(optionLetter), 1);
                              } else {
                                current.push(optionLetter);
                              }
                              setQuestionForm({ ...questionForm, correctAnswer: current.sort().join(', ') });
                            }}
                            className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all flex-shrink-0 ${isCorrect
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-gray-300 text-gray-400 hover:border-green-400 hover:text-green-500'
                              }`}
                            title={isCorrect ? 'This is a correct answer' : 'Click to mark as correct'}
                          >
                            {isCorrect ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <span className="text-sm font-medium">{optionLetter}</span>
                            )}
                          </button>
                          <Input
                            value={option}
                            onChange={(e) => {
                              const newOptions = [...(questionForm.options || [])];
                              newOptions[idx] = e.target.value;
                              setQuestionForm({ ...questionForm, options: newOptions });
                            }}
                            placeholder={`Option ${optionLetter}`}
                            className={isCorrect ? 'border-green-500 bg-green-50' : ''}
                          />
                        </div>
                      );
                    })}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setQuestionForm({
                        ...questionForm,
                        options: [...(questionForm.options || []), '']
                      })}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Option
                    </Button>
                  </div>
                </>
              )}

              {/* Summary Completion */}
              {questionForm.type === 'summary-completion' && (
                <>
                  <div className="space-y-2">
                    <Label>Summary Text (use ___ for blanks)</Label>
                    <Textarea
                      value={questionForm.summaryText}
                      onChange={(e) => setQuestionForm({ ...questionForm, summaryText: e.target.value })}
                      placeholder="Organic materials such as animal skins and textiles are not discovered very often at archaeological sites. They have little protection against ___, which means..."
                      className="min-h-[100px]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Correct Answer</Label>
                    <Input
                      value={questionForm.correctAnswer}
                      onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                      placeholder="e.g., microorganisms"
                    />
                  </div>
                </>
              )}

              {questionForm.type !== 'instruction' && (
                <div className="flex items-center gap-2">
                  <Switch
                    checked={questionForm.autoMark}
                    onCheckedChange={(checked) => setQuestionForm({ ...questionForm, autoMark: checked })}
                  />
                  <Label>Auto-mark this question</Label>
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
      </div>
    </AdminLayout>
  );
};

export default ManageReadingPage;
