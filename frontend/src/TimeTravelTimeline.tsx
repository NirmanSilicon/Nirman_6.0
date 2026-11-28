import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Clock, FastForward, Sparkles, Activity } from 'lucide-react';

interface TimeTravelTimelineProps {
  currentFormattedTime: string;
  minuteOfDay: number;
  onMinuteChange: (minute: number | ((prev: number) => number)) => void;
  onResetToLive: () => void;
  isLive: boolean;
  className?: string;
}

const TIMELINE_EVENTS = [
  { minute: 600, time: '10:00', label: 'Normal Operation', emoji: '🟢' },
  { minute: 615, time: '10:15', label: 'Demand Rising', emoji: '📈' },
  { minute: 630, time: '10:30', label: 'Crowding Warning', emoji: '⚠️' },
  { minute: 640, time: '10:40', label: 'Disruption Event', emoji: '🚨' },
  { minute: 660, time: '11:00', label: 'Intervention Recovery', emoji: '🛡️' },
];

export const TimeTravelTimeline: React.FC<TimeTravelTimelineProps> = ({
  currentFormattedTime,
  minuteOfDay,
  onMinuteChange,
  onResetToLive,
  isLive,
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 5>(1);
  const timerRef = useRef<any>(null);

  // Playback timer
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        onMinuteChange((prev) => {
          const next = (prev + 2 * speed) % 1440;
          return next;
        });
      }, 500);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, speed, onMinuteChange]);

  // Format minute to HH:MM
  const formatMinute = (m: number) => {
    const hours = Math.floor(m / 60) % 24;
    const mins = Math.floor(m % 60);
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  const minRange = 480; // 08:00
  const maxRange = 1260; // 21:00

  return (
    <div
      className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-4xl bg-zinc-950/95 border border-cyan-500/40 backdrop-blur-xl rounded-2xl p-3.5 shadow-2xl shadow-cyan-950/40 text-zinc-100 font-mono text-xs transition-all ${className}`}
    >
      <div className="flex flex-col gap-2">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between gap-3">
          
          {/* Left: Time Travel Label & Clock */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <Clock className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: isPlaying ? '3s' : '15s' }} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-bold">
                <span className="text-[10px] uppercase tracking-widest text-cyan-400">Time Travel Engine</span>
                {!isLive && (
                  <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-950 text-amber-300 border border-amber-500/40 font-bold">
                    REPLAYING
                  </span>
                )}
              </div>
              <div className="text-sm font-black text-white font-mono tracking-wider">
                {currentFormattedTime || formatMinute(minuteOfDay)}
              </div>
            </div>
          </div>

          {/* Center Playback Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-950'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-950'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            {/* Speed Multipliers */}
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-0.5">
              {([1, 2, 5] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    speed === s ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* Right Action: Reset to Live / 10:00 */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setIsPlaying(false);
                onMinuteChange(600); // 10:00
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-[10px] font-bold transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>10:00</span>
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                onResetToLive();
              }}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-colors ${
                isLive
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border-zinc-800'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
              <span>Now (Live)</span>
            </button>
          </div>
        </div>

        {/* Timeline Slider with Event Pips */}
        <div className="relative pt-1 pb-1">
          <input
            type="range"
            min={minRange}
            max={maxRange}
            step="1"
            value={Math.max(minRange, Math.min(maxRange, minuteOfDay))}
            onChange={(e) => {
              setIsPlaying(false);
              onMinuteChange(Number(e.target.value));
            }}
            className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
          />

          {/* Milestone Quick Jump Buttons */}
          <div className="flex justify-between items-center mt-1.5 text-[9px] text-zinc-500 font-mono">
            {TIMELINE_EVENTS.map((evt) => (
              <button
                key={evt.minute}
                onClick={() => {
                  setIsPlaying(false);
                  onMinuteChange(evt.minute);
                }}
                className={`flex items-center gap-0.5 hover:text-cyan-300 transition-colors ${
                  Math.abs(minuteOfDay - evt.minute) < 8 ? 'text-cyan-300 font-bold' : ''
                }`}
              >
                <span>{evt.emoji}</span>
                <span>{evt.time}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimeTravelTimeline;
