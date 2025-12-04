
export enum AppView {
  DASHBOARD = 'DASHBOARD',
  PIANO = 'PIANO',
  GUITAR = 'GUITAR',
  BASS = 'BASS',
  DRUMS = 'DRUMS',
  CHAT = 'CHAT',
  LESSON = 'LESSON',
  AI_TOOLS = 'AI_TOOLS',
  DIRECTORY = 'DIRECTORY'
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface LessonContent {
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  introduction: string;
  sections: {
    heading: string;
    content: string;
  }[];
  practiceExercise: string;
  quiz: QuizQuestion[];
}

export interface PianoKeyProps {
  note: string;
  octave: number;
  type: 'white' | 'black';
  isPressed: boolean;
  onMouseDown: () => void;
  onMouseUp: () => void;
  label?: string;
  isGuide?: boolean; // Highlight as a guide note
}

export interface PianoExercise {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Super Hard' | 'Custom';
  description: string;
  notes: string[]; // Sequence of notes to play e.g., ["C4", "D4", "E4"]
}

export interface PianoEvaluation {
  score: number; // 0-100
  feedback: string;
  correction: string; // Specific advice on what went wrong
}

export interface AnalyzedMusicData {
  title: string;
  description: string;
  notes: string[];
  chords: string[];
}

export interface AnalyzedDrumData {
  title: string;
  description: string;
  bpm: number;
  pattern: string[];
}

export interface GuitarExercise {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Advanced' | 'Hard' | 'Super Hard' | 'Max Vip Pro' | 'Custom';
  description: string;
  chords: string[]; // Sequence of chords e.g., ["C", "Am", "F", "G"]
}

export interface GuitarEvaluation {
  score: number;
  feedback: string;
  rhythmComment: string;
}

export interface BassExercise {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Super Hard' | 'Custom';
  description: string;
  notes: string[]; // Sequence of notes e.g. ["E1", "E1", "A1", "B1"]
}

export interface BassEvaluation {
  score: number;
  feedback: string;
  grooveComment: string;
}

export interface DrumExercise {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'High' | 'Hard' | 'Custom';
  bpm: number;
  description: string;
  pattern: string[]; // Simplified sequence e.g. ["Kick+HiHat", "Snare", "Kick", "Snare"]
}

export interface DrumEvaluation {
  score: number;
  feedback: string;
  timingComment: string;
}

// --- NEW TYPES FOR WORKSPACE ---
export interface Note {
  id: string;
  title: string;
  content: string;
  date: string;
}

export interface Task {
  id: string;
  time: string;
  task: string;
  status: 'pending' | 'completed';
}

export interface GeneratedFile {
  filename: string;
  content: string;
}

export interface SchedulePlan {
  suggestion: string;
  tasks: Task[];
  saveGeneratedFile?: GeneratedFile; // AI requests to save a new text file
  saveUploadedFile?: boolean; // AI requests to save the file user just uploaded
}

export interface UserFile {
  id: string;
  name: string;
  size: string; // Formatted string e.g. "2.5 MB"
  type: string; // MIME or Extension
  date: string;
  originalFile: File; // The actual file object for downloading
}