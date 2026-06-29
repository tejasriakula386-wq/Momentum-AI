import { useState, useRef, useEffect, MouseEvent, FormEvent, TouchEvent } from 'react';
import { StudyRoomSession, DigitalNote } from '../types';
import { Users, Plus, Timer, Paintbrush, FileText, Send, VideoOff, RefreshCw, LogIn, Sparkles, Play, Pause, Trash2, Check, Share2, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { authService } from '../lib/firebase';
import { 
  syncStudyRooms, 
  saveStudyRoomToDb, 
  syncRoomChats, 
  addRoomChatToDb, 
  syncRoomNotes, 
  addRoomNoteToDb 
} from '../lib/db';

interface StudyRoomProps {
  theme: 'light' | 'dark' | 'read';
}

export default function StudyRoom({ theme }: StudyRoomProps) {
  const [activeRoom, setActiveRoom] = useState<StudyRoomSession | null>(null);
  const [rooms, setRooms] = useState<StudyRoomSession[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Form Inputs
  const [newRoomName, setNewRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [activeTab, setActiveTab] = useState<'whiteboard' | 'notes' | 'timer'>('whiteboard');

  // Room simulation states
  const [chatInput, setChatInput] = useState('');
  const [roomChats, setRoomChats] = useState<Record<string, { sender: string, text: string, time: string }[]>>({
    'room-1': [
      { sender: 'FocusBuddy_42', text: "Let's check the Gram-Schmidt process first.", time: '10:45 AM' },
      { sender: 'StudyFlow_Max', text: 'Agreed, drawing the projection formula on the whiteboard.', time: '10:46 AM' }
    ],
    'room-2': [
      { sender: 'SyllabusQueen', text: "Are we studying BCNF today?", time: '11:15 AM' }
    ]
  });

  const [roomNotes, setRoomNotes] = useState<Record<string, { sender: string, title: string, content: string }[]>>({
    'room-1': [
      { sender: 'FocusBuddy_42', title: 'Orthogonality Theorem', content: 'Two vectors u and v are orthogonal if their dot product is zero. u · v = 0.' }
    ]
  });

  // Sync auth state
  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange((u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const DEFAULT_ROOMS: StudyRoomSession[] = [
    {
      id: 'room-1',
      name: 'Linear Algebra Prep Squad',
      code: 'ALGEBRA-77',
      memberCount: 3,
      activeTopic: 'Vector Orthogonal Bases',
      timerMinutesLeft: 25,
      timerRunning: false,
      whiteboardElements: []
    },
    {
      id: 'room-2',
      name: 'Database Final Sprints',
      code: 'SQL-PRO-25',
      memberCount: 4,
      activeTopic: 'Normal Form Rules',
      timerMinutesLeft: 45,
      timerRunning: false,
      whiteboardElements: []
    }
  ];

  // 1. Sync Study Rooms from DB
  useEffect(() => {
    setLoadingRooms(true);
    const unsubscribe = syncStudyRooms((syncedRooms) => {
      setRooms(syncedRooms);
      setLoadingRooms(false);
      // Keep active room reference synced if it exists
      if (activeRoom) {
        const fresh = syncedRooms.find(r => r.id === activeRoom.id);
        if (fresh) setActiveRoom(fresh);
      }
    }, DEFAULT_ROOMS);
    return () => unsubscribe();
  }, [activeRoom?.id]);

  // 2. Sync Chats for Active Room
  useEffect(() => {
    if (!activeRoom) return;
    const DEFAULT_CHATS = activeRoom.id === 'room-1' ? [
      { sender: 'FocusBuddy_42', text: "Let's check the Gram-Schmidt process first.", time: '10:45 AM' },
      { sender: 'StudyFlow_Max', text: 'Agreed, drawing the projection formula on the whiteboard.', time: '10:46 AM' }
    ] : activeRoom.id === 'room-2' ? [
      { sender: 'SyllabusQueen', text: "Are we studying BCNF today?", time: '11:15 AM' }
    ] : [];

    const unsubscribe = syncRoomChats(activeRoom.id, (chats) => {
      setRoomChats(prev => ({
        ...prev,
        [activeRoom.id]: chats.length > 0 ? chats : DEFAULT_CHATS
      }));
    }, DEFAULT_CHATS);

    return () => unsubscribe();
  }, [activeRoom?.id]);

  // 3. Sync Notes for Active Room
  useEffect(() => {
    if (!activeRoom) return;
    const DEFAULT_NOTES = activeRoom.id === 'room-1' ? [
      { sender: 'FocusBuddy_42', title: 'Orthogonality Theorem', content: 'Two vectors u and v are orthogonal if their dot product is zero. u · v = 0.' }
    ] : [];

    const unsubscribe = syncRoomNotes(activeRoom.id, (notes) => {
      setRoomNotes(prev => ({
        ...prev,
        [activeRoom.id]: notes.length > 0 ? notes : DEFAULT_NOTES
      }));
    }, DEFAULT_NOTES);

    return () => unsubscribe();
  }, [activeRoom?.id]);

  // Sync back to local storage when changed
  useEffect(() => {
    try {
      if (rooms.length > 0) {
        localStorage.setItem('momentum-study-rooms', JSON.stringify(rooms));
      }
    } catch (e) {}
  }, [rooms]);

  useEffect(() => {
    try {
      localStorage.setItem('momentum-study-room-chats', JSON.stringify(roomChats));
    } catch (e) {}
  }, [roomChats]);

  useEffect(() => {
    try {
      localStorage.setItem('momentum-study-room-notes', JSON.stringify(roomNotes));
    } catch (e) {}
  }, [roomNotes]);

  // Canvas drawing ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState('#8B5CF6'); // Brand violet default
  const [drawWidth, setDrawWidth] = useState(3);

  // Pull local digital notes list to share
  const [localNotes, setLocalNotes] = useState<DigitalNote[]>([]);
  useEffect(() => {
    const saved = localStorage.getItem('momentum-tasks-notes'); // Check default notes list
    if (saved) {
      try {
        setLocalNotes(JSON.parse(saved));
      } catch (e) {}
    } else {
      // Fallback
      const savedNotes = localStorage.getItem('momentum-notes');
      if (savedNotes) {
        try { setLocalNotes(JSON.parse(savedNotes)); } catch (e) {}
      }
    }
  }, [activeRoom]);

  // Whiteboard sketch setup
  useEffect(() => {
    if (!activeRoom || activeTab !== 'whiteboard') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI support
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    // Clear & background color setup
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = drawWidth;

    // Redraw existing room whiteboard state if any
    const elements = activeRoom.whiteboardElements;
    if (elements && elements.length > 0) {
      elements.forEach(el => {
        if (el.type === 'path') {
          const coords = JSON.parse(el.data);
          if (coords.length > 0) {
            ctx.beginPath();
            ctx.strokeStyle = el.color;
            ctx.moveTo(coords[0].x, coords[0].y);
            for (let i = 1; i < coords.length; i++) {
              ctx.lineTo(coords[i].x, coords[i].y);
            }
            ctx.stroke();
          }
        }
      });
    }
  }, [activeRoom, activeTab]);

  // Handle active drawing coordinate lists
  const currentPathCoords = useRef<{ x: number; y: number }[]>([]);

  const startDrawing = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.beginPath();
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = drawWidth;
    ctx.moveTo(x, y);
    setIsDrawing(true);
    currentPathCoords.current = [{ x, y }];
  };

  const draw = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    currentPathCoords.current.push({ x, y });
  };

  const startDrawingTouch = (e: TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Prevent default scrolling behaviour on touch devices
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    ctx.beginPath();
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = drawWidth;
    ctx.moveTo(x, y);
    setIsDrawing(true);
    currentPathCoords.current = [{ x, y }];
  };

  const drawTouch = (e: TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    currentPathCoords.current.push({ x, y });
  };

  const endDrawing = () => {
    if (!isDrawing || !activeRoom) return;
    setIsDrawing(false);

    // Save drawn path back to Room whiteboard state
    const newPathElement = {
      type: 'path' as const,
      data: JSON.stringify(currentPathCoords.current),
      color: drawColor
    };

    const updatedElements = [...(activeRoom.whiteboardElements || []), newPathElement];
    
    setActiveRoom(prev => prev ? { ...prev, whiteboardElements: updatedElements } : null);
    setRooms(prev => prev.map(r => r.id === activeRoom.id ? { ...r, whiteboardElements: updatedElements } : r));
  };

  const clearWhiteboard = () => {
    if (!activeRoom) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    setActiveRoom(prev => prev ? { ...prev, whiteboardElements: [] } : null);
    setRooms(prev => prev.map(r => r.id === activeRoom.id ? { ...r, whiteboardElements: [] } : r));
  };

  // Timer Tick Simulation
  const [timerInterval, setTimerInterval] = useState<number | null>(null);

  useEffect(() => {
    if (!activeRoom || !activeRoom.timerRunning) {
      if (timerInterval) {
        clearInterval(timerInterval);
        setTimerInterval(null);
      }
      return;
    }

    const interval = window.setInterval(() => {
      setActiveRoom(prev => {
        if (!prev) return null;
        if (prev.timerMinutesLeft <= 0) {
          // Play finished buzz simulation
          return { ...prev, timerRunning: false, timerMinutesLeft: 25 };
        }
        return { ...prev, timerMinutesLeft: prev.timerMinutesLeft - 1 };
      });
    }, 60000); // Ticks every minute

    setTimerInterval(interval);
    return () => clearInterval(interval);
  }, [activeRoom?.timerRunning]);

  const toggleRoomTimer = () => {
    if (!activeRoom) return;
    const running = !activeRoom.timerRunning;
    const updated = { ...activeRoom, timerRunning: running };
    setActiveRoom(updated);
    setRooms(prev => prev.map(r => r.id === activeRoom.id ? updated : r));
    saveStudyRoomToDb(updated);
  };

  const setPresetTimer = (mins: number) => {
    if (!activeRoom) return;
    const updated = { ...activeRoom, timerMinutesLeft: mins, timerRunning: false };
    setActiveRoom(updated);
    setRooms(prev => prev.map(r => r.id === activeRoom.id ? updated : r));
    saveStudyRoomToDb(updated);
  };

  // Create & Join rooms
  const handleCreateRoom = (e: FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    const code = `${newRoomName.replace(/\s+/g, '-').toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
    const newRoom: StudyRoomSession = {
      id: `room-${Date.now()}`,
      name: newRoomName.trim(),
      code,
      memberCount: 1,
      activeTopic: 'General Deep Study',
      timerMinutesLeft: 25,
      timerRunning: false,
      whiteboardElements: []
    };
    setRooms(prev => [newRoom, ...prev]);
    setActiveRoom(newRoom);
    saveStudyRoomToDb(newRoom);
    setNewRoomName('');
  };

  const handleJoinRoom = (e: FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const found = rooms.find(r => r.code.toLowerCase() === joinCode.trim().toLowerCase());
    if (found) {
      const updated = { ...found, memberCount: found.memberCount + 1 };
      setActiveRoom(updated);
      setRooms(prev => prev.map(r => r.id === found.id ? updated : r));
      saveStudyRoomToDb(updated);
      setJoinCode('');
    } else {
      // Mock join of arbitrary code
      const newRoom: StudyRoomSession = {
        id: `room-${Date.now()}`,
        name: `${joinCode.trim().toUpperCase()} Room`,
        code: joinCode.trim().toUpperCase(),
        memberCount: 2,
        activeTopic: 'Collaborative Notes',
        timerMinutesLeft: 25,
        timerRunning: false,
        whiteboardElements: []
      };
      setRooms(prev => [newRoom, ...prev]);
      setActiveRoom(newRoom);
      saveStudyRoomToDb(newRoom);
      setJoinCode('');
    }
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeRoom) return;
    const chats = roomChats[activeRoom.id] || [];
    const newChat = {
      sender: user?.displayName || 'Syllabus Champion (You)',
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setRoomChats(prev => ({
      ...prev,
      [activeRoom.id]: [...chats, newChat]
    }));
    addRoomChatToDb(activeRoom.id, newChat);
    setChatInput('');
  };

  const handleShareNote = (title: string, content: string) => {
    if (!activeRoom) return;
    const notesList = roomNotes[activeRoom.id] || [];
    const newNote = {
      sender: user?.displayName || 'Syllabus Champion (You)',
      title,
      content
    };
    setRoomNotes(prev => ({
      ...prev,
      [activeRoom.id]: [...notesList, newNote]
    }));
    addRoomNoteToDb(activeRoom.id, newNote);
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  return (
    <div className="space-y-6">
      
      {!activeRoom ? (
        /* Lobby State */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Create & Join Column */}
          <div className="md:col-span-1 space-y-6">
            
            {/* Create Room Form */}
            <div className={`p-6 rounded-3xl border transition-all
              ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-indigo-100/60 shadow-sm shadow-indigo-100/5'}`}>
              <h3 className="font-sans font-bold text-sm flex items-center gap-2 mb-4">
                <Plus className="w-4 h-4 text-brand-500" />
                Create Virtual Study Room
              </h3>
              <form onSubmit={handleCreateRoom} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-zinc-400 font-medium mb-1.5">Study Topic / Room Name</label>
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="e.g., Immunology Final Prep"
                    className={`w-full px-3 py-2 rounded-xl border outline-none transition-all
                      ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-200 focus:border-brand-500' : 'bg-zinc-50 border-zinc-200 focus:border-brand-500 focus:bg-white'}`}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold cursor-pointer shadow-sm transition-all text-[11px] uppercase tracking-wider"
                >
                  Create & Launch Room
                </button>
              </form>
            </div>

            {/* Join Room Form */}
            <div className={`p-6 rounded-3xl border transition-all
              ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-indigo-100/60 shadow-sm shadow-indigo-100/5'}`}>
              <h3 className="font-sans font-bold text-sm flex items-center gap-2 mb-4">
                <LogIn className="w-4 h-4 text-brand-500" />
                Join Existing Study Room
              </h3>
              <form onSubmit={handleJoinRoom} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-zinc-400 font-medium mb-1.5">Room Invitation Code</label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="e.g., ALGEBRA-77"
                    className={`w-full px-3 py-2 rounded-xl border outline-none transition-all
                      ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-200 focus:border-brand-500' : 'bg-zinc-50 border-zinc-200 focus:border-brand-500 focus:bg-white'}`}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900 font-semibold cursor-pointer transition-all text-[11px] uppercase tracking-wider"
                >
                  Join Room
                </button>
              </form>
            </div>

          </div>

          {/* Active Rooms Board Column */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-sans font-bold text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                Active Co-Study Rooms
              </h3>
              <span className="text-xs text-zinc-400">Join to sketch & collaborate</span>
            </div>

            {loadingRooms ? (
              <div className="flex flex-col items-center justify-center py-20 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-2" />
                <p className="text-zinc-500 dark:text-zinc-400 text-xs font-medium animate-pulse">Retrieving virtual rooms...</p>
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl text-zinc-400 dark:text-zinc-500">
                <Users className="w-8 h-8 opacity-65 mb-2" />
                <p className="text-xs font-semibold">No active study rooms</p>
                <p className="text-[10px] opacity-75 mt-0.5">Create a room above to start collaborating!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rooms.map(room => (
                  <div
                    key={room.id}
                    className={`p-5 rounded-2xl border transition-all flex flex-col justify-between h-44
                      ${isDark ? 'bg-zinc-900/30 border-zinc-800 hover:border-zinc-700' : 'bg-white border-zinc-100 hover:border-indigo-100 shadow-sm shadow-zinc-100/10'}`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50/20 border border-indigo-100 text-[9px] font-mono text-brand-600 dark:text-indigo-400 font-semibold">
                          {room.code}
                        </span>
                        <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {room.memberCount} Studying
                        </span>
                      </div>

                      <h4 className="font-bold text-sm tracking-tight truncate text-zinc-800 dark:text-zinc-100">
                      {room.name}
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Topic: <span className="text-zinc-600 dark:text-zinc-300 font-medium">{room.activeTopic}</span>
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveRoom(room)}
                    className="w-full py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-medium text-xs cursor-pointer transition-all text-center mt-4"
                  >
                    Enter Study Space
                  </button>
                </div>
              ))}
            </div>
          )}

            {/* Zero Video Calls Callout Banner */}
            <div className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed
              ${isDark ? 'bg-zinc-950/40 border-zinc-900 text-zinc-400' : 'bg-zinc-50/50 border-zinc-200 text-zinc-500'}`}>
              <VideoOff className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-zinc-700 dark:text-zinc-300">Distraction-Free Protocol Active</span>
                This virtual co-study deck uses zero audio/video streams, prioritizing deep focus, visual canvas sketching, shared timers, and shared lecture summaries.
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* Active Co-Study Space */
        <div className="space-y-6">
          
          {/* Workspace Title bar */}
          <div className="flex justify-between items-center flex-wrap gap-4 border-b border-zinc-100 dark:border-zinc-800/80 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveRoom(null)}
                className="text-xs text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
              >
                ← Exit Room
              </button>
              <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base leading-none text-zinc-800 dark:text-zinc-100">{activeRoom.name}</h3>
                  <span className="px-1.5 py-0.5 rounded bg-brand-50/30 border border-brand-100/50 text-[9px] font-mono font-bold text-brand-600 dark:text-brand-400">
                    {activeRoom.code}
                  </span>
                </div>
                <span className="text-[10px] text-zinc-400 block mt-1">
                  Active topic: {activeRoom.activeTopic} • {activeRoom.memberCount} members connected
                </span>
              </div>
            </div>

            {/* Room Inner Sub Tabs */}
            <div className="flex gap-1 bg-zinc-500/5 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('whiteboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all
                  ${activeTab === 'whiteboard'
                    ? 'bg-brand-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'}`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                Shared Whiteboard
              </button>
              <button
                onClick={() => setActiveTab('notes')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all
                  ${activeTab === 'notes'
                    ? 'bg-brand-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'}`}
              >
                <FileText className="w-3.5 h-3.5" />
                Shared Notes
              </button>
              <button
                onClick={() => setActiveTab('timer')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all
                  ${activeTab === 'timer'
                    ? 'bg-brand-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'}`}
              >
                <Timer className="w-3.5 h-3.5" />
                Group Timer ({activeRoom.timerMinutesLeft}m)
              </button>
            </div>
          </div>

          {/* Room Split Layout: Sub-Tab Work Space vs Live Room Chat */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            
            {/* Left 3-Columns: Interactive Tab Component */}
            <div className="lg:col-span-3">
              <AnimatePresence mode="wait">
                
                {/* A. WHITEBOARD VIEW */}
                {activeTab === 'whiteboard' && (
                  <motion.div
                    key="whiteboard"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="space-y-4"
                  >
                    {/* Controls Bar */}
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div className="flex gap-2 items-center">
                        <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">Palette:</span>
                        {['#8B5CF6', '#EC4899', '#3B82F6', '#10B981', '#EF4444', '#F59E0B'].map(c => (
                          <button
                            key={c}
                            onClick={() => setDrawColor(c)}
                            style={{ backgroundColor: c }}
                            className={`w-6 h-6 rounded-full cursor-pointer transition-all transform hover:scale-110
                              ${drawColor === c ? 'ring-2 ring-offset-2 ring-zinc-400 dark:ring-zinc-600' : ''}`}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-zinc-400">Brush Size:</span>
                          <input
                            type="range"
                            min="1"
                            max="8"
                            value={drawWidth}
                            onChange={(e) => setDrawWidth(parseInt(e.target.value))}
                            className="w-16 accent-brand-500 cursor-pointer"
                          />
                        </div>

                        <button
                          onClick={clearWhiteboard}
                          className="p-1.5 rounded-lg bg-zinc-500/10 hover:bg-zinc-500/20 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 text-xs flex items-center gap-1 cursor-pointer"
                          title="Clear Whiteboard"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear
                        </button>
                      </div>
                    </div>

                    {/* Canvas Target */}
                    <div className={`border rounded-2xl overflow-hidden relative
                      ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50/50 border-zinc-200'}`}>
                      <canvas
                        ref={canvasRef}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={endDrawing}
                        onMouseLeave={endDrawing}
                        onTouchStart={startDrawingTouch}
                        onTouchMove={drawTouch}
                        onTouchEnd={endDrawing}
                        className="w-full h-96 block cursor-crosshair touch-none"
                      />
                      <div className="absolute top-3 left-3 bg-zinc-900/80 text-white text-[9px] font-semibold uppercase tracking-widest px-2 py-1 rounded select-none pointer-events-none">
                        Co-Draw Area
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* B. SHARED NOTES VIEW */}
                {activeTab === 'notes' && (
                  <motion.div
                    key="notes"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-6"
                  >
                    {/* Add note from digital notes */}
                    <div className={`p-5 rounded-2xl border flex flex-col justify-between
                      ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}>
                      <div>
                        <h4 className="font-semibold text-xs uppercase tracking-wider text-zinc-400 mb-3">Share Your Digital Notes</h4>
                        <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                          Push any note from your private cabinet to this group study room so peers can read and edit.
                        </p>

                        {localNotes.length === 0 ? (
                          <div className="text-xs text-zinc-400 italic py-6 text-center">
                            No notes available in your private cabinet. Create notes first.
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {localNotes.map(n => (
                              <div
                                key={n.id}
                                className={`p-3 rounded-xl border text-xs flex justify-between items-center
                                  ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}
                              >
                                <div>
                                  <h5 className="font-bold truncate max-w-xs">{n.title}</h5>
                                  <span className="text-[9px] text-zinc-400">{n.notebook}</span>
                                </div>
                                <button
                                  onClick={() => handleShareNote(n.title, n.content)}
                                  className="px-2 py-1 bg-brand-500 hover:bg-brand-600 text-white rounded text-[10px] font-semibold cursor-pointer"
                                >
                                  Share
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Shared board display */}
                    <div className="space-y-4">
                      <h4 className="font-semibold text-xs uppercase tracking-wider text-zinc-400">Shared Notes Feed</h4>
                      
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {(roomNotes[activeRoom.id] || []).length === 0 ? (
                          <div className="text-xs text-zinc-400 italic text-center py-12">
                            No notes shared yet. Click share to post material.
                          </div>
                        ) : (
                          (roomNotes[activeRoom.id] || []).map((note, idx) => (
                            <div
                              key={idx}
                              className={`p-4 rounded-xl border space-y-2
                                ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}
                            >
                              <div className="flex justify-between items-center text-[10px] text-zinc-400">
                                <span>By {note.sender}</span>
                                <span className="font-semibold text-brand-500">Shared note</span>
                              </div>
                              <h5 className="font-bold text-xs">{note.title}</h5>
                              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                                {note.content}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                  </motion.div>
                )}

                {/* C. SHARED TIMER VIEW */}
                {activeTab === 'timer' && (
                  <motion.div
                    key="timer"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className={`p-8 rounded-2xl border text-center transition-all max-w-md mx-auto
                      ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Group Pomodoro Interval</span>
                    
                    {/* Big Countdown */}
                    <div className="my-8">
                      <span className="font-mono font-bold text-6xl text-brand-500 block leading-none">
                        {String(activeRoom.timerMinutesLeft).padStart(2, '0')}:00
                      </span>
                      <span className="text-xs text-zinc-400 mt-2 block uppercase tracking-widest">
                        {activeRoom.timerRunning ? 'Timer running live' : 'Timer paused'}
                      </span>
                    </div>

                    {/* Presets */}
                    <div className="flex justify-center gap-2 mb-8">
                      {[25, 45, 60].map(m => (
                        <button
                          key={m}
                          onClick={() => setPresetTimer(m)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all
                            ${activeRoom.timerMinutesLeft === m && !activeRoom.timerRunning
                              ? 'border-brand-500 bg-brand-50/10 text-brand-600 dark:text-indigo-400'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300'}`}
                        >
                          {m} Min
                        </button>
                      ))}
                    </div>

                    {/* Timer controls */}
                    <button
                      onClick={toggleRoomTimer}
                      className={`w-full py-2.5 rounded-xl text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all uppercase tracking-wider
                        ${activeRoom.timerRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-brand-500 hover:bg-brand-600'}`}
                    >
                      {activeRoom.timerRunning ? (
                        <>
                          <Pause className="w-4 h-4" />
                          Pause Timer
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          Start Group Focus Session
                        </>
                      )}
                    </button>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>

            {/* Right Column: Live Room Text Chat feed (simulated) */}
            <div className={`p-4 rounded-2xl border flex flex-col justify-between h-[450px]
              ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/5'}`}>
              
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1 mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Study Room Chat
                </span>

                <div className="space-y-3.5 h-[320px] overflow-y-auto pr-1">
                  {(roomChats[activeRoom.id] || []).map((chat, idx) => {
                    const isMe = chat.sender.includes('You');
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between items-center text-[9px] text-zinc-400">
                          <span className={`font-semibold ${isMe ? 'text-brand-500' : 'text-zinc-600 dark:text-zinc-300'}`}>
                            {chat.sender}
                          </span>
                          <span>{chat.time}</span>
                        </div>
                        <p className={`p-2 rounded-lg text-xs leading-normal
                          ${isMe 
                            ? 'bg-brand-50/20 dark:bg-brand-950/20 text-zinc-800 dark:text-zinc-200' 
                            : 'bg-zinc-50 dark:bg-zinc-950/40 text-zinc-600 dark:text-zinc-300'}`}>
                          {chat.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="flex gap-1.5 mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/60">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Send a chat message..."
                  className={`w-full px-2.5 py-1.5 rounded-lg border outline-none text-[11px]
                    ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-200' : 'bg-zinc-50 border-zinc-200'}`}
                />
                <button
                  type="submit"
                  className="p-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg cursor-pointer transition-all shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
