import { useState, useEffect, useRef } from 'react';
import { Clock, RotateCcw, Save, Download, Sparkles, Shuffle, BookOpen, X, AlertCircle, Loader2 } from 'lucide-react';
import { task1Prompts, task2Prompts } from '../data/writingPrompts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useDarkMode } from '../contexts/DarkModeContext';
import ChartRenderer from '../components/ChartRenderer';
import BespokeIELTSFeedback from '../components/BespokeIELTSFeedback';
import jsPDF from 'jspdf';

type Tab = 'task1' | 'task2';

const FEEDBACK_COOLDOWN_SECONDS = 30;

interface WritingTask1Feedback {
  strengths: string[];
  areas_to_improve?: string[];
  weaknesses?: string[];
  bespoke_tip?: string;
  overall_tip?: string;
}

interface WritingTask2Feedback {
  strengths: string[];
  areas_to_improve?: string[];
  weaknesses?: string[];
  bespoke_tip?: string;
  overall_tip?: string;
}

export default function Writing() {
  const { user } = useAuth();
  const { darkMode } = useDarkMode();
  const [activeTab, setActiveTab] = useState<Tab>('task1');
  const [selectedTask1, setSelectedTask1] = useState(0);
  const [selectedTask2, setSelectedTask2] = useState(0);
  const [task1Text, setTask1Text] = useState('');
  const [task2Text, setTask2Text] = useState('');
  const [task1Timer, setTask1Timer] = useState(1200);
  const [task2Timer, setTask2Timer] = useState(2400);
  const [isTask1Running, setIsTask1Running] = useState(false);
  const [isTask2Running, setIsTask2Running] = useState(false);
  const [showTask1Sample, setShowTask1Sample] = useState(false);
  const [showTask2Sample, setShowTask2Sample] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showAIFeedback, setShowAIFeedback] = useState(false);
  const [task1Feedback, setTask1Feedback] = useState<WritingTask1Feedback | null>(null);
  const [task2Feedback, setTask2Feedback] = useState<WritingTask2Feedback | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [showLoadingToast, setShowLoadingToast] = useState(false);
  const task1IntervalRef = useRef<NodeJS.Timeout | null>(null);
  const task2IntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cooldownRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (task1IntervalRef.current) clearInterval(task1IntervalRef.current);
      if (task2IntervalRef.current) clearInterval(task2IntervalRef.current);
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = () => {
    setCooldownRemaining(FEEDBACK_COOLDOWN_SECONDS);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldownRemaining((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const startTask1Timer = () => {
    if (isTask1Running) {
      if (task1IntervalRef.current) clearInterval(task1IntervalRef.current);
      setIsTask1Running(false);
    } else {
      setIsTask1Running(true);
      task1IntervalRef.current = setInterval(() => {
        setTask1Timer(prev => {
          if (prev <= 1) {
            if (task1IntervalRef.current) clearInterval(task1IntervalRef.current);
            setIsTask1Running(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const startTask2Timer = () => {
    if (isTask2Running) {
      if (task2IntervalRef.current) clearInterval(task2IntervalRef.current);
      setIsTask2Running(false);
    } else {
      setIsTask2Running(true);
      task2IntervalRef.current = setInterval(() => {
        setTask2Timer(prev => {
          if (prev <= 1) {
            if (task2IntervalRef.current) clearInterval(task2IntervalRef.current);
            setIsTask2Running(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const resetTask1Timer = () => {
    if (task1IntervalRef.current) clearInterval(task1IntervalRef.current);
    setTask1Timer(1200);
    setIsTask1Running(false);
  };

  const resetTask2Timer = () => {
    if (task2IntervalRef.current) clearInterval(task2IntervalRef.current);
    setTask2Timer(2400);
    setIsTask2Running(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const countWords = (text: string) => {
    return text.trim().split(/\s+/).filter(w => w.length > 0).length;
  };

  const getWordCountColor = (count: number, min: number, max: number) => {
    if (count < min || count > max) return 'text-red-600';
    if (count >= min && count <= max) return 'text-teal-600';
    return 'text-gray-600';
  };

  const randomTask1 = () => {
    const random = Math.floor(Math.random() * task1Prompts.length);
    setSelectedTask1(random);
    setTask1Text('');
    setShowTask1Sample(false);
    setTask1Feedback(null);
    setFeedbackError(null);
    setCooldownRemaining(0);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    resetTask1Timer();
  };

  const randomTask2 = () => {
    const random = Math.floor(Math.random() * task2Prompts.length);
    setSelectedTask2(random);
    setTask2Text('');
    setShowTask2Sample(false);
    setTask2Feedback(null);
    setShowAIFeedback(false);
    setFeedbackError(null);
    setCooldownRemaining(0);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    resetTask2Timer();
  };

  const callAIFeedback = async (skill: 'writing_task1' | 'writing_task2', payload: Record<string, string>) => {
    const { data, error } = await supabase.functions.invoke('get-ai-feedback', {
      body: { skill, ...payload },
    });

    if (error) {
      throw new Error(error.message || 'Request failed');
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    return data.feedback;
  };

  const getTask1AIFeedback = async () => {
    if (!user) {
      alert('Please sign in to get AI feedback');
      return;
    }

    if (!task1Text.trim() || countWords(task1Text) < 100) {
      alert('Please write at least 100 words before requesting feedback');
      return;
    }

    if (cooldownRemaining > 0) {
      return;
    }

    setIsLoadingAI(true);
    setFeedbackError(null);
    setShowAIFeedback(true);
    setShowLoadingToast(true);

    try {
      const fb: WritingTask1Feedback = await callAIFeedback('writing_task1', {
        taskDescription: task1Prompts[selectedTask1].prompt,
        userResponse: task1Text,
      });

      setTask1Feedback(fb);
      startCooldown();

      if (user) {
        await supabase.from('writing_task1').insert({
          user_id: user.id,
          prompt: task1Prompts[selectedTask1].prompt,
          response: task1Text,
          word_count: countWords(task1Text),
          ai_feedback: fb,
        });
      }
    } catch (err) {
      console.error('Task 1 AI feedback error:', err);
      const wordCount = countWords(task1Text);
      const hasIntro = task1Text.toLowerCase().includes('the') && task1Text.length > 50;
      setFeedbackError(
        `Feedback temporarily unavailable. Word count: ${wordCount}. ` +
        `Structure: ${hasIntro ? 'Introduction detected' : 'Check structure'}. ` +
        `Aim for 150-200 words with clear overview and key features.`
      );
    } finally {
      setIsLoadingAI(false);
      setShowLoadingToast(false);
    }
  };

  const getTask2AIFeedback = async () => {
    if (!user) {
      alert('Please sign in to get AI feedback');
      return;
    }

    if (!task2Text.trim() || countWords(task2Text) < 200) {
      alert('Please write at least 200 words before requesting feedback');
      return;
    }

    if (cooldownRemaining > 0) {
      return;
    }

    setIsLoadingAI(true);
    setFeedbackError(null);
    setShowAIFeedback(true);
    setShowLoadingToast(true);

    try {
      const fb: WritingTask2Feedback = await callAIFeedback('writing_task2', {
        question: task2Prompts[selectedTask2].prompt,
        userEssay: task2Text,
      });

      setTask2Feedback(fb);
      startCooldown();

      if (user) {
        await supabase.from('writing_task2').insert({
          user_id: user.id,
          prompt: task2Prompts[selectedTask2].prompt,
          response: task2Text,
          word_count: countWords(task2Text),
          ai_feedback: fb,
          band: { overall_band: fb.overall_band },
        });
      }
    } catch (err) {
      console.error('Task 2 AI feedback error:', err);
      const wordCount = countWords(task2Text);
      const paragraphs = task2Text.split(/\n\n+/).filter((p) => p.trim().length > 0).length;
      setFeedbackError(
        `Feedback temporarily unavailable. Word count: ${wordCount}. ` +
        `Paragraphs: ${paragraphs}. ` +
        `Aim for 250-300 words with 4-5 paragraphs (intro, 2-3 body, conclusion).`
      );
    } finally {
      setIsLoadingAI(false);
      setShowLoadingToast(false);
    }
  };

  const saveTask1 = async () => {
    if (!user || !task1Text.trim()) return;
    setIsSaving(true);

    try {
      const { error } = await supabase.from('writing_original').insert({
        user_id: user.id,
        task_type: 1,
        prompt: task1Prompts[selectedTask1].prompt,
        response: task1Text,
        word_count: countWords(task1Text),
      });

      if (error) throw error;
      alert('Task 1 response saved successfully!');
    } catch (error) {
      console.error('Error saving:', error);
      alert('Failed to save response');
    } finally {
      setIsSaving(false);
    }
  };

  const saveTask2 = async () => {
    if (!user || !task2Text.trim()) return;
    setIsSaving(true);

    try {
      const { error } = await supabase.from('writing_original').insert({
        user_id: user.id,
        task_type: 2,
        prompt: task2Prompts[selectedTask2].prompt,
        response: task2Text,
        word_count: countWords(task2Text),
        ai_feedback: task2Feedback,
      });

      if (error) throw error;
      alert('Task 2 essay saved successfully!');
    } catch (error) {
      console.error('Error saving:', error);
      alert('Failed to save essay');
    } finally {
      setIsSaving(false);
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const text = activeTab === 'task1' ? task1Text : task2Text;
    const prompt = activeTab === 'task1'
      ? task1Prompts[selectedTask1].prompt
      : task2Prompts[selectedTask2].prompt;

    doc.setFontSize(16);
    doc.text('Bespoke IELTS - Writing Practice', 20, 20);

    doc.setFontSize(12);
    doc.text(`Task: ${activeTab === 'task1' ? 'Task 1' : 'Task 2'}`, 20, 30);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 40);
    doc.text(`Word Count: ${countWords(text)}`, 20, 50);

    doc.setFontSize(10);
    const promptLines = doc.splitTextToSize(`Prompt: ${prompt}`, 170);
    doc.text(promptLines, 20, 65);

    const responseLines = doc.splitTextToSize(`Response: ${text}`, 170);
    doc.text(responseLines, 20, 85 + promptLines.length * 5);

    doc.save(`IELTS-Writing-${activeTab}-${Date.now()}.pdf`);
  };

  const task1WordCount = countWords(task1Text);
  const task2WordCount = countWords(task2Text);


  return (
    <div className="min-h-screen pt-16 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Master IELTS Writing
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-2">
            Achieve Band 7+ with structured practice and AI-powered feedback
          </p>
          <p className="text-sm text-teal-600 dark:text-teal-400 font-semibold mb-6">
            ✓ 100% Original Practice  ✓ Exam-Style Content  ✓ Zero Plagiarism
          </p>
          <div className="flex justify-center space-x-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-600 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <BookOpen className="w-10 h-10 text-white" />
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">30+ Task 1 Prompts</p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-600 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <Sparkles className="w-10 h-10 text-white" />
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">AI Feedback</p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-600 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <Clock className="w-10 h-10 text-white" />
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Timed Practice</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-8 gap-2">
          <button
            onClick={() => setActiveTab('task1')}
            className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
              activeTab === 'task1'
                ? 'bg-[#0D9488] text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Task 1 (Academic)
          </button>
          <button
            onClick={() => setActiveTab('task2')}
            className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
              activeTab === 'task2'
                ? 'bg-[#0D9488] text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Task 2 (Essay)
          </button>
        </div>

        {/* Task 1 Content */}
        {activeTab === 'task1' && (
          <div className="space-y-6">
            <div className="bg-[#1E3A8A] rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-white">Task 1: Chart Description</h2>
                <button
                  onClick={randomTask1}
                  className="flex items-center space-x-2 px-4 py-2 bg-[#0D9488] hover:bg-[#0f766e] text-white rounded-lg transition-colors"
                >
                  <Shuffle className="w-5 h-5" />
                  <span>Random Prompt</span>
                </button>
              </div>

              <div className="bg-white/10 rounded-lg p-4 mb-4">
                <p className="text-white text-sm mb-2">
                  <span className="font-semibold">Type:</span> {task1Prompts[selectedTask1].type.toUpperCase()}
                </p>
                <p className="text-white leading-relaxed">{task1Prompts[selectedTask1].prompt}</p>
              </div>

              {task1Prompts[selectedTask1].chartData && (
                <div className="mb-6">
                  <ChartRenderer
                    chartData={task1Prompts[selectedTask1].chartData!}
                    darkMode={darkMode}
                  />
                </div>
              )}

              {/* Timer and Word Count */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={startTask1Timer}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      isTask1Running
                        ? 'bg-[#DC2626] hover:bg-red-700 text-white'
                        : 'bg-[#0D9488] hover:bg-[#0f766e] text-white'
                    }`}
                  >
                    <Clock className="w-5 h-5" />
                    <span>{isTask1Running ? 'Pause' : 'Start'} Timer</span>
                  </button>
                  <span className={`text-2xl font-bold ${task1Timer < 300 ? 'text-red-500' : 'text-white'}`}>
                    {formatTime(task1Timer)}
                  </span>
                  <button
                    onClick={resetTask1Timer}
                    className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-white text-sm mb-1">Word Count</p>
                  <p className={`text-2xl font-bold ${getWordCountColor(task1WordCount, 150, 200)}`}>
                    {task1WordCount} / 150-200
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="w-full bg-white/20 rounded-full h-2">
                  <div
                    className="bg-[#0D9488] h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((task1WordCount / 200) * 100, 100)}%` }}
                  />
                </div>
              </div>

              {/* Editor */}
              <textarea
                value={task1Text}
                onChange={(e) => setTask1Text(e.target.value)}
                placeholder="Write your Task 1 response here..."
                className="w-full h-64 p-4 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />

              {/* Structure Guide */}
              <div className="mt-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Structure Guide:</h3>
                <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                  <li>• <strong>Overview:</strong> Summarize main trends (1-2 sentences)</li>
                  <li>• <strong>Key Features:</strong> Highlight significant data points</li>
                  <li>• <strong>Details:</strong> Compare and describe specific figures</li>
                  <li>• <strong>Remember:</strong> No personal opinions, use past tense for historical data</li>
                </ul>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3 mt-4">
                {user && (
                  <>
                    <button
                      onClick={saveTask1}
                      disabled={isSaving}
                      className="flex items-center space-x-2 px-4 py-2 bg-[#0D9488] hover:bg-[#0f766e] text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Save className="w-5 h-5" />
                      <span>{isSaving ? 'Saving...' : 'Save Response'}</span>
                    </button>
                    <button
                      onClick={getTask1AIFeedback}
                      disabled={isLoadingAI || cooldownRemaining > 0}
                      className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoadingAI ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                      <span>
                        {isLoadingAI
                          ? 'Analyzing...'
                          : cooldownRemaining > 0
                          ? `Wait ${cooldownRemaining}s`
                          : 'Get AI Feedback'}
                      </span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => setShowTask1Sample(!showTask1Sample)}
                  className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                >
                  <BookOpen className="w-5 h-5" />
                  <span>{showTask1Sample ? 'Hide' : 'Show'} Model Answer</span>
                </button>
                {task1Text && (
                  <button
                    onClick={exportPDF}
                    className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                  >
                    <Download className="w-5 h-5" />
                    <span>Export PDF</span>
                  </button>
                )}
              </div>

              {/* Sample Answer */}
              {showTask1Sample && (
                <div className="mt-4 bg-white/5 rounded-lg p-4">
                  <h3 className="text-white font-semibold mb-2">Model Answer:</h3>
                  <p className="text-white/90 text-sm leading-relaxed whitespace-pre-line">
                    {task1Prompts[selectedTask1].sampleAnswer}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Task 2 Content */}
        {activeTab === 'task2' && (
          <div className="space-y-6">
            <div className="bg-[#1E3A8A] rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-white">Task 2: Essay Writing</h2>
                <button
                  onClick={randomTask2}
                  className="flex items-center space-x-2 px-4 py-2 bg-[#0D9488] hover:bg-[#0f766e] text-white rounded-lg transition-colors"
                >
                  <Shuffle className="w-5 h-5" />
                  <span>Random Prompt</span>
                </button>
              </div>

              <div className="bg-white/10 rounded-lg p-4 mb-4">
                <p className="text-white text-sm mb-2">
                  <span className="font-semibold">Type:</span> {task2Prompts[selectedTask2].type.toUpperCase().replace(/-/g, ' ')}
                </p>
                <p className="text-white leading-relaxed">{task2Prompts[selectedTask2].prompt}</p>
              </div>

              {/* Timer and Word Count */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={startTask2Timer}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      isTask2Running
                        ? 'bg-[#DC2626] hover:bg-red-700 text-white'
                        : 'bg-[#0D9488] hover:bg-[#0f766e] text-white'
                    }`}
                  >
                    <Clock className="w-5 h-5" />
                    <span>{isTask2Running ? 'Pause' : 'Start'} Timer</span>
                  </button>
                  <span className={`text-2xl font-bold ${task2Timer < 600 ? 'text-red-500' : 'text-white'}`}>
                    {formatTime(task2Timer)}
                  </span>
                  <button
                    onClick={resetTask2Timer}
                    className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-white text-sm mb-1">Word Count</p>
                  <p className={`text-2xl font-bold ${getWordCountColor(task2WordCount, 250, 300)}`}>
                    {task2WordCount} / 250-300
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="w-full bg-white/20 rounded-full h-2">
                  <div
                    className="bg-[#0D9488] h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min((task2WordCount / 300) * 100, 100)}%` }}
                  />
                </div>
              </div>

              {/* Editor */}
              <textarea
                value={task2Text}
                onChange={(e) => setTask2Text(e.target.value)}
                placeholder="Write your Task 2 essay here..."
                className="w-full h-80 p-4 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />

              {/* IELTS Rubric Sidebar */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">IELTS Rubric:</h3>
                  <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                    <div>
                      <p className="font-semibold">Task Response (25%)</p>
                      <p className="text-xs">Answer all parts, clear position, relevant ideas</p>
                    </div>
                    <div>
                      <p className="font-semibold">Coherence & Cohesion (25%)</p>
                      <p className="text-xs">Logical structure, linking words, paragraphing</p>
                    </div>
                    <div>
                      <p className="font-semibold">Lexical Resource (25%)</p>
                      <p className="text-xs">Vocabulary range, accuracy, less common words</p>
                    </div>
                    <div>
                      <p className="font-semibold">Grammar Range & Accuracy (25%)</p>
                      <p className="text-xs">Complex structures, error-free sentences</p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Essay Structure:</h3>
                  <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                    <li>• <strong>Introduction:</strong> Paraphrase + thesis statement</li>
                    <li>• <strong>Body Paragraph 1:</strong> Main idea + support + example</li>
                    <li>• <strong>Body Paragraph 2:</strong> Second idea + support + example</li>
                    <li>• <strong>Conclusion:</strong> Summarize + restate position</li>
                  </ul>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3 mt-4">
                {user && (
                  <>
                    <button
                      onClick={saveTask2}
                      disabled={isSaving}
                      className="flex items-center space-x-2 px-4 py-2 bg-[#0D9488] hover:bg-[#0f766e] text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Save className="w-5 h-5" />
                      <span>{isSaving ? 'Saving...' : 'Save Essay'}</span>
                    </button>
                    <button
                      onClick={getTask2AIFeedback}
                      disabled={isLoadingAI || cooldownRemaining > 0}
                      className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoadingAI ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                      <span>
                        {isLoadingAI
                          ? 'Analyzing...'
                          : cooldownRemaining > 0
                          ? `Wait ${cooldownRemaining}s`
                          : 'Get AI Feedback'}
                      </span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => setShowTask2Sample(!showTask2Sample)}
                  className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                >
                  <BookOpen className="w-5 h-5" />
                  <span>{showTask2Sample ? 'Hide' : 'Show'} Model Answer</span>
                </button>
                {task2Text && (
                  <button
                    onClick={exportPDF}
                    className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                  >
                    <Download className="w-5 h-5" />
                    <span>Download Essay PDF</span>
                  </button>
                )}
              </div>

              {/* Sample Answer */}
              {showTask2Sample && (
                <div className="mt-4 bg-white/5 rounded-lg p-4">
                  <h3 className="text-white font-semibold mb-2">Model Answer:</h3>
                  <p className="text-white/90 text-sm leading-relaxed whitespace-pre-line">
                    {task2Prompts[selectedTask2].sampleAnswer}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <BespokeIELTSFeedback
        isOpen={showAIFeedback}
        onClose={() => setShowAIFeedback(false)}
        isLoading={isLoadingAI}
        error={feedbackError}
        feedback={activeTab === 'task1' ? task1Feedback : task2Feedback}
        taskType={activeTab}
        onRetry={activeTab === 'task1' ? getTask1AIFeedback : getTask2AIFeedback}
      />

      {showLoadingToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className="flex items-center gap-3 px-5 py-4 bg-[#1E3A8A] text-white rounded-xl shadow-2xl border border-white/10">
            <div className="relative">
              <Loader2 className="w-5 h-5 animate-spin text-teal-400" />
              <div className="absolute inset-0 w-5 h-5 animate-ping rounded-full bg-teal-400/30" />
            </div>
            <div>
              <p className="font-semibold text-sm">Generating AI Feedback</p>
              <p className="text-white/60 text-xs">Analyzing your {activeTab === 'task1' ? 'response' : 'essay'}...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
