import React, { useState, useRef, useEffect, useCallback } from "react";
import { Mic, MicOff, SkipForward } from "lucide-react";

export default function VoiceCapture({ onComplete, score }) {
  const [recording, setRecording] = useState(false);
  const [timeLeft, setTimeLeft] = useState(5);
  const [stressScore, setStressScore] = useState(score || 50);
  const [stressLevel, setStressLevel] = useState("MODERATE");
  const [waveform, setWaveform] = useState(new Array(20).fill(0.1));
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const animRef = useRef(null);
  const timerRef = useRef(null);

  const getStressColor = (s) => s < 40 ? "#22C55E" : s < 70 ? "#F97316" : "#EF4444";
  const getStressLabel = (s) => s < 40 ? "LOW" : s < 70 ? "MODERATE" : "HIGH";

  const stopRecording = useCallback(() => {
    setRecording(false);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
    onComplete(stressScore);
  }, [stressScore, onComplete]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      analyserRef.current = analyser;

      setRecording(true);
      setTimeLeft(5);

      let elapsed = 0;
      timerRef.current = setInterval(() => {
        elapsed++;
        setTimeLeft(5 - elapsed);
        if (elapsed >= 5) stopRecording();
      }, 1000);

      // Analyse audio
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const timeArray = new Float32Array(analyser.fftSize);

      const analyse = () => {
        analyser.getByteFrequencyData(dataArray);
        analyser.getFloatTimeDomainData(timeArray);

        // RMS energy
        let rms = 0;
        for (let i = 0; i < timeArray.length; i++) rms += timeArray[i] * timeArray[i];
        rms = Math.sqrt(rms / timeArray.length);

        // Simple pitch estimation
        let maxVal = 0, maxIdx = 0;
        for (let i = 0; i < dataArray.length; i++) {
          if (dataArray[i] > maxVal) { maxVal = dataArray[i]; maxIdx = i; }
        }
        const freq = maxIdx * ctx.sampleRate / analyser.fftSize;

        // Jitter/shimmer approximation
        let jitter = 0;
        for (let i = 1; i < timeArray.length; i++) jitter += Math.abs(timeArray[i] - timeArray[i-1]);
        jitter /= timeArray.length;

        let base = 50;
        if (rms > 0.15) base += 20;
        if (jitter > 0.08) base += 15;
        if (freq > 200) base += 10;
        const newScore = Math.min(100, Math.max(0, base));
        setStressScore(newScore);
        setStressLevel(getStressLabel(newScore));

        // Waveform visualization
        const bars = [];
        const step = Math.floor(dataArray.length / 20);
        for (let i = 0; i < 20; i++) {
          bars.push(dataArray[i * step] / 255);
        }
        setWaveform(bars);

        animRef.current = requestAnimationFrame(analyse);
      };
      analyse();
    } catch {
      // Microphone not available, use default score
      onComplete(50);
    }
  };

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  const color = getStressColor(stressScore);

  return (
    <div className="w-full flex flex-col items-center" data-testid="voice-capture">
      <div className="w-16 h-16 rounded-2xl bg-forest-light border border-white/10 flex items-center justify-center mb-6 text-lime">
        <Mic className="w-8 h-8" />
      </div>
      <h2 className="font-heading text-2xl font-bold text-white mb-1 text-center">Voice Stress Check</h2>
      <p className="text-sm text-white/40 mb-6 text-center">
        {recording ? `Recording... ${timeLeft}s` : 'Say: "I\'m ready to check in today"'}
      </p>

      {/* Waveform */}
      <div className="flex items-center justify-center gap-1 h-16 mb-6" data-testid="voice-waveform">
        {waveform.map((v, i) => (
          <div
            key={i}
            className="w-2 rounded-full transition-all duration-100"
            style={{ height: `${Math.max(4, v * 60)}px`, backgroundColor: color }}
          />
        ))}
      </div>

      {/* Score Display */}
      <div className="text-center mb-6">
        <p className="text-sm text-white/40">Voice Stress</p>
        <p className="font-mono text-3xl font-bold" style={{ color }}>{stressScore}</p>
        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-md" style={{ color, backgroundColor: `${color}15` }}>{stressLevel}</span>
      </div>

      {/* Controls */}
      <div className="flex gap-3 w-full">
        {!recording ? (
          <>
            <button
              data-testid="start-voice-btn"
              onClick={startRecording}
              className="flex-1 bg-lime hover:bg-lime/90 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              <Mic className="w-4 h-4" /> Record
            </button>
            <button
              data-testid="skip-voice-btn"
              onClick={() => onComplete(50)}
              className="px-4 bg-forest-light border border-white/10 text-white/50 rounded-xl flex items-center justify-center gap-1 hover:text-white/80 transition-colors"
            >
              <SkipForward className="w-4 h-4" /> Skip
            </button>
          </>
        ) : (
          <button
            data-testid="stop-voice-btn"
            onClick={stopRecording}
            className="flex-1 bg-forest-light border border-lime/20 text-lime font-semibold py-3 rounded-xl flex items-center justify-center gap-2"
          >
            <MicOff className="w-4 h-4" /> Stop
          </button>
        )}
      </div>
    </div>
  );
}
