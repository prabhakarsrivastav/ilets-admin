import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Save, Calculator, Check, X, User, Headphones, BookOpen, Pen } from 'lucide-react';

interface Question {
  questionNumber: number;
  answerKey: string;
  questionText: string;
  type: string;
  options?: string[];
  correctAnswer: string;
  autoMark: boolean;
  userAnswer: string;
  passageTitle?: string;
  partNumber?: number;
  passageNumber?: number;
}

interface WritingTask {
  taskNumber: number;
  taskType: string;
  title: string;
  prompt: string;
  minWords: number;
  userAnswer: string;
}

interface AssessmentData {
  _id: string;
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
  };
  status: string;
  evaluation?: any;
  createdAt: string;
}

interface Evaluation {
  listeningScore: { auto: number; manual: number | null; totalQuestions: number; correctAnswers: number };
  readingScore: { auto: number; manual: number | null; totalQuestions: number; correctAnswers: number };
  writingScore: { task1: number | null; task2: number | null; overall: number | null };
  answerDetails: {
    listening: Record<string, { isCorrect: boolean; overridden?: boolean }>;
    reading: Record<string, { isCorrect: boolean; overridden?: boolean }>;
  };
  notes: string;
  overallBand: number | null;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const EvaluationPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assessment, setAssessment] = useState<AssessmentData | null>(null);
  const [listeningQuestions, setListeningQuestions] = useState<Question[]>([]);
  const [readingQuestions, setReadingQuestions] = useState<Question[]>([]);
  const [writingTasks, setWritingTasks] = useState<WritingTask[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation>({
    listeningScore: { auto: 0, manual: null, totalQuestions: 0, correctAnswers: 0 },
    readingScore: { auto: 0, manual: null, totalQuestions: 0, correctAnswers: 0 },
    writingScore: { task1: null, task2: null, overall: null },
    answerDetails: { listening: {}, reading: {} },
    notes: '',
    overallBand: null,
  });

  useEffect(() => {
    fetchAssessmentData();
  }, [id]);

  useEffect(() => {
    setEvaluation(prev => {
      const listening = prev.listeningScore.manual ?? prev.listeningScore.auto ?? 0;
      const reading = prev.readingScore.manual ?? prev.readingScore.auto ?? 0;
      const writing = prev.writingScore.overall ?? 0;

      let total = 0;
      let count = 0;

      if (listening > 0) { total += listening; count++; }
      if (reading > 0) { total += reading; count++; }
      if (writing > 0) { total += writing; count++; }

      const newOverallBand = count > 0 ? Math.round((total / count) * 2) / 2 : null;

      if (prev.overallBand !== newOverallBand) {
        return { ...prev, overallBand: newOverallBand };
      }
      return prev;
    });
  }, [
    evaluation.listeningScore.manual, evaluation.listeningScore.auto,
    evaluation.readingScore.manual, evaluation.readingScore.auto,
    evaluation.writingScore.overall
  ]);

  const fetchAssessmentData = async () => {
    try {
      const response = await fetch(`${API_URL}/api/evaluations/${id}`);
      const data = await response.json();

      if (data.success) {
        setAssessment(data.data.assessment);
        setListeningQuestions(data.data.listeningQuestions);
        setReadingQuestions(data.data.readingQuestions);
        setWritingTasks(data.data.writingTasks);

        if (data.data.assessment.evaluation) {
          setEvaluation(data.data.assessment.evaluation);
        }
      }
    } catch (error) {
      console.error('Error fetching assessment:', error);
      toast({
        title: 'Error',
        description: 'Failed to load assessment data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCalculateAutoGrades = async () => {
    try {
      const response = await fetch(`${API_URL}/api/evaluations/${id}/calculate`, {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        setEvaluation(data.data);
        toast({
          title: 'Success',
          description: 'Auto-grades calculated successfully',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to calculate grades',
        variant: 'destructive',
      });
    }
  };

  const handleSaveEvaluation = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/evaluations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluation }),
      });
      const data = await response.json();

      if (data.success) {
        setEvaluation(data.data);
        toast({
          title: 'Success',
          description: 'Evaluation saved successfully',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save evaluation',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleAnswerCorrectness = (section: 'listening' | 'reading', answerKey: string) => {
    setEvaluation(prev => {
      const details = { ...prev.answerDetails[section] };
      details[answerKey] = {
        ...details[answerKey],
        isCorrect: !details[answerKey]?.isCorrect,
        overridden: true,
      };

      // Recalculate correct answers
      const correctCount = Object.values(details).filter(d => d.isCorrect).length;
      const totalQuestions = section === 'listening' ? listeningQuestions.length : readingQuestions.length;
      const newBand = calculateBandScore(correctCount, totalQuestions);

      const newScores = section === 'listening'
        ? {
          listeningScore: { ...prev.listeningScore, correctAnswers: correctCount, manual: newBand },
          readingScore: prev.readingScore,
        }
        : {
          listeningScore: prev.listeningScore,
          readingScore: { ...prev.readingScore, correctAnswers: correctCount, manual: newBand },
        };

      return {
        ...prev,
        answerDetails: { ...prev.answerDetails, [section]: details },
        ...newScores,
      };
    });
  };

  const calculateBandScore = (correct: number, total: number): number => {
    if (total === 0) return 0;
    const percentage = (correct / total) * 100;
    if (percentage >= 97) return 9;
    if (percentage >= 90) return 8.5;
    if (percentage >= 82) return 8;
    if (percentage >= 75) return 7.5;
    if (percentage >= 67) return 7;
    if (percentage >= 60) return 6.5;
    if (percentage >= 52) return 6;
    if (percentage >= 45) return 5.5;
    if (percentage >= 37) return 5;
    if (percentage >= 30) return 4.5;
    if (percentage >= 22) return 4;
    if (percentage >= 15) return 3.5;
    if (percentage >= 7) return 3;
    return 2.5;
  };

  const renderQuestionCard = (q: Question, section: 'listening' | 'reading') => {
    const answerDetail = evaluation.answerDetails[section]?.[q.answerKey];
    const isCorrect = answerDetail?.isCorrect ??
      (q.userAnswer.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim());
    const isOverridden = answerDetail?.overridden;

    return (
      <div key={q.answerKey} className={`p-4 rounded-lg border ${isCorrect ? 'border-green-500/50 bg-green-500/5' : 'border-red-500/50 bg-red-500/5'}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-bold text-primary">Q{q.questionNumber}</span>
              <span className="text-xs px-2 py-0.5 rounded bg-secondary">{q.type}</span>
              {isOverridden && <span className="text-xs px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-600">Overridden</span>}
            </div>
            <p className="text-sm text-muted-foreground mb-3">{q.questionText}</p>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">User's Answer</p>
                <p className={`font-medium ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                  {q.userAnswer || '(No answer)'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Correct Answer</p>
                <p className="font-medium text-foreground">{q.correctAnswer}</p>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleAnswerCorrectness(section, q.answerKey)}
            className={isCorrect ? 'text-green-600 border-green-500' : 'text-red-600 border-red-500'}
          >
            {isCorrect ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center py-12 text-muted-foreground">Loading assessment...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Evaluate Assessment</h1>
              <p className="text-muted-foreground">{assessment?.personalInfo.fullName} - {assessment?.personalInfo.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCalculateAutoGrades}>
              <Calculator className="w-4 h-4 mr-2" />
              Calculate Auto-Grades
            </Button>
            <Button onClick={handleSaveEvaluation} disabled={saving}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : 'Save Evaluation'}
            </Button>
          </div>
        </div>

        {/* Score Summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass rounded-lg p-4 text-center">
            <Headphones className="w-5 h-5 mx-auto mb-2 text-blue-500" />
            <p className="text-2xl font-bold">{evaluation.listeningScore.manual ?? evaluation.listeningScore.auto}</p>
            <p className="text-xs text-muted-foreground">Listening ({evaluation.listeningScore.correctAnswers}/{evaluation.listeningScore.totalQuestions})</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <BookOpen className="w-5 h-5 mx-auto mb-2 text-green-500" />
            <p className="text-2xl font-bold">{evaluation.readingScore.manual ?? evaluation.readingScore.auto}</p>
            <p className="text-xs text-muted-foreground">Reading ({evaluation.readingScore.correctAnswers}/{evaluation.readingScore.totalQuestions})</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <Pen className="w-5 h-5 mx-auto mb-2 text-purple-500" />
            <p className="text-2xl font-bold">{evaluation.writingScore.overall ?? '-'}</p>
            <p className="text-xs text-muted-foreground">Writing</p>
          </div>
          <div className="glass rounded-lg p-4 text-center">
            <User className="w-5 h-5 mx-auto mb-2 text-orange-500" />
            <p className="text-2xl font-bold">-</p>
            <p className="text-xs text-muted-foreground">Speaking</p>
          </div>
          <div className="glass rounded-lg p-4 text-center bg-primary/10">
            <p className="text-3xl font-bold text-primary">{evaluation.overallBand ?? '-'}</p>
            <p className="text-xs text-muted-foreground">Overall Band</p>
          </div>
        </div>

        {/* Tabs for sections */}
        <Tabs defaultValue="listening" className="space-y-4">
          <TabsList className="glass">
            <TabsTrigger value="listening">
              <Headphones className="w-4 h-4 mr-2" />
              Listening ({listeningQuestions.length})
            </TabsTrigger>
            <TabsTrigger value="reading">
              <BookOpen className="w-4 h-4 mr-2" />
              Reading ({readingQuestions.length})
            </TabsTrigger>
            <TabsTrigger value="writing">
              <Pen className="w-4 h-4 mr-2" />
              Writing ({writingTasks.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="listening" className="space-y-4">
            <div className="grid gap-4">
              {listeningQuestions.map(q => renderQuestionCard(q, 'listening'))}
            </div>
            {listeningQuestions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No listening questions available</div>
            )}
          </TabsContent>

          <TabsContent value="reading" className="space-y-4">
            <div className="grid gap-4">
              {readingQuestions.map(q => renderQuestionCard(q, 'reading'))}
            </div>
            {readingQuestions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No reading questions available</div>
            )}
          </TabsContent>

          <TabsContent value="writing" className="space-y-6">
            {writingTasks.map(task => (
              <div key={task.taskNumber} className="glass rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">{task.title}</h3>
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-muted-foreground">Band Score:</label>
                    <Input
                      type="number"
                      min="0"
                      max="9"
                      step="0.5"
                      className="w-20"
                      value={evaluation.writingScore[`task${task.taskNumber}` as 'task1' | 'task2'] ?? ''}
                      onChange={(e) => {
                        const value = e.target.value ? parseFloat(e.target.value) : null;
                        setEvaluation(prev => ({
                          ...prev,
                          writingScore: {
                            ...prev.writingScore,
                            [`task${task.taskNumber}`]: value,
                            overall: value !== null && prev.writingScore[task.taskNumber === 1 ? 'task2' : 'task1'] !== null
                              ? Math.round(((value + (prev.writingScore[task.taskNumber === 1 ? 'task2' : 'task1'] ?? 0)) / 2) * 2) / 2
                              : value,
                          },
                        }));
                      }}
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-muted-foreground mb-2">Prompt:</p>
                  <p className="text-sm bg-secondary/50 p-3 rounded">{task.prompt}</p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-2">Student's Response ({task.userAnswer?.split(/\s+/).length || 0} words):</p>
                  <div className="bg-secondary/30 p-4 rounded max-h-64 overflow-y-auto">
                    <p className="text-sm whitespace-pre-wrap">{task.userAnswer || '(No response submitted)'}</p>
                  </div>
                </div>
              </div>
            ))}
            {writingTasks.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No writing tasks available</div>
            )}
          </TabsContent>
        </Tabs>

        {/* Notes */}
        <div className="glass rounded-lg p-6">
          <h3 className="font-semibold mb-3">Evaluator Notes</h3>
          <Textarea
            placeholder="Add notes about this evaluation..."
            value={evaluation.notes}
            onChange={(e) => setEvaluation(prev => ({ ...prev, notes: e.target.value }))}
            rows={4}
          />
        </div>
      </div>
    </AdminLayout>
  );
};

export default EvaluationPage;
