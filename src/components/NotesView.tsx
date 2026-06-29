import { useState, useEffect } from 'react';
import { DigitalNote, ProcessedNoteResult } from '../types';
import { Sparkles, Save, FolderPlus, Search, Heading, List, CheckSquare, PlusCircle, Loader2, BookOpen, FileText, Check, X, HelpCircle, FileDown, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import MarkdownEditor from './MarkdownEditor';
import { authService } from '../lib/firebase';
import { syncNotes, saveNoteToDb, syncNotebooks, saveNotebooksToDb } from '../lib/db';
import { exportNoteToPdf } from '../lib/pdfExport';

interface NotesViewProps {
  theme: 'light' | 'dark' | 'read';
}

export default function NotesView({ theme }: NotesViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'ai' | 'digital'>('ai');

  // ==================== SECTION A: AI Material Analyzer State ====================
  const [inputText, setInputText] = useState('');
  const [inputTitle, setInputTitle] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedResult, setProcessedResult] = useState<ProcessedNoteResult | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // ==================== SECTION B: Digital Notes State ====================
  const [user, setUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('momentum-user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [notes, setNotes] = useState<DigitalNote[]>([]);
  const [notebooks, setNotebooks] = useState<string[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);

  const [selectedNoteId, setSelectedNoteId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('momentum-selected-note-id');
      if (saved) return saved;
    } catch (e) {
      console.error(e);
    }
    return 'note-1';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [newNotebookName, setNewNotebookName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list');

  const selectedNote = notes.find(n => n.id === selectedNoteId);

  // Sync auth state
  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange((u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const DEFAULT_NOTES: DigitalNote[] = [
    {
      id: 'note-1',
      title: 'Memory Consolidation Theory',
      content: '## Overview\nMemory consolidation is a category of processes that stabilize a memory trace after its initial acquisition.\n\n### Key Stages\n1. **Synaptic Consolidation**: Occurs within the first few hours after learning.\n2. **Systems Consolidation**: Hippocampus-dependent memories are transferred to the neocortex for long-term storage over weeks or months.\n\n### Active Recall Drills\n- Test yourself before sleeping.\n- Apply interval testing.',
      notebook: 'Computer Science',
      lastSaved: new Date().toISOString()
    }
  ];

  const DEFAULT_NOTEBOOKS = ['Computer Science', 'Mathematics', 'Biology'];

  // Sync Notes from DB
  useEffect(() => {
    setLoadingNotes(true);
    const userId = user?.uid || '';
    const unsubscribe = syncNotes(userId, (updatedNotes) => {
      setNotes(updatedNotes);
      setLoadingNotes(false);
      if (updatedNotes.length > 0 && !updatedNotes.some(n => n.id === selectedNoteId)) {
        setSelectedNoteId(updatedNotes[0].id);
      }
    }, DEFAULT_NOTES);

    return () => unsubscribe();
  }, [user?.uid]);

  // Sync Notebooks from DB
  useEffect(() => {
    const userId = user?.uid || '';
    const unsubscribe = syncNotebooks(userId, (updatedNotebooks) => {
      setNotebooks(updatedNotebooks);
    }, DEFAULT_NOTEBOOKS);

    return () => unsubscribe();
  }, [user?.uid]);

  // Sync state with localStorage fallback or preference
  useEffect(() => {
    try {
      if (notes.length > 0) {
        localStorage.setItem('momentum-digital-notes', JSON.stringify(notes));
      }
    } catch (e) {}
  }, [notes]);

  useEffect(() => {
    try {
      if (notebooks.length > 0) {
        localStorage.setItem('momentum-notebooks', JSON.stringify(notebooks));
      }
    } catch (e) {}
  }, [notebooks]);

  useEffect(() => {
    try {
      if (selectedNoteId) {
        localStorage.setItem('momentum-selected-note-id', selectedNoteId);
      }
    } catch (e) {
      console.error(e);
    }
  }, [selectedNoteId]);

  // Auto-save logic feedback trigger
  useEffect(() => {
    if (activeSubTab !== 'digital' || !selectedNote) return;
    setSaveStatus('saving');
    const delay = setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }, 600);
    return () => clearTimeout(delay);
  }, [selectedNote?.content, selectedNote?.title, selectedNote?.notebook, activeSubTab]);

  // Handle Note Creation
  const handleCreateNote = () => {
    const newNote: DigitalNote = {
      id: `note-${Date.now()}`,
      title: 'Untitled Note',
      content: '',
      notebook: notebooks[0] || 'General',
      lastSaved: new Date().toISOString()
    };
    setNotes(prev => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    saveNoteToDb(user?.uid || '', newNote);
  };

  // Update Note fields
  const handleUpdateNote = (field: keyof DigitalNote, value: string) => {
    let updatedNote: DigitalNote | null = null;
    setNotes(prev => prev.map(n => {
      if (n.id === selectedNoteId) {
        updatedNote = { ...n, [field]: value, lastSaved: new Date().toISOString() };
        return updatedNote;
      }
      return n;
    }));
    if (updatedNote) {
      saveNoteToDb(user?.uid || '', updatedNote);
    }
  };

  // Text formatting insertion helpers
  const insertTextFormat = (tag: 'heading' | 'bullet' | 'checkbox') => {
    const textarea = document.getElementById('digital-note-textarea') as HTMLTextAreaElement;
    if (!textarea || !selectedNote) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    let insertion = '';
    if (tag === 'heading') insertion = '## ';
    else if (tag === 'bullet') insertion = '- ';
    else if (tag === 'checkbox') insertion = '- [ ] ';

    const updatedContent = text.substring(0, start) + insertion + text.substring(start, end) + text.substring(end);
    handleUpdateNote('content', updatedContent);

    // Refocus
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertion.length, start + insertion.length);
    }, 50);
  };

  const handleAddNotebook = () => {
    if (!newNotebookName.trim() || notebooks.includes(newNotebookName.trim())) return;
    const updated = [...notebooks, newNotebookName.trim()];
    setNotebooks(updated);
    saveNotebooksToDb(user?.uid || '', updated);
    setNewNotebookName('');
  };

  // Notes file processing with Gemini API Proxy
  const handleProcessMaterials = async () => {
    if (!inputText.trim()) return;
    setIsProcessing(true);
    setProcessedResult(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setError(null);

    try {
      const response = await fetch('/api/gemini/note-process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: inputTitle || "Course Study Material",
          text: inputText
        })
      });

      if (!response.ok) {
        throw new Error("Failed to process notes on server.");
      }

      const data = await response.json();
      if (data.summary) {
        setProcessedResult(data);
      } else {
        throw new Error("Invalid response format.");
      }
    } catch (err) {
      console.error("Failed to analyze notes:", err);
      const fallbackResult = {
        summary: `This is an offline study summary of your notes. Key learning themes have been extracted. It focuses on systematic active review, spaced retention schedules, and core understanding over passive repetition.`,
        quickNotes: [
          `Key theme: Focus on the major core principles of "${inputTitle || "your study material"}" first.`,
          "Structure short, uninterrupted focus sessions with the Pomodoro Technique.",
          "Write self-testing questions while reading to practice retrieval later."
        ],
        importantQuestions: [
          `What are the 3 main pillars of "${inputTitle || "this topic"}"?`,
          "How can we apply spaced retrieval practice to lock this information in?"
        ],
        quiz: [
          {
            question: "Which approach is most effective for long-term comprehension and retention?",
            options: [
              "Passive re-reading of highlighters",
              "Spaced active recall with self-testing",
              "Cramming the entire syllabus the night before",
              "Memorizing definitions word-for-word"
            ],
            correctIndex: 1,
            explanation: "Active retrieval practice strengthens neural pathways and memory storage, while re-reading only builds transient familiarity."
          }
        ]
      };
      setProcessedResult(fallbackResult);
      setError("The live AI service is currently unavailable. Displaying high-yield simulated summary, key notes, and testing quiz.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter notes by search query
  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectQuizOption = (qIdx: number, oIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({
      ...prev,
      [qIdx]: oIdx
    }));
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  const glassCardClasses = isDark 
    ? 'backdrop-blur-md bg-zinc-900/40 border border-zinc-800/80 shadow-2xl shadow-black/20 rounded-3xl transition-all duration-300' 
    : isRead
      ? 'backdrop-blur-md bg-[#FAF3E3]/80 border border-[#E2D6BB]/60 shadow-xl shadow-[#3E2A12]/5 rounded-3xl transition-all duration-300'
      : 'backdrop-blur-md bg-white/75 border border-white/50 shadow-xl shadow-indigo-150/10 rounded-3xl transition-all duration-300';

  return (
    <div className="space-y-6">
      
      {/* Upper Navigation Tabs */}
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveSubTab('ai')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all uppercase tracking-wider flex items-center gap-1.5
              ${activeSubTab === 'ai'
                ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/10'
                : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-800'}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Note Study Processor
          </button>
          <button
            onClick={() => setActiveSubTab('digital')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all uppercase tracking-wider flex items-center gap-1.5
              ${activeSubTab === 'digital'
                ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/10'
                : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-800'}`}
          >
            <FileText className="w-3.5 h-3.5" />
            My Digital Notes
          </button>
        </div>

        <div className="text-xs text-zinc-400 italic">
          {activeSubTab === 'ai' ? "Study complex material faster." : "Simple distraction-free editing."}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ==================== SUB-TAB A: AI Note Study Processor ==================== */}
      {/* ========================================================================= */}
      {activeSubTab === 'ai' && (
        <div className="space-y-6">
          {!processedResult && !isProcessing ? (
            /* Input Phase */
            <div className={`${glassCardClasses} p-8 max-w-3xl mx-auto`}>
              
              <div className="flex gap-3 items-center mb-4">
                <Sparkles className="w-6 h-6 text-brand-500" />
                <h3 className="font-sans font-semibold text-lg tracking-tight">Convert Materials into Active Study Blocks</h3>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                Paste raw lectures slides, transcript snippets, or assignment text here. Momentum AI will extract high-yield bullet notes, a serene reading summary, and an active recall testing quiz.
              </p>

              {error && (
                <div className="mb-6 p-4 rounded-xl border bg-red-500/10 border-red-500/20 text-red-500 text-xs flex gap-2.5 items-start animate-fade-in">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="font-semibold block">Analysis Issue</span>
                    <span className="leading-relaxed">{error}</span>
                  </div>
                  <button 
                    onClick={() => setError(null)}
                    className="text-red-400 hover:text-red-600 transition-colors cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <input
                  type="text"
                  value={inputTitle}
                  onChange={(e) => setInputTitle(e.target.value)}
                  placeholder="Topic Title (e.g., Immunology Lecture 1)"
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                />

                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Paste your raw learning content here (slides, book paragraphs, course details)..."
                  rows={8}
                  className={`w-full px-4 py-3 rounded-xl border text-xs outline-none transition-all resize-none
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                />

                <button
                  onClick={handleProcessMaterials}
                  disabled={!inputText.trim()}
                  className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-xs cursor-pointer shadow-sm disabled:opacity-40 transition-all"
                >
                  Analyze & Generate Active Recall Pack
                </button>
              </div>
            </div>
          ) : isProcessing ? (
            /* Loading State */
            <div className="py-24 text-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-brand-500 mx-auto" />
              <div className="space-y-1">
                <h4 className="font-semibold text-sm">Structuring Syllabus Materials</h4>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  Extracting key definitions, organizing bullet maps, and drafting active recall questions with Gemini...
                </p>
              </div>
            </div>
          ) : (
            /* Output Results Dashboard */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Column 1 & 2: Summary & Notes */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Back button */}
                <button
                  onClick={() => {
                    setProcessedResult(null);
                    setInputText('');
                  }}
                  className="text-xs text-brand-500 hover:underline cursor-pointer flex items-center gap-1"
                >
                  ← Analyze New Course Material
                </button>

                {/* Serene Summary (Supports cozy serif Read Mode fonts!) */}
                <div className={`${glassCardClasses} p-8`}>
                  <div className="flex items-center gap-2 mb-4">
                    <BookOpen className="w-5 h-5 text-brand-500" />
                    <h3 className="font-sans font-bold text-lg tracking-tight">AI Serene Summary</h3>
                  </div>
                  <p className={`leading-relaxed text-zinc-800 dark:text-zinc-200
                    ${isRead ? 'font-serif text-lg text-[#3C2E1D]' : 'font-sans text-sm'}`}>
                    {processedResult?.summary}
                  </p>
                </div>

                {/* Key Bullet Nuggets */}
                <div className={`${glassCardClasses} p-8`}>
                  <h3 className="font-sans font-semibold text-base mb-4 flex items-center gap-2">
                    <List className="w-5 h-5 text-indigo-400" />
                    High-Yield Core Notes
                  </h3>
                  <ul className="space-y-3">
                    {processedResult?.quickNotes.map((note, idx) => (
                      <li key={idx} className="flex gap-2.5 items-start text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0 mt-2" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Test Prep Deep Questions */}
                <div className={`${glassCardClasses} p-8`}>
                  <h3 className="font-sans font-semibold text-base mb-4 flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-amber-500" />
                    Recommended Recall Exam Prep Questions
                  </h3>
                  <div className="space-y-3">
                    {processedResult?.importantQuestions.map((q, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-xs border border-zinc-100 dark:border-zinc-800/40">
                        <span className="font-semibold text-brand-500 block mb-1">Deep Prep Q{idx + 1}:</span>
                        <span className="text-zinc-700 dark:text-zinc-300">{q}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Column 3: Active recall Quiz */}
              <div className="space-y-6">
                <div className={`${glassCardClasses} p-6 sticky top-24`}>
                  <h3 className="font-sans font-semibold text-base mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-500" />
                    Active Recall Quiz
                  </h3>

                  <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2">
                    {processedResult?.quiz.map((q, qIdx) => {
                      const selOpt = quizAnswers[qIdx];
                      const isCorrect = q.correctIndex === selOpt;

                      return (
                        <div key={qIdx} className="space-y-2.5 pb-4 border-b border-zinc-100 dark:border-zinc-800/60 last:border-0 last:pb-0">
                          <h4 className="font-medium text-xs text-zinc-800 dark:text-zinc-200">
                            {qIdx + 1}. {q.question}
                          </h4>
                          
                          <div className="space-y-1.5">
                            {q.options.map((opt, oIdx) => {
                              const isSelected = selOpt === oIdx;
                              const showCorrect = quizSubmitted && q.correctIndex === oIdx;

                              let btnStyle = "bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-brand-500";
                              if (quizSubmitted) {
                                if (showCorrect) {
                                  btnStyle = "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-medium";
                                } else if (isSelected) {
                                  btnStyle = "bg-red-500/15 border-red-400 text-red-600 dark:text-red-400";
                                } else {
                                  btnStyle = "opacity-50 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900";
                                }
                              } else if (isSelected) {
                                btnStyle = "border-brand-500 bg-brand-50/20 text-brand-700 dark:text-indigo-400 font-medium";
                              }

                              return (
                                <button
                                  key={oIdx}
                                  onClick={() => handleSelectQuizOption(qIdx, oIdx)}
                                  disabled={quizSubmitted}
                                  className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex justify-between items-center cursor-pointer transition-all ${btnStyle}`}
                                >
                                  <span>{opt}</span>
                                  {quizSubmitted && showCorrect && <Check className="w-4 h-4 text-emerald-500" />}
                                  {quizSubmitted && isSelected && !showCorrect && <X className="w-4 h-4 text-red-500" />}
                                </button>
                              );
                            })}
                          </div>

                          {quizSubmitted && (
                            <p className="p-2.5 rounded-lg bg-indigo-50/20 text-[10px] text-zinc-500 leading-relaxed">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!quizSubmitted ? (
                    <button
                      onClick={() => setQuizSubmitted(true)}
                      disabled={Object.keys(quizAnswers).length < (processedResult?.quiz.length || 0)}
                      className="w-full py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-xs cursor-pointer shadow-sm transition-all mt-6 disabled:opacity-50"
                    >
                      Submit & Check Answers
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="w-full py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-700 text-xs font-semibold cursor-pointer transition-all mt-6"
                    >
                      Retry Challenge
                    </button>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ==================== SUB-TAB B: Distraction-free Notes ==================== */}
      {/* ========================================================================= */}
      {activeSubTab === 'digital' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Note List & Categories Column */}
          <div className={`space-y-4 lg:col-span-1 ${mobileView === 'editor' ? 'hidden lg:block' : 'block'}`}>
            <button
              onClick={() => {
                handleCreateNote();
                setMobileView('editor');
              }}
              className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-500/10 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              New Digital Note
            </button>

            {/* Note search */}
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all
              ${isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-300' : 'bg-white border-indigo-50 text-zinc-600'}`}>
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search note tags..."
                className="bg-transparent border-0 outline-none text-xs w-full"
              />
            </div>

            {/* Note List */}
            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
              {filteredNotes.length === 0 ? (
                <div className="text-center py-8 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 font-sans text-xs">
                  <FileText className="w-5 h-5 mx-auto mb-1.5 opacity-65" />
                  No digital notes found
                </div>
              ) : (
                filteredNotes.map(n => (
                  <div
                    key={n.id}
                    onClick={() => {
                      setSelectedNoteId(n.id);
                      setMobileView('editor');
                    }}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all
                      ${n.id === selectedNoteId
                        ? 'bg-brand-500 border-brand-600 text-white shadow-sm'
                        : isDark
                          ? 'bg-zinc-900/30 border-zinc-800 hover:bg-zinc-900 text-zinc-300'
                          : 'bg-white border-zinc-100 hover:border-indigo-100 hover:bg-zinc-50/50 text-zinc-700'}`}
                  >
                    <h4 className="font-semibold truncate mb-1">{n.title || "Untitled Note"}</h4>
                    <div className="flex justify-between items-center text-[10px] opacity-80">
                      <span>{n.notebook}</span>
                      <span>{new Date(n.lastSaved).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>             {/* Categories & Notebook manager */}
            <div className={`${glassCardClasses} p-4 text-xs`}>
              <h4 className="font-semibold text-zinc-400 mb-2">My Notebooks</h4>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {notebooks.map(nb => (
                  <span
                    key={nb}
                    className={`px-2 py-1 rounded-md text-[10px] border font-medium
                      ${isDark ? 'bg-zinc-900 border-zinc-850 text-zinc-300' : 'bg-indigo-50/25 border-indigo-100 text-brand-700'}`}
                  >
                    {nb}
                  </span>
                ))}
              </div>

              <div className="flex gap-1">
                <input
                  type="text"
                  value={newNotebookName}
                  onChange={(e) => setNewNotebookName(e.target.value)}
                  placeholder="New Notebook..."
                  className={`px-2 py-1 rounded-lg border text-[10px] w-full outline-none
                    ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-200' : 'bg-zinc-50 border-zinc-200'}`}
                />
                <button
                  onClick={handleAddNotebook}
                  className="p-1.5 bg-brand-500 text-white rounded-lg cursor-pointer hover:bg-brand-600"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

          {/* Active Note Editor Column */}
          <div className={`lg:col-span-3 space-y-4 ${mobileView === 'list' ? 'hidden lg:block' : 'block'}`}>
            {selectedNote ? (
              <div className={`${glassCardClasses} p-6 flex flex-col h-[calc(100vh-16rem)]`}>
                
                {/* Mobile Back Button */}
                <div className="lg:hidden mb-4">
                  <button
                    onClick={() => setMobileView('list')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 font-semibold cursor-pointer transition-all bg-zinc-50/50 dark:bg-zinc-900/40"
                  >
                    ← Back to note directory
                  </button>
                </div>

                {/* Save status header */}
                <div className="flex justify-between items-center mb-4 flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedNote.notebook}
                      onChange={(e) => handleUpdateNote('notebook', e.target.value)}
                      className={`px-2 py-1.5 rounded-lg border cursor-pointer outline-none text-[11px] font-medium
                        ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-300' : 'bg-zinc-50 border-zinc-200 text-zinc-700'}`}
                    >
                      {notebooks.map(nb => (
                        <option key={nb} value={nb}>{nb}</option>
                      ))}
                    </select>

                    <span className="text-[10px] text-zinc-400">
                      Modified: {new Date(selectedNote.lastSaved).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => exportNoteToPdf(selectedNote, user?.displayName || 'Syllabus Champion')}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer
                        ${isDark 
                          ? 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-800 text-zinc-300 hover:text-white' 
                          : 'bg-indigo-50/25 border-indigo-100 hover:bg-brand-500 hover:text-white text-zinc-700 hover:border-brand-600'}`}
                      title="Export Note to PDF"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Export PDF
                    </button>

                    {saveStatus === 'saving' && (
                      <span className="text-zinc-400 text-[10px] flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin text-brand-500" />
                        Autosaving...
                      </span>
                    )}
                    {saveStatus === 'saved' && (
                      <span className="text-emerald-500 text-[10px] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Changes Saved
                      </span>
                    )}
                  </div>
                </div>

                {/* Editable Title */}
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => handleUpdateNote('title', e.target.value)}
                  placeholder="Note Title"
                  className={`font-sans font-bold text-xl outline-none border-b border-transparent focus:border-indigo-100 pb-2 mb-4
                    ${isDark ? 'text-zinc-100' : 'text-indigo-950'}`}
                />

                {/* Integrated Rich Text Editor with real-time markdown renderer */}
                <div className="flex-1 min-h-0">
                  <MarkdownEditor
                    content={selectedNote.content}
                    onChange={(val) => handleUpdateNote('content', val)}
                    isDark={isDark}
                    isRead={isRead}
                    textareaId="digital-note-textarea"
                  />
                </div>

              </div>
            ) : (
              <div className={`p-12 rounded-3xl border text-center text-xs text-zinc-400
                ${isDark ? 'bg-zinc-900/10 border-zinc-800' : 'bg-zinc-50/50 border-zinc-100'}`}>
                Select or create a digital note from the left board to begin editing.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
