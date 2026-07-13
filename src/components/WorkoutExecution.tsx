import React, { useState, useEffect, useRef } from "react";
import { WorkoutDay, Exercise, HistoryEntry, ExerciseLog } from "../types";
import { 
  Play, Pause, SkipForward, Check, RotateCcw, ArrowLeft, ArrowRight, 
  Video, Save, Dumbbell, Timer, Flame, Award, Volume2 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface WorkoutExecutionProps {
  workout: WorkoutDay;
  onFinishWorkout: (log: HistoryEntry) => void;
  onCancel: () => void;
}

export default function WorkoutExecution({ workout, onFinishWorkout, onCancel }: WorkoutExecutionProps) {
  const [currentExerciseIdx, setCurrentExerciseIdx] = useState(0);
  
  // Track weights and reps for all sets of all exercises
  // Structure: exerciseIndex -> setIndex -> { weight: number, reps: number, completed: boolean }
  const [exerciseTracking, setExerciseTracking] = useState<Record<number, Array<{ weight: number; reps: number; completed: boolean }>>>(() => {
    const initial: Record<number, Array<{ weight: number; reps: number; completed: boolean }>> = {};
    workout.exercises.forEach((ex, exIdx) => {
      initial[exIdx] = Array.from({ length: ex.series }, () => ({
        weight: 10, // default initial weight (can be edited)
        reps: parseInt(ex.reps.split("-")[0], 10) || 10,
        completed: false
      }));
    });
    return initial;
  });

  const activeExercise = workout.exercises[currentExerciseIdx];
  const activeSets = exerciseTracking[currentExerciseIdx] || [];

  // Rest Timer State
  const [restTotal, setRestTotal] = useState(activeExercise?.rest || 60);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sound & Speech trigger
  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz (A5)
      
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
      
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel(); // cancel any active speech
        const utterance = new SpeechSynthesisUtterance("Hora da próxima série!");
        utterance.lang = "pt-BR";
        utterance.rate = 1.0;
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      console.warn("Speech/Audio failed or blocked by gesture rules:", e);
    }
  };

  // Handle timer tick
  useEffect(() => {
    if (isTimerActive && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isTimerActive && timeLeft === 0) {
      setIsTimerActive(false);
      playBeep();
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isTimerActive, timeLeft]);

  // Adjust default timer length when swapping exercises
  useEffect(() => {
    if (activeExercise) {
      setRestTotal(activeExercise.rest);
    }
  }, [currentExerciseIdx, activeExercise]);

  // Total duration tracking
  const startTimeRef = useRef<number>(Date.now());

  // Input change helpers
  const handleWeightChange = (setIdx: number, val: string) => {
    const num = parseFloat(val) || 0;
    setExerciseTracking((prev) => {
      const sets = [...prev[currentExerciseIdx]];
      sets[setIdx] = { ...sets[setIdx], weight: num };
      return { ...prev, [currentExerciseIdx]: sets };
    });
  };

  const handleRepsChange = (setIdx: number, val: string) => {
    const num = parseInt(val, 10) || 0;
    setExerciseTracking((prev) => {
      const sets = [...prev[currentExerciseIdx]];
      sets[setIdx] = { ...sets[setIdx], reps: num };
      return { ...prev, [currentExerciseIdx]: sets };
    });
  };

  // Toggle complete set & Trigger Rest Timer
  const toggleSetComplete = (setIdx: number) => {
    setExerciseTracking((prev) => {
      const sets = [...prev[currentExerciseIdx]];
      const nextCompleted = !sets[setIdx].completed;
      sets[setIdx] = { ...sets[setIdx], completed: nextCompleted };

      // If it was checked (marked completed), automatically trigger rest timer
      if (nextCompleted) {
        setTimeLeft(activeExercise.rest);
        setIsTimerActive(true);
      } else {
        // If unchecked, turn off active timer
        setIsTimerActive(false);
      }

      return { ...prev, [currentExerciseIdx]: sets };
    });
  };

  // Finish session dialog
  const [isFinishing, setIsFinishing] = useState(false);
  const [feeling, setFeeling] = useState<HistoryEntry["feeling"]>("excelente");

  const submitWorkoutToHistory = () => {
    const durationMinutes = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 60000));
    
    // Construct exact completed series log
    const exercisesLogged: ExerciseLog[] = workout.exercises.map((ex, idx) => {
      const tracking = exerciseTracking[idx] || [];
      const completedSets = tracking.filter((t) => t.completed);
      return {
        exerciseName: ex.name,
        seriesCompleted: completedSets.length,
        weights: tracking.map((t) => t.weight),
        reps: tracking.map((t) => t.reps)
      };
    });

    const entry: HistoryEntry = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      dayName: workout.dayName,
      muscleGroups: workout.muscleGroups,
      durationMinutes,
      exercises: exercisesLogged,
      feeling
    };

    onFinishWorkout(entry);
  };

  // Formatting helper for time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Active series count helper (e.g. 2/4)
  const completedCount = activeSets.filter((s) => s.completed).length;
  const totalSets = activeSets.length;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 text-zinc-100 min-h-screen flex flex-col justify-between">
      <div>
        {/* Top Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white bg-zinc-900 px-3 py-2 rounded-xl border border-zinc-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Cancelar Treino
          </button>
          <div className="text-right">
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded-md border border-emerald-500/20 uppercase tracking-wider block border-neon">
              Treino Ativo
            </span>
            <span className="text-xs text-zinc-400 mt-1 block font-mono">
              {workout.muscleGroups.join(" + ")}
            </span>
          </div>
        </div>

        {/* Exercise Flow Navigation Row */}
        <div className="flex gap-1.5 overflow-x-auto pb-4 mb-5 max-w-full">
          {workout.exercises.map((ex, idx) => {
            const isCurrent = idx === currentExerciseIdx;
            const isDone = (exerciseTracking[idx] || []).every((s) => s.completed);
            return (
              <button
                key={idx}
                onClick={() => {
                  setCurrentExerciseIdx(idx);
                  setIsTimerActive(false); // Stop timer on exercise swap
                }}
                className={`px-3 py-2 rounded-xl text-left border transition-all cursor-pointer flex-1 min-w-[130px] flex flex-col justify-between ${
                  isCurrent
                    ? "bg-emerald-950/30 border-emerald-500 text-white"
                    : isDone
                    ? "bg-zinc-900/40 border-emerald-500/20 text-emerald-500"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-850"
                }`}
              >
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-bold">
                  EXERCÍCIO {idx + 1}
                </span>
                <span className="text-xs font-bold truncate block max-w-[110px] text-zinc-200">
                  {ex.name}
                </span>
                <span className="text-[10px] text-zinc-400 mt-1 flex items-center gap-1">
                  <Check className={`w-3 h-3 ${isDone ? "text-emerald-400" : "text-zinc-500"}`} /> 
                  {(exerciseTracking[idx] || []).filter(s => s.completed).length}/{ex.series} séries
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Grid: Info/Video on Left, Logger/Timer on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Column A: Exercise Demonstration & Video */}
          <div className="lg:col-span-5 bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
                <Video className="w-5 h-5 text-emerald-400 animate-pulse" /> Postura & Execução
              </h2>
            </div>

            <div className="relative aspect-video rounded-xl bg-black border border-zinc-800 overflow-hidden mb-3">
              <iframe
                src={activeExercise.videoUrl}
                title={activeExercise.name}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>

            <div>
              <h3 className="font-extrabold text-white text-base">{activeExercise.name}</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="text-[10px] bg-zinc-950 px-2 py-1 rounded-md text-zinc-400 font-mono">
                  Séries: {activeExercise.series}
                </span>
                <span className="text-[10px] bg-zinc-950 px-2 py-1 rounded-md text-zinc-400 font-mono">
                  Reps: {activeExercise.reps}
                </span>
                <span className="text-[10px] bg-zinc-950 px-2 py-1 rounded-md text-zinc-400 font-mono">
                  Descanso: {activeExercise.rest}s
                </span>
              </div>
            </div>
          </div>

          {/* Column B: Series Logging Table & Rest Timer */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Logging Panel */}
            <div className="bg-zinc-900 border border-zinc-800/85 rounded-2xl p-5 shadow-xl">
              <div className="flex justify-between items-center border-b border-zinc-850 pb-3 mb-4">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Dumbbell className="w-4 h-4 text-emerald-400" /> Séries do Exercício
                </h3>
                <span className="text-xs text-zinc-400 font-mono">
                  Série Atual: <strong className="text-emerald-400">{completedCount}</strong> de {totalSets}
                </span>
              </div>

              {/* Series List */}
              <div className="space-y-3">
                {activeSets.map((set, sIdx) => (
                  <div
                    key={sIdx}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                      set.completed
                        ? "bg-emerald-950/10 border-emerald-500/40 opacity-75"
                        : "bg-zinc-950 border-zinc-850 hover:border-zinc-800"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-zinc-900 flex items-center justify-center text-xs font-bold font-mono text-zinc-400">
                        {sIdx + 1}
                      </span>
                      <span className="text-xs font-semibold text-zinc-300">Série</span>
                    </div>

                    {/* Inputs */}
                    <div className="flex items-center gap-3">
                      {/* Weight Input */}
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={set.weight}
                          onChange={(e) => handleWeightChange(sIdx, e.target.value)}
                          disabled={set.completed}
                          className="w-14 px-1.5 py-1 text-center bg-zinc-900 border border-zinc-800 rounded-lg text-white font-bold text-xs focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                        />
                        <span className="text-[10px] text-zinc-500 uppercase font-bold">kg</span>
                      </div>

                      {/* Reps Input */}
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={set.reps}
                          onChange={(e) => handleRepsChange(sIdx, e.target.value)}
                          disabled={set.completed}
                          className="w-12 px-1.5 py-1 text-center bg-zinc-900 border border-zinc-800 rounded-lg text-white font-bold text-xs focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                        />
                        <span className="text-[10px] text-zinc-500 uppercase font-bold">reps</span>
                      </div>

                      {/* Finalizar Série Button */}
                      <button
                        onClick={() => toggleSetComplete(sIdx)}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                          set.completed
                            ? "bg-emerald-500 text-black shadow-[0_0_8px_rgba(16,185,129,0.3)]"
                            : "bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-zinc-500 hover:text-emerald-400"
                        }`}
                        title={set.completed ? "Desmarcar série" : "Finalizar série e iniciar descanso"}
                      >
                        <Check className="w-4.5 h-4.5 stroke-[3px]" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rest Timer Panel */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 relative overflow-hidden">
              {/* Neon border glow if active */}
              {isTimerActive && (
                <div className="absolute inset-0 border border-emerald-500/20 rounded-2xl pointer-events-none" />
              )}

              <div className="flex justify-between items-center border-b border-zinc-850 pb-3 mb-4">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Timer className="w-4 h-4 text-emerald-400" /> Cronômetro de Descanso
                </h3>
                {isTimerActive && (
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider animate-pulse flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" /> Descansando...
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left">
                  <div className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-white glow-neon">
                    {formatTime(isTimerActive ? timeLeft : restTotal)}
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1 font-mono uppercase tracking-wider">
                    META RECOMENDADA: {restTotal} SEGUNDOS
                  </p>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (isTimerActive) {
                        setIsTimerActive(false);
                      } else {
                        if (timeLeft === 0) setTimeLeft(restTotal);
                        setIsTimerActive(true);
                      }
                    }}
                    className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer ${
                      isTimerActive
                        ? "bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20"
                        : "bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                    }`}
                  >
                    {isTimerActive ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" /> Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" /> Começar
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setIsTimerActive(false);
                      setTimeLeft(0);
                    }}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" /> Pular descanso
                  </button>

                  <button
                    onClick={() => {
                      setTimeLeft(restTotal);
                      setIsTimerActive(true);
                    }}
                    className="p-2 bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl transition cursor-pointer"
                    title="Reiniciar cronômetro"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Navigation and Completion Actions at Bottom */}
      <div className="mt-8 border-t border-zinc-900 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        {/* Prev / Next buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (currentExerciseIdx > 0) {
                setCurrentExerciseIdx(currentExerciseIdx - 1);
                setIsTimerActive(false);
              }
            }}
            disabled={currentExerciseIdx === 0}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 border border-zinc-800 text-zinc-300 disabled:opacity-40 disabled:hover:bg-zinc-900 hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Anterior
          </button>
          <button
            onClick={() => {
              if (currentExerciseIdx < workout.exercises.length - 1) {
                setCurrentExerciseIdx(currentExerciseIdx + 1);
                setIsTimerActive(false);
              }
            }}
            disabled={currentExerciseIdx === workout.exercises.length - 1}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 border border-zinc-800 text-zinc-300 disabled:opacity-40 disabled:hover:bg-zinc-900 hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
          >
            Próximo <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Finish Workout Button */}
        <button
          onClick={() => setIsFinishing(true)}
          className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold rounded-xl transition-all shadow-[0_4px_15px_rgba(16,185,129,0.25)] flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          <Save className="w-4.5 h-4.5" /> FINALIZAR TREINO SEMANAL
        </button>
      </div>

      {/* Finish Feedback Dialog */}
      <AnimatePresence>
        {isFinishing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-md w-full relative"
            >
              <div className="text-center mb-6">
                <div className="w-14 h-14 bg-emerald-950/40 rounded-full flex items-center justify-center border border-emerald-500/30 mx-auto mb-4 text-emerald-400">
                  <Award className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-white tracking-tight">Treino Concluído!</h3>
                <p className="text-zinc-400 text-xs mt-1">
                  Parabéns pela dedicação. Como você está se sentindo após o treino de hoje?
                </p>
              </div>

              {/* Feelings Grid */}
              <div className="grid grid-cols-2 gap-2.5 mb-6">
                {(["excelente", "bom", "cansado", "ruim"] as const).map((feel) => {
                  const emojis = { excelente: "🔥 Excelente", bom: "⚡ Bom", cansado: "😴 Cansado", ruim: "👎 Ruim" };
                  return (
                    <button
                      key={feel}
                      onClick={() => setFeeling(feel)}
                      className={`py-3.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        feeling === feel
                          ? "bg-emerald-500 text-black border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                          : "bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-300"
                      }`}
                    >
                      {emojis[feel]}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsFinishing(false)}
                  className="flex-1 py-3 bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  onClick={submitWorkoutToHistory}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl font-bold text-xs transition-all shadow-[0_2px_10px_rgba(16,185,129,0.2)] cursor-pointer"
                >
                  Gravar no Histórico
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
