import React, { useEffect, useState, useRef } from 'react';
import { DrumExercise, DrumEvaluation, AnalyzedDrumData } from '../types';
import { evaluateDrumPractice, analyzeDrumFile } from '../services/geminiService';

// --- PRO ACOUSTIC DRUM SYNTHESIS ENGINE ---
// Designed for Zero Latency & Realistic Tones without external samples

const getNoiseBuffer = (ctx: AudioContext) => {
  // Create a 1-second noise buffer once
  if ((window as any).sharedNoiseBuffer) return (window as any).sharedNoiseBuffer;
  
  const bufferSize = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  (window as any).sharedNoiseBuffer = buffer;
  return buffer;
};

// 1. ACOUSTIC KICK
// Needs Sub-bass (Body) + Click (Beater attack)
const createKick = (ctx: AudioContext, dest: AudioNode) => {
  const t = ctx.currentTime;
  
  // Oscillator: The "Body" resonance
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.frequency.setValueAtTime(120, t); // Start high (attack)
  osc.frequency.exponentialRampToValueAtTime(50, t + 0.1); // Drop fast to bass
  osc.frequency.exponentialRampToValueAtTime(0.01, t + 0.5); // Fade out pitch
  
  gain.gain.setValueAtTime(1.0, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  
  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.5);

  // Noise: The "Click" (Beater hitting skin)
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  const clickFilter = ctx.createBiquadFilter();

  clickOsc.type = 'square';
  clickFilter.type = 'lowpass';
  clickFilter.frequency.value = 300;

  clickGain.gain.setValueAtTime(0.3, t);
  clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05); // Super short

  clickOsc.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(dest);
  
  clickOsc.start(t);
  clickOsc.stop(t + 0.05);
};

// 2. ACOUSTIC SNARE
// Needs Tone (Shell) + Noise (Snares/Wires)
const createSnare = (ctx: AudioContext, dest: AudioNode) => {
  const t = ctx.currentTime;

  // 1. Tonal "Thud" (Shell resonance)
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(250, t);
  osc.frequency.exponentialRampToValueAtTime(180, t + 0.1);
  
  oscGain.gain.setValueAtTime(0.4, t);
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  
  osc.connect(oscGain);
  oscGain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.2);

  // 2. Noise "Sizzle" (Wires)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.value = 1000; // Cut low mud

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.8, t);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3); // Medium decay

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(dest);
  
  noise.start(t);
  noise.stop(t + 0.3);
};

// 3. METALLIC CYMBALS / HI-HATS (FM Synthesis)
// Uses multiple square waves to create metallic dissonance
const createMetallicSound = (ctx: AudioContext, dest: AudioNode, type: 'closed' | 'open' | 'crash' | 'ride') => {
  const t = ctx.currentTime;
  
  // "Schroeder" frequencies for metallic texture
  const ratios = [2, 3, 4.16, 5.43, 6.79, 8.21];
  const fund = type === 'ride' ? 500 : 300;
  
  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.value = type === 'crash' ? 5000 : 8000;
  bandpass.Q.value = 0.5;

  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 7000;

  const masterGain = ctx.createGain();
  
  // Envelope Tuning
  let decay = 0.1;
  let volume = 0.3;

  if (type === 'closed') { decay = 0.05; volume = 0.4; }
  if (type === 'open') { decay = 0.4; volume = 0.4; }
  if (type === 'crash') { decay = 1.5; volume = 0.5; }
  if (type === 'ride') { decay = 1.0; volume = 0.4; bandpass.Q.value = 5; } // Ping sound

  masterGain.gain.setValueAtTime(volume, t);
  masterGain.gain.exponentialRampToValueAtTime(0.001, t + decay);

  // Generate Metallic Cluster
  ratios.forEach(r => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = fund * r;
    osc.connect(bandpass);
    osc.start(t);
    osc.stop(t + decay);
  });

  // Add Noise layer for "Air"
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(volume * 0.6, t);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, t + decay); // Slightly shorter
  noise.connect(highpass);
  highpass.connect(noiseGain);
  
  // Mixing
  bandpass.connect(masterGain);
  noiseGain.connect(masterGain); // Mix noise directly
  masterGain.connect(dest);
  
  noise.start(t);
  noise.stop(t + decay);
};

const createTom = (ctx: AudioContext, dest: AudioNode, pitch: number) => {
  const t = ctx.currentTime;
  
  // Pitch drop for the "Boing" sound
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, t + 0.4); 
  
  gain.gain.setValueAtTime(0.8, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  
  osc.connect(gain);
  gain.connect(dest);
  
  osc.start(t);
  osc.stop(t + 0.5);
};

const createClick = (ctx: AudioContext, dest: AudioNode) => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(1200, t);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.1);
};


// --- Exercises Data ---
const DRUM_EXERCISES: DrumExercise[] = [
  // EASY
  {
    id: 'd_easy_1',
    title: 'Rock Beat #1 (Basic 8th)',
    difficulty: 'Easy',
    bpm: 80,
    description: 'Nhịp Rock nền tảng: Kick phách 1 & 3, Snare phách 2 & 4. Hi-hat giữ nhịp đều.',
    pattern: ['Kick+HiHat', 'HiHat', 'Snare+HiHat', 'HiHat', 'Kick+HiHat', 'HiHat', 'Snare+HiHat', 'HiHat']
  },
  {
    id: 'd_easy_2',
    title: 'Four on the Floor (Pop/Dance)',
    difficulty: 'Easy',
    bpm: 100,
    description: 'Kick đánh đều cả 4 phách. Thường gặp trong nhạc Dance, Disco.',
    pattern: ['Kick+HiHat', 'HiHat', 'Kick+Snare+HiHat', 'HiHat', 'Kick+HiHat', 'HiHat', 'Kick+Snare+HiHat', 'HiHat']
  },
  {
    id: 'd_easy_3',
    title: 'Simple Waltz (3/4)',
    difficulty: 'Easy',
    bpm: 90,
    description: 'Nhịp 3/4 đơn giản: Bùm - Chát - Chát.',
    pattern: ['Kick+Ride', 'Snare+Ride', 'Snare+Ride', 'Kick+Ride', 'Snare+Ride', 'Snare+Ride']
  },

  // MEDIUM
  {
    id: 'd_med_1',
    title: 'Disco Groove',
    difficulty: 'Medium',
    bpm: 110,
    description: 'Sử dụng Hi-hat mở (Open) ở các phách nhẹ (off-beat) để tạo cảm giác nhún nhảy.',
    pattern: ['Kick+HiHat', 'HiHatOpen', 'Snare+HiHat', 'HiHatOpen', 'Kick+HiHat', 'HiHatOpen', 'Snare+HiHat', 'HiHatOpen']
  },
  {
    id: 'd_med_2',
    title: 'Hip Hop Slow Jam',
    difficulty: 'Medium',
    bpm: 85,
    description: 'Kick syncopated (đảo phách) trễ nải. Chú ý Kick đôi ở giữa.',
    pattern: ['Kick+HiHat', 'HiHat', 'Snare+HiHat', 'Kick+HiHat', 'HiHat', 'Kick+HiHat', 'Snare+HiHat', 'HiHat']
  },
  {
    id: 'd_med_3',
    title: 'Tom Fill Breakdown',
    difficulty: 'Medium',
    bpm: 90,
    description: 'Chạy Tom vòng quanh bộ trống kết thúc bằng Crash.',
    pattern: ['Kick+Snare', 'Snare', 'Tom1', 'Tom1', 'Tom2', 'Tom2', 'Floor', 'Floor', 'Crash+Kick']
  },

  // HIGH / ADVANCED
  {
    id: 'd_high_1',
    title: 'Punk Rock Speed',
    difficulty: 'High',
    bpm: 140,
    description: 'Tốc độ cao. Snare đánh liên tục xen kẽ Kick.',
    pattern: ['Kick+HiHatOpen', 'HiHatOpen', 'Snare+HiHatOpen', 'HiHatOpen', 'Kick+HiHatOpen', 'Kick+HiHatOpen', 'Snare+HiHatOpen', 'HiHatOpen']
  },
  {
    id: 'd_high_2',
    title: 'Funk Parasiddle',
    difficulty: 'High',
    bpm: 95,
    description: 'Nhiều nốt Kick và Snare ma (Ghost notes).',
    pattern: ['Kick+HiHat', 'Snare', 'HiHat', 'Kick', 'Snare+HiHat', 'Kick', 'HiHat', 'Snare']
  },

  // HARD / EXPERT
  {
    id: 'd_hard_1',
    title: 'Syncopated Funk Master',
    difficulty: 'Hard',
    bpm: 105,
    description: 'Nhịp đảo phách phức tạp giữa Kick và Snare đòi hỏi độc lập tứ chi.',
    pattern: ['Kick+HiHat', 'HiHat', 'Snare', 'Kick+HiHat', 'HiHat', 'Snare', 'Kick', 'Snare+HiHat']
  },
  {
    id: 'd_hard_2',
    title: 'Metal Double Bass',
    difficulty: 'Hard',
    bpm: 120,
    description: 'Giả lập 2 chân Kick liên tục (Double Pedal).',
    pattern: ['Kick+Crash', 'Kick+HiHat', 'Snare+HiHat', 'Kick+HiHat', 'Kick+HiHat', 'Kick+HiHat', 'Snare+HiHat', 'Kick+HiHat']
  },
  
  // CUSTOM / TECHNICAL ROCK
  {
    id: 'd_custom_rock_pro',
    title: 'Technical Rock Challenge (Custom)',
    difficulty: 'Custom',
    bpm: 130,
    description: 'Thử thách kỹ thuật cao: Linear drumming, đảo phách (Syncopation) và Ghost notes. Kết hợp giữa tay và chân phức tạp.',
    pattern: [
      'Kick+Crash', 'Snare', 'Kick', 'Snare', // Beat 1
      'HiHatOpen', 'Kick', 'Snare+HiHat', 'Kick', // Beat 2
      'Tom1', 'Tom2', 'Floor', 'Kick', // Fill
      'Crash', 'Snare', 'Kick+Kick', 'Crash+Ride' // End
    ]
  }
];

const VirtualDrums: React.FC = () => {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [activeDrum, setActiveDrum] = useState<string | null>(null);
  
  // Audio Routing
  const masterGainRef = useRef<GainNode | null>(null);
  const recordDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const backingTrackSourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Practice State
  const [exercises, setExercises] = useState<DrumExercise[]>(DRUM_EXERCISES);
  const [mode, setMode] = useState<'free' | 'practice' | 'analyze'>('free');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DrumExercise['difficulty']>('Easy');
  const [selectedExercise, setSelectedExercise] = useState<DrumExercise | null>(null);
  const [isRecordingPractice, setIsRecordingPractice] = useState(false);
  const [recordedSequence, setRecordedSequence] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<DrumEvaluation | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  
  // Metronome State
  const [isPlayingMetronome, setIsPlayingMetronome] = useState(false);
  const metronomeInterval = useRef<number | null>(null);

  // Demo Playback State
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const demoIntervalRef = useRef<number | null>(null);

  // Analysis State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzedDrumData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Studio State
  const [isStudioRecording, setIsStudioRecording] = useState(false);
  const [studioAudioBlob, setStudioAudioBlob] = useState<string | null>(null);
  const [isLooping, setIsLooping] = useState(false);
  const [backingTrackUrl, setBackingTrackUrl] = useState<string | null>(null);
  const backingAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtx({ latencyHint: 'interactive' }); // Optimized for low latency
    
    // Master routing
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.8;
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    const recordDest = ctx.createMediaStreamDestination();
    masterGain.connect(recordDest);
    recordDestRef.current = recordDest;

    setAudioContext(ctx);
    
    // Warm up the context for mobile
    const warmUp = () => {
      if (ctx.state === 'suspended') ctx.resume();
      window.removeEventListener('click', warmUp);
      window.removeEventListener('touchstart', warmUp);
    };
    window.addEventListener('click', warmUp);
    window.addEventListener('touchstart', warmUp);

    return () => {
      ctx.close();
      if (metronomeInterval.current) window.clearInterval(metronomeInterval.current);
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    };
  }, []);

  // Metronome Logic
  const toggleMetronome = () => {
    if (isPlayingMetronome) {
      if (metronomeInterval.current) window.clearInterval(metronomeInterval.current);
      setIsPlayingMetronome(false);
    } else {
      if (!audioContext || !selectedExercise) return;
      const intervalMs = (60 / selectedExercise.bpm) * 1000;
      playClickSound(); // Initial
      metronomeInterval.current = window.setInterval(() => {
        playClickSound();
      }, intervalMs);
      setIsPlayingMetronome(true);
    }
  };

  const playClickSound = () => {
    if (!audioContext || !masterGainRef.current) return;
    createClick(audioContext, masterGainRef.current);
  };

  const playDrumSound = (type: string, isAutoPlay: boolean = false) => {
    if (!audioContext || !masterGainRef.current) return;
    if (audioContext.state === 'suspended') audioContext.resume();

    const dest = masterGainRef.current;

    // Normalize input key
    const normalizedType = type.toLowerCase().trim();

    switch (normalizedType) {
      case 'kick': createKick(audioContext, dest); break;
      case 'snare': createSnare(audioContext, dest); break;
      case 'hihat': 
      case 'hihat-closed': createMetallicSound(audioContext, dest, 'closed'); break;
      case 'hihat-open': 
      case 'hihatopen': createMetallicSound(audioContext, dest, 'open'); break;
      case 'tom1': createTom(audioContext, dest, 200); break;
      case 'tom2': createTom(audioContext, dest, 150); break;
      case 'floor': createTom(audioContext, dest, 100); break;
      case 'crash': createMetallicSound(audioContext, dest, 'crash'); break;
      case 'ride': createMetallicSound(audioContext, dest, 'ride'); break;
    }

    // Visual Trigger (Non-blocking)
    // For visualizer to work, we need to map normalized sound back to UI ID
    let uiId = normalizedType;
    if (normalizedType === 'hihat') uiId = 'hihat-closed';
    if (normalizedType === 'hihatopen') uiId = 'hihat-open';

    // State update for visual - separate from audio trigger to ensure low latency
    requestAnimationFrame(() => {
        setActiveDrum(uiId);
        setTimeout(() => setActiveDrum(null), 100);
    });

    // Practice Recording Logic: Only record if USER played it, not demo
    if (isRecordingPractice && !isAutoPlay) {
      setRecordedSequence(prev => [...prev, normalizedType]);
    }
  };

  // Safe wrapper for pointer events (Zero Latency)
  const handlePadTrigger = (e: React.PointerEvent | React.MouseEvent, type: string) => {
    e.preventDefault(); // Prevent default touch actions like zoom
    playDrumSound(type);
  };

  // --- Demo Playback Logic ---
  const toggleDemo = () => {
    if (isPlayingDemo) {
        if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
        setIsPlayingDemo(false);
    } else {
        // If playing from analysis result (no selectedExercise), use analysis data
        const data = selectedExercise || (mode === 'analyze' && analysisResult ? { pattern: analysisResult.pattern, bpm: analysisResult.bpm } : null);
        
        if (!data) return;
        
        setIsPlayingDemo(true);
        let step = 0;
        
        // Assume pattern represents 8th notes (standard for these exercises)
        // Interval = (60 / BPM) * 1000 / 2 (for 8th notes)
        const bpm = data.bpm || 100;
        const intervalMs = (60 / bpm) * 1000 / 2;

        const playStep = () => {
             if (step >= data.pattern.length) {
                 step = 0; // Loop
             }
             const hits = data.pattern[step].split('+');
             hits.forEach(hit => playDrumSound(hit, true));
             step++;
        };

        playStep(); // Play first immediately
        demoIntervalRef.current = window.setInterval(playStep, intervalMs);
    }
  };

  useEffect(() => {
      // Stop demo if exercise changes or mode changes
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      setIsPlayingDemo(false);
  }, [selectedExercise, mode]);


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


  // Keyboard Mapping
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      
      const map: { [key: string]: string } = {
        ' ': 'kick', 'f': 'snare', 'j': 'hihat-closed', 'k': 'hihat-open',
        'g': 'tom1', 'h': 'tom2', 'b': 'floor', 'd': 'crash', 'l': 'ride'
      };
      if (map[key]) playDrumSound(map[key]);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audioContext, isRecordingPractice]);

  const toggleRecordingPractice = async () => {
    if (isRecordingPractice) {
      setIsRecordingPractice(false);
      if (isPlayingMetronome) toggleMetronome();
      // Also stop demo if playing
      if (isPlayingDemo) toggleDemo();
      
      if (selectedExercise && recordedSequence.length > 0) {
        setIsEvaluating(true);
        const result = await evaluateDrumPractice(selectedExercise.pattern, recordedSequence);
        setEvaluation(result);
        setIsEvaluating(false);
      }
    } else {
      setRecordedSequence([]);
      setEvaluation(null);
      setIsRecordingPractice(true);
      if (!isPlayingMetronome) toggleMetronome();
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
    const result = await analyzeDrumFile(selectedFile);
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const handleAddToPracticeAndStart = () => {
    if (!analysisResult) return;
    const newExercise: DrumExercise = {
      id: `custom_d_${Date.now()}`,
      title: analysisResult.title,
      difficulty: 'Custom',
      bpm: analysisResult.bpm || 100,
      description: `Phân tích AI: ${analysisResult.description}`,
      pattern: analysisResult.pattern.length > 0 ? analysisResult.pattern : ['Kick', 'Snare']
    };
    setExercises(prev => [...prev, newExercise]);
    setMode('practice');
    setSelectedDifficulty('Custom');
    setSelectedExercise(newExercise);
    
    // Auto start
    setRecordedSequence([]);
    setEvaluation(null);
    setIsRecordingPractice(true);

    setSelectedFile(null);
    setPreviewUrl(null);
    setAnalysisResult(null);
  };

  const filteredExercises = exercises.filter(ex => ex.difficulty === selectedDifficulty);

  // Helper for Guide Visuals
  const getNextGuideHits = (): string[] => {
    if (!selectedExercise || !isRecordingPractice || isPlayingDemo) return [];
    // We treat pattern as a loop for practice generally, but here let's guide the next expected step linearly based on recorded length
    // If recordedSequence is longer than pattern, we loop the index
    const index = recordedSequence.length % selectedExercise.pattern.length;
    const step = selectedExercise.pattern[index];
    const rawHits = step.split('+');
    
    // Normalize hints to match activeDrum IDs
    return rawHits.map(h => {
        let id = h.toLowerCase().trim();
        if (id === 'hihat') return 'hihat-closed';
        if (id === 'hihatopen') return 'hihat-open';
        return id;
    });
  };

  const guideHits = getNextGuideHits();

  const isGuide = (id: string) => guideHits.includes(id);

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 p-4 max-w-7xl mx-auto">
      
      {/* Sidebar Controls */}
      <div className="w-full lg:w-1/3 bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl h-fit">
        <div className="flex bg-slate-900 p-1 rounded-lg mb-6">
          <button 
            onClick={() => { setMode('free'); setSelectedExercise(null); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'free' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
          >
            Studio
          </button>
          <button 
            onClick={() => setMode('practice')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'practice' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
          >
            Luyện tập
          </button>
          <button 
            onClick={() => { setMode('analyze'); setSelectedExercise(null); }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${mode === 'analyze' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
          >
            Phân tích AI
          </button>
        </div>

        {mode === 'analyze' && (
          <div className="space-y-6 animate-fade-in">
             <div className="border-2 border-dashed border-slate-600 rounded-lg p-6 text-center hover:border-red-500 transition-colors">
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
                  ${!selectedFile ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-red-600 hover:bg-red-500 text-white'}
                `}
             >
               {isAnalyzing ? 'Đang phân tích...' : 'Phân Tích Tiết Tấu'}
             </button>

             {analysisResult && (
               <div className="bg-slate-900 p-4 rounded-lg border border-red-500/50 animate-fade-in">
                 <h3 className="font-bold text-white text-lg">{analysisResult.title}</h3>
                 <div className="text-xs text-red-300 font-mono mb-4 break-words bg-black/30 p-2 rounded">
                   {analysisResult.pattern.join(' -> ')}
                 </div>
                 
                 <div className="flex gap-2">
                    <button 
                      onClick={toggleDemo} 
                      className={`flex-1 py-2 rounded font-bold text-sm ${isPlayingDemo ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-700 text-white hover:bg-slate-600'}`}
                    >
                      {isPlayingDemo ? '■ Dừng' : '▶ Nghe Thử'}
                    </button>
                    <button onClick={handleAddToPracticeAndStart} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded shadow-lg animate-pulse">Tạo Bài Tập & Bắt Đầu</button>
                 </div>
               </div>
             )}
          </div>
        )}

        {mode === 'practice' && (
          <div className="space-y-4 animate-fade-in">
             <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
               {(['Easy', 'Medium', 'High', 'Hard', 'Custom'] as const).map(d => (
                 <button 
                  key={d} 
                  onClick={() => { setSelectedDifficulty(d); setSelectedExercise(null); }}
                  className={`px-3 py-1 text-xs rounded-full border whitespace-nowrap ${selectedDifficulty === d ? 'bg-red-900/50 border-red-500 text-red-200' : 'border-slate-600 text-slate-400'}`}
                 >
                   {d}
                 </button>
               ))}
             </div>

             {!selectedExercise ? (
               <div className="space-y-2 max-h-[400px] overflow-y-auto">
                 {filteredExercises.map(ex => (
                   <div key={ex.id} onClick={() => setSelectedExercise(ex)} className="p-3 bg-slate-700 hover:bg-slate-600 rounded cursor-pointer border-l-4 border-red-500/50 hover:border-red-500">
                     <div className="flex justify-between">
                        <h4 className="font-bold text-white">{ex.title}</h4>
                        <span className="text-xs bg-slate-900 px-2 py-0.5 rounded text-slate-300">{ex.bpm} BPM</span>
                     </div>
                     <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ex.description}</p>
                   </div>
                 ))}
               </div>
             ) : (
               <div className="space-y-4">
                 <div className="flex justify-between items-start">
                   <div>
                     <h3 className="font-bold text-lg text-white">{selectedExercise.title}</h3>
                     <p className="text-sm text-red-400 font-bold">{selectedExercise.bpm} BPM</p>
                   </div>
                   <button onClick={() => setSelectedExercise(null)} className="text-xs text-slate-400 underline">Đổi bài</button>
                 </div>
                 
                 <div className="bg-slate-900 p-3 rounded border border-slate-700 text-xs font-mono text-slate-300 break-words">
                   {selectedExercise.pattern.join(' -> ')}
                 </div>

                 <div className="flex gap-2">
                    <button
                        onClick={toggleDemo}
                        disabled={isRecordingPractice}
                        className={`flex-1 py-3 rounded-lg font-bold transition-all border border-red-500/50 text-xs
                        ${isPlayingDemo 
                            ? 'bg-red-900/50 text-red-200 animate-pulse' 
                            : 'bg-slate-700 hover:bg-slate-600 text-red-300'}
                        `}
                    >
                        {isPlayingDemo ? '■ Dừng Mẫu' : '▶ Nghe Mẫu'}
                    </button>

                    <button
                        onClick={toggleRecordingPractice}
                        disabled={isEvaluating}
                        className={`flex-[2] py-3 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2 text-xs
                        ${isRecordingPractice ? 'bg-red-600 animate-pulse text-white' : 'bg-red-700 hover:bg-red-600 text-white'}
                        `}
                    >
                        {isEvaluating ? 'Chấm Điểm...' : isRecordingPractice ? 'Dừng & Chấm' : 'Bắt Đầu'}
                    </button>
                 </div>

                  {evaluation && (
                    <div className="bg-slate-900 p-4 rounded-lg border border-slate-600 animate-fade-in">
                       <div className="flex justify-between items-center mb-2">
                         <span className="text-slate-400 text-sm">Điểm số</span>
                         <span className={`text-2xl font-bold ${evaluation.score > 80 ? 'text-green-400' : 'text-red-400'}`}>{evaluation.score}/100</span>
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
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
               <h3 className="text-red-400 font-bold mb-3 uppercase tracking-wider text-sm">Phòng Thu Trống</h3>
               
               <div className="mb-4 text-left">
                  <label className="block text-xs text-slate-500 mb-1">Nhạc nền (Beat)</label>
                  <input type="file" accept="audio/*" onChange={handleBackingTrackUpload} className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-slate-700 file:text-red-400 hover:file:bg-slate-600" />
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
                   className={`w-10 h-5 rounded-full cursor-pointer relative transition-colors ${isLooping ? 'bg-red-500' : 'bg-slate-600'}`}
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
                 <div className="mt-4 p-3 bg-slate-800 rounded border border-red-500/30">
                   <p className="text-xs text-red-300 mb-2 font-bold">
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
                    download={`suon-drums-${Date.now()}.webm`}
                    className="block w-full py-2 bg-red-700 hover:bg-red-600 text-white text-xs rounded font-bold text-center"
                   >
                     Tải xuống
                   </a>
                 </div>
               )}
            </div>

            <p>Sử dụng bàn phím hoặc chuột để chơi trống.</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-900 p-2 rounded">Space: Kick</div>
              <div className="bg-slate-900 p-2 rounded">F: Snare</div>
              <div className="bg-slate-900 p-2 rounded">J/K: Hi-Hat</div>
              <div className="bg-slate-900 p-2 rounded">D/L: Cymbal</div>
            </div>
          </div>
        )}
      </div>

      {/* Drum Visualizer */}
      <div className="flex-1 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 relative min-h-[500px] overflow-hidden select-none touch-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-700 via-slate-800 to-slate-900"></div>
        <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(#475569 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>

        <h2 className="absolute top-4 left-4 text-2xl font-bold text-white/20 pointer-events-none">Acoustic Kit</h2>
        <span className="absolute top-10 left-4 text-[10px] text-teal-400 font-mono tracking-widest border border-teal-500/50 px-2 rounded bg-black/50">ZERO LATENCY ENGINE</span>
        {isStudioRecording && <span className="absolute top-4 right-4 animate-pulse text-red-500 text-xs font-bold border border-red-500 px-2 rounded-full z-50 bg-black/50">REC ●</span>}

        {/* DRUM KIT LAYOUT (Top-Down View) */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-[500px] h-[500px]">
            {/* Bass Drum (Kick) */}
            <div 
              onPointerDown={(e) => handlePadTrigger(e, 'kick')}
              className={`absolute bottom-10 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full border-4 border-slate-400 bg-gradient-to-b from-red-900 to-black cursor-pointer shadow-2xl transition-transform active:scale-95 z-10 flex items-center justify-center
                ${activeDrum === 'kick' ? 'ring-4 ring-red-500 scale-95' : ''}
                ${isGuide('kick') ? 'ring-4 ring-red-500/80 animate-pulse brightness-150 shadow-[0_0_30px_red]' : ''}
              `}
            >
              <span className="text-white/30 font-bold pointer-events-none">KICK (Space)</span>
            </div>

            {/* Snare */}
            <div 
              onPointerDown={(e) => handlePadTrigger(e, 'snare')}
              className={`absolute bottom-20 left-20 w-24 h-24 rounded-full border-4 border-slate-300 bg-white/90 cursor-pointer shadow-xl transition-transform active:scale-95 z-20 flex items-center justify-center
                ${activeDrum === 'snare' ? 'bg-blue-200 ring-4 ring-blue-400' : ''}
                ${isGuide('snare') ? 'ring-4 ring-blue-400/80 animate-pulse brightness-125 shadow-[0_0_30px_blue]' : ''}
              `}
            >
               <span className="text-slate-800/50 font-bold pointer-events-none">SNARE (F)</span>
            </div>

            {/* Tom 1 */}
            <div 
               onPointerDown={(e) => handlePadTrigger(e, 'tom1')}
               className={`absolute top-24 left-32 w-20 h-20 rounded-full border-4 border-slate-500 bg-slate-800 cursor-pointer shadow-lg transition-transform active:scale-95 z-10 flex items-center justify-center
                 ${activeDrum === 'tom1' ? 'bg-slate-700 ring-2 ring-slate-400' : ''}
                 ${isGuide('tom1') ? 'ring-4 ring-white/50 animate-pulse brightness-150' : ''}
               `}
            >
              <span className="text-white/30 text-xs pointer-events-none">TOM 1 (G)</span>
            </div>

            {/* Tom 2 */}
            <div 
               onPointerDown={(e) => handlePadTrigger(e, 'tom2')}
               className={`absolute top-24 right-32 w-20 h-20 rounded-full border-4 border-slate-500 bg-slate-800 cursor-pointer shadow-lg transition-transform active:scale-95 z-10 flex items-center justify-center
                 ${activeDrum === 'tom2' ? 'bg-slate-700 ring-2 ring-slate-400' : ''}
                 ${isGuide('tom2') ? 'ring-4 ring-white/50 animate-pulse brightness-150' : ''}
               `}
            >
              <span className="text-white/30 text-xs pointer-events-none">TOM 2 (H)</span>
            </div>

            {/* Floor Tom */}
            <div 
               onPointerDown={(e) => handlePadTrigger(e, 'floor')}
               className={`absolute bottom-20 right-16 w-28 h-28 rounded-full border-4 border-slate-500 bg-slate-800 cursor-pointer shadow-lg transition-transform active:scale-95 z-10 flex items-center justify-center
                 ${activeDrum === 'floor' ? 'bg-slate-700 ring-2 ring-slate-400' : ''}
                 ${isGuide('floor') ? 'ring-4 ring-white/50 animate-pulse brightness-150' : ''}
               `}
            >
              <span className="text-white/30 text-sm pointer-events-none">FLOOR (B)</span>
            </div>

            {/* Hi-Hat */}
            <div className="absolute bottom-32 left-0 flex flex-col gap-2 items-center">
               <div 
                 onPointerDown={(e) => handlePadTrigger(e, 'hihat-closed')}
                 className={`w-20 h-20 rounded-full border-4 border-yellow-600 bg-yellow-200/80 cursor-pointer shadow-xl transition-transform active:scale-95 z-30 flex items-center justify-center relative
                   ${activeDrum === 'hihat-closed' ? 'bg-yellow-100 ring-4 ring-yellow-400' : ''}
                   ${isGuide('hihat-closed') ? 'ring-4 ring-yellow-400 animate-pulse brightness-125 shadow-[0_0_30px_yellow]' : ''}
                 `}
               >
                 <span className="text-yellow-900/50 font-bold text-xs pointer-events-none">HIHAT (J)</span>
               </div>
               <button 
                  onPointerDown={(e) => handlePadTrigger(e, 'hihat-open')}
                  className={`px-3 py-1 bg-slate-700 rounded-full text-[10px] text-white border border-slate-600 
                    ${activeDrum === 'hihat-open' ? 'bg-yellow-600' : ''}
                    ${isGuide('hihat-open') ? 'bg-yellow-600/80 animate-pulse border-white' : ''}
                  `}
               >
                 Open (K)
               </button>
            </div>

            {/* Crash Cymbal */}
            <div 
               onPointerDown={(e) => handlePadTrigger(e, 'crash')}
               className={`absolute top-0 left-10 w-28 h-28 rounded-full border-2 border-yellow-500 bg-gradient-to-tr from-yellow-200 to-yellow-600 opacity-90 cursor-pointer shadow-xl transition-transform active:scale-95 z-30 flex items-center justify-center
                 ${activeDrum === 'crash' ? 'animate-pulse brightness-125' : ''}
                 ${isGuide('crash') ? 'ring-4 ring-yellow-300 animate-pulse brightness-150' : ''}
               `}
            >
               <span className="text-black/30 font-bold pointer-events-none">CRASH (D)</span>
            </div>

            {/* Ride Cymbal */}
            <div 
               onPointerDown={(e) => handlePadTrigger(e, 'ride')}
               className={`absolute top-0 right-10 w-32 h-32 rounded-full border-2 border-yellow-600 bg-gradient-to-tl from-yellow-300 to-yellow-700 opacity-90 cursor-pointer shadow-xl transition-transform active:scale-95 z-30 flex items-center justify-center
                 ${activeDrum === 'ride' ? 'animate-pulse brightness-125' : ''}
                 ${isGuide('ride') ? 'ring-4 ring-yellow-300 animate-pulse brightness-150' : ''}
               `}
            >
               <span className="text-black/30 font-bold pointer-events-none">RIDE (L)</span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default VirtualDrums;