import { useState, useEffect, useRef } from 'react';
import { Clock, RotateCcw, CheckCircle, Download, Sparkles, Shuffle, BookOpen, AlertCircle, X, Loader2 } from 'lucide-react';
import { readingPassages, calculateBandScore, type Question } from '../data/readingData';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import jsPDF from 'jspdf';

interface ReadingWrongAnswer {
  question: number;
  explanation: string;
  correct: string;
  suggestion: string;
}

interface ReadingAIFeedback {
  raw_score: number;
  estimated_band: number;
  wrong_answers: ReadingWrongAnswer[];
  overall_tip: string;
}

const FEEDBACK_COOLDOWN_SECONDS = 30;

export default function Reading() {
  const { user } = useAuth();
  const [selectedPassage, setSelectedPassage] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: string | string[] }>({});
  const [timer, setTimer] = useState(1200);
  const [isRunning, setIsRunning] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [bandScore, setBandScore] = useState(0);
  const [highlightedParagraph, setHighlightedParagraph] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState<ReadingAIFeedback | null>(null);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [localErrors, setLocalErrors] = useState<any[]>([]);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [showLoadingToast, setShowLoadingToast] = useState(false);
  const passageRef = useRef<HTMLDivElement>(null);
  const cooldownRef = useRef<NodeJS.Timeout | null>(null);

  const currentPassage = readingPassages[selectedPassage];

  const isAnswerCorrect = (question: Question, userAnswer: string | string[] | undefined): boolean => {
    const correctAnswer = question.correctAnswer;

    if (Array.isArray(correctAnswer)) {
      if (!Array.isArray(userAnswer)) return false;
      return correctAnswer.every(ans => userAnswer.includes(ans)) &&
             userAnswer.length === correctAnswer.length;
    }

    if (typeof correctAnswer === 'string') {
      if (typeof userAnswer !== 'string') return false;
      return userAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
    }

    return false;
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, timer]);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startTimer = () => setIsRunning(!isRunning);

  const resetTimer = () => {
    setTimer(1200);
    setIsRunning(false);
  };

  const randomPassage = () => {
    const newIndex = Math.floor(Math.random() * readingPassages.length);
    setSelectedPassage(newIndex);
    resetTest();
  };

  const resetTest = () => {
    setAnswers({});
    setShowResults(false);
    setScore(0);
    setBandScore(0);
    setHighlightedParagraph(null);
    setShowFeedback(false);
    setFeedback(null);
    setFeedbackError(null);
    setLocalErrors([]);
    setCooldownRemaining(0);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    resetTimer();
  };

  const handlePassageChange = (index: number) => {
    setSelectedPassage(index);
    resetTest();
  };

  const handleAnswerChange = (questionId: number, answer: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const checkAnswers = async () => {
    let correct = 0;
    const errors: any[] = [];

    currentPassage.questions.forEach((q) => {
      const userAnswer = answers[q.id];
      const correctAnswer = q.correctAnswer;

      let isCorrect = false;

      if (Array.isArray(correctAnswer) && Array.isArray(userAnswer)) {
        isCorrect = correctAnswer.every((ans) => userAnswer.includes(ans)) &&
                    userAnswer.length === correctAnswer.length;
      } else if (typeof correctAnswer === 'string' && typeof userAnswer === 'string') {
        isCorrect = userAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
      }

      if (isCorrect) {
        correct++;
      } else {
        errors.push({
          questionId: q.id,
          question: q.question,
          userAnswer: userAnswer || 'No answer',
          correctAnswer: correctAnswer,
          explanation: q.explanation,
          paragraph: q.paragraph
        });
      }
    });

    setScore(correct);
    const band = calculateBandScore(correct);
    setBandScore(band);
    setShowResults(true);
    setLocalErrors(errors);

    if (user) {
      await saveProgress(correct, band, errors, null);
    }
  };

  const saveProgress = async (rawScore: number, band: number, errors: any[], aiFeedbackData: ReadingAIFeedback | null) => {
    try {
      await supabase.from('reading_progress').insert({
        user_id: user?.id,
        passage_id: currentPassage.id,
        raw_score: rawScore,
        band: band,
        question_errors: errors,
        ai_feedback: aiFeedbackData ?? {}
      });
    } catch (error) {
      console.error('Error saving progress:', error);
    }
  };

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

  const fetchAIFeedback = async () => {
    if (!user) {
      setFeedbackError('Please sign in to get AI feedback.');
      setShowFeedback(true);
      return;
    }

    if (cooldownRemaining > 0) {
      return;
    }

    setIsLoadingFeedback(true);
    setFeedbackError(null);
    setShowFeedback(true);
    setShowLoadingToast(true);

    try {
      const correctAnswers: Record<number, string | string[]> = {};
      const userAnswerMap: Record<number, string | string[]> = {};
      currentPassage.questions.forEach((q) => {
        correctAnswers[q.id] = q.correctAnswer;
        userAnswerMap[q.id] = answers[q.id] || 'No answer';
      });

      const passageExcerpt = currentPassage.paragraphs
        .slice(0, 2)
        .map((p) => `Paragraph ${p.id}: ${p.text}`)
        .join('\n\n');

      const { data, error } = await supabase.functions.invoke('get-ai-feedback', {
        body: {
          skill: 'reading',
          correctAnswers,
          userAnswers: userAnswerMap,
          passageExcerpt,
        },
      });

      if (error) {
        throw new Error(error.message || 'Request failed');
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      const fb: ReadingAIFeedback = data.feedback;
      setFeedback(fb);
      startCooldown();

      if (user) {
        await supabase
          .from('reading_progress')
          .update({ ai_feedback: fb })
          .eq('user_id', user.id)
          .eq('passage_id', currentPassage.id)
          .order('created_at', { ascending: false })
          .limit(1);
      }
    } catch (err) {
      console.error('AI feedback error:', err);
      const incorrectQuestions = localErrors.map((e) => e.questionId);
      setFeedbackError(
        `Feedback temporarily unavailable. Raw score: ${score}/${currentPassage.questions.length}, Estimated band: ${bandScore}.` +
        (incorrectQuestions.length > 0 ? ` Incorrect: Q${incorrectQuestions.join(', Q')}.` : '')
      );
    } finally {
      setIsLoadingFeedback(false);
      setShowLoadingToast(false);
    }
  };

  const openFeedbackModal = () => {
    if (!feedback && !isLoadingFeedback) {
      fetchAIFeedback();
    } else {
      setShowFeedback(true);
    }
  };

  const scrollToParagraph = (paragraphId: string) => {
    setHighlightedParagraph(paragraphId);
    setTimeout(() => setHighlightedParagraph(null), 3000);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    let yPos = 20;

    doc.setFontSize(18);
    doc.text('IELTS Reading Test Results', 20, yPos);
    yPos += 15;

    doc.setFontSize(12);
    doc.text(`Test: ${currentPassage.title}`, 20, yPos);
    yPos += 10;
    doc.text(`Score: ${score}/${currentPassage.questions.length}`, 20, yPos);
    yPos += 10;
    doc.text(`Band Score: ${bandScore}`, 20, yPos);
    yPos += 15;

    doc.setFontSize(14);
    doc.text('Incorrect Answers:', 20, yPos);
    yPos += 10;

    doc.setFontSize(10);
    localErrors.forEach((error: any) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(`Q${error.questionId}: ${error.question.substring(0, 80)}`, 20, yPos);
      yPos += 7;
      doc.text(`Your answer: ${error.userAnswer}`, 25, yPos);
      yPos += 7;
      doc.text(`Correct: ${error.correctAnswer}`, 25, yPos);
      yPos += 10;
    });

    doc.save(`reading-test-${currentPassage.id}-results.pdf`);
  };

  const renderQuestion = (question: Question) => {
    const getQuestionLabel = () => {
      switch (question.type) {
        case 'multiple-choice-single': return 'Multiple Choice';
        case 'multiple-choice-multiple': return 'Multiple Choice (Multiple Answers)';
        case 'true-false-not-given': return 'True / False / Not Given';
        case 'yes-no-not-given': return 'Yes / No / Not Given';
        case 'matching-information': return 'Matching Information';
        case 'matching-headings': return 'Matching Headings';
        case 'matching-features': return 'Matching Features';
        case 'matching-sentence-endings': return 'Matching Sentence Endings';
        case 'sentence-completion': return 'Sentence Completion';
        case 'summary-completion-wordbank': return 'Summary Completion (Word Bank)';
        case 'summary-completion-passage': return 'Summary Completion (From Passage)';
        case 'diagram-label': return 'Diagram Label Completion';
        case 'short-answer': return 'Short Answer';
        case 'classification': return 'Classification';
        default: return 'Question';
      }
    };

    return (
      <div key={question.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <span className="inline-block px-2 py-1 bg-teal-100 dark:bg-teal-900 text-teal-700 dark:text-teal-300 text-xs font-semibold rounded mb-2">
              {getQuestionLabel()}
            </span>
            <p className="text-gray-900 dark:text-white font-medium">
              Question {question.id}: {question.question}
            </p>
          </div>
          {question.paragraph && (
            <button
              onClick={() => scrollToParagraph(question.paragraph!)}
              className="ml-2 px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800"
            >
              → Para {question.paragraph}
            </button>
          )}
        </div>

        {question.type === 'multiple-choice-single' && question.options && (
          <div className="space-y-2">
            {question.options.map((option, idx) => (
              <label key={idx} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={answers[question.id] === option}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  className="w-4 h-4 text-teal-600"
                  disabled={showResults}
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        )}

        {question.type === 'multiple-choice-multiple' && question.options && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Select THREE answers</p>
            {question.options.map((option, idx) => (
              <label key={idx} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  value={option}
                  checked={Array.isArray(answers[question.id]) && answers[question.id].includes(option)}
                  onChange={(e) => {
                    const current = (answers[question.id] as string[]) || [];
                    if (e.target.checked) {
                      handleAnswerChange(question.id, [...current, option]);
                    } else {
                      handleAnswerChange(question.id, current.filter(a => a !== option));
                    }
                  }}
                  className="w-4 h-4 text-teal-600"
                  disabled={showResults}
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        )}

        {(question.type === 'true-false-not-given' || question.type === 'yes-no-not-given') && (
          <div className="space-y-2">
            {['TRUE', 'FALSE', 'NOT GIVEN'].map((option) => (
              <label key={option} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={answers[question.id] === option}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  className="w-4 h-4 text-teal-600"
                  disabled={showResults}
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        )}

        {(question.type === 'matching-information' || question.type === 'classification') && question.options && (
          <div className="space-y-2">
            {question.options.map((option, idx) => (
              <label key={idx} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={answers[question.id] === option}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  className="w-4 h-4 text-teal-600"
                  disabled={showResults}
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        )}

        {(question.type === 'sentence-completion' ||
          question.type === 'summary-completion-passage' ||
          question.type === 'short-answer') && (
          <input
            type="text"
            value={(answers[question.id] as string) || ''}
            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="Type your answer..."
            disabled={showResults}
          />
        )}

        {question.type === 'summary-completion-wordbank' && question.options && (
          <div>
            <div className="mb-3 p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600">
              <p className="text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">Word Bank:</p>
              <div className="flex flex-wrap gap-2">
                {question.options.map((word, idx) => (
                  <span key={idx} className="px-2 py-1 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-sm text-gray-700 dark:text-gray-300">
                    {word}
                  </span>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={(answers[question.id] as string) || ''}
              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Enter your answers separated by commas..."
              disabled={showResults}
            />
          </div>
        )}

        {(question.type === 'matching-features' || question.type === 'matching-sentence-endings' ||
          question.type === 'matching-headings') && question.options && (
          <div className="space-y-2">
            {question.options.map((option, idx) => (
              <label key={idx} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={answers[question.id] === option}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  className="w-4 h-4 text-teal-600"
                  disabled={showResults}
                />
                <span className="text-gray-700 dark:text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        )}

        {showResults && (
          <div className={`mt-3 p-3 rounded-lg ${
            isAnswerCorrect(question, answers[question.id])
              ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
          }`}>
            <p className="text-sm font-semibold mb-1">
              {isAnswerCorrect(question, answers[question.id])
                ? '✓ Correct'
                : '✗ Incorrect'}
            </p>
            {!isAnswerCorrect(question, answers[question.id]) && (
              <>
                <p className="text-sm">
                  <strong>Your answer:</strong> {Array.isArray(answers[question.id])
                    ? (answers[question.id] as string[]).join(', ')
                    : answers[question.id] || 'No answer'}
                </p>
                <p className="text-sm">
                  <strong>Correct answer:</strong> {Array.isArray(question.correctAnswer)
                    ? question.correctAnswer.join(', ')
                    : question.correctAnswer}
                </p>
                {question.explanation && (
                  <p className="text-sm mt-2 italic">{question.explanation}</p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1E3A8A] to-[#0D9488] pt-16">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Reading Practice</h1>
              <p className="text-white/80">Original Practice – Official Format</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={randomPassage}
                className="flex items-center space-x-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors"
              >
                <Shuffle className="w-5 h-5" />
                <span>Random</span>
              </button>
              <button
                onClick={resetTest}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-white/80 text-sm font-semibold mb-2">
              Select Reading Passage ({readingPassages.length} available):
            </label>
            <select
              value={selectedPassage}
              onChange={(e) => handlePassageChange(Number(e.target.value))}
              className="w-full md:w-auto px-4 py-2 bg-white/20 border border-white/30 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {readingPassages.map((passage, idx) => (
                <option key={passage.id} value={idx} className="bg-gray-800 text-white">
                  {idx + 1}. {passage.title} ({passage.topic})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={startTimer}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  isRunning
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-teal-600 hover:bg-teal-700 text-white'
                }`}
              >
                <Clock className="w-5 h-5" />
                <span>{isRunning ? 'Pause' : 'Start'} Timer</span>
              </button>
              <span className={`text-2xl font-bold ${timer < 300 ? 'text-red-400' : 'text-white'}`}>
                {formatTime(timer)}
              </span>
            </div>

            {!showResults && (
              <button
                onClick={checkAnswers}
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold"
              >
                <CheckCircle className="w-5 h-5" />
                <span>Check Answers</span>
              </button>
            )}
          </div>

          <div className="mt-4">
            <div className="w-full bg-white/20 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  timer < 300 ? 'bg-red-500' : 'bg-teal-500'
                }`}
                style={{ width: `${((1200 - timer) / 1200) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Results Banner */}
        {showResults && (
          <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-6 mb-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2">Test Complete!</h2>
                <p className="text-lg">
                  Score: <span className="font-bold">{score}/{currentPassage.questions.length}</span>
                  {' '} | Band: <span className="font-bold">{bandScore}</span>
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={openFeedbackModal}
                  disabled={isLoadingFeedback || cooldownRemaining > 0}
                  className="flex items-center space-x-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoadingFeedback ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Sparkles className="w-5 h-5" />
                  )}
                  <span>
                    {isLoadingFeedback
                      ? 'Analyzing...'
                      : cooldownRemaining > 0
                      ? `Wait ${cooldownRemaining}s`
                      : 'AI Feedback'}
                  </span>
                </button>
                <button
                  onClick={exportPDF}
                  className="flex items-center space-x-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                >
                  <Download className="w-5 h-5" />
                  <span>Export PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Passage */}
          <div ref={passageRef} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl">
            <div className="mb-6">
              <span className="inline-block px-3 py-1 bg-teal-100 dark:bg-teal-900 text-teal-700 dark:text-teal-300 text-sm font-semibold rounded-full mb-3">
                {currentPassage.category === 'academic' ? 'Academic' : 'General Training'}
              </span>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {currentPassage.title}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">{currentPassage.topic}</p>
            </div>

            <div className="space-y-6">
              {currentPassage.paragraphs.map((para) => (
                <div
                  key={para.id}
                  className={`transition-all duration-300 ${
                    highlightedParagraph === para.id
                      ? 'bg-yellow-100 dark:bg-yellow-900/30 p-4 rounded-lg'
                      : ''
                  }`}
                >
                  <p className="font-bold text-teal-600 dark:text-teal-400 mb-2">Paragraph {para.id}</p>
                  <p className="text-gray-800 dark:text-gray-200 leading-relaxed">{para.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Questions */}
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="flex items-center space-x-2 text-white">
                <BookOpen className="w-5 h-5" />
                <span className="font-semibold">
                  Questions {currentPassage.questions[0].id} - {currentPassage.questions[currentPassage.questions.length - 1].id}
                </span>
              </div>
            </div>

            {currentPassage.questions.map((question) => renderQuestion(question))}
          </div>
        </div>
      </div>

      {/* AI Feedback Modal */}
      {showFeedback && (
        <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-3xl w-full p-8 my-8 shadow-2xl">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-teal-500" />
                  AI Examiner Feedback
                </h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Professional band score analysis</p>
              </div>
              <button
                onClick={() => setShowFeedback(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
              </button>
            </div>

            {/* Loading state */}
            {isLoadingFeedback && (
              <div className="flex flex-col items-center justify-center py-16 space-y-4">
                <Loader2 className="w-12 h-12 text-teal-500 animate-spin" />
                <p className="text-gray-600 dark:text-gray-300 font-medium">Analyzing your answers...</p>
                <p className="text-gray-400 dark:text-gray-500 text-sm">This may take a few seconds</p>
              </div>
            )}

            {/* Error state */}
            {!isLoadingFeedback && feedbackError && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <AlertCircle className="w-12 h-12 text-red-500" />
                <p className="text-gray-700 dark:text-gray-300 font-medium">{feedbackError}</p>
                <button
                  onClick={fetchAIFeedback}
                  className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Empty state */}
            {!isLoadingFeedback && !feedbackError && !feedback && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Sparkles className="w-12 h-12 text-gray-300 dark:text-gray-600" />
                <p className="text-gray-600 dark:text-gray-400 font-medium">No feedback available</p>
              </div>
            )}

            {/* Feedback content */}
            {!isLoadingFeedback && !feedbackError && feedback && (
              <>
                {/* Score summary */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-teal-50 dark:bg-teal-900/30 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Raw Score</p>
                    <p className="text-4xl font-bold text-teal-600 dark:text-teal-400">
                      {feedback.raw_score}<span className="text-xl text-gray-400">/10</span>
                    </p>
                  </div>
                  <div className="bg-[#1E3A8A]/10 dark:bg-blue-900/30 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Estimated Band</p>
                    <p className="text-4xl font-bold text-[#1E3A8A] dark:text-blue-300">
                      {feedback.estimated_band}
                    </p>
                  </div>
                </div>

                {/* Overall tip */}
                <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm uppercase tracking-wide">Examiner's Overall Tip</h3>
                  <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">{feedback.overall_tip}</p>
                </div>

                {/* Per-question breakdown */}
                {feedback.wrong_answers && feedback.wrong_answers.length > 0 && (
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-sm uppercase tracking-wide">
                      Question-by-Question Breakdown ({feedback.wrong_answers.length} incorrect)
                    </h3>
                    <div className="space-y-3">
                      {feedback.wrong_answers.map((wa) => (
                        <div key={wa.question} className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-600 text-white text-xs font-bold">
                              Q{wa.question}
                            </span>
                            <span className="font-semibold text-gray-900 dark:text-white text-sm">Incorrect</span>
                          </div>
                          <p className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                            <span className="font-semibold">Correct answer:</span> {wa.correct}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 italic">{wa.explanation}</p>
                          <div className="flex items-start gap-2 p-2 bg-teal-50 dark:bg-teal-900/30 rounded-lg">
                            <span className="text-teal-600 dark:text-teal-400 text-xs font-bold mt-0.5">TIP</span>
                            <p className="text-sm text-teal-700 dark:text-teal-300">{wa.suggestion}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {feedback.wrong_answers && feedback.wrong_answers.length === 0 && (
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800 text-center">
                    <p className="text-green-700 dark:text-green-300 font-semibold">All answers correct — excellent work!</p>
                  </div>
                )}
              </>
            )}

            <button
              onClick={() => setShowFeedback(false)}
              className="mt-6 w-full py-3 bg-gradient-to-r from-teal-600 to-[#1E3A8A] text-white rounded-xl font-semibold hover:shadow-lg transition-all"
            >
              Close Feedback
            </button>
          </div>
        </div>
      )}

      {showLoadingToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className="flex items-center gap-3 px-5 py-4 bg-[#1E3A8A] text-white rounded-xl shadow-2xl border border-white/10">
            <div className="relative">
              <Loader2 className="w-5 h-5 animate-spin text-teal-400" />
              <div className="absolute inset-0 w-5 h-5 animate-ping rounded-full bg-teal-400/30" />
            </div>
            <div>
              <p className="font-semibold text-sm">Generating AI Feedback</p>
              <p className="text-white/60 text-xs">Analyzing your answers...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
