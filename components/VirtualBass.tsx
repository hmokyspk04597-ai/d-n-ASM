import React, { useEffect, useState, useRef } from 'react';
import { BassExercise, BassEvaluation, AnalyzedMusicData } from '../types';
import { evaluateBassPractice, analyzeMusicFile } from '../services/geminiService';

// Bass Frequencies (Standard Tuning E1, A1, D2, G2)
const BASS_STRING_FREQUENCIES = [41.20, 55.00, 73.42, 98.00];

// --- KEYBOARD MAPPING ---
// Maps PC keys to { stringIndex, fretIndex }
const KEYBOARD_MAP: { [key: string]: { s: number, f: number } } = {
  // E String (String 0) - Bottom string visually
  '1': { s: 0, f: 0 }, '2': { s: 0, f: 1 }, '3': { s: 0, f: 2 }, '4': { s: 0, f: 3 }, '5': { s: 0, f: 4 }, '6': { s: 0, f: 5 },
  // A String (String 1)
  'q': { s: 1, f: 0 }, 'w': { s: 1, f: 1 }, 'e': { s: 1, f: 2 }, 'r': { s: 1, f: 3 }, 't': { s: 1, f: 4 }, 'y': { s: 1, f: 5 },
  // D String (String 2)
  'a': { s: 2, f: 0 }, 's': { s: 2, f: 1 }, 'd': { s: 2, f: 2 }, 'f': { s: 2, f: 3 }, 'g': { s: 2, f: 4 }, 'h': { s: 2, f: 5 },
  // G String (String 3) - Top string visually
  'z': { s: 3, f: 0 }, 'x': { s: 3, f: 1 }, 'c': { s: 3, f: 2 }, 'v': { s: 3, f: 3 }, 'b': { s: 3, f: 4 }, 'n': { s: 3, f: 5 }
};

// --- BASS CHORD/ARPEGGIO DATABASE ---
// Mapping for Root positions (Preferred string/fret for Root Note)
// Format: [StringIndex, FretIndex] (0=E, 1=A, 2=D, 3=G)
const ROOT_POSITIONS: { [key: string]: [number, number] } = {
  'E': [0, 0], 'F': [0, 1], 'F#': [0, 2], 'G': [0, 3], 'G#': [0, 4],
  'A': [1, 0], 'A#': [1, 1], 'B': [1, 2], 'C': [1, 3], 'C#': [1, 4],
  'D': [2, 0], 'D#': [2, 1] 
};

// Intervals relative to Root for common Arpeggios
// Format: [semitone_offset]
const CHORD_INTERVALS: { [key: string]: number[] } = {
  'Major': [0, 4, 7, 12],      // Root, 3, 5, 8
  'Minor': [0, 3, 7, 12],      // Root, b3, 5, 8
  '7': [0, 4, 7, 10],          // Root, 3, 5, b7
  'Maj7': [0, 4, 7, 11],       // Root, 3, 5, 7
  'm7': [0, 3, 7, 10],         // Root, b3, 5, b7
  'Dim': [0, 3, 6, 9],         // Root, b3, b5, bb7
  'Aug': [0, 4, 8, 12]         // Root, 3, #5, 8
};

const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const QUALITIES = Object.keys(CHORD_INTERVALS);

const DEFAULT_BASS_EXERCISES: BassExercise[] = [
  {
    id: 'b_easy_1',
    title: 'Nốt Gốc Cơ Bản (Root Notes)',
    difficulty: 'Easy',
    description: 'Chơi các nốt gốc của vòng hợp âm C - G - Am - F.',
    notes: ['C2', 'G1', 'A1', 'F1']
  },
  {
    id: 'b_med_1',
    title: 'Walking Bass Jazz',
    difficulty: 'Medium',
    description: 'Bước đi trên thang âm C Major: C -> D -> E -> F.',
    notes: ['C2', 'D2', 'E2', 'F2']
  },
  {
    id: 'b_hard_1',
    title: 'Slap Bass Groove',
    difficulty: 'Hard',
    description: 'Octave jumping pattern on E string.',
    notes: ['E1', 'E2', 'E1', 'E2', 'G1', 'G2']
  },
  {
    id: 'b_super_1',
    title: 'Hysteria (Muse) - Intro Riff',
    difficulty: 'Super Hard',
    description: 'A string chromatic run: A, B, C, A, G, A...',
    notes: ['A1', 'B1', 'C2', 'A1', 'G1', 'A1', 'E1', 'G1', 'A1', 'E1']
  },
  {
    id: 'b_super_2',
    title: 'YYZ (Rush) - Main Riff',
    difficulty: 'Super Hard',
    description: 'The tritone interval madness (Simplified).',
    notes: ['C2', 'F#2', 'C2', 'F#2', 'A#1', 'E2', 'A#1', 'E2']
  }
];

const VirtualBass: React.FC = () => {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  
  // Audio Nodes
  const masterGainRef = useRef<GainNode | null>(null);
  const recordDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const backingTrackSourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Visual State
  const [activeStrings, setActiveStrings] = useState<number[]>([]);
  const [activeFrets, setActiveFrets] = useState<{stringIdx: number, fret: number}[]>([]); // For click effects

  // Chord State
  const [chordRoot, setChordRoot] = useState('C');
  const [chordQuality, setChordQuality] = useState('Major');
  const [highlightedNotes, setHighlightedNotes] = useState<{stringIdx: number, fret: number, role: string}[]>([]);

  // Practice State
  const [exercises, setExercises] = useState<BassExercise[]>(DEFAULT_BASS_EXERCISES);
  const [mode, setMode] = useState<'free' | 'practice' | 'analyze'>('free');
  const [selectedDifficulty, setSelectedDifficulty] = useState<BassExercise['difficulty']>('Easy');
  const [selectedExercise, setSelectedExercise] = useState<BassExercise | null>(null);
  const [isRecordingPractice, setIsRecordingPractice] = useState(false);
  const [recordedNotes, setRecordedNotes] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<BassEvaluation | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const demoIntervalRef = useRef<number | null>(null);

  // Studio State
  const [isStudioRecording, setIsStudioRecording] = useState(false);
  const [studioAudioBlob, setStudioAudioBlob] = useState<string | null>(null);
  const [isLooping, setIsLooping] = useState(false);
  const [backingTrackUrl, setBackingTrackUrl] = useState<string | null>(null);
  const backingAudioRef = useRef<HTMLAudioElement | null>(null);

  // Analysis State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzedMusicData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Master routing
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.8; // Bass needs to be loud
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    const recordDest = ctx.createMediaStreamDestination();
    masterGain.connect(recordDest);
    recordDestRef.current = recordDest;

    setAudioContext(ctx);
    return () => {
      ctx.close();
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    };
  }, []);

  // Recalculate chord highlights
  useEffect(() => {
    if (mode === 'free') {
        const rootPos = ROOT_POSITIONS[chordRoot] || [1, 3]; // Default to C on A string
        const intervals = CHORD_INTERVALS[chordQuality] || CHORD_INTERVALS['Major'];
        
        const stringBaseSemis = [0, 5, 10, 15];
        const rootAbsVal = stringBaseSemis[rootPos[0]] + rootPos[1];

        const notes: {stringIdx: number, fret: number, role: string}[] = [];
        const roleNames = ['R', '3', '5', '7/8'];

        intervals.forEach((interval, idx) => {
            const targetAbsVal = rootAbsVal + interval;
            // Find best position for this note
            // Prefer positions within fret 0-12
            let bestString = -1;
            let bestFret = -1;
            
            // Simple algorithm: Try to find on strings starting from Root's string upwards
            for (let s = 0; s < 4; s++) {
                const fret = targetAbsVal - stringBaseSemis[s];
                if (fret >= 0 && fret <= 15) { // Range check
                     bestString = s;
                     bestFret = fret;
                     if (s >= rootPos[0]) break; // Prefer going up strings
                }
            }

            if (bestString !== -1) {
                notes.push({ stringIdx: bestString, fret: bestFret, role: roleNames[idx] || '' });
            }
        });
        setHighlightedNotes(notes);
    } else {
        setHighlightedNotes([]);
    }
  }, [chordRoot, chordQuality, mode]);

  const playBassNote = (stringIndex: number, fret: number = 0) => {
    if (!audioContext || !masterGainRef.current) return;
    if (audioContext.state === 'suspended') audioContext.resume();

    const baseFreq = BASS_STRING_FREQUENCIES[stringIndex];
    const freq = baseFreq * Math.pow(2, fret / 12);

    // Record for practice
    const stringNames = ['E', 'A', 'D', 'G'];
    const SEMI_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    // E1 is index 4 if C1 is 0. 
    const baseC1Offset = [4, 9, 14, 19]; 
    
    const absSemi = baseC1Offset[stringIndex] + fret;
    const octave = 1 + Math.floor(absSemi / 12);
    const noteChar = SEMI_NAMES[absSemi % 12];
    const recordedNoteName = `${noteChar}${octave}`;

    if (isRecordingPractice && !isPlayingDemo) {
        setRecordedNotes(prev => [...prev, recordedNoteName]);
    }

    // Synthesis: Sawtooth + Lowpass Filter for "Punchy" Bass sound
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, audioContext.currentTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, audioContext.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.3);

    gain.gain.setValueAtTime(0, audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(0.8, audioContext.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 1.0); // Sustain a bit

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current);

    osc.start();
    osc.stop(audioContext.currentTime + 1.2);

    // String Animation
    setActiveStrings(prev => [...prev, stringIndex]);
    setTimeout(() => {
      setActiveStrings(prev => prev.filter(i => i !== stringIndex));
    }, 150);

    // Fret Press Visual Effect
    const effectId = { stringIdx: stringIndex, fret: fret };
    setActiveFrets(prev => [...prev, effectId]);
    setTimeout(() => {
        setActiveFrets(prev => prev.filter(item => item !== effectId));
    }, 300);
  };

  const playArpeggio = () => {
    highlightedNotes.forEach((note, index) => {
        setTimeout(() => {
            playBassNote(note.stringIdx, note.fret);
        }, index * 400); // 400ms delay between notes
    });
  };
  
  // --- Demo Playback Helper ---
  const parseNoteToPosition = (note: string): {s: number, f: number} | null => {
      // E.g. "C2" -> Find string and fret
      const noteRegex = /^([A-G]#?)(\d)$/;
      const match = note.match(noteRegex);
      if(!match) return null;
      
      const noteName = match[1];
      const octave = parseInt(match[2]);
      
      const SEMI_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const noteIndex = SEMI_NAMES.indexOf(noteName);
      if(noteIndex === -1) return null;
      
      // Absolute semitone value from C1 (C1 = 0)
      const absVal = (octave - 1) * 12 + noteIndex;
      
      // Base offsets for strings: E1=4, A1=9, D2=14, G2=19
      const stringOffsets = [4, 9, 14, 19];
      
      // Heuristic: Prefer lower strings for higher frets? Or just first valid fit.
      // Let's prefer standard positions (fret 0-5)
      for(let s=0; s<4; s++) {
          const fret = absVal - stringOffsets[s];
          if(fret >= 0 && fret <= 20) {
              return { s, f: fret };
          }
      }
      return null;
  };

  const toggleDemo = () => {
    if (isPlayingDemo) {
        if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
        setIsPlayingDemo(false);
    } else {
        if (!selectedExercise) return;
        setIsPlayingDemo(true);
        let step = 0;
        const speed = selectedExercise.difficulty === 'Super Hard' ? 200 : 500;

        const playStep = () => {
            if (step >= selectedExercise.notes.length) {
                if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
                setIsPlayingDemo(false);
                return;
            }
            
            const note = selectedExercise.notes[step];
            const pos = parseNoteToPosition(note);
            if (pos) {
                playBassNote(pos.s, pos.f);
            }
            step++;
        };
        
        playStep();
        demoIntervalRef.current = window.setInterval(playStep, speed);
    }
  };

  useEffect(() => {
      return () => {
          if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      }
  }, []);

  // Keyboard Mapping Logic
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      // Check for mapped bass note
      if (KEYBOARD_MAP[key]) {
        const { s, f } = KEYBOARD_MAP[key];
        playBassNote(s, f);
      }
      
      if (key === ' ' && mode === 'free') {
        e.preventDefault();
        playArpeggio();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audioContext, isRecordingPractice, highlightedNotes, mode, isPlayingDemo]);

   // --- Studio Recording Logic ---
   const handleStartStudioRecording = () => {
    if (!recordDestRef.current || !audioContext) return;
    if (audioContext.state === 'suspended') audioContext.resume();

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

        setTimeout(() => {
        if (backingAudioRef.current && !backingTrackSourceRef.current) {
            try {
            const source = audioContext.createMediaElementSource(backingAudioRef.current);
            source.connect(masterGainRef.current);
            backingTrackSourceRef.current = source;
            } catch (err) {
            console.warn(err);
            }
        }
        }, 100);
    }
  };

  const toggleRecordingPractice = async () => {
    if (isRecordingPractice) {
      setIsRecordingPractice(false);
      if (selectedExercise && recordedNotes.length > 0) {
        setIsEvaluating(true);
        const result = await evaluateBassPractice(selectedExercise.notes, recordedNotes);
        setEvaluation(result);
        setIsEvaluating(false);
      }
    } else {
      setRecordedNotes([]);
      setEvaluation(null);
      setIsRecordingPractice(true);
      if (isPlayingDemo) toggleDemo(); // Stop demo
    }
  };

  // Analysis Handlers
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
    const newExercise: BassExercise = {
      id: `custom_b_${Date.now()}`,
      title: analysisResult.title,
      difficulty: 'Custom',
      description: `Phân tích AI: ${analysisResult.description}`,
      notes: analysisResult.notes
    };
    setExercises(prev => [...prev, newExercise]);
    setMode('practice');
    setSelectedDifficulty('Custom');
    setSelectedExercise(newExercise);
    
    // Auto start
    setRecordedNotes([]);
    setEvaluation(null);
    setIsRecordingPractice(true);

    setSelectedFile(null);
    setPreviewUrl(null);
    setAnalysisResult(null);
  };

  // NEW: Visualize a single note from analysis result on the fretboard
  const previewNote = (note: string) => {
    const pos = parseNoteToPosition(note);
    if(pos) {
      playBassNote(pos.s, pos.f);
    }
  };

  const filteredExercises = exercises.filter(ex => ex.difficulty === selectedDifficulty);

  // Helper for Guide Notes
  const getNextGuideNotePos = () => {
      if (!selectedExercise || !isRecordingPractice || isPlayingDemo) return null;
      if (recordedNotes.length < selectedExercise.notes.length) {
          const note = selectedExercise.notes[recordedNotes.length];
          return parseNoteToPosition(note);
      }
      return null;
  };
  const guidePos = getNextGuideNotePos();

  return (
    <div className="w-full flex flex-col md:flex-row gap-6 p-4 max-w-7xl mx-auto">
      
      {/* Sidebar Controls */}
      <div className="w-full md:w-1/3 bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl h-fit">
        <div className="flex bg-slate-900 p-1 rounded-lg mb-6">
          <button 
            onClick={() => { setMode('free'); setSelectedExercise(null); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'free' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Studio
          </button>
          <button 
            onClick={() => setMode('practice')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'practice' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Luyện tập
          </button>
           <button 
            onClick={() => { setMode('analyze'); setSelectedExercise(null); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'analyze' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Phân tích AI
          </button>
        </div>

        {mode === 'analyze' && (
          <div className="space-y-6 animate-fade-in">
             <div className="border-2 border-dashed border-slate-600 rounded-lg p-6 text-center hover:border-indigo-500 transition-colors">
               <input 
                 type="file" 
                 ref={fileInputRef}
                 onChange={handleFileChange} 
                 accept="image/*,audio/*,video/*"
                 className="hidden" 
               />
               <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer">
                 <p className="mt-1 text-sm text-slate-400">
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
                  ${!selectedFile ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}
                `}
             >
               {isAnalyzing ? 'Đang phân tích...' : 'Phân Tích Bass Line'}
             </button>

             {analysisResult && (
               <div className="bg-slate-900 p-4 rounded-lg border border-indigo-500/50 animate-fade-in">
                 <h3 className="font-bold text-white text-lg">{analysisResult.title}</h3>
                 <p className="text-xs text-slate-400 italic mb-2">Click vào nốt để xem vị trí bấm:</p>
                 <div className="flex flex-wrap gap-2 mb-4">
                    {analysisResult.notes.map((note, idx) => (
                      <button 
                        key={idx}
                        onClick={() => previewNote(note)}
                        className="px-3 py-1 bg-slate-800 hover:bg-indigo-600 border border-indigo-500/50 rounded text-indigo-300 hover:text-white text-xs font-bold transition-colors font-mono"
                      >
                        {note}
                      </button>
                    ))}
                 </div>
                 <button onClick={handleAddToPracticeAndStart} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded shadow-lg animate-pulse">Tạo Bài Tập & Bắt Đầu Ngay</button>
               </div>
             )}
          </div>
        )}

        {mode === 'practice' && (
          <div className="space-y-4 animate-fade-in">
             <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
               {(['Easy', 'Medium', 'Hard', 'Super Hard', 'Custom'] as const).map(d => (
                 <button 
                  key={d} 
                  onClick={() => { setSelectedDifficulty(d); setSelectedExercise(null); }}
                  className={`px-3 py-1 text-xs rounded-full border whitespace-nowrap ${selectedDifficulty === d ? 'bg-indigo-900/50 border-indigo-500 text-indigo-200' : 'border-slate-600 text-slate-400'}`}
                 >
                   {d === 'Super Hard' ? 'Siêu Khó' : d}
                 </button>
               ))}
             </div>

             {!selectedExercise ? (
               <div className="space-y-2 max-h-[400px] overflow-y-auto">
                 {filteredExercises.map(ex => (
                   <div key={ex.id} onClick={() => setSelectedExercise(ex)} className="p-3 bg-slate-700 hover:bg-slate-600 rounded cursor-pointer border-l-4 border-indigo-500/50 hover:border-indigo-500">
                     <h4 className="font-bold text-white">{ex.title}</h4>
                     <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ex.description}</p>
                   </div>
                 ))}
               </div>
             ) : (
               <div className="space-y-4">
                 <div className="flex justify-between items-start">
                   <h3 className="font-bold text-lg text-white">{selectedExercise.title}</h3>
                   <button onClick={() => { setSelectedExercise(null); if(isPlayingDemo) toggleDemo(); }} className="text-xs text-slate-400 underline">Đổi bài</button>
                 </div>
                 
                 <div className="bg-slate-900 p-3 rounded border border-slate-700 text-xs font-mono text-indigo-300 break-words">
                   {selectedExercise.notes.join(' -> ')}
                 </div>

                 <div className="flex gap-2">
                    <button
                        onClick={toggleDemo}
                        disabled={isRecordingPractice}
                        className={`flex-1 py-3 rounded-lg font-bold transition-all text-xs border border-indigo-500/50
                        ${isPlayingDemo 
                            ? 'bg-indigo-900/50 text-indigo-200 animate-pulse' 
                            : 'bg-slate-700 hover:bg-slate-600 text-indigo-300'}
                        `}
                    >
                        {isPlayingDemo ? '■ Dừng Mẫu' : '▶ Nghe Mẫu'}
                    </button>
                    <button
                        onClick={toggleRecordingPractice}
                        disabled={isEvaluating}
                        className={`flex-[2] py-3 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2
                        ${isRecordingPractice ? 'bg-red-600 animate-pulse text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}
                        `}
                    >
                        {isEvaluating ? 'AI Đang Chấm...' : isRecordingPractice ? 'Dừng & Chấm Điểm' : 'Bắt Đầu Bài Tập'}
                    </button>
                 </div>

                  {evaluation && (
                    <div className="bg-slate-900 p-4 rounded-lg border border-slate-600 animate-fade-in">
                       <div className="flex justify-between items-center mb-2">
                         <span className="text-slate-400 text-sm">Điểm số</span>
                         <span className={`text-2xl font-bold ${evaluation.score > 80 ? 'text-green-400' : 'text-indigo-400'}`}>{evaluation.score}/100</span>
                       </div>
                       <p className="text-white text-sm mb-2">{evaluation.feedback}</p>
                    </div>
                  )}
               </div>
             )}
          </div>
        )}
        
        {mode === 'free' && (
           <div className="text-slate-400 text-sm space-y-4 animate-fade-in">
             
             {/* CHORD LIBRARY UI */}
             <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
               <h3 className="text-indigo-400 font-bold mb-3 uppercase tracking-wider text-sm">Thư viện Hợp âm Bass</h3>
               <div className="space-y-3">
                 <div className="flex flex-wrap gap-1 justify-center">
                    {ROOTS.map(n => (
                      <button
                        key={n}
                        onClick={() => setChordRoot(n)}
                        className={`w-8 h-8 rounded text-xs font-bold ${chordRoot === n ? 'bg-indigo-600 text-white' : 'bg-slate-800 hover:bg-slate-700'}`}
                      >
                        {n}
                      </button>
                    ))}
                 </div>
                 <div className="flex flex-wrap gap-1 justify-center">
                    {QUALITIES.map(q => (
                      <button
                        key={q}
                        onClick={() => setChordQuality(q)}
                        className={`px-2 py-1 rounded text-[10px] font-bold border ${chordQuality === q ? 'bg-indigo-900/50 border-indigo-500 text-indigo-200' : 'border-slate-700 hover:bg-slate-800'}`}
                      >
                        {q}
                      </button>
                    ))}
                 </div>
                 <button 
                    onClick={playArpeggio}
                    className="w-full py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded shadow-lg mt-2 flex items-center justify-center gap-2"
                 >
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                   Chơi Arpeggio (Space)
                 </button>
               </div>
             </div>

             {/* STUDIO UI */}
             <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h3 className="text-indigo-400 font-bold mb-3 uppercase tracking-wider text-sm">Phòng Thu</h3>
                
                <div className="mb-4 text-left">
                  <label className="block text-xs text-slate-500 mb-1">Nhạc nền (Beat)</label>
                  <input type="file" accept="audio/*" onChange={handleBackingTrackUpload} className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-slate-700 file:text-indigo-400 hover:file:bg-slate-600" />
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
                   className={`w-10 h-5 rounded-full cursor-pointer relative transition-colors ${isLooping ? 'bg-indigo-500' : 'bg-slate-600'}`}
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
                 <div className="mt-4 p-3 bg-slate-800 rounded border border-indigo-500/30">
                   <p className="text-xs text-indigo-300 mb-2 font-bold">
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
                    download={`suon-bass-${Date.now()}.webm`}
                    className="block w-full py-2 bg-indigo-700 hover:bg-indigo-600 text-white text-xs rounded font-bold text-center"
                   >
                     Tải xuống
                   </a>
                 </div>
               )}
             </div>
             
             <div className="bg-slate-900 p-3 rounded border border-slate-600">
                <p className="font-bold text-white mb-2">Phím tắt:</p>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-slate-700 p-1 rounded">1-6: E String</div>
                  <div className="bg-slate-700 p-1 rounded">Q-Y: A String</div>
                  <div className="bg-slate-700 p-1 rounded">A-H: D String</div>
                  <div className="bg-slate-700 p-1 rounded">Z-N: G String</div>
                </div>
             </div>
           </div>
        )}
      </div>

      {/* Main Bass Visualizer */}
      <div className="flex-1 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 flex flex-col items-center justify-center p-8 select-none relative overflow-hidden">
        <h2 className="absolute top-6 left-6 text-3xl font-bold text-white/10 uppercase tracking-[0.5em]">Bass Guitar</h2>
        {isStudioRecording && <span className="absolute top-6 right-6 animate-pulse text-red-500 text-xs font-bold border border-red-500 px-2 rounded-full z-50 bg-black/50">REC ●</span>}
        
        {/* Chord Info Display Overlay */}
        {mode === 'free' && (
           <div className="absolute top-6 left-1/2 -translate-x-1/2 text-center pointer-events-none">
              <div className="text-4xl font-bold text-white tracking-tighter drop-shadow-lg">
                {chordRoot}<span className="text-indigo-400 text-3xl">{chordQuality}</span>
              </div>
              <div className="text-xs text-slate-500 tracking-widest mt-1">ARPEGGIO VISUALIZER</div>
           </div>
        )}

        {/* Fretboard */}
        <div className="w-full max-w-4xl h-64 bg-stone-900 rounded-lg border-4 border-stone-700 relative shadow-2xl flex flex-col justify-evenly py-6 px-10 overflow-hidden">
          
          {/* Wood Grain Texture */}
          <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #000 10px, #000 20px)'}}></div>

          {/* Frets (Visual Lines) */}
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => (
            <div key={i} className="absolute top-0 bottom-0 w-1 bg-stone-500 shadow-[1px_0_2px_rgba(0,0,0,0.5)] z-0" style={{ left: `${i * 8}%` }}></div>
          ))}

          {/* Strings */}
          {[3, 2, 1, 0].map((stringIdx) => {
             // 0=E, 1=A, 2=D, 3=G.
             const visualStringIdx = 3 - stringIdx;
             const isActive = activeStrings.includes(stringIdx);
             const thickness = (stringIdx + 2) * 2; 

             // Get key hints for open strings
             const openKeyHint = Object.entries(KEYBOARD_MAP).find(([k, v]) => v.s === stringIdx && v.f === 0)?.[0].toUpperCase();

             return (
               <div key={stringIdx} className="relative w-full h-10 flex items-center group z-10">
                 {/* The String */}
                 <div 
                   className={`w-full transition-all duration-75 rounded-full relative
                     ${isActive ? 'bg-indigo-300 shadow-[0_0_15px_rgba(129,140,248,1)] translate-y-[1px]' : 'bg-stone-400 shadow-[0_4px_4px_rgba(0,0,0,0.5)] group-hover:bg-stone-300'}
                   `}
                   style={{ height: `${thickness}px` }}
                 ></div>
                 
                 {/* Open String Trigger Area (Left side) */}
                 <div 
                   onClick={() => playBassNote(stringIdx, 0)}
                   className="absolute -left-10 w-10 h-10 flex flex-col items-center justify-center text-stone-500 font-bold font-mono cursor-pointer hover:text-white"
                 >
                   <span>{['E', 'A', 'D', 'G'][stringIdx]}</span>
                   <span className="text-[9px] text-stone-600">({openKeyHint})</span>
                 </div>

                 {/* Fret Triggers (Invisible Click Areas) */}
                 {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(fret => {
                    const isPressing = activeFrets.some(af => af.stringIdx === stringIdx && af.fret === fret);
                    const isHighlighted = highlightedNotes.find(n => n.stringIdx === stringIdx && n.fret === fret);
                    
                    // GUIDE LOGIC
                    const isGuide = guidePos && guidePos.s === stringIdx && guidePos.f === fret;

                    // Find key hint for this specific fret
                    const keyHint = Object.entries(KEYBOARD_MAP).find(([k, v]) => v.s === stringIdx && v.f === fret)?.[0].toUpperCase();

                    return (
                        <div 
                        key={fret}
                        onClick={() => playBassNote(stringIdx, fret)}
                        className="absolute h-full cursor-pointer hover:bg-white/5 top-0 flex items-center justify-center group/fret"
                        style={{ left: `${(fret-1) * 8}%`, width: '8%' }}
                        >
                        {/* Key Hint (Shown on hover or always low opacity) */}
                        {keyHint && (
                          <span className="absolute bottom-1 text-[8px] text-stone-600 group-hover/fret:text-stone-300 font-mono transition-colors opacity-50">
                            {keyHint}
                          </span>
                        )}

                        {/* Guide Dot (Flashing for practice) */}
                        {isGuide && (
                            <div className="absolute w-6 h-6 rounded-full bg-red-600 border-2 border-white animate-ping flex items-center justify-center pointer-events-none z-20"></div>
                        )}
                        {isGuide && (
                            <div className="absolute w-4 h-4 rounded-full bg-red-500 border border-white flex items-center justify-center pointer-events-none z-25"></div>
                        )}

                        {/* Fret Highlight (Visual Feedback for Chord/Arpeggio) */}
                        {isHighlighted && (
                            <div className="absolute w-6 h-6 rounded-full border-2 border-indigo-500/50 flex items-center justify-center bg-indigo-900/40 pointer-events-none animate-pulse">
                                <span className="text-[9px] font-bold text-indigo-200">{isHighlighted.role}</span>
                            </div>
                        )}

                        {/* Press Effect (Click/Play Feedback) */}
                        {isPressing && (
                            <div className="absolute w-8 h-8 bg-indigo-400 rounded-full animate-ping opacity-75 pointer-events-none mix-blend-screen shadow-[0_0_20px_rgba(255,255,255,0.8)]"></div>
                        )}
                        {isPressing && (
                             <div className="absolute w-4 h-4 bg-white rounded-full pointer-events-none shadow-[0_0_10px_white]"></div>
                        )}
                        </div>
                    );
                 })}

               </div>
             )
          })}

          {/* Inlay Dots */}
          <div className="absolute top-1/2 left-[20%] w-4 h-4 rounded-full bg-stone-700/80 transform -translate-y-1/2 shadow-inner border border-black/20"></div>
          <div className="absolute top-1/2 left-[36%] w-4 h-4 rounded-full bg-stone-700/80 transform -translate-y-1/2 shadow-inner border border-black/20"></div>
          <div className="absolute top-1/2 left-[52%] w-4 h-4 rounded-full bg-stone-700/80 transform -translate-y-1/2 shadow-inner border border-black/20"></div>
          <div className="absolute top-1/2 left-[68%] w-4 h-4 rounded-full bg-stone-700/80 transform -translate-y-1/2 shadow-inner border border-black/20"></div>
          <div className="absolute top-1/4 left-[92%] w-4 h-4 rounded-full bg-stone-700/80 transform -translate-y-1/2 shadow-inner border border-black/20"></div>
          <div className="absolute bottom-1/4 left-[92%] w-4 h-4 rounded-full bg-stone-700/80 transform translate-y-1/2 shadow-inner border border-black/20"></div>
        </div>

        <div className="mt-8 text-slate-500 text-sm">
          Click vào dây hoặc dùng phím để chơi. Các ký tự nhỏ trên dây là phím tắt tương ứng.
        </div>
      </div>
    </div>
  );
};

export default VirtualBass;