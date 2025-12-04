import React, { useEffect, useState, useRef } from 'react';
import { PianoKeyProps, PianoExercise, PianoEvaluation, AnalyzedMusicData } from '../types';
import { evaluatePianoPractice, analyzeMusicFile } from '../services/geminiService';

// Constants for frequencies (Expanded Range C3 to C6)
const NOTE_FREQUENCIES: { [key: string]: number } = {
  'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
  'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
  'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
  'C6': 1046.50
};

// Chord Definitions (Intervals in semitones)
const CHORD_TYPES = [
  { label: 'Major', intervals: [0, 4, 7] },
  { label: 'Minor', intervals: [0, 3, 7] },
  { label: '5', intervals: [0, 7] },
  { label: '7', intervals: [0, 4, 7, 10] },
  { label: 'Maj7', intervals: [0, 4, 7, 11] },
  { label: 'm7', intervals: [0, 3, 7, 10] },
  { label: 'Sus2', intervals: [0, 2, 7] },
  { label: 'Sus4', intervals: [0, 5, 7] },
  { label: 'Dim', intervals: [0, 3, 6] },
  { label: 'Aug', intervals: [0, 4, 8] },
];

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Exercise Database
const DEFAULT_EXERCISES: PianoExercise[] = [
  {
    id: 'ex1',
    title: 'Gam Đô Trưởng (C Major Scale)',
    difficulty: 'Beginner',
    description: 'Chơi lần lượt các nốt từ Đồ đến Đố theo thứ tự đi lên.',
    notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
  },
  {
    id: 'ex2',
    title: 'Kìa Con Bướm Vàng (Đoạn đầu)',
    difficulty: 'Beginner',
    description: 'Giai điệu quen thuộc: Đồ Rê Mi Đồ, Đồ Rê Mi Đồ.',
    notes: ['C4', 'D4', 'E4', 'C4', 'C4', 'D4', 'E4', 'C4']
  },
  {
    id: 'ex3',
    title: 'Ode to Joy (Beethoven)',
    difficulty: 'Intermediate',
    description: 'Mi Mi Fa Sol Sol Fa Mi Rê...',
    notes: ['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4', 'C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4']
  },
  {
    id: 'ex4',
    title: 'Hợp âm C - F - G',
    difficulty: 'Intermediate',
    description: 'Rải hợp âm: Đồ Mi Sol (C) - Phà La Đố (F) - Sol Si Rê (G).',
    notes: ['C4', 'E4', 'G4', 'F4', 'A4', 'C5', 'G4', 'B4', 'D5']
  },
  {
    id: 'ex5',
    title: 'Fur Elise (Simplified)',
    difficulty: 'Advanced',
    description: 'Mi Rê# Mi Rê# Mi Si Rê Đố La...',
    notes: ['E5', 'D#5', 'E5', 'D#5', 'E5', 'B4', 'D5', 'C5', 'A4']
  },
  {
    id: 'ex6',
    title: 'Super Mario Theme',
    difficulty: 'Super Hard',
    description: 'Mi Mi Mi Do Mi Sol Sol...',
    notes: ['E5', 'E5', 'E5', 'C5', 'E5', 'G5', 'G4']
  },
  {
    id: 'ex7',
    title: 'Rush E (Intro)',
    difficulty: 'Super Hard',
    description: 'Thử thách ngón tay cực đại: E E E E...',
    notes: ['E4', 'E4', 'E4', 'E4', 'E4', 'E4', 'E4', 'E4', 'G4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'F#4', 'E4']
  }
];

interface ExtendedPianoKeyProps extends PianoKeyProps {
  showLabels: boolean;
  isChordTone?: boolean;
}

const PianoKey: React.FC<ExtendedPianoKeyProps> = ({ note, type, isPressed, onMouseDown, onMouseUp, label, isGuide, showLabels, isChordTone }) => {
  // Realistic 3D Piano Key Styling
  
  // Base classes for structure
  const baseClasses = "relative select-none flex flex-col justify-end items-center cursor-pointer transition-transform duration-75 ease-out";
  
  // White Key Styling
  const whiteKeyStyles = `
    w-12 h-64 z-0 
    bg-gradient-to-b from-white via-slate-50 to-slate-100 
    border-x border-b border-slate-300 rounded-b-lg 
    shadow-[0_4px_5px_rgba(0,0,0,0.1),inset_0_-5px_10px_rgba(0,0,0,0.05)]
    text-slate-400 pb-2
    ${isPressed ? 'translate-y-1 shadow-[0_2px_2px_rgba(0,0,0,0.1),inset_0_-2px_5px_rgba(0,0,0,0.1)] bg-slate-200' : 'hover:bg-white'}
    ${isGuide && !isPressed ? 'bg-yellow-50 shadow-[0_0_15px_rgba(234,179,8,0.5)] border-yellow-200' : ''}
    ${isPressed && isGuide ? '!bg-teal-100' : ''}
    ${isChordTone && !isPressed ? 'bg-blue-50 shadow-[0_0_10px_rgba(59,130,246,0.5)] border-blue-200' : ''}
  `;

  // Black Key Styling
  const blackKeyStyles = `
    w-8 h-40 z-10 -mx-4 absolute top-0
    bg-gradient-to-b from-slate-800 via-black to-black
    border-x border-b border-black rounded-b-md
    shadow-[2px_4px_6px_rgba(0,0,0,0.4),inset_1px_1px_1px_rgba(255,255,255,0.2)]
    text-slate-500 pb-2
    ${isPressed ? 'translate-y-1 shadow-[1px_2px_3px_rgba(0,0,0,0.4)] bg-slate-900' : ''}
    ${isGuide && !isPressed ? 'border-b-4 border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.5)]' : ''}
    ${isChordTone && !isPressed ? 'border-b-4 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}
  `;

  const noteName = note.slice(0, -1); // Remove octave number for display

  return (
    <div
      className={`${baseClasses} ${type === 'white' ? whiteKeyStyles : blackKeyStyles}`}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onTouchStart={(e) => { e.preventDefault(); onMouseDown(); }}
      onTouchEnd={(e) => { e.preventDefault(); onMouseUp(); }}
    >
      {/* Computer Key Label (e.g. "A", "S") */}
      <span className={`text-[9px] font-bold pointer-events-none mb-1 text-slate-300 absolute ${type === 'white' ? 'bottom-8' : 'bottom-6'}`}>
        {label}
      </span>
      
      {/* Guide Dot (Red) - IMPROVED FLASHING */}
      {isGuide && (
         <div className="absolute bottom-12 w-4 h-4 rounded-full bg-red-600 animate-ping pointer-events-none shadow-lg z-50"></div>
      )}
      {isGuide && (
         <div className="absolute bottom-12 w-4 h-4 rounded-full bg-red-500 pointer-events-none shadow-lg z-50"></div>
      )}

      {/* Chord Dot (Blue) */}
      {isChordTone && (
         <div className="absolute bottom-12 w-3 h-3 rounded-full bg-blue-500 pointer-events-none shadow-lg opacity-80"></div>
      )}

      {/* Musical Note Label (e.g. "C", "D#") */}
      {showLabels && (
        <span className={`text-[10px] font-bold pointer-events-none uppercase ${type === 'white' ? 'text-slate-600' : 'text-slate-200'}`}>
          {noteName}
        </span>
      )}
    </div>
  );
};

const VirtualPiano: React.FC = () => {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const oscillators = useRef<Map<string, OscillatorNode>>(new Map());
  const gainNodes = useRef<Map<string, GainNode>>(new Map());
  
  // Audio Nodes References
  const masterGainRef = useRef<GainNode | null>(null);
  const recordDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const backingTrackSourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Practice Mode State
  const [mode, setMode] = useState<'free' | 'practice' | 'analyze'>('free');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Super Hard' | 'Custom'>('Beginner');
  const [exercises, setExercises] = useState<PianoExercise[]>(DEFAULT_EXERCISES);
  const [selectedExercise, setSelectedExercise] = useState<PianoExercise | null>(null);
  const [isRecordingPractice, setIsRecordingPractice] = useState(false);
  const [recordedNotes, setRecordedNotes] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<PianoEvaluation | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const demoIntervalRef = useRef<number | null>(null);

  // Analysis State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzedMusicData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Studio Recording State
  const [isStudioRecording, setIsStudioRecording] = useState(false);
  const [studioAudioBlob, setStudioAudioBlob] = useState<string | null>(null);
  const [isLooping, setIsLooping] = useState(false); // Loop toggle state
  const [backingTrackUrl, setBackingTrackUrl] = useState<string | null>(null);
  const backingAudioRef = useRef<HTMLAudioElement | null>(null);

  // Visuals & Chords State
  const [showNoteLabels, setShowNoteLabels] = useState(true);
  const [chordRoot, setChordRoot] = useState('C');
  const [chordType, setChordType] = useState('Major');
  const [highlightedChordNotes, setHighlightedChordNotes] = useState<string[]>([]);


  useEffect(() => {
    // Initialize AudioContext
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtx({ latencyHint: 'interactive' });
    
    // Create Master Gain
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.5; // Default volume
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    // Create Recording Destination
    const recordDest = ctx.createMediaStreamDestination();
    masterGain.connect(recordDest);
    recordDestRef.current = recordDest;

    setAudioContext(ctx);
    return () => {
      ctx.close();
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    };
  }, []);

  // Update Highlighted Chord Notes whenever selection changes
  useEffect(() => {
    if (mode === 'free') {
      const typeInfo = CHORD_TYPES.find(t => t.label === chordType);
      if (!typeInfo) return;
      
      const rootIndex = NOTES.indexOf(chordRoot);
      const octave = 4; // Default to middle octave for chord visualization
      
      const chordNotes = typeInfo.intervals.map(interval => {
        const noteIndex = rootIndex + interval;
        const noteName = NOTES[noteIndex % 12];
        const noteOctave = octave + Math.floor(noteIndex / 12);
        return `${noteName}${noteOctave}`;
      });
      
      setHighlightedChordNotes(chordNotes);
    } else if (mode !== 'analyze') { // Don't clear if analyzing, we use it for preview
      setHighlightedChordNotes([]);
    }
  }, [chordRoot, chordType, mode]);

  const ensureAudioContext = () => {
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }
  };

  const playNote = (note: string) => {
    ensureAudioContext();
    if (!audioContext || !masterGainRef.current) return;
    
    // Practice Logic
    if (isRecordingPractice && !isPlayingDemo) {
      setRecordedNotes(prev => [...prev, note]);
    }

    // Don't play if already playing (prevent phasing)
    if (oscillators.current.has(note)) return;

    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    // Sound Design
    osc.type = 'triangle'; 
    const freq = NOTE_FREQUENCIES[note] || 440; 
    osc.frequency.setValueAtTime(freq, audioContext.currentTime);

    // Envelope
    gain.gain.setValueAtTime(0, audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, audioContext.currentTime + 0.01); 
    gain.gain.exponentialRampToValueAtTime(0.3, audioContext.currentTime + 0.5); 

    // Route: Osc -> Gain -> MasterGain -> (Destination + Recorder)
    osc.connect(gain);
    gain.connect(masterGainRef.current);

    osc.start();
    
    oscillators.current.set(note, osc);
    gainNodes.current.set(note, gain);
    
    setActiveNotes(prev => new Set(prev).add(note));
  };

  const stopNote = (note: string) => {
    if (!audioContext) return;

    const osc = oscillators.current.get(note);
    const gain = gainNodes.current.get(note);

    if (osc && gain) {
      const stopTime = audioContext.currentTime + 0.2;
      gain.gain.cancelScheduledValues(audioContext.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, stopTime);
      osc.stop(stopTime);
      
      setTimeout(() => {
        oscillators.current.delete(note);
        gainNodes.current.delete(note);
      }, 200);
    }

    setActiveNotes(prev => {
      const next = new Set(prev);
      next.delete(note);
      return next;
    });
  };

  // --- Demo Playback ---
  const toggleDemo = () => {
    if (isPlayingDemo) {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      setIsPlayingDemo(false);
      // Stop all active notes
      activeNotes.forEach(note => stopNote(note));
    } else {
      if (!selectedExercise) return;
      setIsPlayingDemo(true);
      
      let step = 0;
      const speed = selectedExercise.difficulty === 'Super Hard' ? 150 : 400; // Faster for hard

      const playStep = () => {
        if (step >= selectedExercise.notes.length) {
           if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
           setIsPlayingDemo(false);
           return;
        }

        const note = selectedExercise.notes[step];
        playNote(note);
        setTimeout(() => stopNote(note), speed * 0.8); // Stop shortly after start
        step++;
      };

      playStep();
      demoIntervalRef.current = window.setInterval(playStep, speed);
    }
  };

  useEffect(() => {
    return () => {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    };
  }, []);

  // --- Studio Recording Logic ---
  const handleStartStudioRecording = () => {
    if (!recordDestRef.current || !audioContext) return;
    ensureAudioContext();

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(recordDestRef.current.stream);
    
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      setStudioAudioBlob(url);
    };

    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsStudioRecording(true);
    setStudioAudioBlob(null);

    // Play backing track if exists
    if (backingAudioRef.current) {
      backingAudioRef.current.currentTime = 0;
      backingAudioRef.current.play();
    }
  };

  const handleStopStudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsStudioRecording(false);
    }
    if (backingAudioRef.current) {
      if (!isLooping) {
        backingAudioRef.current.pause();
      }
    }
  };

  const handleBackingTrackUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && audioContext && masterGainRef.current) {
      const url = URL.createObjectURL(file);
      setBackingTrackUrl(url);

      // We need to route this audio element into our AudioContext so it gets recorded
      setTimeout(() => {
        if (backingAudioRef.current && !backingTrackSourceRef.current) {
          try {
            const source = audioContext.createMediaElementSource(backingAudioRef.current);
            source.connect(masterGainRef.current);
            backingTrackSourceRef.current = source;
          } catch (err) {
            console.warn("MediaElementSource already connected or error", err);
          }
        }
      }, 100);
    }
  };


  // Keyboard mapping
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      ensureAudioContext();
      const map: {[key: string]: string} = {
        'a': 'C4', 'w': 'C#4', 's': 'D4', 'e': 'D#4', 'd': 'E4', 'f': 'F4', 't': 'F#4',
        'g': 'G4', 'y': 'G#4', 'h': 'A4', 'u': 'A#4', 'j': 'B4', 'k': 'C5',
        'o': 'C#5', 'l': 'D5', 'p': 'D#5', ';': 'E5'
      };
      if (map[e.key]) playNote(map[e.key]);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const map: {[key: string]: string} = {
        'a': 'C4', 'w': 'C#4', 's': 'D4', 'e': 'D#4', 'd': 'E4', 'f': 'F4', 't': 'F#4',
        'g': 'G4', 'y': 'G#4', 'h': 'A4', 'u': 'A#4', 'j': 'B4', 'k': 'C5',
         'o': 'C#5', 'l': 'D5', 'p': 'D#5', ';': 'E5'
      };
      if (map[e.key]) stopNote(map[e.key]);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [audioContext, isRecordingPractice, isPlayingDemo]);

  const generateKeys = () => {
    const keys = [];
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const pcKeyLabels: {[key:string]: string} = {
        'C4': 'A', 'C#4': 'W', 'D4': 'S', 'D#4': 'E', 'E4': 'D', 'F4': 'F', 'F#4': 'T',
        'G4': 'G', 'G#4': 'Y', 'A4': 'H', 'A#4': 'U', 'B4': 'J', 'C5': 'K', 
        'C#5': 'O', 'D5': 'L', 'D#5': 'P', 'E5': ';'
    };

    for (let octave = 3; octave <= 5; octave++) {
      for (const note of notes) {
        const noteName = `${note}${octave}`;
        const isBlack = note.includes('#');
        keys.push({
          note: noteName,
          type: isBlack ? 'black' : 'white',
          label: pcKeyLabels[noteName] || ''
        });
      }
    }
    keys.push({ note: 'C6', type: 'white', label: '' });
    return keys;
  };

  const keys = generateKeys();

  const handleStartPractice = (ex: PianoExercise) => {
    setSelectedExercise(ex);
    setRecordedNotes([]);
    setEvaluation(null);
    setIsRecordingPractice(false);
    if(isPlayingDemo) toggleDemo();
  };

  const toggleRecordingPractice = async () => {
    ensureAudioContext();
    if (isRecordingPractice) {
      setIsRecordingPractice(false);
      if (selectedExercise && recordedNotes.length > 0) {
        setIsEvaluating(true);
        const result = await evaluatePianoPractice(selectedExercise.notes, recordedNotes);
        setEvaluation(result);
        setIsEvaluating(false);
      }
    } else {
      setRecordedNotes([]);
      setEvaluation(null);
      setIsRecordingPractice(true);
      if(isPlayingDemo) toggleDemo(); // Stop demo if starting recording
    }
  };

  const getFilteredExercises = () => {
    return exercises.filter(ex => ex.difficulty === selectedDifficulty);
  };

  const getNextGuideNote = () => {
    if (!selectedExercise) return null;
    if (isPlayingDemo) return null; // Don't show guide during demo, let active key show
    if (recordedNotes.length < selectedExercise.notes.length) {
      return selectedExercise.notes[recordedNotes.length];
    }
    return null;
  };

  const guideNote = getNextGuideNote();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setIsAnalyzing(true);
    const result = await analyzeMusicFile(selectedFile);
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const handleAddToPracticeAndStart = () => {
    if (!analysisResult) return;
    const newExercise: PianoExercise = {
      id: `custom_${Date.now()}`,
      title: analysisResult.title,
      difficulty: 'Custom',
      description: `Được tạo từ phân tích AI: ${analysisResult.description}`,
      notes: analysisResult.notes.filter(n => NOTE_FREQUENCIES[n])
    };
    
    setExercises(prev => [...prev, newExercise]);
    setMode('practice');
    setSelectedDifficulty('Custom');
    setSelectedExercise(newExercise);
    
    // Auto start recording mode for practice
    setRecordedNotes([]);
    setEvaluation(null);
    setIsRecordingPractice(true);

    setSelectedFile(null);
    setPreviewUrl(null);
    setAnalysisResult(null);
    setHighlightedChordNotes([]); // Clear preview highlights
  };

  const handleChordPlay = () => {
    highlightedChordNotes.forEach(note => {
      playNote(note);
      setTimeout(() => stopNote(note), 1000);
    });
  }

  // Preview analyzed note/chord on the piano
  const previewAnalyzedNote = (noteOrChord: string) => {
    // If it's a note (e.g., C4), just play/highlight it
    if (NOTE_FREQUENCIES[noteOrChord]) {
      playNote(noteOrChord);
      setTimeout(() => stopNote(noteOrChord), 800);
      setHighlightedChordNotes([noteOrChord]);
      return;
    }

    // If it looks like a chord (e.g., "C", "Am")
    // Parse it: C, Cm, C7...
    const root = NOTES.find(n => noteOrChord.startsWith(n) && (noteOrChord.length === n.length || !NOTES.includes(noteOrChord.substring(0, n.length + 1)))) || 'C';
    let quality = noteOrChord.substring(root.length);
    if (quality === 'm') quality = 'Minor';
    else if (quality === '') quality = 'Major';
    
    const typeInfo = CHORD_TYPES.find(t => t.label === quality) || CHORD_TYPES.find(t => t.label === 'Major');
    
    if (typeInfo) {
      const rootIndex = NOTES.indexOf(root);
      const octave = 4;
      const chordNotes = typeInfo.intervals.map(interval => {
        const noteIndex = rootIndex + interval;
        const noteName = NOTES[noteIndex % 12];
        const noteOctave = octave + Math.floor(noteIndex / 12);
        return `${noteName}${noteOctave}`;
      });
      setHighlightedChordNotes(chordNotes);
      chordNotes.forEach(n => {
        playNote(n);
        setTimeout(() => stopNote(n), 1000);
      });
    }
  };

  return (
    <div className="w-full flex flex-col xl:flex-row gap-6 p-4 max-w-[1400px] mx-auto">
      
      {/* Control Panel / Sidebar */}
      <div className="w-full xl:w-1/4 bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl h-fit">
        <div className="flex bg-slate-900 p-1 rounded-lg mb-6">
          <button 
            onClick={() => { setMode('free'); setSelectedExercise(null); setRecordedNotes([]); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'free' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Studio
          </button>
          <button 
            onClick={() => setMode('practice')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'practice' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Luyện tập
          </button>
          <button 
            onClick={() => { setMode('analyze'); setSelectedExercise(null); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'analyze' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Phân tích AI
          </button>
        </div>

        {mode === 'analyze' && (
          <div className="space-y-6 animate-fade-in">
             <div className="border-2 border-dashed border-slate-600 rounded-lg p-6 text-center hover:border-teal-500 transition-colors">
               <input 
                 type="file" 
                 ref={fileInputRef}
                 onChange={handleFileChange} 
                 accept="image/*,audio/*,video/*"
                 className="hidden" 
               />
               <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer">
                 <p className="text-sm text-slate-400">
                   {selectedFile ? selectedFile.name : 'Upload file ảnh, mp3, mp4'}
                 </p>
               </div>
             </div>
             {previewUrl && (
               <div className="rounded-lg overflow-hidden bg-slate-900 border border-slate-700">
                  {selectedFile?.type.startsWith('image/') && <img src={previewUrl} alt="Preview" className="w-full h-auto" />}
                  {selectedFile?.type.startsWith('audio/') && <audio src={previewUrl} controls className="w-full" />}
                  {selectedFile?.type.startsWith('video/') && <video src={previewUrl} controls className="w-full" />}
               </div>
             )}
             <button
                onClick={handleAnalyze}
                disabled={!selectedFile || isAnalyzing}
                className={`w-full py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-all
                  ${!selectedFile ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-teal-600 hover:bg-teal-500 text-white'}
                `}
             >
               {isAnalyzing ? 'Đang phân tích...' : 'Phân Tích File'}
             </button>

             {analysisResult && (
               <div className="bg-slate-900 p-4 rounded-lg border border-teal-500/50 animate-fade-in">
                 <h3 className="font-bold text-white text-lg">{analysisResult.title}</h3>
                 <p className="text-xs text-slate-400 italic mb-2">Click vào nốt/hợp âm để xem trên đàn:</p>
                 <div className="flex flex-wrap gap-2 mb-4">
                    {analysisResult.notes.map((note, idx) => (
                      <button 
                        key={idx}
                        onClick={() => previewAnalyzedNote(note)}
                        className="px-2 py-1 bg-slate-800 border border-teal-500/50 rounded text-teal-300 hover:text-white text-xs"
                      >
                        {note}
                      </button>
                    ))}
                    {analysisResult.chords.map((chord, idx) => (
                      <button 
                        key={`c-${idx}`}
                        onClick={() => previewAnalyzedNote(chord)}
                        className="px-2 py-1 bg-slate-800 border border-blue-500/50 rounded text-blue-300 hover:text-white text-xs font-bold"
                      >
                        {chord}
                      </button>
                    ))}
                 </div>
                 <button onClick={handleAddToPracticeAndStart} className="w-full mt-2 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded shadow-lg animate-pulse">
                    Tạo Bài Tập & Bắt Đầu Ngay
                 </button>
               </div>
             )}
          </div>
        )}

        {mode === 'practice' && (
          <div className="space-y-6 animate-fade-in">
             <div className="flex justify-between border-b border-slate-700 pb-2 overflow-x-auto gap-2">
                {(['Beginner', 'Intermediate', 'Advanced', 'Super Hard', 'Custom'] as const).map(level => (
                  <button
                    key={level}
                    onClick={() => { setSelectedDifficulty(level); setSelectedExercise(null); }}
                    className={`text-xs font-bold uppercase tracking-wider pb-2 border-b-2 px-2 whitespace-nowrap transition-colors ${selectedDifficulty === level ? 'text-teal-400 border-teal-400' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
                  >
                    {level === 'Beginner' ? 'Cơ bản' : level === 'Intermediate' ? 'TB' : level === 'Advanced' ? 'Nâng cao' : level === 'Super Hard' ? 'Siêu Khó' : 'Custom'}
                  </button>
                ))}
             </div>

             {!selectedExercise ? (
               <div className="space-y-3 max-h-[400px] overflow-y-auto">
                 {getFilteredExercises().map(ex => (
                    <div 
                      key={ex.id} 
                      onClick={() => handleStartPractice(ex)}
                      className="p-3 bg-slate-700 hover:bg-slate-600 rounded-lg cursor-pointer border border-transparent hover:border-teal-500/50 transition-all"
                    >
                      <h4 className="font-bold text-white">{ex.title}</h4>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ex.description}</p>
                    </div>
                 ))}
               </div>
             ) : (
               <div className="space-y-4">
                 <div className="flex justify-between items-start">
                    <h3 className="font-bold text-white">{selectedExercise.title}</h3>
                    <button onClick={() => { setSelectedExercise(null); if(isPlayingDemo) toggleDemo(); }} className="text-slate-400 hover:text-white text-xs">Đổi</button>
                 </div>
                 
                 <div className="bg-slate-900 p-3 rounded border border-slate-700 font-mono text-sm tracking-widest text-teal-300 break-words">
                   {selectedExercise.notes.join(' - ')}
                 </div>

                 <div className="flex gap-2">
                    <button
                        onClick={toggleDemo}
                        disabled={isRecordingPractice}
                        className={`flex-1 py-3 rounded-lg font-bold transition-all text-xs border border-teal-500/50
                        ${isPlayingDemo 
                            ? 'bg-teal-900/50 text-teal-200 animate-pulse' 
                            : 'bg-slate-700 hover:bg-slate-600 text-teal-300'}
                        `}
                    >
                        {isPlayingDemo ? '■ Dừng Mẫu' : '▶ Nghe Mẫu'}
                    </button>
                    <button
                        onClick={toggleRecordingPractice}
                        disabled={isEvaluating}
                        className={`flex-[2] py-3 rounded-lg font-bold transition-all
                        ${isRecordingPractice ? 'bg-red-600 animate-pulse text-white' : 'bg-teal-600 hover:bg-teal-500 text-white'}
                        ${isEvaluating ? 'opacity-50' : ''}
                        `}
                    >
                        {isEvaluating ? 'Đang chấm điểm...' : isRecordingPractice ? 'Dừng & Chấm' : 'Bắt đầu tập'}
                    </button>
                 </div>

                 {evaluation && (
                   <div className="bg-slate-900 p-4 rounded-lg border border-slate-600 mt-4 animate-fade-in">
                     <div className="flex justify-between mb-2">
                       <span className="text-slate-400 text-xs">Điểm số</span>
                       <span className={`text-xl font-bold ${evaluation.score >= 80 ? 'text-green-400' : 'text-yellow-400'}`}>{evaluation.score}/100</span>
                     </div>
                     <p className="text-white text-xs mb-2">{evaluation.feedback}</p>
                   </div>
                 )}
               </div>
             )}
          </div>
        )}

        {mode === 'free' && (
          <div className="text-center text-slate-400 space-y-4 animate-fade-in">
             
            {/* Chord Library Selector */}
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
              <h3 className="text-teal-400 font-bold mb-3 uppercase tracking-wider text-sm">Thư viện Hợp âm</h3>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1 justify-center">
                   {NOTES.map(n => (
                     <button
                       key={n}
                       onClick={() => setChordRoot(n)}
                       className={`w-8 h-8 rounded text-xs font-bold ${chordRoot === n ? 'bg-teal-600 text-white' : 'bg-slate-800 hover:bg-slate-700'}`}
                     >
                       {n}
                     </button>
                   ))}
                </div>
                <div className="flex flex-wrap gap-1 justify-center">
                   {CHORD_TYPES.map(t => (
                     <button
                       key={t.label}
                       onClick={() => setChordType(t.label)}
                       className={`px-2 py-1 rounded text-[10px] font-bold border ${chordType === t.label ? 'bg-teal-900/50 border-teal-500 text-teal-200' : 'border-slate-700 hover:bg-slate-800'}`}
                     >
                       {t.label}
                     </button>
                   ))}
                </div>
                <div className="mt-2 bg-slate-800 p-2 rounded border border-slate-700">
                  <div className="text-sm font-bold text-white mb-1">{chordRoot} {chordType}</div>
                  <div className="text-xs text-slate-500">Các nốt: <span className="text-blue-400">{highlightedChordNotes.map(n => n.slice(0,-1)).join(' - ')}</span></div>
                  <button 
                    onClick={handleChordPlay}
                    className="mt-2 w-full py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded font-bold"
                  >
                    Nghe Hợp Âm
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
               <h3 className="text-teal-400 font-bold mb-3 uppercase tracking-wider text-sm">Phòng Thu Âm</h3>
               
               {/* Backing Track Input */}
               <div className="mb-4 text-left">
                  <label className="block text-xs text-slate-500 mb-1">Nhạc nền (Beat/Mp3)</label>
                  <input type="file" accept="audio/*" onChange={handleBackingTrackUpload} className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-slate-700 file:text-teal-400 hover:file:bg-slate-600" />
                  {backingTrackUrl && (
                    <audio ref={backingAudioRef} src={backingTrackUrl} controls loop={isLooping} className="w-full mt-2 h-8" />
                  )}
               </div>

               {/* Loop Toggle */}
               <div className="flex items-center gap-2 mb-4 bg-slate-800 p-2 rounded justify-between">
                 <label htmlFor="loopMode" className="text-xs text-slate-300 cursor-pointer select-none font-bold">
                   ♾️ Lặp lại vô hạn (Jam Mode)
                 </label>
                 <div 
                   onClick={() => setIsLooping(!isLooping)}
                   className={`w-10 h-5 rounded-full cursor-pointer relative transition-colors ${isLooping ? 'bg-teal-500' : 'bg-slate-600'}`}
                 >
                   <div className={`w-3 h-3 bg-white rounded-full absolute top-1 transition-all ${isLooping ? 'left-6' : 'left-1'}`}></div>
                 </div>
               </div>

               <div className="flex gap-2">
                 {!isStudioRecording ? (
                   <button 
                    onClick={handleStartStudioRecording}
                    className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold flex items-center justify-center gap-2"
                   >
                     <span className="w-3 h-3 bg-white rounded-full"></span> REC
                   </button>
                 ) : (
                   <button 
                    onClick={handleStopStudioRecording}
                    className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold flex items-center justify-center gap-2 animate-pulse"
                   >
                     <span className="w-3 h-3 bg-red-500 rounded-sm"></span> STOP
                   </button>
                 )}
               </div>

               {studioAudioBlob && (
                 <div className="mt-4 p-3 bg-slate-800 rounded border border-teal-500/30">
                   <p className="text-xs text-teal-300 mb-2 font-bold">
                     {isLooping ? 'Đang phát lặp lại (Jamming...)' : 'Bản thu hoàn tất!'}
                   </p>
                   <audio 
                     src={studioAudioBlob} 
                     controls 
                     autoPlay={isLooping}
                     loop={isLooping}
                     className="w-full h-8 mb-2" 
                   />
                   <a 
                    href={studioAudioBlob} 
                    download={`suon-piano-${Date.now()}.webm`}
                    className="block w-full py-2 bg-teal-700 hover:bg-teal-600 text-white text-xs rounded font-bold"
                   >
                     Tải xuống
                   </a>
                 </div>
               )}
            </div>
            
          </div>
        )}
      </div>

      {/* Piano Display */}
      <div className="flex-1 flex flex-col items-center justify-center p-2 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 min-h-[400px] overflow-hidden">
        <div className="w-full flex justify-between items-center mb-4 px-4">
           <div className="flex items-center gap-2">
             <h2 className="text-2xl font-bold text-white tracking-widest">SUÔN PIANO</h2>
             {isStudioRecording && <span className="animate-pulse text-red-500 text-xs font-bold border border-red-500 px-2 rounded-full">REC ●</span>}
           </div>
           
           <div className="flex items-center gap-4">
             <div className="flex items-center gap-2">
               <label className="text-xs text-slate-400">Hiện nốt nhạc</label>
               <input 
                 type="checkbox" 
                 checked={showNoteLabels} 
                 onChange={(e) => setShowNoteLabels(e.target.checked)}
                 className="accent-teal-500"
               />
             </div>
             <p className="text-slate-500 text-xs hidden sm:block">Scroll ngang để xem thêm phím</p>
           </div>
        </div>
        
        {/* Piano Container with Scroll */}
        <div className="w-full overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-900">
          <div className="relative h-72 flex justify-center min-w-max mx-auto px-10 pt-4 bg-black rounded-lg shadow-inner border-t-8 border-slate-900">
             <div className="absolute top-0 left-0 right-0 h-2 bg-red-900 z-0"></div>
             {keys.map((k) => (
                <PianoKey
                  key={k.note}
                  note={k.note}
                  octave={parseInt(k.note.slice(-1))}
                  type={k.type as 'white' | 'black'}
                  isPressed={activeNotes.has(k.note)}
                  onMouseDown={() => playNote(k.note)}
                  onMouseUp={() => stopNote(k.note)}
                  label={k.label}
                  isGuide={mode === 'practice' && isRecordingPractice && guideNote === k.note}
                  showLabels={showNoteLabels}
                  isChordTone={highlightedChordNotes.includes(k.note)}
                />
             ))}
          </div>
        </div>
        
        <div className="mt-4 text-slate-600 text-[10px] uppercase tracking-widest">
           Sử dụng tai nghe để có trải nghiệm âm thanh tốt nhất
        </div>
      </div>
    </div>
  );
};

export default VirtualPiano;