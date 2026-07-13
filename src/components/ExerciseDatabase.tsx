import React, { useState } from "react";
import { Search, Dumbbell, Play, X, Video } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const BUILT_IN_DATABASE = {
  Peito: [
    { name: "Supino reto", desc: "Exercício fundamental para o desenvolvimento global do peitoral maior.", videoId: "sqOw2Y6u9as" },
    { name: "Supino inclinado", desc: "Foco na porção clavicular (superior) do peito.", videoId: "l8S0zZ79t8Y" },
    { name: "Supino declinado", desc: "Foco na porção inferior do peitoral.", videoId: "8_DGlp1gW8E" },
    { name: "Crucifixo", desc: "Excelente isolador de peitoral, trabalhando alongamento máximo.", videoId: "7SNoVf3N3zM" },
    { name: "Crossover", desc: "Isolador realizado em polias que mantém a tensão contínua em todo o movimento.", videoId: "H3vGvV3fL8I" }
  ],
  Costas: [
    { name: "Puxada frontal", desc: "Trabalha principalmente a largura das costas (latíssimo do dorso).", videoId: "4gW9bZ7XkLg" },
    { name: "Remada baixa", desc: "Exercício com pegada neutra ou pronada para espessura das costas.", videoId: "fXG0v_hbybE" },
    { name: "Remada curvada", desc: "Exercício livre com barra essencial para a densidade das costas.", videoId: "g_7zD09X0oE" },
    { name: "Barra fixa", desc: "Exercício de calistenia desafiador para força e expansão dorsal.", videoId: "3YvfRx31v-E" }
  ],
  Bíceps: [
    { name: "Rosca direta", desc: "O clássico construtor de bíceps com barra reta ou W.", videoId: "Z_Y_q6tX_Z0" },
    { name: "Rosca alternada", desc: "Feito com halteres, permitindo a supinação do punho para pico do bíceps.", videoId: "x_OQe-K7vO4" },
    { name: "Rosca martelo", desc: "Foco no músculo braquial e braquiorradial (antebraço), pegada neutra.", videoId: "3_qYV4X_eY8" }
  ],
  Tríceps: [
    { name: "Tríceps pulley", desc: "Isolador clássico na polia alta com barra reta ou corda.", videoId: "rO_7gG8yBIE" },
    { name: "Tríceps francês", desc: "Foco no trabalho da cabeça longa do tríceps, esticando os braços acima da cabeça.", videoId: "f_eK8yXh39w" },
    { name: "Tríceps testa", desc: "Exercício deitado com barra ou halteres focado na cabeça longa e lateral.", videoId: "Z2_R9p-z8Fk" }
  ],
  Pernas: [
    { name: "Agachamento", desc: "O rei dos exercícios de perna, recruta quadríceps, glúteos e posterior.", videoId: "6Vv9POnfU3I" },
    { name: "Leg Press", desc: "Trabalha quadríceps e glúteos de forma segura com grande sobrecarga.", videoId: "8_yvXWq9v_Y" },
    { name: "Cadeira extensora", desc: "Excelente exercício isolador focado na definição dos quadríceps.", videoId: "Iq9y3VfXhL4" },
    { name: "Mesa flexora", desc: "Isolador para a porção posterior da coxa (isquiotibiais).", videoId: "y9d877v-f8o" }
  ],
  Ombro: [
    { name: "Desenvolvimento", desc: "Exercício composto essencial para a porção anterior e lateral do deltoide.", videoId: "U-A_W3_R_Fk" },
    { name: "Elevação lateral", desc: "Isolador indispensável para dar largura e aspecto em 'V' aos ombros.", videoId: "3vD-eeR-zZk" },
    { name: "Elevação frontal", desc: "Trabalha a porção anterior do deltoide de forma isolada.", videoId: "KkYpY-q0S_4" }
  ]
};

interface ExerciseDatabaseProps {
  onClose?: () => void;
  onSelectExercise?: (exerciseName: string) => void;
}

export default function ExerciseDatabase({ onClose, onSelectExercise }: ExerciseDatabaseProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Tudo");
  const [playingVideo, setPlayingVideo] = useState<{ name: string; videoId: string } | null>(null);

  const categories = ["Tudo", ...Object.keys(BUILT_IN_DATABASE)];

  const getFilteredExercises = () => {
    let result: Array<{ name: string; desc: string; category: string; videoId: string }> = [];

    // Flatten lists
    Object.entries(BUILT_IN_DATABASE).forEach(([cat, list]) => {
      list.forEach((ex) => {
        result.push({ ...ex, category: cat });
      });
    });

    // Filter by category
    if (activeCategory !== "Tudo") {
      result = result.filter((ex) => ex.category === activeCategory);
    }

    // Filter by search
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (ex) =>
          ex.name.toLowerCase().includes(q) ||
          ex.desc.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q)
      );
    }

    return result;
  };

  const filtered = getFilteredExercises();

  return (
    <div className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-5 relative">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl font-bold text-white tracking-tight">Banco Inteligente de Exercícios</h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Barra de Pesquisa */}
      <div className="relative mb-5">
        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          placeholder="Pesquisar exercício ou músculo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 text-sm transition"
        />
      </div>

      {/* Categorias */}
      <div className="flex gap-1.5 overflow-x-auto pb-3.5 scrollbar-thin scrollbar-thumb-zinc-800">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeCategory === cat
                ? "bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.25)]"
                : "bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Lista de Exercícios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1 mt-1">
        {filtered.length > 0 ? (
          filtered.map((ex, idx) => (
            <div
              key={idx}
              className="bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/80 hover:border-emerald-500/30 p-3.5 rounded-xl transition flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-white text-sm">{ex.name}</h3>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-500/20 uppercase tracking-wider">
                    {ex.category}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{ex.desc}</p>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-800/50">
                <button
                  onClick={() => setPlayingVideo({ name: ex.name, videoId: ex.videoId })}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Video className="w-4 h-4" /> Ver vídeo instrutivo
                </button>

                {onSelectExercise && (
                  <button
                    onClick={() => onSelectExercise(ex.name)}
                    className="px-2.5 py-1 bg-emerald-950/50 hover:bg-emerald-500 hover:text-black border border-emerald-500/30 text-emerald-400 text-[11px] font-bold rounded-lg transition-all cursor-pointer"
                  >
                    Adicionar +
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 text-center py-8 text-zinc-500 text-sm">
            Nenhum exercício encontrado para "{search}"
          </div>
        )}
      </div>

      {/* Video Modal Overlay */}
      <AnimatePresence>
        {playingVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl relative"
            >
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-emerald-400" /> Execução Correta: {playingVideo.name}
                </h3>
                <button
                  onClick={() => setPlayingVideo(null)}
                  className="p-1 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative aspect-video bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${playingVideo.videoId}?autoplay=1`}
                  title={playingVideo.name}
                  referrerPolicy="no-referrer"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full border-0"
                ></iframe>
              </div>
              <div className="p-3 bg-zinc-950 text-center text-xs text-zinc-500 font-mono">
                Vídeo instrutivo integrado do YouTube. Siga a postura correta para evitar lesões.
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
