'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { 
  Loader2, ChevronLeft, ChevronRight, Save, Clock, 
  AlertCircle, CheckCircle2, Trophy, RotateCcw,
  Sparkles, Target, Lock, XCircle, ArrowRight, Eye, HelpCircle,
  Zap, Bookmark, Award, ShieldCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Question {
  id: number;
  type: 'mcq' | 'fill' | 'short' | 'code';
  question_text: string;
  options?: string; // JSON string
  marks: number;
  explanation?: string;
  correct_answer?: string;
}

export default function ModuleQuizPage({ params }: { params: Promise<{ id: string, moduleId: string }> }) {
  const { id: courseId, moduleId } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [quizState, setQuizState] = useState<'idle' | 'active' | 'result'>('idle');
  
  const [quiz, setQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(1200); // 20 minutes default
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  const fetchStatus = useCallback(async () => {
    try {
      setLoading(true);
      const [moduleData, progress] = await Promise.all([
        api.common.getModule(Number(moduleId)),
        api.employee.getModuleProgressDetail(Number(courseId), Number(moduleId))
      ]);
      
      if (!progress.quiz_unlocked) {
        setIsLocked(true);
        setLoading(false);
        return;
      }

      const quizzes = await api.common.getModuleQuizzes(Number(moduleId));
      if (quizzes.length === 0) {
        toast.error("No quiz found");
        setLoading(false);
        return;
      }

      const fullQuiz = await api.common.getQuiz(quizzes[0].id);
      setQuiz(fullQuiz);
      setQuestions(fullQuiz.questions);
      
      const saved = localStorage.getItem(`quiz_session_${moduleId}`);
      if (saved) {
        const data = JSON.parse(saved);
        setAnswers(data.answers);
        setTimeLeft(data.timeLeft);
        setQuizState('active');
      }

      setLoading(false);
    } catch (e: any) {
      toast.error("Failed to sync assessment data");
      setLoading(false);
    }
  }, [moduleId, courseId]);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  useEffect(() => {
    if (quizState !== 'active' || isSubmitting) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(true);
          return 0;
        }
        if (prev % 5 === 0) localStorage.setItem(`quiz_session_${moduleId}`, JSON.stringify({ answers, timeLeft: prev }));
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [quizState, isSubmitting, answers, moduleId]);

  const handleStartQuiz = () => {
    setQuizState('active');
    const duration = questions.length * 60;
    setTimeLeft(duration);
    setAnswers({});
    setCurrentQuestionIndex(0);
  };

  const handleAnswerChange = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async (isAuto = false) => {
    if (isSubmitting) return;
    if (!isAuto && !window.confirm("Submit your assessment?")) return;
    try {
      setIsSubmitting(true);
      const payload = {
        answers: Object.entries(answers).map(([qid, val]) => ({ question_id: Number(qid), answer: val })),
        time_taken: (questions.length * 60) - timeLeft
      };
      const res = await api.employee.attemptQuiz(quiz.id, payload);
      setResult(res);
      setQuizState('result');
      localStorage.removeItem(`quiz_session_${moduleId}`);
    } catch (e: any) { toast.error("Submission failed"); }
    finally { setIsSubmitting(false); }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#F9FAFB] space-y-6">
      <div className="w-16 h-16 border-4 border-t-[#F26522] border-[#EAEAEA] rounded-full animate-spin" />
      <p className="text-[#6A6F73] font-bold uppercase tracking-[0.2em] text-xs">Syncing Engine</p>
    </div>
  );

  if (isLocked) return (
    <div className="max-w-xl mx-auto py-16 px-6">
      <Card className="bg-white border-gray-200 rounded-xl shadow-sm text-center">
        <CardContent className="p-10 space-y-6">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto border border-gray-100">
            <Lock className="w-6 h-6 text-gray-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-gray-900">Assessment Locked</h2>
            <p className="text-sm text-gray-500">
              You must complete all unit lectures to unlock this validation phase.
            </p>
          </div>
          <Button onClick={() => router.push(`/courses/${courseId}/modules/${moduleId}/video`)} className="w-full bg-gray-900 text-white hover:bg-gray-800 h-11 rounded-md">
            Complete Curriculum
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  if (quizState === 'idle') return (
    <div className="w-full max-w-3xl">
      <Card className="bg-white border-gray-200 rounded-lg shadow-sm">
        <CardContent className="p-8 md:p-12">
          <div className="space-y-8 text-center md:text-left">
             <div className="space-y-4">
                <Badge variant="secondary" className="bg-orange-50 text-[#F26522] hover:bg-orange-50">Validation Phase</Badge>
                <h1 className="text-3xl font-bold text-gray-900">
                   Verify Expertise
                </h1>
                <p className="text-gray-600 text-sm max-w-lg">
                   Industry-standard proficiency benchmark. Minimum 60% required for credentialing.
                </p>
             </div>
             <div className="flex flex-col md:flex-row items-center gap-6 justify-center md:justify-start pt-2">
                <div className="flex items-center gap-2 text-gray-700 text-sm font-medium">
                   <Clock className="w-4 h-4 text-[#F26522]" /> {questions.length} Minutes
                </div>
                <div className="flex items-center gap-2 text-gray-700 text-sm font-medium">
                   <Target className="w-4 h-4 text-[#F26522]" /> 60% Pass Mark
                </div>
             </div>
             <div className="pt-4">
               <Button onClick={handleStartQuiz} className="bg-[#F26522] hover:bg-[#D54D10] text-white rounded-md px-8 h-11 w-full md:w-auto text-sm font-medium">
                  Begin Exam
               </Button>
             </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  if (quizState === 'active') {
    const currentQuestion = questions[currentQuestionIndex];
    return (
      <div className="w-full max-w-4xl space-y-6">
        {/* Modern Nav Header */}
        <header className="bg-white border border-gray-200 rounded-lg px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
           <div>
              <h1 className="text-gray-900 font-semibold text-lg">{quiz?.title}</h1>
              <p className="text-xs text-gray-500 mt-0.5">Live Assessment Session</p>
           </div>
           
           <div className="flex items-center gap-4 w-full md:w-auto">
              <div className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md border font-medium text-sm transition-colors",
                timeLeft < 300 ? 'bg-red-50 border-red-200 text-red-600' : 'bg-gray-50 border-gray-200 text-gray-700'
              )}>
                 <Clock className="w-4 h-4" />
                 <span className="font-mono">{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>
              </div>
              <Button onClick={() => handleSubmit()} disabled={isSubmitting} className="bg-gray-900 hover:bg-gray-800 text-white rounded-md h-9 px-6 text-sm font-medium ml-auto md:ml-0">
                 {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit"}
              </Button>
           </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
           {/* Question Content */}
           <main className="lg:col-span-8">
              <Card className="bg-white border-gray-200 rounded-lg shadow-sm">
                 <div className="p-6 md:p-8 space-y-6">
                    <div className="flex items-center justify-between">
                       <Badge variant="outline" className="text-xs font-medium text-gray-500">Question {currentQuestionIndex + 1} of {questions.length}</Badge>
                       <span className="text-xs font-medium text-gray-500">{currentQuestion?.marks} Marks</span>
                    </div>

                    <h2 className="text-lg font-semibold text-gray-900">
                       {currentQuestion?.question_text}
                    </h2>

                    <div className="space-y-4 pt-2">
                       {currentQuestion?.type === 'mcq' && currentQuestion.options && (
                          <div className="grid grid-cols-1 gap-3">
                             {JSON.parse(currentQuestion.options).map((opt: string, idx: number) => (
                                <button
                                  key={idx}
                                  onClick={() => handleAnswerChange(currentQuestion.id, String(idx + 1))}
                                  className={cn(
                                    "w-full p-4 rounded-md border text-left transition-colors flex items-center gap-4",
                                    answers[currentQuestion.id] === String(idx + 1)
                                      ? 'bg-orange-50 border-[#F26522] text-[#F26522]'
                                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                  )}
                                >
                                   <div className={cn(
                                     "w-6 h-6 rounded flex items-center justify-center text-xs font-medium shrink-0",
                                     answers[currentQuestion.id] === String(idx + 1) ? 'bg-[#F26522] text-white' : 'bg-gray-100 text-gray-500'
                                   )}>
                                      {String.fromCharCode(65 + idx)}
                                   </div>
                                   <span className="font-medium text-sm">{opt}</span>
                                </button>
                             ))}
                          </div>
                       )}

                       {(currentQuestion?.type === 'fill' || currentQuestion?.type === 'short') && (
                          <textarea
                             value={answers[currentQuestion.id] || ''}
                             onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                             placeholder="Provide your answer here..."
                             className="w-full bg-white border border-gray-200 rounded-md p-4 h-32 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-transparent resize-y"
                          />
                       )}
                    </div>
                 </div>

                 {/* Progressive Footer */}
                 <div className="p-4 md:p-6 border-t border-gray-100 flex items-center justify-between bg-gray-50 rounded-b-lg">
                    <Button 
                       variant="outline" 
                       disabled={currentQuestionIndex === 0}
                       onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                       className="text-gray-600 h-9 px-4 text-sm gap-2"
                    >
                       <ChevronLeft className="w-4 h-4" /> Previous
                    </Button>

                    <Button 
                       onClick={() => {
                          if (currentQuestionIndex < questions.length - 1) setCurrentQuestionIndex(prev => prev + 1);
                          else handleSubmit();
                       }}
                       className="bg-[#F26522] hover:bg-[#D54D10] text-white rounded-md px-6 h-9 text-sm gap-2"
                    >
                       {currentQuestionIndex === questions.length - 1 ? "Complete" : "Next"} <ChevronRight className="w-4 h-4" />
                    </Button>
                 </div>
              </Card>
           </main>

           {/* Navigation Sidebar */}
           <aside className="lg:col-span-4 space-y-6">
              <Card className="bg-white border-gray-200 rounded-lg p-6 shadow-sm">
                 <h4 className="text-xs font-semibold text-gray-900 mb-4">Questions</h4>
                 <div className="grid grid-cols-5 gap-2">
                    {questions.map((q, idx) => (
                       <button
                         key={q.id}
                         onClick={() => setCurrentQuestionIndex(idx)}
                         className={cn(
                           "w-10 h-10 rounded text-xs font-medium transition-colors border",
                           currentQuestionIndex === idx 
                             ? 'bg-[#F26522] border-[#F26522] text-white' 
                             : answers[q.id] 
                               ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                               : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                         )}
                       >
                          {idx + 1}
                       </button>
                    ))}
                 </div>
              </Card>
           </aside>
        </div>
      </div>
    );
  }

  if (quizState === 'result') {
     const isPassed = result.status === 'PASSED';
     return (
        <div className="w-full max-w-3xl space-y-8 py-8">
           <Card className="bg-white border-gray-200 rounded-lg shadow-sm">
              <CardContent className="p-8 md:p-12 text-center space-y-8">
                 <div className={cn(
                   "w-16 h-16 rounded-full mx-auto flex items-center justify-center",
                   isPassed ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
                 )}>
                    {isPassed ? <Award className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
                 </div>
                 
                 <div className="space-y-3">
                    <h1 className="text-3xl font-bold text-gray-900">
                       {isPassed ? "Assessment Passed" : "Assessment Failed"}
                    </h1>
                    <p className="text-gray-600 text-sm max-w-sm mx-auto">
                       {isPassed 
                         ? "Congratulations! You've successfully completed this module." 
                         : "You did not meet the required 60% score. Please review the material and try again."}
                    </p>
                 </div>

                 <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                    <div className="bg-gray-50 rounded-md p-4 border border-gray-100">
                       <p className="text-xs text-gray-500 uppercase font-medium mb-1">Your Score</p>
                       <p className={cn("text-2xl font-bold", isPassed ? 'text-emerald-600' : 'text-red-600')}>{result.percentage}%</p>
                    </div>
                    <div className="bg-white rounded-md p-4 border border-gray-100">
                       <p className="text-xs text-gray-500 uppercase font-medium mb-1">Required</p>
                       <p className="text-2xl font-bold text-gray-900">60%</p>
                    </div>
                 </div>

                 <div className="flex justify-center pt-4">
                    {isPassed ? (
                       <Button onClick={() => router.push(`/courses/${courseId}`)} className="bg-gray-900 hover:bg-gray-800 text-white px-8 h-10 rounded-md font-medium text-sm gap-2">
                          Back to Course <ArrowRight className="w-4 h-4" />
                       </Button>
                    ) : (
                        <Button onClick={handleStartQuiz} className="bg-[#F26522] hover:bg-[#D54D10] text-white px-8 h-10 rounded-md font-medium text-sm gap-2">
                           <RotateCcw className="w-4 h-4" /> Retry Assessment
                        </Button>
                     )}
                  </div>
              </CardContent>
           </Card>

           {/* Review System */}
           <div className="space-y-6 pt-4">
              <div className="flex items-center gap-3 px-2">
                 <Eye className="w-5 h-5 text-gray-400" />
                 <h3 className="text-lg font-semibold text-gray-900">Performance Review</h3>
              </div>
              
              <div className="space-y-4">
                 {questions.map((q, idx) => {
                    const userAns = result.results?.[q.id];
                    const isCorrect = userAns?.is_correct;
                    
                    return (
                       <Card key={q.id} className="bg-white border-gray-200 rounded-lg shadow-sm">
                          <CardContent className="p-6 space-y-4">
                             <div className="flex items-start justify-between gap-4">
                                <h4 className="text-gray-900 font-medium text-sm leading-relaxed">
                                   <span className="text-gray-400 mr-2">{idx + 1}.</span> {q.question_text}
                                </h4>
                                <Badge variant="outline" className={cn(
                                  "shrink-0",
                                  isCorrect ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
                                )}>
                                   {isCorrect ? 'Correct' : 'Incorrect'}
                                </Badge>
                             </div>

                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                <div className={cn("p-4 rounded-md border text-sm", isCorrect ? 'bg-emerald-50/50 border-emerald-100' : 'bg-red-50/50 border-red-100')}>
                                   <p className="text-xs text-gray-500 font-medium mb-1">Your Answer</p>
                                   <p className={cn("font-medium", isCorrect ? 'text-emerald-700' : 'text-red-700')}>
                                      {q.type === 'mcq' && q.options 
                                         ? (JSON.parse(q.options)[Number(userAns?.answer) - 1] || userAns?.answer || 'No submission')
                                         : (userAns?.answer || 'No submission')}
                                   </p>
                                </div>
                                <div className="bg-gray-50 p-4 rounded-md border border-gray-100 text-sm">
                                   <p className="text-xs text-gray-500 font-medium mb-1">Correct Answer</p>
                                   <p className="font-medium text-gray-900">
                                      {q.type === 'mcq' && q.options 
                                         ? (JSON.parse(q.options)[Number(userAns?.correct_answer || q.correct_answer) - 1] || userAns?.correct_answer || q.correct_answer)
                                         : (userAns?.correct_answer || q.correct_answer)}
                                   </p>
                                </div>
                             </div>

                             {(userAns?.explanation || q.explanation) && (
                                <div className="bg-orange-50/50 p-4 rounded-md border border-orange-100 flex gap-3 mt-4">
                                   <HelpCircle className="w-5 h-5 text-[#F26522] shrink-0" />
                                   <div className="space-y-1">
                                      <p className="text-xs font-semibold text-[#F26522]">Explanation</p>
                                      <p className="text-gray-700 text-sm">{userAns?.explanation || q.explanation}</p>
                                   </div>
                                </div>
                             )}
                          </CardContent>
                       </Card>
                    );
                 })}
              </div>
           </div>
        </div>
     );
  }

  return null;
}
