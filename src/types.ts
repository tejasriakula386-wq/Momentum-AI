export type AppTheme = 'light' | 'dark' | 'read';

export type AppScreen = 'home' | 'tasks' | 'study' | 'notes' | 'rescue' | 'profile';

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl: string;
  dailyGoalHours: number;
  focusTimerMinutes: number;
  streakDays: number;
  totalStudyHours: number;
  tasksOnTimeCount: number;
  // Onboarding & Preferences Fields
  age?: number;
  role?: string; // Student | Working Professional | Teacher | Professor | Other
  gender?: string; // Optional
  currentField?: string; // Computer Science | Engineering | Medical | Business | Other
  currentGoal?: string; // Exam Preparation | Assignments | Projects | Interviews | Deadline Management
  recoveryMobile?: string; // Optional
  preferredStudyHoursPerDay?: number;
  studyTimePreference?: 'morning' | 'afternoon' | 'evening' | 'night';
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  iconName: string; // 'brain' | 'book' | 'zap' | 'star' | 'award'
  unlocked: boolean;
  unlockedAt?: string;
  progress: number; // 0-100
  target: string;
}

export interface Task {
  id: string;
  title: string;
  deadline: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM (optional)
  priority: 'low' | 'medium' | 'high';
  category: string; // 'Exam' | 'Assignment' | 'Project' | 'Interview Prep' | 'Deadline Management';
  progress: number; // 0 - 100
  estimatedHours: number;
  aiSuggestedPriority?: 'low' | 'medium' | 'high';
  aiSuggestionReason?: string;
  completed: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string; // ISO string
  resources?: { title: string; url: string; type: string }[];
  practiceQuestions?: { question: string; options: string[]; answerIndex: number; explanation: string }[];
  attachments?: {
    name: string;
    type: 'image' | 'file';
    mimeType: string;
    url: string;
  }[];
}

export interface DigitalNote {
  id: string;
  title: string;
  content: string;
  notebook: string;
  lastSaved: string; // ISO string;
}

export interface ProcessedNoteResult {
  summary: string;
  quickNotes: string[];
  importantQuestions: string[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export interface RescuePlanResult {
  taskName: string;
  deadline: string;
  remainingTime: string;
  whatToStudy: string[];
  whatToSkip: string[];
  stepByStepPlan: {
    step: number;
    title: string;
    duration: string;
    details: string;
  }[];
  fastestStrategy: string;
  confidenceScore: number; // percentage, e.g. 85
}

export interface StudyRoomSession {
  id: string;
  name: string;
  code: string;
  memberCount: number;
  activeTopic: string;
  timerMinutesLeft: number;
  timerRunning: boolean;
  whiteboardElements: { type: 'path' | 'text'; data: string; color: string }[];
}
