import React from "react";
import { HistoryEntry } from "../types";
import { 
  Calendar, Clock, Heart, Dumbbell, Trash2, TrendingUp, Award, 
  BarChart2, Zap, Trophy, ShieldAlert 
} from "lucide-react";
import { motion } from "motion/react";

interface WorkoutHistoryProps {
  history: HistoryEntry[];
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
}

export default function WorkoutHistory({ history, onDeleteEntry, onClearHistory }: WorkoutHistoryProps) {
  
  // Stats Calculation
  const totalWorkouts = history.length;
  const totalMinutes = history.reduce((acc, curr) => acc + curr.durationMinutes, 0);
  
  // Simple streak calculator (consecutive training days within 3 days window)
  const calculateStreak = () => {
    if (history.length === 0) return 0;
    
    // Sort history by date descending
    const sorted = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    let streak = 1;
    let lastDate = new Date(sorted[0].date);
    lastDate.setHours(0, 0, 0, 0);

    for (let i = 1; i < sorted.length; i++) {
      const currDate = new Date(sorted[i].date);
      currDate.setHours(0, 0, 0, 0);
      
      const diffTime = Math.abs(lastDate.getTime() - currDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        streak++;
        lastDate = currDate;
      } else if (diffDays > 1) {
        break; // Streak broken
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();

  // Format date helper
  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Feeling badge color mapper
  const getFeelingBadge = (feeling: HistoryEntry["feeling"]) => {
    const maps = {
      excelente: { label: "🔥 Excelente", style: "bg-emerald-950/40 border-emerald-500/30 text-emerald-400" },
      bom: { label: "⚡ Bom", style: "bg-blue-950/40 border-blue-500/30 text-blue-400" },
      cansado: { label: "😴 Cansado", style: "bg-amber-950/40 border-amber-500/30 text-amber-400" },
      ruim: { label: "👎 Ruim", style: "bg-rose-950/40 border-rose-500/30 text-rose-400" },
    };
    const mapped = maps[feeling] || maps.bom;
    return (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${mapped.style}`}>
        {mapped.label}
      </span>
    );
  };

  return (
    <div className="w-full bg-zinc-950 text-zinc-100 p-1 rounded-2xl">
      {/* Visual Analytics / Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        
        {/* Card 1: Total Sessions */}
        <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl flex items-center gap-3 relative overflow-hidden border-neon">
          <div className="w-10 h-10 rounded-lg bg-emerald-950/40 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-mono block">Treinos Realizados</span>
            <span className="text-2xl font-black text-white font-mono">{totalWorkouts}</span>
          </div>
        </div>

        {/* Card 2: Total Minutes */}
        <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl flex items-center gap-3 relative overflow-hidden">
          <div className="w-10 h-10 rounded-lg bg-blue-950/40 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-mono block">Tempo de Esforço</span>
            <span className="text-2xl font-black text-white font-mono">{totalMinutes} <span className="text-xs text-zinc-400">min</span></span>
          </div>
        </div>

        {/* Card 3: Streak Tracker */}
        <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl flex items-center gap-3 relative overflow-hidden">
          <div className="w-10 h-10 rounded-lg bg-amber-950/40 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-mono block">Consistência Atual</span>
            <span className="text-2xl font-black text-white font-mono">{currentStreak} <span className="text-xs text-zinc-400">{currentStreak === 1 ? "dia" : "dias"}</span></span>
          </div>
        </div>

      </div>

      {/* History Header & Control */}
      <div className="flex justify-between items-center mb-4 pt-2">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-emerald-400" /> Histórico Semanal de Evolução
        </h2>
        
        {history.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm("Deseja realmente limpar todo o seu histórico de treinos?")) {
                onClearHistory();
              }
            }}
            className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1 bg-rose-950/10 px-2.5 py-1.5 rounded-lg border border-rose-500/20 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Limpar Histórico
          </button>
        )}
      </div>

      {/* Main Timeline List */}
      <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
        {history.length > 0 ? (
          history.map((entry, eIdx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: eIdx * 0.05 }}
              className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl relative hover:border-zinc-800 transition"
            >
              <button
                onClick={() => onDeleteEntry(entry.id)}
                className="absolute top-4 right-4 p-1.5 rounded-md hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition cursor-pointer"
                title="Excluir este registro"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              {/* Title & Metadata row */}
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs font-black text-zinc-200">
                  {entry.dayName}
                </span>
                <span className="text-zinc-600">•</span>
                <span className="text-[10px] text-zinc-400 flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-zinc-500" /> {formatDate(entry.date)}
                </span>
                <span className="text-zinc-600">•</span>
                <span className="text-[10px] text-zinc-400 flex items-center gap-1 font-mono">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" /> {entry.durationMinutes} min
                </span>
                <span className="text-zinc-600">•</span>
                {getFeelingBadge(entry.feeling)}
              </div>

              {/* Logged exercises list */}
              <div className="bg-zinc-950/60 rounded-lg p-3 border border-zinc-850/50">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1">
                  <Dumbbell className="w-3.5 h-3.5 text-emerald-400" /> Cargas e Séries Registradas:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                  {entry.exercises.map((exLog, exIdx) => {
                    const hasCargas = exLog.weights && exLog.weights.length > 0;
                    return (
                      <div key={exIdx} className="flex justify-between items-center border-b border-zinc-900 pb-1.5 last:border-0 last:pb-0">
                        <span className="font-bold text-zinc-300 truncate max-w-[170px]">{exLog.exerciseName}</span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {exLog.seriesCompleted} séries {hasCargas && `(máx: ${Math.max(...exLog.weights)} kg)`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="text-center py-12 bg-zinc-900/40 border border-dashed border-zinc-800 rounded-xl">
            <div className="w-12 h-12 rounded-full bg-zinc-950 border border-zinc-850 flex items-center justify-center mx-auto mb-3 text-zinc-500">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-zinc-400 text-sm">Sem treinos salvos</h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto">
              Seu histórico de evolução está vazio. Complete um treino ativo para gravar suas estatísticas!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
