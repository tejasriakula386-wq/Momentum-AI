import { useState, useRef, useEffect, ChangeEvent } from 'react';
import { ChatMessage } from '../types';
import { 
  Send, Sparkles, BookOpen, ExternalLink, Loader2, PlayCircle, 
  HelpCircle, Check, X, Users, Camera, Image, Paperclip, 
  RefreshCw, FileText, AlertTriangle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import MomentumGuide from './MomentumGuide';
import StudyRoom from './StudyRoom';

interface StudyViewProps {
  theme: 'light' | 'dark' | 'read';
}

interface Attachment {
  id: string;
  name: string;
  type: 'image' | 'file';
  mimeType: string;
  data: string; // base64 payload
  url: string; // Preview URL
  progress: number; // 0-100 progress
}

export default function StudyView({ theme }: StudyViewProps) {
  const [activeTab, setActiveTab] = useState<'mentor' | 'room'>('mentor');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('momentum-guide-messages');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'welcome',
        sender: 'ai',
        text: "Hello! I am **Momentum Guide**, your professional study companion. Whether you need complex academic concepts simplified, standard roadmap templates structured, or active recall flash drills generated, let me know what you are studying today.",
        timestamp: new Date().toISOString(),
        resources: [
          { title: "Active Recall Study Strategies", url: "https://en.wikipedia.org/wiki/Active_recall", type: "Article" },
          { title: "Calm Mind For Academic Focus", url: "https://www.youtube.com", type: "Video" }
        ]
      }
    ];
  });

  const [userInput, setUserInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  
  // Multimodal State
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Save conversation history to local storage
  useEffect(() => {
    try {
      localStorage.setItem('momentum-guide-messages', JSON.stringify(messages));
    } catch (e) {
      console.error(e);
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'mentor') {
      scrollToBottom();
    }
  }, [messages, isSending, activeTab, isCameraActive]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  // Camera Actions
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError("Camera access denied or unavailable. Please check and grant browser permissions.");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
    setCameraError(null);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        const base64Data = dataUrl.split(',')[1];
        
        const newAttachment: Attachment = {
          id: `camera-${Date.now()}`,
          name: `Snapshot-${new Date().toLocaleTimeString().replace(/\s/g, '')}.jpg`,
          type: 'image',
          mimeType: 'image/jpeg',
          data: base64Data,
          url: dataUrl,
          progress: 100
        };

        setAttachments(prev => [...prev, newAttachment]);
        stopCamera();
      }
    }
  };

  // Photo / File Uploads
  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const existingImages = attachments.filter(a => a.type === 'image');
    if (existingImages.length + files.length > 5) {
      alert("You can upload a maximum of 5 images.");
      return;
    }

    (Array.from(files) as File[]).forEach((file: File) => {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert(`${file.name} is not a supported format. Please upload JPG, PNG, or WEBP.`);
        return;
      }

      const id = `photo-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      
      const newAtt: Attachment = {
        id,
        name: file.name,
        type: 'image',
        mimeType: file.type,
        data: '',
        url: '',
        progress: 10
      };

      setAttachments(prev => [...prev, newAtt]);

      // Simulate progress
      let prg = 10;
      const progressInterval = setInterval(() => {
        prg += 20;
        setAttachments(prev => prev.map(item => item.id === id ? { ...item, progress: Math.min(prg, 100) } : item));
        if (prg >= 100) clearInterval(progressInterval);
      }, 100);

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const base64Data = dataUrl.split(',')[1];
        setAttachments(prev => prev.map(item => item.id === id ? {
          ...item,
          data: base64Data,
          url: dataUrl,
          progress: 100
        } : item));
      };
      reader.readAsDataURL(file);
    });

    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach((file: File) => {
      const allowedExtensions = ['.pdf', '.docx', '.txt', '.ppt', '.pptx'];
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      
      if (!allowedExtensions.includes(fileExtension)) {
        alert(`${file.name} is not supported. Supported file formats: PDF, DOCX, TXT, PPT.`);
        return;
      }

      if (file.size > 15 * 1024 * 1024) {
        alert("Files must be smaller than 15MB.");
        return;
      }

      const id = `file-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      
      let mimeType = file.type;
      if (!mimeType) {
        if (fileExtension === '.pdf') mimeType = 'application/pdf';
        else if (fileExtension === '.txt') mimeType = 'text/plain';
        else mimeType = 'application/octet-stream';
      }

      const newAtt: Attachment = {
        id,
        name: file.name,
        type: 'file',
        mimeType,
        data: '',
        url: '',
        progress: 15
      };

      setAttachments(prev => [...prev, newAtt]);

      // Simulate progress
      let prg = 15;
      const progressInterval = setInterval(() => {
        prg += 25;
        setAttachments(prev => prev.map(item => item.id === id ? { ...item, progress: Math.min(prg, 100) } : item));
        if (prg >= 100) clearInterval(progressInterval);
      }, 120);

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        setAttachments(prev => prev.map(item => item.id === id ? {
          ...item,
          data: base64Data,
          url: URL.createObjectURL(file),
          progress: 100
        } : item));
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Submit flow
  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || userInput).trim();
    const hasReadyAttachments = attachments.length > 0 && attachments.every(a => a.progress === 100);
    
    if (!text && !hasReadyAttachments) return;

    if (!textToSend) setUserInput('');

    // Map attachments to user message
    const msgAttachments = attachments
      .filter(a => a.progress === 100)
      .map(a => ({
        name: a.name,
        type: a.type,
        mimeType: a.mimeType,
        url: a.url
      }));

    // Map payload for API
    const apiAttachments = attachments
      .filter(a => a.progress === 100)
      .map(a => ({
        name: a.name,
        type: a.type,
        mimeType: a.mimeType,
        data: a.data
      }));

    // Reset attachments
    setAttachments([]);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text || `Analyzed uploaded file material: ${msgAttachments.map(a => a.name).join(', ')}`,
      timestamp: new Date().toISOString(),
      attachments: msgAttachments
    };

    setMessages(prev => [...prev, userMsg]);
    setIsSending(true);

    try {
      const response = await fetch('/api/gemini/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.concat(userMsg),
          userMessage: text,
          attachments: apiAttachments
        })
      });

      if (!response.ok) {
        throw new Error("Server responded with error status");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.text || "I've processed your uploaded materials. Let's practice recall challenge questions to test your knowledge.",
        timestamp: new Date().toISOString(),
        resources: data.resources || [],
        practiceQuestions: data.practiceQuestions || []
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error("AI Mentor error:", err);
      const fallbackMsg: ChatMessage = {
        id: `ai-fallback-${Date.now()}`,
        sender: 'ai',
        text: `### 📚 Study Guidance (Simulated Mode)\n\nI was unable to establish a live connection to the Gemini AI server at this moment, but I've assembled a standard academic outline to assist you on **"${text || 'your study material'}"**:\n\n1. **Define Core Terms**: First, map out the fundamental acronyms, equations, or vocabulary.\n2. **Break Down Concepts**: Divide complex theories into smaller modules and study them sequentially.\n3. **Active Application**: Create summary sheets and test your recall using practice prompts.\n\n*Note: To connect the fully live interactive AI experience, ensure your \`GEMINI_API_KEY\` is correctly configured in your project settings.*`,
        timestamp: new Date().toISOString(),
        resources: [
          { title: `${text || 'Study'} Topic Guide (Wikipedia)`, url: "https://wikipedia.org", type: "Article" },
          { title: "Effective Study Techniques & Pomodoro Strategy", url: "https://youtube.com", type: "Video" }
        ],
        practiceQuestions: [
          {
            question: `What is the most effective way to retain knowledge on "${text || 'your study material'}" over long-term study horizons?`,
            options: [
              "Reviewing the material only once before the examination",
              "Leveraging spaced repetition and self-testing active recall",
              "Keeping study notes under your pillow",
              "Highlighting entire textbook chapters in bright colors"
            ],
            answerIndex: 1,
            explanation: "Active recall and spaced reviews strengthen memory retrieval pathways and long-term consolidation."
          }
        ]
      };
      setMessages(prev => [...prev, fallbackMsg]);
    } finally {
      setIsSending(false);
    }
  };

  // Retry submission of last user message
  const handleRetry = async () => {
    const userMsgs = messages.filter(m => m.sender === 'user');
    const lastUserMsg = userMsgs[userMsgs.length - 1];
    if (!lastUserMsg) return;

    setIsSending(true);
    // Remove last error if exists
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (last && (last.id.startsWith('ai-err-') || last.id.startsWith('ai-fallback-'))) {
        return prev.slice(0, -1);
      }
      return prev;
    });

    try {
      const response = await fetch('/api/gemini/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.filter(m => m.id !== lastUserMsg.id && !m.id.startsWith('ai-err-') && !m.id.startsWith('ai-fallback-')),
          userMessage: lastUserMsg.text,
          attachments: [] // retry uses previous text query
        })
      });

      if (!response.ok) {
        throw new Error("Server responded with error status");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.text || "I've structured your analysis details.",
        timestamp: new Date().toISOString(),
        resources: data.resources || [],
        practiceQuestions: data.practiceQuestions || []
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error("AI Mentor retry error:", err);
      const fallbackMsg: ChatMessage = {
        id: `ai-fallback-${Date.now()}`,
        sender: 'ai',
        text: `### 📚 Study Guidance (Simulated Mode)\n\nI was unable to establish a live connection to the Gemini AI server at this moment, but I've assembled a standard academic outline to assist you on **"${lastUserMsg.text || 'your study material'}"**:\n\n1. **Define Core Terms**: First, map out the fundamental acronyms, equations, or vocabulary.\n2. **Break Down Concepts**: Divide complex theories into smaller modules and study them sequentially.\n3. **Active Application**: Create summary sheets and test your recall using practice prompts.\n\n*Note: To connect the fully live interactive AI experience, ensure your \`GEMINI_API_KEY\` is correctly configured in your project settings.*`,
        timestamp: new Date().toISOString(),
        resources: [
          { title: `${lastUserMsg.text || 'Study'} Topic Guide (Wikipedia)`, url: "https://wikipedia.org", type: "Article" },
          { title: "Effective Study Techniques & Pomodoro Strategy", url: "https://youtube.com", type: "Video" }
        ],
        practiceQuestions: [
          {
            question: `What is the most effective way to retain knowledge on "${lastUserMsg.text || 'your study material'}" over long-term study horizons?`,
            options: [
              "Reviewing the material only once before the examination",
              "Leveraging spaced repetition and self-testing active recall",
              "Keeping study notes under your pillow",
              "Highlighting entire textbook chapters in bright colors"
            ],
            answerIndex: 1,
            explanation: "Active recall and spaced reviews strengthen memory retrieval pathways and long-term consolidation."
          }
        ]
      };
      setMessages(prev => [...prev, fallbackMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSuggestClick = (prompt: string) => {
    handleSend(prompt);
  };

  const selectOption = (messageId: string, optionIndex: number) => {
    if (selectedAnswers[messageId] !== undefined) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [messageId]: optionIndex
    }));
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  const glassCardClasses = isDark 
    ? 'backdrop-blur-md bg-zinc-900/40 border border-zinc-800/80 shadow-2xl shadow-black/20 rounded-3xl transition-all duration-300' 
    : isRead
      ? 'backdrop-blur-md bg-[#FAF3E3]/80 border border-[#E2D6BB]/60 shadow-xl shadow-[#3E2A12]/5 rounded-3xl transition-all duration-300'
      : 'backdrop-blur-md bg-white/75 border border-white/50 shadow-xl shadow-indigo-150/10 rounded-3xl transition-all duration-300';

  const renderFormattedText = (rawText: string) => {
    const parts = rawText.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} className="font-semibold text-brand-600 dark:text-indigo-400">{part.slice(2, -2)}</strong>;
      }
      return part;
    }).map((line, i) => {
      return (
        <div key={i} className="whitespace-pre-wrap leading-relaxed mb-1.5 text-zinc-700 dark:text-zinc-200 text-xs md:text-sm">
          {line}
        </div>
      );
    });
  };

  const prompts = [
    "Explain standard deviation simply with examples.",
    "Help me design a 3-day study plan for a computer science exam.",
    "Give me 2 practice recall questions about cell biology.",
    "Explain the active recall study strategy."
  ];

  const hasUserMessages = messages.some(m => m.sender === 'user');

  return (
    <div className="space-y-6">
      
      {/* Upper Navigation Tabs between Mentor Chat & Collaborative Rooms */}
      <div className="flex gap-2 border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
        <button
          onClick={() => setActiveTab('mentor')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all uppercase tracking-wider flex items-center gap-1.5
            ${activeTab === 'mentor'
              ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/10'
              : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-800'}`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI Study Mentor Desk
        </button>
        <button
          onClick={() => setActiveTab('room')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all uppercase tracking-wider flex items-center gap-1.5
            ${activeTab === 'room'
              ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/10'
              : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-800'}`}
        >
          <Users className="w-3.5 h-3.5" />
          Co-Study Rooms
        </button>
      </div>

      {activeTab === 'room' ? (
        <StudyRoom theme={theme} />
      ) : (
        /* Original Mentor chat, augmented with beautiful visual layout and the active Avatar widget! */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Main Chat Stream Container */}
          <div className={`lg:col-span-3 flex flex-col h-[calc(100vh-18rem)] overflow-hidden relative transition-all duration-300 border rounded-3xl backdrop-blur-md shadow-2xl
            ${isDark ? 'bg-zinc-900/35 border-zinc-800/80 shadow-black/20' : isRead ? 'bg-[#FAF3E3]/90 border-[#E2D6BB]/60 shadow-[#3E2A12]/4' : 'bg-white/75 border-white/50 shadow-indigo-150/10'}`}>
            
            {/* Top Mentor Stats Bar */}
            <div className={`p-4 border-b flex justify-between items-center transition-all
              ${isDark ? 'bg-zinc-900/20 border-zinc-800/80' : isRead ? 'bg-[#FAF3E3]/40 border-[#E2D6BB]/40' : 'bg-white/40 border-zinc-150/40'}`}>
              <div className="flex items-center gap-2.5">
                <MomentumGuide status={isSending ? 'thinking' : 'idle'} size="sm" />
                <div>
                  <h3 className="font-sans font-bold text-sm">Momentum Guide</h3>
                  <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Multimodal AI Mentor Active
                  </span>
                </div>
              </div>
              <BookOpen className="w-5 h-5 text-zinc-400" />
            </div>

            {/* Immersive Camera Interface Overlay */}
            <AnimatePresence>
              {isCameraActive && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 bg-zinc-950/95 backdrop-blur-md flex flex-col justify-between p-6 rounded-3xl text-white"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-brand-400">
                      <Camera className="w-4 h-4 animate-pulse" />
                      <span className="font-sans font-bold text-xs uppercase tracking-wider">Momentum Camera Eye</span>
                    </div>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 flex items-center justify-center my-4 relative rounded-2xl overflow-hidden bg-black/40 border border-white/10">
                    {cameraError ? (
                      <div className="p-4 text-center max-w-sm space-y-4">
                        <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
                        <p className="text-xs text-zinc-300 leading-relaxed">{cameraError}</p>
                        <button
                          onClick={startCamera}
                          className="px-4 py-2 bg-brand-500 rounded-xl text-xs font-semibold hover:bg-brand-600 transition-all cursor-pointer"
                        >
                          Retry Access
                        </button>
                      </div>
                    ) : (
                      <>
                        <video 
                          ref={videoRef} 
                          autoPlay 
                          playsInline 
                          className="w-full h-full object-cover rounded-xl"
                        />
                        <div className="absolute inset-0 border border-dashed border-white/15 pointer-events-none m-8 flex items-center justify-center">
                          <div className="w-10 h-10 border border-white/20 rounded-full flex items-center justify-center">
                            <span className="w-1.5 h-1.5 bg-brand-400 rounded-full" />
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex justify-center items-center gap-4">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold cursor-pointer transition-all text-zinc-300"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      disabled={!!cameraError}
                      className="h-14 w-14 rounded-full bg-brand-500 hover:bg-brand-600 border-4 border-white/20 flex items-center justify-center shrink-0 disabled:opacity-40 transition-all cursor-pointer shadow-lg shadow-brand-500/20"
                      title="Capture Frame"
                    >
                      <div className="h-6 w-6 rounded-full bg-white" />
                    </button>
                    <div className="w-16" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Message History Space */}
            <div className={`flex-1 overflow-y-auto p-6 space-y-6 transition-all
              ${isDark ? 'bg-zinc-950/20' : 'bg-zinc-50/15'}`}>
              
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] rounded-2xl p-4 border transition-all text-sm
                    ${msg.sender === 'user'
                      ? `ml-auto border-brand-500/10 ${isDark ? 'bg-brand-600/10 text-brand-300' : 'bg-brand-50/40 text-indigo-950 border-brand-100'}`
                      : `mr-auto border-zinc-100/10 ${isDark ? 'bg-zinc-900/50 text-zinc-200 border-zinc-800' : 'bg-white text-zinc-800 shadow-sm shadow-zinc-100/5 border-zinc-150'}`}`}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    {msg.sender === 'user' ? 'You' : 'Momentum Guide'}
                  </span>

                  <div className={`font-sans leading-relaxed ${isRead ? 'font-serif text-base' : 'text-sm'}`}>
                    {renderFormattedText(msg.text)}
                  </div>

                  {/* Render Message Previews (Sent attachments) */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-zinc-500/10">
                      {msg.attachments.map((att, attIdx) => (
                        <div 
                          key={attIdx} 
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-zinc-500/5 border border-zinc-500/10 max-w-[190px] text-[10px]"
                        >
                          {att.type === 'image' ? (
                            <>
                              <img src={att.url} alt={att.name} className="w-8 h-8 object-cover rounded-lg shrink-0 border border-zinc-500/10" />
                              <span className="truncate text-zinc-500 dark:text-zinc-400 font-medium">{att.name}</span>
                            </>
                          ) : (
                            <>
                              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-brand-500 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="leading-tight truncate flex-1">
                                <p className="font-semibold text-zinc-700 dark:text-zinc-300 truncate">{att.name}</p>
                                <p className="text-[8px] text-zinc-400 uppercase">Document</p>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Retry options if submission failed */}
                  {msg.id.startsWith('ai-err-') && (
                    <button
                      onClick={handleRetry}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/20 hover:bg-red-500/20 text-red-500 hover:text-red-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer w-fit transition-all"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry Analysis
                    </button>
                  )}

                  {msg.practiceQuestions && msg.practiceQuestions.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/60 space-y-4">
                      <span className="text-xs font-semibold text-brand-500 flex items-center gap-1">
                        <HelpCircle className="w-4 h-4" />
                        Recall Challenge Question
                      </span>

                      {msg.practiceQuestions.map((quiz, qIdx) => {
                        const selection = selectedAnswers[msg.id];
                        const isAnswered = selection !== undefined;

                        return (
                          <div key={qIdx} className="space-y-2 bg-zinc-50 dark:bg-zinc-950/20 p-4 rounded-xl border border-zinc-100 dark:border-zinc-800/40">
                            <h4 className="font-medium text-xs text-zinc-800 dark:text-zinc-200">{quiz.question}</h4>
                            
                            <div className="space-y-1.5 pt-1.5">
                              {quiz.options.map((opt, oIdx) => {
                                const isSelected = selection === oIdx;
                                const isCorrect = quiz.answerIndex === oIdx;

                                let buttonStyle = "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-brand-500";
                                if (isAnswered) {
                                  if (isCorrect) {
                                    buttonStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400";
                                  } else if (isSelected) {
                                    buttonStyle = "bg-red-500/10 border-red-400 text-red-600 dark:text-red-400";
                                  } else {
                                    buttonStyle = "opacity-50 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900";
                                  }
                                }

                                return (
                                  <button
                                    key={oIdx}
                                    onClick={() => selectOption(msg.id, oIdx)}
                                    disabled={isAnswered}
                                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs flex justify-between items-center cursor-pointer transition-all ${buttonStyle}`}
                                  >
                                    <span>{opt}</span>
                                    {isAnswered && isCorrect && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                                    {isAnswered && isSelected && !isCorrect && <X className="w-4 h-4 text-red-500 shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>

                            {isAnswered && (
                              <div className="mt-3 p-3 rounded-lg bg-indigo-50/20 text-[11px] text-zinc-500 leading-relaxed border border-indigo-100/10">
                                <span className="font-semibold text-brand-500">Explanation: </span>
                                {quiz.explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {msg.resources && msg.resources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/60 space-y-1.5">
                      <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">Recommended Study Resources</span>
                      <div className="flex flex-wrap gap-2">
                        {msg.resources.map((res, rIdx) => (
                          <a
                            key={rIdx}
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border cursor-pointer transition-all
                              ${isDark 
                                ? 'bg-zinc-900 border-zinc-800 text-indigo-400 hover:bg-zinc-800' 
                                : 'bg-indigo-50/20 border-indigo-100 text-brand-700 hover:bg-indigo-50/40'}`}
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>{res.title} ({res.type})</span>
                            <ExternalLink className="w-3 h-3 text-zinc-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* EMPTY STATE GRID - Rendered if no active user conversation exists yet */}
              {!hasUserMessages && (
                <div className="p-6 border-t border-dashed border-zinc-100 dark:border-zinc-800/40 bg-zinc-500/5 rounded-2xl space-y-4 max-w-xl mx-auto my-6 animate-fade-in">
                  <div className="text-center space-y-1">
                    <h4 className="font-sans font-bold text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                      Momentum Entry Points
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Select an interaction card to start learning with your guide.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    
                    {/* Ask a question */}
                    <button
                      onClick={() => {
                        const el = document.getElementById('chat-text-input');
                        if (el) el.focus();
                      }}
                      className="p-4 rounded-xl border border-zinc-200/60 hover:border-brand-500 dark:border-zinc-800/60 dark:hover:border-indigo-500/40 bg-white/50 dark:bg-zinc-900/40 hover:bg-brand-50/10 dark:hover:bg-indigo-950/15 text-left cursor-pointer transition-all flex gap-3 items-start group"
                    >
                      <div className="p-2 rounded-lg bg-indigo-500/10 text-brand-500 dark:text-indigo-400 group-hover:scale-105 transition-transform">
                        <HelpCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Ask a question</h5>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1">Get step-by-step explanations for math or coding</p>
                      </div>
                    </button>

                    {/* Upload a note */}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="p-4 rounded-xl border border-zinc-200/60 hover:border-brand-500 dark:border-zinc-800/60 dark:hover:border-indigo-500/40 bg-white/50 dark:bg-zinc-900/40 hover:bg-brand-50/10 dark:hover:bg-indigo-950/15 text-left cursor-pointer transition-all flex gap-3 items-start group"
                    >
                      <div className="p-2 rounded-lg bg-indigo-500/10 text-brand-500 dark:text-indigo-400 group-hover:scale-105 transition-transform">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Upload a note</h5>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1">Extract topics, summaries & quizzes from PDF/TXT</p>
                      </div>
                    </button>

                    {/* Take a photo */}
                    <button
                      onClick={startCamera}
                      className="p-4 rounded-xl border border-zinc-200/60 hover:border-brand-500 dark:border-zinc-800/60 dark:hover:border-indigo-500/40 bg-white/50 dark:bg-zinc-900/40 hover:bg-brand-50/10 dark:hover:bg-indigo-950/15 text-left cursor-pointer transition-all flex gap-3 items-start group"
                    >
                      <div className="p-2 rounded-lg bg-indigo-500/10 text-brand-500 dark:text-indigo-400 group-hover:scale-105 transition-transform">
                        <Camera className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Take a photo</h5>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1">Analyze book pages, whiteboards, or handwritings</p>
                      </div>
                    </button>

                    {/* Start learning */}
                    <button
                      onClick={() => handleSend("Suggest a customized active-recall study roadmap for my semester.")}
                      className="p-4 rounded-xl border border-zinc-200/60 hover:border-brand-500 dark:border-zinc-800/60 dark:hover:border-indigo-500/40 bg-white/50 dark:bg-zinc-900/40 hover:bg-brand-50/10 dark:hover:bg-indigo-950/15 text-left cursor-pointer transition-all flex gap-3 items-start group"
                    >
                      <div className="p-2 rounded-lg bg-indigo-500/10 text-brand-500 dark:text-indigo-400 group-hover:scale-105 transition-transform">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Start learning</h5>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1">Initiate continuous testing drills & resources</p>
                      </div>
                    </button>

                  </div>
                </div>
              )}

              {isSending && (
                <div className="flex items-center gap-2 mr-auto bg-zinc-500/5 px-4 py-3 rounded-2xl text-xs text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
                  <span>Momentum Guide is formulating response...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Chat Form Area */}
            <div className={`p-4 border-t transition-all relative
              ${isDark ? 'bg-zinc-900/85 border-zinc-800' : 'bg-white border-zinc-100'}`}>
              
              {/* Selected Previews with simulated upload progress */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 p-2.5 mb-3 bg-zinc-500/5 border border-zinc-500/5 rounded-2xl animate-fade-in transition-all">
                  {attachments.map((att) => (
                    <div 
                      key={att.id}
                      className="relative rounded-xl border border-zinc-200/40 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2 flex items-center gap-2 max-w-[210px] shadow-sm group"
                    >
                      {att.type === 'image' ? (
                        att.progress < 100 ? (
                          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center animate-pulse">
                            <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                          </div>
                        ) : (
                          <img src={att.url} alt={att.name} className="w-10 h-10 object-cover rounded-lg shadow-inner border border-zinc-500/10" />
                        )
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-brand-500 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                      )}

                      <div className="text-[11px] leading-tight truncate flex-1 pr-3">
                        <p className="font-semibold text-zinc-700 dark:text-zinc-200 truncate">{att.name}</p>
                        {att.progress < 100 ? (
                          <div className="w-20 bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                            <div 
                              className="bg-brand-500 h-full transition-all duration-300" 
                              style={{ width: `${att.progress}%` }} 
                            />
                          </div>
                        ) : (
                          <span className="text-[9px] text-emerald-500 font-semibold flex items-center gap-0.5 mt-0.5">
                            <Check className="w-3 h-3" /> Ready
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setAttachments(prev => prev.filter(a => a.id !== att.id))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center cursor-pointer shadow-md text-zinc-500 hover:text-red-500 transition-colors"
                        title="Cancel upload"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="space-y-3"
              >
                {/* Floating, clean, rounded input bar inspired by advanced AI assistants */}
                <div className={`flex flex-col gap-1.5 p-2 rounded-2xl border transition-all
                  ${isDark 
                    ? 'bg-zinc-950/40 border-zinc-800 focus-within:border-brand-500' 
                    : 'bg-zinc-50 border-zinc-200 focus-within:border-brand-500 focus-within:bg-white'}`}
                >
                  {/* Top line input field */}
                  <textarea
                    id="chat-text-input"
                    rows={1}
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    disabled={isSending}
                    placeholder="Ask your guide, capture a book page, or upload lecture PDFs..."
                    className="flex-1 px-3 py-2 bg-transparent text-xs outline-none resize-none leading-relaxed text-zinc-800 dark:text-zinc-100 placeholder-zinc-400"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />

                  {/* Action triggers bar */}
                  <div className="flex justify-between items-center px-1 border-t border-zinc-150/10 dark:border-zinc-800/60 pt-2">
                    
                    <div className="flex items-center gap-1">
                      
                      {/* Invisible Inputs */}
                      <input 
                        ref={photoInputRef}
                        type="file" 
                        accept="image/jpeg,image/png,image/webp" 
                        multiple 
                        className="hidden" 
                        onChange={handlePhotoUpload}
                      />
                      <input 
                        ref={fileInputRef}
                        type="file" 
                        accept=".pdf,.docx,.txt,.ppt,.pptx" 
                        className="hidden" 
                        onChange={handleFileUpload}
                      />

                      {/* Camera Trigger */}
                      <button
                        type="button"
                        onClick={startCamera}
                        disabled={isSending}
                        className="p-2 rounded-xl text-zinc-400 hover:text-brand-500 hover:bg-brand-500/5 dark:hover:bg-indigo-500/5 cursor-pointer transition-all"
                        title="Open Camera View"
                      >
                        <Camera className="w-4 h-4" />
                      </button>

                      {/* Photo Upload Trigger */}
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        disabled={isSending}
                        className="p-2 rounded-xl text-zinc-400 hover:text-brand-500 hover:bg-brand-500/5 dark:hover:bg-indigo-500/5 cursor-pointer transition-all"
                        title="Upload Photo (JPG, PNG, WEBP)"
                      >
                        <Image className="w-4 h-4" />
                      </button>

                      {/* File Upload Trigger */}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSending}
                        className="p-2 rounded-xl text-zinc-400 hover:text-brand-500 hover:bg-brand-500/5 dark:hover:bg-indigo-500/5 cursor-pointer transition-all"
                        title="Upload Notes (PDF, DOCX, TXT, PPT)"
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={isSending || (!userInput.trim() && attachments.length === 0)}
                      className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer shadow-sm shadow-brand-500/10 transition-all font-semibold text-[11px]"
                    >
                      <Send className="w-3.5 h-3.5 mr-1.5" />
                      Send to AI
                    </button>
                  </div>

                </div>
              </form>
            </div>

          </div>

          {/* Right Column: Interactive Avatar Status & Suggestions */}
          <div className="space-y-6 lg:col-span-1">
            
            {/* Soft Circle Guide Banner */}
            <div className={`${glassCardClasses} p-6 text-center flex flex-col items-center justify-center`}>
              <MomentumGuide status={isSending ? 'thinking' : 'idle'} size="lg" />
              <h4 className="font-sans font-bold text-sm text-zinc-800 dark:text-zinc-100 mt-4 leading-none">
                Momentum Guide
              </h4>
              <p className="text-[10px] text-zinc-400 mt-2 leading-relaxed max-w-[180px]">
                Your dedicated AI academic safety mentor. Ask simple questions or upload study materials to kickstart focus.
              </p>
            </div>

            {/* Quick Suggestions Panel */}
            <div className={`${glassCardClasses} p-5 text-xs space-y-3`}>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block mb-2">Prompt Suggestions</span>
              <div className="space-y-2">
                {prompts.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestClick(p)}
                    className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer transition-all duration-300
                      ${isDark 
                        ? 'border-zinc-850 hover:border-indigo-500/50 hover:bg-zinc-800/40 bg-zinc-900/10 text-zinc-300' 
                        : 'border-zinc-200 hover:border-indigo-400/50 hover:bg-indigo-50/25 bg-zinc-50/20 text-zinc-700'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
