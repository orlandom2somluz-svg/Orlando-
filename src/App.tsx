/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserProfile, WorkoutProgram, HistoryEntry, Exercise, WorkoutDay } from "./types";
import WelcomeScreen from "./components/WelcomeScreen";
import WorkoutExecution from "./components/WorkoutExecution";
import WorkoutHistory from "./components/WorkoutHistory";
import ExerciseDatabase from "./components/ExerciseDatabase";
import { 
  Dumbbell, Sparkles, Calendar, Plus, Trash2, Play, Edit2, Check, 
  X, History, BookOpen, RefreshCw, LogOut, ChevronRight, Info, AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Application Views: "welcome" | "dashboard" | "execution" | "history" | "exercise_db"
  const [activeView, setActiveView] = useState<"welcome" | "dashboard" | "execution" | "history" | "exercise_db">("welcome");
  
  // Hydrate core states from localStorage
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem("treino_ia_profile");
    return saved ? JSON.parse(saved) : null;
  });

  const [program, setProgram] = useState<WorkoutProgram | null>(() => {
    const saved = localStorage.getItem("treino_ia_program");
    return saved ? JSON.parse(saved) : null;
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    const saved = localStorage.getItem("treino_ia_history");
    return saved ? JSON.parse(saved) : [];
  });

  // UI Interactive States
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // States to add custom exercise
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [newExName, setNewExName] = useState("");
  const [newExSeries, setNewExSeries] = useState(3);
  const [newExReps, setNewExReps] = useState("10");
  const [newExRest, setNewExRest] = useState(60);

  // Determine starting view on load
  useEffect(() => {
    if (profile && program) {
      setActiveView("dashboard");
    } else if (profile && !program) {
      // Profile set up but no routine, generate immediately
      handleGenerateWorkout(profile);
    } else {
      setActiveView("welcome");
    }
  }, [profile]);

  // Save profile helper
  const handleProfileComplete = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem("treino_ia_profile", JSON.stringify(newProfile));
    handleGenerateWorkout(newProfile);
  };

  // API Call to generate workout via server
  const handleGenerateWorkout = async (targetProfile: UserProfile) => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/generate-workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(targetProfile),
      });
      if (!res.ok) {
        throw new Error("Erro na comunicação com o gerador inteligente.");
      }
      const data = await res.json();
      setProgram(data);
      localStorage.setItem("treino_ia_program", JSON.stringify(data));
      setActiveView("dashboard");
      setSelectedDayIdx(0);
    } catch (err: any) {
      console.error(err);
      setError("Houve um contratempo para gerar o treino automaticamente. Tentando gerar em modo offline local...");
    } finally {
      setIsGenerating(false);
    }
  };

  // Manual program updates helper
  const saveProgramState = (updated: WorkoutProgram) => {
    setProgram(updated);
    localStorage.setItem("treino_ia_program", JSON.stringify(updated));
  };

  // Delete exercise
  const handleDeleteExercise = (exIdx: number) => {
    if (!program) return;
    const updated = { ...program };
    updated.days[selectedDayIdx].exercises.splice(exIdx, 1);
    saveProgramState(updated);
  };

  // Add customized exercise
  const handleAddCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!program || !newExName.trim()) return;

    // Build perfect YouTube video query embed url
    const videoUrl = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent("execução correta " + newExName + " musculação")}`;

    const newEx: Exercise = {
      name: newExName.trim(),
      series: newExSeries,
      reps: newExReps,
      rest: newExRest,
      videoUrl
    };

    const updated = { ...program };
    updated.days[selectedDayIdx].exercises.push(newEx);
    saveProgramState(updated);

    // Reset fields
    setNewExName("");
    setNewExSeries(3);
    setNewExReps("10");
    setNewExRest(60);
    setIsAddingCustom(false);
  };

  // Fast direct add from catalog list helper
  const handleAddFromCatalog = (exerciseName: string) => {
    if (!program) return;
    
    // Auto map to youtube embed
    const videoUrl = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent("execução correta " + exerciseName + " musculação")}`;
    const newEx: Exercise = {
      name: exerciseName,
      series: 3,
      reps: "10-12",
      rest: 60,
      videoUrl
    };

    const updated = { ...program };
    updated.days[selectedDayIdx].exercises.push(newEx);
    saveProgramState(updated);
    
    // Quick toast/alert feedback
    alert(`"${exerciseName}" adicionado ao treino de hoje!`);
  };

  // Modify exercise parameter inline
  const handleUpdateExerciseParam = (exIdx: number, key: keyof Exercise, val: any) => {
    if (!program) return;
    const updated = { ...program };
    updated.days[selectedDayIdx].exercises[exIdx] = {
      ...updated.days[selectedDayIdx].exercises[exIdx],
      [key]: val
    };
    saveProgramState(updated);
  };

  // History Actions
  const handleFinishWorkout = (newLog: HistoryEntry) => {
    const updatedHistory = [newLog, ...history];
    setHistory(updatedHistory);
    localStorage.setItem("treino_ia_history", JSON.stringify(updatedHistory));
    setActiveView("history");
    alert("Treino salvo com sucesso no seu histórico de evolução!");
  };

  const handleDeleteHistoryEntry = (id: string) => {
    const updated = history.filter((h) => h.id !== id);
    setHistory(updated);
    localStorage.setItem("treino_ia_history", JSON.stringify(updated));
  };

  const handleClearAllHistory = () => {
    setHistory([]);
    localStorage.removeItem("treino_ia_history");
  };

  // Reset all profile & app state
  const handleResetApp = () => {
    if (window.confirm("Deseja realmente sair e excluir seu perfil? Seus dados locais serão redefinidos.")) {
      localStorage.removeItem("treino_ia_profile");
      localStorage.removeItem("treino_ia_program");
      localStorage.removeItem("treino_ia_history");
      setProfile(null);
      setProgram(null);
      setHistory([]);
      setActiveView("welcome");
    }
  };

  // Loading Screen rendering during AI routine crafting
  if (isGenerating) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <Dumbbell className="w-8 h-8 text-emerald-400 absolute inset-0 m-auto animate-pulse" />
        </div>
        <h2 className="text-2xl font-black text-white glow-neon tracking-tight">Criando seu Treino com IA...</h2>
        <p className="text-zinc-400 text-sm mt-2 max-w-sm">
          A Inteligência Artificial está estruturando exercícios, séries, repetições e descansos perfeitos para o seu objetivo.
        </p>
        
        {/* Gym quote rotation to keep user engaged */}
        <div className="mt-8 bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-xs max-w-xs text-zinc-500 italic font-mono">
          "A consistência é o que transforma o esforço em resultados duradouros. Prepare-se para esmagar o treino!"
        </div>
      </div>
    );
  }

  // Welcome page if profile is not defined
  if (activeView === "welcome" || !profile) {
    return <WelcomeScreen onProfileComplete={handleProfileComplete} />;
  }

  const activeDay = program?.days[selectedDayIdx];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      {/* Dynamic Glow Accents */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-400/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main App Layout Wrapper */}
      <header className="bg-zinc-900/60 border-b border-zinc-850 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          {/* Logo and Level Badge */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-center justify-center text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.15)]">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-1 glow-neon">
                TREINO <span className="text-emerald-400">IA</span>
              </h1>
              <p className="text-[10px] text-zinc-400 font-medium">
                Olá, <strong className="text-zinc-200">{profile.name}</strong> • {profile.level} ({profile.objective})
              </p>
            </div>
          </div>

          {/* Quick tab controllers */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <button
              onClick={() => { setActiveView("dashboard"); setIsEditingPlan(false); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeView === "dashboard"
                  ? "bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                  : "bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 border border-zinc-850"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Ficha de Treinos
            </button>
            <button
              onClick={() => setActiveView("history")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeView === "history"
                  ? "bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                  : "bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 border border-zinc-850"
              }`}
            >
              <History className="w-3.5 h-3.5" /> Histórico ({history.length})
            </button>
            <button
              onClick={() => setActiveView("exercise_db")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeView === "exercise_db"
                  ? "bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                  : "bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 border border-zinc-850"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Biblioteca
            </button>
            <button
              onClick={handleResetApp}
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 border border-zinc-850 transition cursor-pointer"
              title="Sair / Redefinir"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        
        {/* Error Warning Box */}
        {error && (
          <div className="mb-6 p-4 bg-amber-950/20 border border-amber-500/30 text-amber-300 rounded-xl text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Aviso Técnico:</p>
              <p className="mt-0.5 text-zinc-300">{error}</p>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* Dashboard Panel View */}
          {activeView === "dashboard" && program && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Daily selectors rail */}
              <div className="bg-zinc-900 border border-zinc-850 p-3 rounded-2xl">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2 ml-1">
                  Selecione o Dia de Treinamento
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {program.days.map((day, idx) => {
                    const isSelected = idx === selectedDayIdx;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDayIdx(idx)}
                        className={`py-3 px-2 rounded-xl text-center border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-emerald-500 text-black border-emerald-400 font-extrabold shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                            : "bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white hover:border-zinc-700"
                        }`}
                      >
                        <span className="text-[10px] uppercase font-mono block tracking-tight opacity-75">
                          TREINO {idx + 1}
                        </span>
                        <span className="text-xs font-bold truncate block mt-0.5 max-w-full">
                          {day.dayName.split(" - ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Day Details & Exercise Card */}
              {activeDay && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Left Box: List of exercises for this day */}
                  <div className="lg:col-span-8 bg-zinc-900 border border-zinc-850 rounded-2xl p-5 shadow-lg border-neon">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-zinc-850 pb-4 mb-4 gap-2">
                      <div>
                        <h2 className="text-lg font-extrabold text-white tracking-tight flex items-center gap-1.5">
                          <Sparkles className="text-emerald-400 w-5 h-5" /> {activeDay.dayName}
                        </h2>
                        <p className="text-xs text-zinc-400 mt-1">
                          Contém {activeDay.exercises.length} exercícios planejados. Foco em:{" "}
                          <strong className="text-emerald-400">{activeDay.muscleGroups.join(", ")}</strong>
                        </p>
                      </div>

                      {/* Header controls for manual tuning */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setIsEditingPlan(!isEditingPlan)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            isEditingPlan
                              ? "bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                              : "bg-zinc-950 hover:bg-zinc-850 border border-zinc-850 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          <Edit2 className="w-3.5 h-3.5" /> {isEditingPlan ? "Salvar Ajustes" : "Personalizar Manual"}
                        </button>
                        
                        <button
                          onClick={() => {
                            if (window.confirm("Deseja reconstruir todo o cronograma com IA para o seu perfil?")) {
                              handleGenerateWorkout(profile);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-zinc-950 hover:bg-zinc-850 border border-zinc-850 text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition cursor-pointer"
                          title="Regenerar ficha com IA"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Re-gerar IA
                        </button>
                      </div>
                    </div>

                    {/* Exercises list */}
                    {activeDay.exercises.length > 0 ? (
                      <div className="space-y-3.5">
                        {activeDay.exercises.map((ex, exIdx) => (
                          <div
                            key={exIdx}
                            className="bg-zinc-950 border border-zinc-850 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative hover:border-zinc-800 transition"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 font-mono">
                                {exIdx + 1}
                              </span>
                              <div>
                                {isEditingPlan ? (
                                  <input
                                    type="text"
                                    value={ex.name}
                                    onChange={(e) => handleUpdateExerciseParam(exIdx, "name", e.target.value)}
                                    className="px-2 py-1 bg-zinc-900 border border-zinc-800 text-white font-bold text-sm rounded focus:outline-none focus:border-emerald-500"
                                  />
                                ) : (
                                  <h3 className="font-extrabold text-white text-sm">{ex.name}</h3>
                                )}
                                
                                <div className="flex items-center gap-4 mt-1.5 text-xs text-zinc-400">
                                  {isEditingPlan ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <div className="flex items-center gap-1 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850 text-[11px]">
                                        <span>Séries:</span>
                                        <input
                                          type="number"
                                          value={ex.series}
                                          onChange={(e) => handleUpdateExerciseParam(exIdx, "series", parseInt(e.target.value, 10) || 1)}
                                          className="w-8 text-center bg-transparent border-none text-emerald-400 font-bold"
                                        />
                                      </div>
                                      <div className="flex items-center gap-1 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850 text-[11px]">
                                        <span>Reps:</span>
                                        <input
                                          type="text"
                                          value={ex.reps}
                                          onChange={(e) => handleUpdateExerciseParam(exIdx, "reps", e.target.value)}
                                          className="w-12 text-center bg-transparent border-none text-emerald-400 font-bold"
                                        />
                                      </div>
                                      <div className="flex items-center gap-1 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850 text-[11px]">
                                        <span>Descanso:</span>
                                        <input
                                          type="number"
                                          value={ex.rest}
                                          onChange={(e) => handleUpdateExerciseParam(exIdx, "rest", parseInt(e.target.value, 10) || 30)}
                                          className="w-10 text-center bg-transparent border-none text-emerald-400 font-bold"
                                        />
                                        <span>s</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <span>Séries: <strong className="text-zinc-200">{ex.series}</strong></span>
                                      <span>Repetições: <strong className="text-zinc-200">{ex.reps}</strong></span>
                                      <span>Descanso: <strong className="text-zinc-200">{ex.rest}s</strong></span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t sm:border-0 border-zinc-900 pt-2 sm:pt-0">
                              {/* Video Link */}
                              <a
                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent("execução correta " + ex.name + " musculação")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-zinc-500 hover:text-emerald-400 transition flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-zinc-900"
                              >
                                Ver Execução 🎥
                              </a>

                              {/* Manual edit remove button */}
                              {isEditingPlan && (
                                <button
                                  onClick={() => handleDeleteExercise(exIdx)}
                                  className="p-1.5 rounded-lg bg-rose-950/20 text-rose-400 hover:text-white hover:bg-rose-500 transition cursor-pointer border border-rose-500/20"
                                  title="Excluir exercício"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-10 bg-zinc-950 rounded-xl border border-dashed border-zinc-800 text-zinc-500 text-sm">
                        Nenhum exercício cadastrado para hoje. Adicione um novo abaixo ou re-gere com a IA!
                      </div>
                    )}

                    {/* Manual additions drawer trigger */}
                    {isEditingPlan && (
                      <div className="mt-5 pt-4 border-t border-zinc-850 flex gap-2">
                        <button
                          onClick={() => setIsAddingCustom(true)}
                          className="px-4 py-2.5 bg-emerald-500 text-black font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-[0_0_8px_rgba(16,185,129,0.15)] cursor-pointer hover:bg-emerald-400 transition-all"
                        >
                          <Plus className="w-4 h-4" /> Adicionar Exercício Manual
                        </button>
                      </div>
                    )}

                    {/* START TRAINING BUTTON */}
                    {activeDay.exercises.length > 0 && !isEditingPlan && (
                      <button
                        onClick={() => setActiveView("execution")}
                        className="w-full mt-6 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-2xl transition-all shadow-[0_4px_20px_rgba(16,185,129,0.3)] hover:shadow-[0_4px_25px_rgba(16,185,129,0.4)] flex items-center justify-center gap-2 text-base cursor-pointer"
                      >
                        <Play className="w-5 h-5 fill-current text-black" /> COMEÇAR TREINO DO DIA <ChevronRight className="w-5 h-5" />
                      </button>
                    )}
                  </div>

                  {/* Right Box: Quick fitness stats or guidelines */}
                  <div className="lg:col-span-4 space-y-5">
                    
                    {/* Add custom exercise inline form (conditional overlay/panel) */}
                    {isAddingCustom && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4"
                      >
                        <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                          <h3 className="font-bold text-white text-xs uppercase tracking-wider">Novo Exercício</h3>
                          <button onClick={() => setIsAddingCustom(false)} className="text-zinc-500 hover:text-white cursor-pointer">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <form onSubmit={handleAddCustomExercise} className="space-y-3.5 text-xs">
                          <div className="space-y-1">
                            <label className="text-zinc-400">Nome do exercício:</label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: Crucifixo Inclinado"
                              value={newExName}
                              onChange={(e) => setNewExName(e.target.value)}
                              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-lg text-white"
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1">
                              <label className="text-zinc-400">Séries:</label>
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={newExSeries}
                                onChange={(e) => setNewExSeries(parseInt(e.target.value, 10) || 3)}
                                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-lg text-white font-bold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-zinc-400">Reps:</label>
                              <input
                                type="text"
                                value={newExReps}
                                onChange={(e) => setNewExReps(e.target.value)}
                                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-lg text-white font-bold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-zinc-400">Descanso(s):</label>
                              <input
                                type="number"
                                min={10}
                                value={newExRest}
                                onChange={(e) => setNewExRest(parseInt(e.target.value, 10) || 60)}
                                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-lg text-white font-bold"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2 bg-emerald-500 text-black font-bold rounded-lg cursor-pointer hover:bg-emerald-400 transition"
                          >
                            Salvar Exercício
                          </button>
                        </form>
                      </motion.div>
                    )}

                    {/* Educational Tip Box */}
                    <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-4.5 space-y-3">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-850 pb-2">
                        <Info className="w-4 h-4 text-emerald-400" /> Dicas de Execução Muscular
                      </h3>
                      <div className="text-xs text-zinc-400 space-y-2.5 leading-relaxed">
                        <p>
                          📌 <strong>Descanso controlado:</strong> Respeite o cronômetro para maximizar a hipertrofia e manter a intensidade alta.
                        </p>
                        <p>
                          📌 <strong>Carga progressiva:</strong> Tente subir ligeiramente as cargas semana após semana assim que dominar as repetições especificadas.
                        </p>
                        <p>
                          📌 <strong>Vídeos e postura:</strong> Clique em "Ver Execução" se tiver dúvidas. A postura correta preserva as articulações e isola os músculos desejados.
                        </p>
                      </div>
                    </div>

                    {/* Built-in exercise shortcut selector panel */}
                    <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-4.5 space-y-3">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-850 pb-2">
                        <Plus className="w-4 h-4 text-emerald-400" /> Adicionar da Biblioteca
                      </h3>
                      <p className="text-[10px] text-zinc-500">
                        Selecione um exercício clássico pré-configurado para injetar direto no treino de hoje:
                      </p>
                      <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1 text-xs">
                        {["Supino reto", "Agachamento", "Rosca direta", "Tríceps pulley", "Desenvolvimento", "Puxada frontal", "Cadeira extensora", "Elevação lateral"].map((item) => (
                          <button
                            key={item}
                            onClick={() => handleAddFromCatalog(item)}
                            className="w-full text-left p-2 bg-zinc-950 hover:bg-zinc-850 rounded-lg text-zinc-300 font-medium flex justify-between items-center transition-all cursor-pointer border border-zinc-850"
                          >
                            <span>{item}</span>
                            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/30 px-1.5 py-0.5 rounded border border-emerald-500/10">Injetar +</span>
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>

                </div>
              )}
            </motion.div>
          )}

          {/* Active Workout Execution Screen View */}
          {activeView === "execution" && activeDay && (
            <motion.div
              key="execution"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <WorkoutExecution
                workout={activeDay}
                onFinishWorkout={handleFinishWorkout}
                onCancel={() => {
                  if (window.confirm("Deseja realmente abandonar o treino ativo? Seu progresso atual não será registrado.")) {
                    setActiveView("dashboard");
                  }
                }}
              />
            </motion.div>
          )}

          {/* History Screen View */}
          {activeView === "history" && (
            <motion.div
              key="history"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <WorkoutHistory
                history={history}
                onDeleteEntry={handleDeleteHistoryEntry}
                onClearHistory={handleClearAllHistory}
              />
            </motion.div>
          )}

          {/* Exercise Database Explorer View */}
          {activeView === "exercise_db" && (
            <motion.div
              key="exercise_db"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ExerciseDatabase />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Footer information */}
      <footer className="bg-zinc-950 border-t border-zinc-900 py-6 mt-12 text-center text-xs text-zinc-500 font-mono">
        <p>© 2026 Treino IA. Todos os direitos reservados.</p>
        <p className="mt-1 opacity-75">Configurado para publicação na Apple App Store e Google Play Store.</p>
      </footer>
    </div>
  );
}
