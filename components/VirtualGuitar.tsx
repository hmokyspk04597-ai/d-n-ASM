import React, { useEffect, useState, useRef } from 'react';
import { GuitarExercise, GuitarEvaluation, AnalyzedMusicData } from '../types';
import { evaluateGuitarPractice, analyzeMusicFile } from '../services/geminiService';

// Base frequencies for open strings (Standard Tuning: E A D G B E)
const STRING_FREQUENCIES = [82.41, 110.00, 146.83, 196.00, 246.94, 329.63];

// --- EXTENSIVE CHORD DATABASE ---
// Format: [E, A, D, G, B, E] relative semitones. -1 means muted/not played.

const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const QUALITIES = [
  { label: 'Major', suffix: '' },
  { label: 'Minor', suffix: 'm' }, // Hợp âm thứ
  { label: '7', suffix: '7' },
  { label: 'Maj7', suffix: 'maj7' },
  { label: 'm7', suffix: 'm7' },
  { label: 'Sus2', suffix: 'sus2' },
  { label: 'Sus4', suffix: 'sus4' },
  { label: 'Dim', suffix: 'dim' },
  { label: 'Aug', suffix: 'aug' }
];

const CHORD_LIBRARY: { [key: string]: number[] } = {
  // C Roots
  'C': [-1, 3, 2, 0, 1, 0],
  'Cm': [-1, 3, 5, 5, 4, 3], // Barre 3
  'C7': [-1, 3, 2, 3, 1, 0],
  'Cmaj7': [-1, 3, 2, 0, 0, 0],
  'Cm7': [-1, 3, 5, 3, 4, 3], // Barre 3
  'Csus2': [-1, 3, 0, 0, 3, 3], // Simplified
  'Csus4': [-1, 3, 3, 0, 1, 0], // Simplified F/C shape often used
  'Cdim': [-1, 3, 4, 2, 4, -1],
  'Caug': [-1, 3, 2, 1, 1, 0],

  // C# / Db Roots
  'C#': [-1, 4, 6, 6, 6, 4], // Barre 4
  'C#m': [-1, 4, 6, 6, 5, 4], // Barre 4
  'C#7': [-1, 4, 3, 4, 2, -1], 
  'C#maj7': [-1, 4, 6, 5, 6, 4],
  'C#m7': [-1, 4, 6, 4, 5, 4],
  'C#sus2': [-1, 4, 6, 6, 4, 4],
  'C#sus4': [-1, 4, 4, 6, 7, 4],
  'C#dim': [-1, 4, 5, 3, 5, -1],
  'C#aug': [-1, 4, 3, 2, 2, -1],

  // D Roots
  'D': [-1, -1, 0, 2, 3, 2],
  'Dm': [-1, -1, 0, 2, 3, 1],
  'D7': [-1, -1, 0, 2, 1, 2],
  'Dmaj7': [-1, -1, 0, 2, 2, 2],
  'Dm7': [-1, -1, 0, 2, 1, 1],
  'Dsus2': [-1, -1, 0, 2, 3, 0],
  'Dsus4': [-1, -1, 0, 2, 3, 3],
  'Ddim': [-1, -1, 0, 1, 3, 1],
  'Daug': [-1, -1, 0, 3, 3, 2],

  // D# / Eb Roots
  'D#': [-1, 6, 8, 8, 8, 6], // Barre 6
  'D#m': [-1, 6, 8, 8, 7, 6], // Barre 6
  'D#7': [-1, 6, 8, 6, 8, 6],
  'D#maj7': [-1, 6, 8, 7, 8, 6],
  'D#m7': [-1, 6, 8, 6, 7, 6],
  'D#sus2': [-1, 6, 8, 8, 6, 6],
  'D#sus4': [-1, 6, 6, 8, 9, 6],
  'D#dim': [-1, -1, 1, 2, 4, 2], // Eb dim
  'D#aug': [-1, -1, 1, 0, 0, 3], // Eb aug

  // E Roots
  'E': [0, 2, 2, 1, 0, 0],
  'Em': [0, 2, 2, 0, 0, 0],
  'E7': [0, 2, 0, 1, 0, 0],
  'Emaj7': [0, 2, 1, 1, 0, 0],
  'Em7': [0, 2, 0, 0, 0, 0],
  'Esus2': [0, 2, 4, 4, 0, 0], // Or barre
  'Esus4': [0, 2, 2, 2, 0, 0],
  'Edim': [-1, -1, 2, 3, 2, 3],
  'Eaug': [0, 3, 2, 1, 1, 0],

  // F Roots
  'F': [1, 3, 3, 2, 1, 1], // Barre 1
  'Fm': [1, 3, 3, 1, 1, 1], // Barre 1
  'F7': [1, 3, 1, 2, 1, 1],
  'Fmaj7': [-1, 3, 3, 2, 1, 0], // Simple shape
  'Fm7': [1, 3, 1, 1, 1, 1],
  'Fsus2': [-1, -1, 3, 0, 1, 1],
  'Fsus4': [1, 3, 3, 3, 1, 1],
  'Fdim': [-1, -1, 3, 4, 3, 4],
  'Faug': [-1, 4, 3, 2, 2, 1], // X X 4 3 2 1

  // F# / Gb Roots
  'F#': [2, 4, 4, 3, 2, 2], // Barre 2
  'F#m': [2, 4, 4, 2, 2, 2], // Barre 2
  'F#7': [2, 4, 2, 3, 2, 2],
  'F#maj7': [2, 4, 3, 3, 2, 2],
  'F#m7': [2, 4, 2, 2, 2, 2],
  'F#sus2': [2, 4, 6, 6, 2, 2],
  'F#sus4': [2, 4, 4, 4, 2, 2],
  'F#dim': [-1, -1, 4, 5, 4, 5],
  'F#aug': [2, 5, 4, 3, 3, 2],

  // G Roots
  'G': [3, 2, 0, 0, 0, 3],
  'Gm': [3, 5, 5, 3, 3, 3], // Barre 3
  'G7': [3, 2, 0, 0, 0, 1],
  'Gmaj7': [3, 2, 0, 0, 0, 2],
  'Gm7': [3, 5, 3, 3, 3, 3],
  'Gsus2': [3, 0, 0, 0, 3, 3],
  'Gsus4': [3, 3, 0, 0, 1, 3],
  'Gdim': [-1, -1, 5, 6, 5, 6],
  'Gaug': [3, 2, 1, 0, 0, 3],

  // G# / Ab Roots
  'G#': [4, 6, 6, 5, 4, 4], // Barre 4
  'G#m': [4, 6, 6, 4, 4, 4], // Barre 4
  'G#7': [4, 6, 4, 5, 4, 4],
  'G#maj7': [4, 6, 5, 5, 4, 4],
  'G#m7': [4, 6, 4, 4, 4, 4],
  'G#sus2': [4, 6, 8, 8, 4, 4],
  'G#sus4': [4, 6, 6, 6, 4, 4],
  'G#dim': [-1, -1, 6, 7, 6, 7],
  'G#aug': [-1, -1, 2, 1, 1, 0], // Ab aug

  // A Roots
  'A': [-1, 0, 2, 2, 2, 0],
  'Am': [-1, 0, 2, 2, 1, 0],
  'A7': [-1, 0, 2, 0, 2, 0],
  'Amaj7': [-1, 0, 2, 1, 2, 0],
  'Am7': [-1, 0, 2, 0, 1, 0],
  'Asus2': [-1, 0, 2, 2, 0, 0],
  'Asus4': [-1, 0, 2, 2, 3, 0],
  'Adim': [-1, 0, 1, 2, 1, -1],
  'Aaug': [-1, 0, 3, 2, 2, 1],

  // A# / Bb Roots
  'A#': [-1, 1, 3, 3, 3, 1], // Barre 1
  'A#m': [-1, 1, 3, 3, 2, 1], // Barre 1
  'A#7': [-1, 1, 3, 1, 3, 1],
  'A#maj7': [-1, 1, 3, 2, 3, 1],
  'A#m7': [-1, 1, 3, 1, 2, 1],
  'A#sus2': [-1, 1, 3, 3, 1, 1],
  'A#sus4': [-1, 1, 3, 3, 4, 1],
  'A#dim': [-1, 1, 2, 3, 2, -1],
  'A#aug': [-1, 1, 4, 3, 3, 2],

  // B Roots
  'B': [-1, 2, 4, 4, 4, 2], // Barre 2
  'Bm': [-1, 2, 4, 4, 3, 2], // Barre 2
  'B7': [-1, 2, 1, 2, 0, 2],
  'Bmaj7': [-1, 2, 4, 3, 4, 2],
  'Bm7': [-1, 2, 0, 2, 0, 2], // Or barre
  'Bsus2': [-1, 2, 4, 4, 2, 2],
  'Bsus4': [-1, 2, 4, 4, 5, 2],
  'Bdim': [-1, 2, 3, 4, 3, -1],
  'Baug': [-1, 2, 1, 0, 0, 3]
};

const KEYBOARD_CHORD_MAP: { [key: string]: string } = {
  '1': 'C', '2': 'G', '3': 'Am', '4': 'F',
  '5': 'Em', '6': 'Dm', '7': 'E', '8': 'A', '9': 'D', '0': 'Bm'
};

const KEYBOARD_STRING_MAP: { [key: string]: number } = {
  'a': 0, 's': 1, 'd': 2, 'f': 3, 'g': 4, 'h': 5
};

// Exercise Data
const DEFAULT_GUITAR_EXERCISES: GuitarExercise[] = [
  // EASY
  {
    id: 'g_easy_1',
    title: 'Vòng Hợp Âm Pop Cơ Bản',
    difficulty: 'Easy',
    description: 'Vòng C - G - Am - F (1645) huyền thoại.',
    chords: ['C', 'G', 'Am', 'F']
  },
  {
    id: 'g_lyric_1',
    title: 'Nồng Nàn Hà Nội',
    difficulty: 'Easy',
    description: '"Hà Nội mùa thu, cây cơm nguội vàng..." (C - Em - F - G)',
    chords: ['C', 'Em', 'F', 'G']
  },
  {
    id: 'g_lyric_3',
    title: 'Perfect (Ed Sheeran)',
    difficulty: 'Easy',
    description: '"I found a love for me..." (G - Em - C - D)',
    chords: ['G', 'Em', 'C', 'D']
  },

  // MEDIUM
  {
    id: 'g_med_1',
    title: 'Giai điệu Ballad Buồn',
    difficulty: 'Medium',
    description: 'Am - F - C - G. Cảm xúc sâu lắng.',
    chords: ['Am', 'F', 'C', 'G']
  },
  {
    id: 'g_lyric_4',
    title: 'Em Của Ngày Hôm Qua',
    difficulty: 'Medium',
    description: '"Liệu rằng chia tay trong em có quên..." (Am - F - C - G)',
    chords: ['Am', 'F', 'C', 'G']
  },
  {
    id: 'g_latin_1',
    title: 'Despacito (Luis Fonsi)',
    difficulty: 'Medium',
    description: 'Bm - G - D - A. Điệu Latin kinh điển (Hợp âm thứ).',
    chords: ['Bm', 'G', 'D', 'A']
  },

  // ADVANCED
  {
    id: 'g_adv_1',
    title: 'Hòa Thanh Canon in D',
    difficulty: 'Advanced',
    description: 'D - A - Bm - F#m - G - D - G - A',
    chords: ['D', 'A', 'Bm', 'F#m', 'G', 'D', 'G', 'A'] 
  },
  {
    id: 'g_minor_mastery',
    title: 'Thử Thách Hợp Âm Thứ',
    difficulty: 'Advanced',
    description: 'Vòng hòa thanh buồn: Am - Dm - G - C - F - Bdim - E7 - Am',
    chords: ['Am', 'Dm', 'G', 'C', 'F', 'Bdim', 'E7', 'Am']
  },

  // HARD
  {
    id: 'g_hard_1',
    title: 'Khúc Ngẫu Hứng Rock',
    difficulty: 'Hard',
    description: 'Em - G - A - C - D - Em',
    chords: ['Em', 'G', 'A', 'C', 'D', 'Em']
  },
  {
    id: 'g_rock_ballad',
    title: 'November Rain (Intro)',
    difficulty: 'Hard',
    description: 'F - Dm - C - C - F - Dm - C (Ballad bất hủ)',
    chords: ['F', 'Dm', 'C', 'C', 'F', 'Dm', 'C']
  },

  // VIP
  {
    id: 'g_vip_1',
    title: 'Thử Thách Thần Thánh',
    difficulty: 'Max Vip Pro',
    description: 'Chuyển hợp âm tốc độ cao: Bm - F - E - Am - Dm - G - C',
    chords: ['Bm', 'F', 'E', 'Am', 'Dm', 'G', 'C']
  },
  
  // SUPER HARD
  {
    id: 'g_super_1',
    title: 'Hotel California (Intro)',
    difficulty: 'Super Hard',
    description: 'Bm - F#7 - A - E - G - D - Em - F#7',
    chords: ['Bm', 'F#7', 'A', 'E', 'G', 'D', 'Em', 'F#7']
  }
];

const VirtualGuitar: React.FC = () => {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  
  // Chord Selection State
  const [selectedRoot, setSelectedRoot] = useState('C');
  const [selectedQuality, setSelectedQuality] = useState(''); // '' means Major
  // Derived state for the actual chord string key
  const activeChordName = `${selectedRoot}${selectedQuality}`;
  
  const [activeStrings, setActiveStrings] = useState<number[]>([]);
  
  // Audio Nodes
  const masterGainRef = useRef<GainNode | null>(null);
  const recordDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const backingTrackSourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Practice Mode State
  const [exercises, setExercises] = useState<GuitarExercise[]>(DEFAULT_GUITAR_EXERCISES);
  const [mode, setMode] = useState<'free' | 'practice' | 'analyze'>('free');
  const [selectedDifficulty, setSelectedDifficulty] = useState<GuitarExercise['difficulty']>('Easy');
  const [selectedExercise, setSelectedExercise] = useState<GuitarExercise | null>(null);
  const [isRecordingPractice, setIsRecordingPractice] = useState(false);
  const [recordedChords, setRecordedChords] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<GuitarEvaluation | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const demoIntervalRef = useRef<number | null>(null);

  // Analysis State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzedMusicData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Studio State
  const [isStudioRecording, setIsStudioRecording] = useState(false);
  const [studioAudioBlob, setStudioAudioBlob] = useState<string | null>(null);
  const [isLooping, setIsLooping] = useState(false);
  const [backingTrackUrl, setBackingTrackUrl] = useState<string | null>(null);
  const backingAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Setup Master Output & Recording
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.6;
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

  const setChordFromKey = (chordKey: string) => {
    // Parse key back to root and quality
    // e.g. "C#m7" -> Root: "C#", Quality: "m7"
    const root = ROOTS.find(r => chordKey.startsWith(r) && (chordKey.length === r.length || !ROOTS.includes(chordKey.substring(0, r.length + 1)))) || 'C';
    const quality = chordKey.substring(root.length);
    setSelectedRoot(root);
    setSelectedQuality(quality);
  };

  const strumString = (stringIndex: number) => {
    if (!audioContext || !masterGainRef.current) return;
    if (audioContext.state === 'suspended') audioContext.resume();

    // Fallback to open if chord not found (shouldn't happen with valid UI)
    const offsets = CHORD_LIBRARY[activeChordName] || [0, 0, 0, 0, 0, 0];
    const semitoneOffset = offsets[stringIndex];

    if (semitoneOffset === -1) return; // Muted

    const baseFreq = STRING_FREQUENCIES[stringIndex];
    const freq = baseFreq * Math.pow(2, semitoneOffset / 12);
    const t = audioContext.currentTime;

    // --- ACOUSTIC GUITAR SYNTHESIS (SUBTRACTIVE + PHYSICAL MODELING APPROX) ---
    
    // 1. FUNDAMENTAL OSCILLATOR (Triangle - Body/Depth)
    const fundamentalOsc = audioContext.createOscillator();
    fundamentalOsc.type = 'triangle';
    fundamentalOsc.frequency.setValueAtTime(freq, t);

    // 2. HARMONIC OSCILLATOR (Sawtooth - String Brightness)
    const harmonicOsc = audioContext.createOscillator();
    harmonicOsc.type = 'sawtooth';
    harmonicOsc.frequency.setValueAtTime(freq, t);
    // Slight detune for natural chorus effect
    harmonicOsc.detune.value = Math.random() * 4 - 2; 

    // 3. FILTER ENVELOPE (String Damping)
    // Real strings lose high frequencies faster than low ones
    const stringFilter = audioContext.createBiquadFilter();
    stringFilter.type = 'lowpass';
    stringFilter.Q.value = 0.5; // Smooth rolloff
    
    // Start bright (pluck) -> Decay to warm
    stringFilter.frequency.setValueAtTime(6000, t); 
    stringFilter.frequency.exponentialRampToValueAtTime(300, t + 1.5);

    // 4. BODY RESONANCE (Fixed formant)
    // Acoustic guitars have a resonance around 100-200Hz
    const bodyFilter = audioContext.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.value = 200;
    bodyFilter.gain.value = 3; 
    bodyFilter.Q.value = 1;

    // 5. MASTER ENVELOPE (ADSR)
    const gainNode = audioContext.createGain();
    
    // Attack (Pluck)
    gainNode.gain.setValueAtTime(0, t);
    gainNode.gain.linearRampToValueAtTime(0.5, t + 0.005); // Super fast attack
    
    // Decay (Sustain)
    gainNode.gain.exponentialRampToValueAtTime(0.1, t + 0.3); 
    
    // Release
    gainNode.gain.exponentialRampToValueAtTime(0.001, t + 2.5);

    // Routing
    fundamentalOsc.connect(stringFilter);
    harmonicOsc.connect(stringFilter);
    
    stringFilter.connect(bodyFilter);
    bodyFilter.connect(gainNode);
    gainNode.connect(masterGainRef.current);

    // Start
    fundamentalOsc.start(t);
    harmonicOsc.start(t);

    // Stop
    const stopTime = t + 2.5;
    fundamentalOsc.stop(stopTime);
    harmonicOsc.stop(stopTime);
    // ---------------------------------------------------------

    setActiveStrings(prev => [...prev, stringIndex]);
    setTimeout(() => {
      setActiveStrings(prev => prev.filter(i => i !== stringIndex));
    }, 200);
  };

  const handleStrumAll = () => {
    if (isRecordingPractice && !isPlayingDemo) {
      setRecordedChords(prev => [...prev, activeChordName]);
    }

    [0, 1, 2, 3, 4, 5].forEach((idx) => {
      setTimeout(() => strumString(idx), idx * 40); // Slower strum for acoustic feel
    });
  };

  // --- Demo Playback ---
  const toggleDemo = () => {
    if (isPlayingDemo) {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      setIsPlayingDemo(false);
    } else {
      if (!selectedExercise) return;
      setIsPlayingDemo(true);
      
      let step = 0;
      const playStep = () => {
        if (step >= selectedExercise.chords.length) {
          if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
          setIsPlayingDemo(false);
          return;
        }

        const chord = selectedExercise.chords[step];
        setChordFromKey(chord); // Update visual state
        setTimeout(() => {
           handleStrumAll(); 
        }, 50);

        step++;
      };

      playStep(); // First one
      demoIntervalRef.current = window.setInterval(playStep, 2000); // 2 seconds per chord
    }
  };

  useEffect(() => {
    return () => {
        if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    }
  }, []);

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


  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      // Use existing quick map for numbers
      if (KEYBOARD_CHORD_MAP[key]) setChordFromKey(KEYBOARD_CHORD_MAP[key]);
      
      if (key === ' ') { e.preventDefault(); handleStrumAll(); }
      if (KEYBOARD_STRING_MAP[key] !== undefined) strumString(KEYBOARD_STRING_MAP[key]);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audioContext, activeChordName, isRecordingPractice, isPlayingDemo]);

  const toggleRecordingPractice = async () => {
    if (isRecordingPractice) {
      setIsRecordingPractice(false);
      if (selectedExercise && recordedChords.length > 0) {
        setIsEvaluating(true);
        const result = await evaluateGuitarPractice(selectedExercise.chords, recordedChords);
        setEvaluation(result);
        setIsEvaluating(false);
      }
    } else {
      setRecordedChords([]);
      setEvaluation(null);
      setIsRecordingPractice(true);
      if (isPlayingDemo) toggleDemo(); // Stop demo
    }
  };

  // File Upload Handlers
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
    
    // Auto-select the first chord if available to show visuals immediately
    if (result && result.chords.length > 0) {
        setChordFromKey(result.chords[0]);
    }
  };

  const handleAddToPracticeAndStart = () => {
    if (!analysisResult) return;
    const newExercise: GuitarExercise = {
      id: `custom_g_${Date.now()}`,
      title: analysisResult.title,
      difficulty: 'Custom',
      description: `Phân tích AI: ${analysisResult.description}`,
      chords: analysisResult.chords.length > 0 ? analysisResult.chords : ['C', 'G', 'Am', 'F']
    };
    setExercises(prev => [...prev, newExercise]);
    setMode('practice');
    setSelectedDifficulty('Custom');
    setSelectedExercise(newExercise);
    
    // Auto start recording
    setRecordedChords([]);
    setEvaluation(null);
    setIsRecordingPractice(true);

    setSelectedFile(null);
    setPreviewUrl(null);
    setAnalysisResult(null);
  };

  const filteredExercises = exercises.filter(ex => ex.difficulty === selectedDifficulty);

  // Helper to determine next guide chord
  const getNextGuideChord = (): string | null => {
      if (!selectedExercise || !isRecordingPractice || isPlayingDemo) return null;
      if (recordedChords.length < selectedExercise.chords.length) {
          return selectedExercise.chords[recordedChords.length];
      }
      return null;
  };
  const guideChord = getNextGuideChord();

  return (
    <div className="w-full flex flex-col md:flex-row gap-6 p-4 max-w-6xl mx-auto">
      
      {/* Sidebar / Controls */}
      <div className="w-full md:w-1/3 bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl h-fit">
        <div className="flex bg-slate-900 p-1 rounded-lg mb-6">
          <button 
            onClick={() => { setMode('free'); setSelectedExercise(null); setRecordedChords([]); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'free' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Studio
          </button>
          <button 
            onClick={() => setMode('practice')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'practice' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Luyện tập
          </button>
           <button 
            onClick={() => { setMode('analyze'); setSelectedExercise(null); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'analyze' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
            Phân tích AI
          </button>
        </div>

        {mode === 'analyze' && (
          <div className="space-y-6 animate-fade-in">
             <div className="border-2 border-dashed border-slate-600 rounded-lg p-6 text-center hover:border-amber-500 transition-colors">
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
                  ${!selectedFile ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-500 text-white'}
                `}
             >
               {isAnalyzing ? 'Đang phân tích...' : 'Phân Tích Hợp Âm'}
             </button>

             {analysisResult && (
               <div className="bg-slate-900 p-4 rounded-lg border border-amber-500/50 animate-fade-in">
                 <h3 className="font-bold text-white text-lg">{analysisResult.title}</h3>
                 <p className="text-xs text-slate-400 italic mb-2">Click vào hợp âm bên dưới để xem cách bấm:</p>
                 <div className="flex flex-wrap gap-2 mb-4">
                   {analysisResult.chords.map((chord, idx) => (
                      <button 
                        key={idx}
                        onClick={() => setChordFromKey(chord)}
                        className="px-3 py-1 bg-slate-800 hover:bg-amber-600 border border-amber-500/50 rounded text-amber-300 hover:text-white text-xs font-bold transition-colors"
                      >
                        {chord}
                      </button>
                   ))}
                 </div>
                 <button onClick={handleAddToPracticeAndStart} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded shadow-lg animate-pulse">Tạo Bài Tập & Bắt Đầu Ngay</button>
               </div>
             )}
          </div>
        )}

        {mode === 'free' && (
           <div className="text-slate-400 text-sm space-y-4 animate-fade-in">
             <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h3 className="text-amber-400 font-bold mb-3 uppercase tracking-wider text-sm">Phòng Thu Guitar</h3>
                
                <div className="mb-4 text-left">
                  <label className="block text-xs text-slate-500 mb-1">Nhạc nền (Beat)</label>
                  <input type="file" accept="audio/*" onChange={handleBackingTrackUpload} className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-slate-700 file:text-amber-400 hover:file:bg-slate-600" />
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
                   className={`w-10 h-5 rounded-full cursor-pointer relative transition-colors ${isLooping ? 'bg-amber-500' : 'bg-slate-600'}`}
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
                 <div className="mt-4 p-3 bg-slate-800 rounded border border-amber-500/30">
                   <p className="text-xs text-amber-300 mb-2 font-bold">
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
                    download={`suon-guitar-${Date.now()}.webm`}
                    className="block w-full py-2 bg-amber-700 hover:bg-amber-600 text-white text-xs rounded font-bold text-center"
                   >
                     Tải xuống
                   </a>
                 </div>
               )}
             </div>

             <div className="bg-slate-900 p-3 rounded border border-slate-600">
               <p className="font-bold text-white mb-2">Phím tắt PC:</p>
               <ul className="space-y-1">
                 <li><span className="bg-slate-700 px-1 rounded text-white">1-9, 0</span> : Hợp âm nhanh (C, G, Am...)</li>
                 <li><span className="bg-slate-700 px-1 rounded text-white">Space</span> : Quạt chả (Strum All)</li>
               </ul>
             </div>
           </div>
        )}

        {mode === 'practice' && (
          <div className="space-y-4 animate-fade-in">
             <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Cấp độ</label>
             <select 
               value={selectedDifficulty}
               onChange={(e) => { setSelectedDifficulty(e.target.value as any); setSelectedExercise(null); }}
               className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:ring-1 focus:ring-amber-500 outline-none"
             >
               <option value="Easy">Dễ</option>
               <option value="Medium">Trung Bình</option>
               <option value="Advanced">Nâng Cao</option>
               <option value="Hard">Khó</option>
               <option value="Super Hard">Siêu Khó</option>
               <option value="Max Vip Pro">MAX VIP PRO</option>
               <option value="Custom">Custom (AI)</option>
             </select>

             {!selectedExercise ? (
               <div className="space-y-2 mt-4 max-h-[400px] overflow-y-auto">
                 {filteredExercises.map(ex => (
                   <div 
                    key={ex.id}
                    onClick={() => { setSelectedExercise(ex); setRecordedChords([]); setEvaluation(null); }}
                    className="p-3 bg-slate-700 hover:bg-slate-600 rounded cursor-pointer border-l-4 border-amber-500/50 hover:border-amber-500 transition-all"
                   >
                     <h4 className="font-bold text-white">{ex.title}</h4>
                     <p className="text-xs text-slate-400">{ex.description}</p>
                   </div>
                 ))}
                 {filteredExercises.length === 0 && <p className="text-slate-500 text-sm italic">Chưa có bài tập cho cấp độ này.</p>}
               </div>
             ) : (
               <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-lg text-white">{selectedExercise.title}</h3>
                      <div className="flex gap-2 text-xs font-mono text-amber-400 mt-2 bg-slate-900 p-2 rounded border border-slate-700 flex-wrap">
                        {selectedExercise.chords.map((c, i) => (
                            <span key={i} className={i === recordedChords.length ? 'underline font-bold text-white' : ''}>{c} {i < selectedExercise.chords.length - 1 ? '➔' : ''}</span>
                        ))}
                      </div>
                    </div>
                    <button onClick={() => { setSelectedExercise(null); if(isPlayingDemo) toggleDemo(); }} className="text-xs text-slate-400 hover:text-white underline">Đổi bài</button>
                  </div>

                  <div className="flex gap-2">
                    <button
                        onClick={toggleDemo}
                        disabled={isRecordingPractice}
                        className={`flex-1 py-3 rounded-lg font-bold transition-all text-xs border border-amber-500/50
                        ${isPlayingDemo 
                            ? 'bg-amber-900/50 text-amber-200 animate-pulse' 
                            : 'bg-slate-700 hover:bg-slate-600 text-amber-300'}
                        `}
                    >
                        {isPlayingDemo ? '■ Dừng Mẫu' : '▶ Nghe Mẫu'}
                    </button>
                    <button
                        onClick={toggleRecordingPractice}
                        disabled={isEvaluating}
                        className={`flex-[2] py-3 rounded-lg font-bold transition-all shadow-lg
                        ${isRecordingPractice 
                            ? 'bg-red-600 text-white animate-pulse' 
                            : 'bg-amber-600 hover:bg-amber-500 text-white'}
                        ${isEvaluating ? 'opacity-50' : ''}
                        `}
                    >
                        {isEvaluating ? 'AI Đang Chấm...' : isRecordingPractice ? 'Dừng & Chấm Điểm' : 'Bắt Đầu Bài Tập'}
                    </button>
                  </div>

                  {evaluation && (
                    <div className="bg-slate-900 p-4 rounded-lg border border-slate-600 animate-fade-in mt-4">
                       <div className="flex justify-between items-center mb-2">
                         <span className="text-slate-400 text-sm">Điểm số</span>
                         <span className={`text-2xl font-bold ${evaluation.score > 80 ? 'text-green-400' : 'text-amber-400'}`}>{evaluation.score}/100</span>
                       </div>
                       <p className="text-white text-sm mb-2">{evaluation.feedback}</p>
                    </div>
                  )}
               </div>
             )}
          </div>
        )}
      </div>

      {/* Main Guitar Area */}
      <div className="flex-1 flex flex-col items-center p-6 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 select-none">
         <div className="w-full flex justify-between items-end mb-4 border-b border-slate-700 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Guitar Ảo {mode === 'practice' && <span className="text-amber-500 text-sm align-middle ml-2 border border-amber-500 px-2 py-0.5 rounded-full">{selectedDifficulty}</span>}</h2>
              <p className="text-slate-500 text-sm">Gảy từng dây hoặc nhấn <kbd className="bg-slate-700 px-1 rounded text-white mx-1">Space</kbd> để quạt</p>
            </div>
            {isStudioRecording && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-red-500 rounded-full animate-ping"></span>
                <span className="text-red-400 text-sm font-bold">REC</span>
              </div>
            )}
         </div>

         {/* COMPREHENSIVE CHORD SELECTOR UI */}
         <div className="w-full mb-8 bg-slate-900 rounded-xl border border-slate-700 p-4 shadow-inner">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-3">Thư viện Hợp âm</h3>
            
            {/* Root Note Selection */}
            <div className="flex flex-wrap gap-2 mb-4 border-b border-slate-800 pb-4">
               {ROOTS.map(root => (
                  <button
                    key={root}
                    onClick={() => setSelectedRoot(root)}
                    className={`w-10 h-10 rounded-lg font-bold text-sm transition-all
                       ${selectedRoot === root 
                          ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20' 
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}
                    `}
                  >
                    {root}
                  </button>
               ))}
            </div>

            {/* Quality Selection */}
            <div className="flex flex-wrap gap-2">
               {QUALITIES.map(q => (
                  <button
                    key={q.suffix}
                    onClick={() => setSelectedQuality(q.suffix)}
                    className={`px-3 py-2 rounded-lg font-medium text-xs transition-all border
                       ${selectedQuality === q.suffix 
                          ? 'bg-amber-900/40 border-amber-500 text-amber-200' 
                          : q.label === 'Minor' 
                            ? 'bg-indigo-900/30 border-indigo-500/50 text-indigo-300 hover:bg-indigo-900' // Highlight Minor
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-white'}
                    `}
                  >
                    {q.label}
                  </button>
               ))}
            </div>
         </div>

         {/* Current Selected Chord Display */}
         <div className="mb-6 flex flex-col items-center">
             <div className="text-6xl font-black text-white tracking-tighter drop-shadow-lg mb-2">
               {selectedRoot}<span className="text-4xl text-amber-500">{selectedQuality}</span>
             </div>
             {!CHORD_LIBRARY[activeChordName] && (
               <p className="text-red-400 text-xs">⚠️ Hợp âm này chưa có trong dữ liệu mẫu</p>
             )}
             {guideChord && (
                 <p className="text-amber-400 text-sm animate-pulse font-bold mt-2">Next: {guideChord}</p>
             )}
         </div>

         {/* Guitar Neck / Strings */}
         <div className="relative w-full max-w-2xl h-72 bg-gradient-to-r from-stone-800 to-stone-900 rounded-lg border-4 border-stone-700 shadow-2xl flex flex-col justify-between py-8 px-12 overflow-hidden cursor-pointer"
              onClick={handleStrumAll}
         >
            {/* Sound hole effect */}
            <div className="absolute right-12 top-1/2 transform -translate-y-1/2 w-48 h-48 rounded-full bg-black opacity-40 blur-2xl pointer-events-none"></div>
            
            <div className="absolute left-1/4 top-0 bottom-0 w-2 bg-stone-600 opacity-30"></div>
            <div className="absolute left-1/2 top-0 bottom-0 w-2 bg-stone-600 opacity-30"></div>
            <div className="absolute left-3/4 top-0 bottom-0 w-2 bg-stone-600 opacity-30"></div>

            {/* Strings */}
            {[5, 4, 3, 2, 1, 0].map((stringIdx) => {
              const thickness = (stringIdx + 1) * 0.5 + 1;
              const chordData = CHORD_LIBRARY[activeChordName] || [0,0,0,0,0,0];
              const semitone = chordData[stringIdx];
              const isMuted = semitone === -1;
              
              // Guide Data
              let guideSemitone = -1;
              if (guideChord) {
                 const root = ROOTS.find(r => guideChord.startsWith(r) && (guideChord.length === r.length || !ROOTS.includes(guideChord.substring(0, r.length + 1)))) || 'C';
                 const quality = guideChord.substring(root.length);
                 const guideOffsets = CHORD_LIBRARY[`${root}${quality}`];
                 if (guideOffsets) guideSemitone = guideOffsets[stringIdx];
              }

              const keyHint = Object.entries(KEYBOARD_STRING_MAP).find(([k, v]) => v === stringIdx)?.[0].toUpperCase();

              return (
                <div 
                  key={stringIdx}
                  onClick={(e) => { e.stopPropagation(); strumString(stringIdx); }}
                  className="relative group w-full h-8 flex items-center z-10"
                >
                  <div 
                    className={`w-full transition-all duration-75
                      ${activeStrings.includes(stringIdx) 
                        ? 'bg-amber-300 h-[3px] shadow-[0_0_8px_rgba(251,191,36,0.9)]' 
                        : 'bg-stone-400 group-hover:bg-stone-200'}
                      ${isMuted ? 'opacity-20 border-t border-dashed border-red-500 bg-transparent' : ''}
                    `}
                    style={{ height: isMuted ? '1px' : `${thickness}px` }}
                  ></div>
                  <span className={`absolute -left-8 font-mono text-xs font-bold ${isMuted ? 'text-red-900' : 'text-stone-500'}`}>
                    {['E', 'A', 'D', 'G', 'B', 'E'][stringIdx]}
                  </span>
                  
                  {/* Fret Marker (Active Chord) */}
                  {!isMuted && semitone > 0 && (
                     <div 
                       className="absolute h-5 w-5 rounded-full bg-amber-500 shadow-lg border border-white flex items-center justify-center text-[10px] text-black font-bold transform -translate-x-1/2 z-20"
                       style={{ left: `${Math.min(semitone * 8, 90)}%` }} 
                     >
                       {semitone}
                     </div>
                  )}

                  {/* GUIDE Fret Marker (Ghost Dot for next chord) */}
                  {guideSemitone > 0 && (
                      <div 
                      className="absolute h-6 w-6 rounded-full bg-green-500/50 border-2 border-green-300 animate-ping flex items-center justify-center transform -translate-x-1/2 z-10 pointer-events-none"
                      style={{ left: `${Math.min(guideSemitone * 8, 90)}%` }} 
                    >
                    </div>
                  )}
                  {guideSemitone > 0 && (
                      <div 
                      className="absolute h-4 w-4 rounded-full bg-green-500/80 border border-white flex items-center justify-center transform -translate-x-1/2 z-15 pointer-events-none"
                      style={{ left: `${Math.min(guideSemitone * 8, 90)}%` }} 
                    >
                    </div>
                  )}


                   <span className="absolute -right-8 w-6 h-6 flex items-center justify-center rounded bg-slate-800 text-slate-500 text-[10px] font-bold border border-slate-700">
                    {keyHint}
                  </span>
                </div>
              );
            })}
         </div>
         
         <button 
           onClick={handleStrumAll}
           className="mt-8 px-12 py-4 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-bold rounded-full shadow-lg transform transition active:scale-95 flex items-center gap-3 border border-amber-400/30"
         >
           QUẠT CHẢ (SPACE)
         </button>
      </div>
    </div>
  );
};

export default VirtualGuitar;