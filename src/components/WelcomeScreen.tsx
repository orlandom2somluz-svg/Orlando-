import React, { useState } from "react";
import { UserProfile } from "../types";
import { Dumbbell, Sparkles, User, Target, CalendarDays, ChevronRight } from "lucide-react";
import { motion } from "motion/react";

interface WelcomeScreenProps {
  onProfileComplete: (profile: UserProfile) => void;
}

export default function WelcomeScreen({ onProfileComplete }: WelcomeScreenProps) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState<UserProfile["level"]>("Intermediário");
  const [objective, setObjective] = useState<UserProfile["objective"]>("Hipertrofia");
  const [daysPerWeek, setDaysPerWeek] = useState<UserProfile["daysPerWeek"]>(4);

  const levels: UserProfile["level"][] = ["Iniciante", "Intermediário", "Avançado"];
  const levelDescriptions = {
    Iniciante: "Estou começando agora ou voltando a treinar.",
    Intermediário: "Já treino consistentemente há alguns meses.",
    Avançado: "Treino pesado de forma constante e conheço os movimentos.",
  };

  const objectives: { value: UserProfile["objective"]; label: string; desc: string }[] = [
    { value: "Hipertrofia", label: "Hipertrofia", desc: "Foco em ganho de massa muscular" },
    { value: "Definição muscular", label: "Definição Muscular", desc: "Foco em queimar gordura mantendo músculos" },
    { value: "Emagrecimento", label: "Emagrecimento", desc: "Foco em queima calórica e perda de peso" },
    { value: "Força", label: "Força", desc: "Foco em aumento de força máxima e potência" },
  ];

  const days: UserProfile["daysPerWeek"][] = [2, 3, 4, 5, 6];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onProfileComplete({
      name: name.trim(),
      level,
      objective,
      daysPerWeek,
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden">
      {/* Decorative ambient neon glows */}
      <div className="absolute top-[-10%] left-[-10%] w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-80 h-80 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg bg-zinc-900/80 border border-zinc-800/80 rounded-2xl p-6 sm:p-8 backdrop-blur-md shadow-2xl relative border-neon"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-emerald-950/40 rounded-2xl flex items-center justify-center border border-emerald-500/30 mb-3 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
            <Dumbbell className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2 glow-neon">
            TREINO <span className="text-emerald-400">IA</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1 text-center">
            Seu Personal Trainer Inteligente e Aplicativo Fitness de Elite
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Campo Nome */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
              <User className="w-4.5 h-4.5 text-emerald-400" /> Como podemos te chamar?
            </label>
            <input
              type="text"
              required
              placeholder="Digite seu nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
            />
          </div>

          {/* Campo Nível */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
              <Sparkles className="w-4.5 h-4.5 text-emerald-400" /> Nível de Treino
            </label>
            <div className="grid grid-cols-1 gap-2.5">
              {levels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`flex flex-col items-start p-3 text-left rounded-xl border transition-all ${
                    level === lvl
                      ? "bg-emerald-950/30 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.1)]"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <span className={`font-semibold ${level === lvl ? "text-emerald-400" : "text-zinc-200"}`}>
                    {lvl}
                  </span>
                  <span className="text-xs text-zinc-400 mt-0.5">{levelDescriptions[lvl]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Campo Objetivo */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
              <Target className="w-4.5 h-4.5 text-emerald-400" /> Objetivo Principal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {objectives.map((obj) => (
                <button
                  key={obj.value}
                  type="button"
                  onClick={() => setObjective(obj.value)}
                  className={`flex flex-col items-start p-3 text-left rounded-xl border transition-all ${
                    objective === obj.value
                      ? "bg-emerald-950/30 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.1)]"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <span className={`font-semibold ${objective === obj.value ? "text-emerald-400" : "text-zinc-200"}`}>
                    {obj.label}
                  </span>
                  <span className="text-[10px] text-zinc-400 mt-0.5 leading-tight">{obj.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Dias Disponíveis */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
              <CalendarDays className="w-4.5 h-4.5 text-emerald-400" /> Frequência Semanal
            </label>
            <div className="flex justify-between items-center bg-zinc-950 border border-zinc-800 p-2 rounded-xl">
              <span className="text-zinc-400 text-sm ml-2">Dias disponíveis:</span>
              <div className="flex gap-1">
                {days.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setDaysPerWeek(day)}
                    className={`w-9 h-9 rounded-lg font-bold text-sm transition-all flex items-center justify-center ${
                      daysPerWeek === day
                        ? "bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    {day}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Botão Salvar e Continuar */}
          <button
            type="submit"
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all shadow-[0_4px_20px_rgba(16,185,129,0.25)] hover:shadow-[0_4px_25px_rgba(16,185,129,0.35)] flex items-center justify-center gap-2 text-base cursor-pointer"
          >
            Configurar Meu Treino Inteligente <ChevronRight className="w-5 h-5" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}
