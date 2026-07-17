import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Search, Sparkles, CheckCircle2, HelpCircle, ListChecks, ChevronRight, Loader2, RefreshCw, History, Trash2, Clock, Save } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { generateStudyContent, type StudyContent } from './services/geminiService';
import { cn } from './lib/utils';

interface StudySession {
  id: string;
  topic: string;
  content: StudyContent;
  timestamp: number;
}

export default function App() {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState<StudyContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [showQuizResults, setShowQuizResults] = useState(false);
  
  // History state
  const [history, setHistory] = useState<StudySession[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('study_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
  }, []);

  // Save history when it changes
  useEffect(() => {
    localStorage.setItem('study_history', JSON.stringify(history));
  }, [history]);

  const handleSearch = async (e?: React.FormEvent, existingTopic?: string) => {
    e?.preventDefault();
    const searchTopic = existingTopic || topic;
    if (!searchTopic.trim()) return;

    setLoading(true);
    setError(null);
    setContent(null);
    setQuizAnswers({});
    setShowQuizResults(false);
    setShowHistory(false);

    try {
      const data = await generateStudyContent(searchTopic);
      setContent(data);
      
      // Add to history
      const newSession: StudySession = {
        id: crypto.randomUUID(),
        topic: searchTopic,
        content: data,
        timestamp: Date.now(),
      };
      setHistory(prev => [newSession, ...prev].slice(0, 50)); // Keep last 50
    } catch (err) {
      setError('Failed to generate content. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadFromHistory = (session: StudySession) => {
    setTopic(session.topic);
    setContent(session.content);
    setQuizAnswers({});
    setShowQuizResults(false);
    setShowHistory(false);
  };

  const deleteFromHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(s => s.id !== id));
  };

  const handleQuizSelect = (questionIndex: number, optionIndex: number) => {
    if (showQuizResults) return;
    setQuizAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">StudyWise</h1>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className={cn(
                "p-2 rounded-full transition-colors relative",
                showHistory ? "bg-blue-50 text-blue-600" : "hover:bg-gray-100 text-gray-500"
              )}
              title="History"
            >
              <History className="w-5 h-5" />
              {history.length > 0 && !showHistory && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-blue-600 rounded-full border-2 border-white" />
              )}
            </button>
            {content && (
              <button 
                onClick={() => { setContent(null); setTopic(''); }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
                title="New Topic"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        <AnimatePresence mode="wait">
          {showHistory ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-900">Revision History</h2>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Back to Study
                </button>
              </div>

              {history.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                  <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No study history yet. Start learning!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {history.map((session) => (
                    <motion.div
                      layout
                      key={session.id}
                      onClick={() => loadFromHistory(session)}
                      className="group bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 hover:shadow-md transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                          <Save className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                            {session.topic}
                          </h4>
                          <p className="text-xs text-gray-400">
                            {new Date(session.timestamp).toLocaleDateString()} at {new Date(session.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={(e) => deleteFromHistory(session.id, e)}
                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : !content ? (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center min-h-[60vh] text-center"
            >
              <div className="mb-8 p-4 bg-blue-50 rounded-3xl">
                <Sparkles className="w-12 h-12 text-blue-600" />
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold mb-4 text-gray-900">
                What are we learning today?
              </h2>
              <p className="text-gray-500 mb-8 max-w-md mx-auto text-lg">
                Enter any topic and I'll generate a comprehensive study guide for you.
              </p>

              <form onSubmit={(e) => handleSearch(e)} className="w-full max-w-lg relative group">
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Quantum Physics, Roman Empire, Photosynthesis..."
                  className="w-full px-6 py-4 bg-white border-2 border-gray-100 rounded-2xl shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-lg pr-16"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !topic.trim()}
                  className="absolute right-2 top-2 bottom-2 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Search className="w-6 h-6" />}
                </button>
              </form>

              {error && (
                <motion.p 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  className="mt-4 text-red-500 font-medium"
                >
                  {error}
                </motion.p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-12 pb-24"
            >
              {/* Summary Section */}
              <section className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-purple-50 rounded-xl">
                    <Sparkles className="w-6 h-6 text-purple-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">Summary</h3>
                </div>
                <div className="prose prose-blue max-w-none text-gray-700 leading-relaxed">
                  <ReactMarkdown>{content.summary}</ReactMarkdown>
                </div>
              </section>

              {/* Key Points Section */}
              <section>
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-blue-50 rounded-xl">
                    <ListChecks className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">Key Points</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {content.keyPoints.map((point, i) => (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      key={i}
                      className="flex gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 transition-colors"
                    >
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-xs">
                        {i + 1}
                      </div>
                      <p className="text-gray-700 font-medium">{point}</p>
                    </motion.div>
                  ))}
                </div>
              </section>

              {/* Questions Section */}
              <section className="bg-gray-900 text-white p-8 rounded-3xl shadow-xl overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[100px] -mr-32 -mt-32" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-2 bg-white/10 rounded-xl backdrop-blur-sm">
                      <HelpCircle className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-2xl font-bold">Important Questions</h3>
                  </div>
                  <div className="space-y-4">
                    {content.questions.map((q, i) => (
                      <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                        <ChevronRight className="w-5 h-5 text-blue-400 mt-0.5" />
                        <p className="text-gray-300 font-medium">{q}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Quiz Section */}
              <section className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-50 rounded-xl">
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900">Knowledge Check</h3>
                  </div>
                  {showQuizResults && (
                    <button 
                      onClick={() => { setQuizAnswers({}); setShowQuizResults(false); }}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Reset Quiz
                    </button>
                  )}
                </div>

                <div className="space-y-10">
                  {content.quiz.map((q, qIndex) => (
                    <div key={qIndex} className="space-y-4">
                      <h4 className="text-lg font-bold text-gray-800 flex gap-3">
                        <span className="text-gray-400">Q{qIndex + 1}.</span>
                        {q.question}
                      </h4>
                      <div className="grid grid-cols-1 gap-3">
                        {q.options.map((option, oIndex) => {
                          const isSelected = quizAnswers[qIndex] === oIndex;
                          const isCorrect = q.correctAnswer === oIndex;
                          const isWrong = isSelected && !isCorrect;

                          return (
                            <button
                              key={oIndex}
                              onClick={() => handleQuizSelect(qIndex, oIndex)}
                              disabled={showQuizResults}
                              className={cn(
                                "w-full text-left p-4 rounded-xl border-2 transition-all font-medium",
                                !showQuizResults && isSelected ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-100 hover:border-gray-200",
                                showQuizResults && isCorrect && "border-green-500 bg-green-50 text-green-700",
                                showQuizResults && isWrong && "border-red-500 bg-red-50 text-red-700",
                                showQuizResults && !isCorrect && !isSelected && "opacity-50"
                              )}
                            >
                              <div className="flex items-center justify-between">
                                <span>{option}</span>
                                {showQuizResults && isCorrect && <CheckCircle2 className="w-5 h-5" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {!showQuizResults && Object.keys(quizAnswers).length === content.quiz.length && (
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => setShowQuizResults(true)}
                    className="w-full mt-10 py-4 bg-gray-900 text-white rounded-2xl font-bold text-lg hover:bg-black transition-all shadow-lg shadow-gray-200"
                  >
                    Check Answers
                  </motion.button>
                )}
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-gray-400 text-sm border-t border-gray-100 bg-white">
        <p>© 2026 StudyWise Assistant • Powered by Gemini AI</p>
      </footer>
    </div>
  );
}
