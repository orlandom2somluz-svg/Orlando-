import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// List of built-in exercises and their known educational YouTube video IDs
const EXERCISE_VIDEO_IDS: Record<string, string> = {
  "supino reto": "sqOw2Y6u9as",
  "supino inclinado": "l8S0zZ79t8Y",
  "supino declinado": "8_DGlp1gW8E",
  "crucifixo": "7SNoVf3N3zM",
  "crossover": "H3vGvV3fL8I",
  "puxada frontal": "4gW9bZ7XkLg",
  "remada baixa": "fXG0v_hbybE",
  "remada curvada": "g_7zD09X0oE",
  "barra fixa": "3YvfRx31v-E",
  "rosca direta": "Z_Y_q6tX_Z0",
  "rosca alternada": "x_OQe-K7vO4",
  "rosca martelo": "3_qYV4X_eY8",
  "tríceps pulley": "rO_7gG8yBIE",
  "tríceps francês": "f_eK8yXh39w",
  "tríceps testa": "Z2_R9p-z8Fk",
  "agachamento": "6Vv9POnfU3I",
  "leg press": "8_yvXWq9v_Y",
  "cadeira extensora": "Iq9y3VfXhL4",
  "mesa flexora": "y9d877v-f8o",
  "desenvolvimento": "U-A_W3_R_Fk",
  "elevação lateral": "3vD-eeR-zZk",
  "elevação frontal": "KkYpY-q0S_4",
};

// Map exercise name to get standard embed video link
function getExerciseVideoUrl(exerciseName: string): string {
  const normalized = exerciseName.toLowerCase().trim();
  // Try to find exact match
  if (EXERCISE_VIDEO_IDS[normalized]) {
    return `https://www.youtube.com/embed/${EXERCISE_VIDEO_IDS[normalized]}`;
  }
  // Try to find partial match
  for (const [key, value] of Object.entries(EXERCISE_VIDEO_IDS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return `https://www.youtube.com/embed/${value}`;
    }
  }
  // Fallback to native YouTube search list player! Highly interactive and dynamic.
  return `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent("execução correta " + exerciseName + " musculação")}`;
}

// Fallback rule-based generator in case Gemini is not configured or fails
function getFallbackWorkout(level: string, objective: string, days: number): any {
  // Muscle groups mapping per days
  let split: { dayName: string; muscleGroups: string[]; exercises: any[] }[] = [];

  const defaultExercises: Record<string, Array<{ name: string; series: number; reps: string; rest: number }>> = {
    "Peito": [
      { name: "Supino reto", series: 4, reps: "10-12", rest: 60 },
      { name: "Supino inclinado", series: 4, reps: "10", rest: 60 },
      { name: "Crucifixo máquina", series: 3, reps: "12-15", rest: 60 },
      { name: "Crossover", series: 3, reps: "12", rest: 60 }
    ],
    "Bíceps": [
      { name: "Rosca direta", series: 4, reps: "10-12", rest: 60 },
      { name: "Rosca alternada", series: 3, reps: "12", rest: 60 },
      { name: "Rosca martelo", series: 3, reps: "12", rest: 60 }
    ],
    "Costas": [
      { name: "Puxada frontal", series: 4, reps: "10-12", rest: 60 },
      { name: "Remada baixa", series: 4, reps: "10", rest: 60 },
      { name: "Remada curvada", series: 3, reps: "12", rest: 60 },
      { name: "Barra fixa", series: 3, reps: "Falha", rest: 90 }
    ],
    "Tríceps": [
      { name: "Tríceps pulley", series: 4, reps: "10-12", rest: 60 },
      { name: "Tríceps francês", series: 3, reps: "12", rest: 60 },
      { name: "Tríceps testa", series: 3, reps: "10", rest: 60 }
    ],
    "Pernas": [
      { name: "Agachamento", series: 4, reps: "10-12", rest: 90 },
      { name: "Leg Press", series: 4, reps: "10-12", rest: 90 },
      { name: "Cadeira extensora", series: 3, reps: "12-15", rest: 60 },
      { name: "Mesa flexora", series: 3, reps: "12-15", rest: 60 }
    ],
    "Ombro": [
      { name: "Desenvolvimento", series: 4, reps: "10", rest: 60 },
      { name: "Elevação lateral", series: 4, reps: "12-15", rest: 60 },
      { name: "Elevação frontal", series: 3, reps: "12", rest: 60 }
    ]
  };

  if (days === 2) {
    split = [
      {
        dayName: "Treino A - Superior",
        muscleGroups: ["Peito", "Costas", "Ombro", "Braços"],
        exercises: [
          { ...defaultExercises["Peito"][0] },
          { ...defaultExercises["Costas"][0] },
          { ...defaultExercises["Ombro"][0] },
          { ...defaultExercises["Bíceps"][0] },
          { ...defaultExercises["Tríceps"][0] },
        ]
      },
      {
        dayName: "Treino B - Inferior",
        muscleGroups: ["Pernas", "Abdômen"],
        exercises: [
          { ...defaultExercises["Pernas"][0] },
          { ...defaultExercises["Pernas"][1] },
          { ...defaultExercises["Pernas"][2] },
          { name: "Prancha Abdominal", series: 3, reps: "45s", rest: 60 },
          { name: "Abdominal Supra", series: 3, reps: "15-20", rest: 60 }
        ]
      }
    ];
  } else if (days === 3) {
    split = [
      {
        dayName: "Segunda-feira - Peito + Tríceps + Ombro",
        muscleGroups: ["Peito", "Tríceps", "Ombro"],
        exercises: [
          { ...defaultExercises["Peito"][0] },
          { ...defaultExercises["Peito"][1] },
          { ...defaultExercises["Tríceps"][0] },
          { ...defaultExercises["Tríceps"][1] },
          { ...defaultExercises["Ombro"][1] }
        ]
      },
      {
        dayName: "Quarta-feira - Costas + Bíceps",
        muscleGroups: ["Costas", "Bíceps"],
        exercises: [
          { ...defaultExercises["Costas"][0] },
          { ...defaultExercises["Costas"][1] },
          { ...defaultExercises["Bíceps"][0] },
          { ...defaultExercises["Bíceps"][1] }
        ]
      },
      {
        dayName: "Sexta-feira - Pernas completo",
        muscleGroups: ["Pernas"],
        exercises: [
          { ...defaultExercises["Pernas"][0] },
          { ...defaultExercises["Pernas"][1] },
          { ...defaultExercises["Pernas"][2] },
          { ...defaultExercises["Pernas"][3] }
        ]
      }
    ];
  } else if (days === 4) {
    split = [
      {
        dayName: "Treino A - Peito + Tríceps",
        muscleGroups: ["Peito", "Tríceps"],
        exercises: [
          { ...defaultExercises["Peito"][0] },
          { ...defaultExercises["Peito"][1] },
          { ...defaultExercises["Peito"][2] },
          { ...defaultExercises["Tríceps"][0] },
          { ...defaultExercises["Tríceps"][1] }
        ]
      },
      {
        dayName: "Treino B - Costas + Bíceps",
        muscleGroups: ["Costas", "Bíceps"],
        exercises: [
          { ...defaultExercises["Costas"][0] },
          { ...defaultExercises["Costas"][1] },
          { ...defaultExercises["Costas"][2] },
          { ...defaultExercises["Bíceps"][0] },
          { ...defaultExercises["Bíceps"][1] }
        ]
      },
      {
        dayName: "Treino C - Pernas Completo",
        muscleGroups: ["Pernas"],
        exercises: [
          { ...defaultExercises["Pernas"][0] },
          { ...defaultExercises["Pernas"][1] },
          { ...defaultExercises["Pernas"][2] },
          { ...defaultExercises["Pernas"][3] }
        ]
      },
      {
        dayName: "Treino D - Ombros + Abdômen",
        muscleGroups: ["Ombro", "Abdômen"],
        exercises: [
          { ...defaultExercises["Ombro"][0] },
          { ...defaultExercises["Ombro"][1] },
          { ...defaultExercises["Ombro"][2] },
          { name: "Prancha Abdominal", series: 3, reps: "60s", rest: 60 }
        ]
      }
    ];
  } else if (days === 5) {
    split = [
      {
        dayName: "Segunda-feira - Peito + Bíceps",
        muscleGroups: ["Peito", "Bíceps"],
        exercises: [
          { ...defaultExercises["Peito"][0] },
          { ...defaultExercises["Peito"][1] },
          { ...defaultExercises["Peito"][2] },
          { ...defaultExercises["Bíceps"][0] },
          { ...defaultExercises["Bíceps"][1] }
        ]
      },
      {
        dayName: "Terça-feira - Costas + Tríceps",
        muscleGroups: ["Costas", "Tríceps"],
        exercises: [
          { ...defaultExercises["Costas"][0] },
          { ...defaultExercises["Costas"][1] },
          { ...defaultExercises["Tríceps"][0] },
          { ...defaultExercises["Tríceps"][1] }
        ]
      },
      {
        dayName: "Quarta-feira - Pernas + Ombro",
        muscleGroups: ["Pernas", "Ombro"],
        exercises: [
          { ...defaultExercises["Pernas"][0] },
          { ...defaultExercises["Pernas"][2] },
          { ...defaultExercises["Ombro"][0] },
          { ...defaultExercises["Ombro"][1] }
        ]
      },
      {
        dayName: "Quinta-feira - Peito + Tríceps",
        muscleGroups: ["Peito", "Tríceps"],
        exercises: [
          { ...defaultExercises["Peito"][0] },
          { ...defaultExercises["Peito"][1] },
          { ...defaultExercises["Tríceps"][0] },
          { ...defaultExercises["Tríceps"][2] }
        ]
      },
      {
        dayName: "Sexta-feira - Costas + Bíceps",
        muscleGroups: ["Costas", "Bíceps"],
        exercises: [
          { ...defaultExercises["Costas"][0] },
          { ...defaultExercises["Costas"][2] },
          { ...defaultExercises["Bíceps"][0] },
          { ...defaultExercises["Bíceps"][2] }
        ]
      }
    ];
  } else { // 6 days
    split = [
      {
        dayName: "Segunda-feira - Peito + Tríceps",
        muscleGroups: ["Peito", "Tríceps"],
        exercises: [
          { ...defaultExercises["Peito"][0] },
          { ...defaultExercises["Peito"][1] },
          { ...defaultExercises["Tríceps"][0] },
          { ...defaultExercises["Tríceps"][1] }
        ]
      },
      {
        dayName: "Terça-feira - Costas + Bíceps",
        muscleGroups: ["Costas", "Bíceps"],
        exercises: [
          { ...defaultExercises["Costas"][0] },
          { ...defaultExercises["Costas"][1] },
          { ...defaultExercises["Bíceps"][0] },
          { ...defaultExercises["Bíceps"][1] }
        ]
      },
      {
        dayName: "Quarta-feira - Pernas + Ombros",
        muscleGroups: ["Pernas", "Ombro"],
        exercises: [
          { ...defaultExercises["Pernas"][0] },
          { ...defaultExercises["Pernas"][2] },
          { ...defaultExercises["Ombro"][0] },
          { ...defaultExercises["Ombro"][1] }
        ]
      },
      {
        dayName: "Quinta-feira - Peito + Tríceps (Foco Isoladores)",
        muscleGroups: ["Peito", "Tríceps"],
        exercises: [
          { ...defaultExercises["Peito"][2] },
          { ...defaultExercises["Peito"][3] },
          { ...defaultExercises["Tríceps"][2] }
        ]
      },
      {
        dayName: "Sexta-feira - Costas + Bíceps (Foco Isoladores)",
        muscleGroups: ["Costas", "Bíceps"],
        exercises: [
          { ...defaultExercises["Costas"][2] },
          { ...defaultExercises["Bíceps"][2] }
        ]
      },
      {
        dayName: "Sábado - Pernas Completo + Core",
        muscleGroups: ["Pernas", "Abdômen"],
        exercises: [
          { ...defaultExercises["Pernas"][1] },
          { ...defaultExercises["Pernas"][3] },
          { name: "Prancha Abdominal", series: 3, reps: "60s", rest: 60 }
        ]
      }
    ];
  }

  // Adjust repetitions or intensity based on level & objective
  split.forEach((day) => {
    day.exercises = day.exercises.map((ex) => {
      let reps = ex.reps;
      let series = ex.series;
      let rest = ex.rest;

      if (objective.toLowerCase().includes("hipertrofia")) {
        reps = "8-12";
        series = level.toLowerCase() === "avançado" ? 4 : 3;
      } else if (objective.toLowerCase().includes("definição") || objective.toLowerCase().includes("emagrecimento")) {
        reps = "12-15";
        series = 3;
        rest = 45;
      } else if (objective.toLowerCase().includes("força")) {
        reps = "4-6";
        series = level.toLowerCase() === "avançado" ? 5 : 4;
        rest = 90;
      }

      // Ensure proper videoUrls
      return {
        name: ex.name,
        series: series,
        reps: reps,
        rest: rest,
        videoUrl: getExerciseVideoUrl(ex.name)
      };
    });
  });

  return { days: split };
}

// API endpoint to generate routine via Gemini
app.post("/api/generate-workout", async (req, res) => {
  const { level, objective, days, daysPerWeek } = req.body;
  const daysNum = parseInt(days || daysPerWeek, 10);

  if (!level || !objective || !daysNum) {
    return res.status(400).json({ error: "Missing required parameters: level, objective, days or daysPerWeek" });
  }

  // Lazily retrieve the API key to prevent container boot failures if missing
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY is not set or using placeholder. Running in fallback simulation mode.");
    const fallback = getFallbackWorkout(level, objective, daysNum);
    return res.json({ ...fallback, generatedBy: "fallback_rules" });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const prompt = `Você é um Personal Trainer e Especialista em Fisiologia do Exercício de elite.
Monte um programa de treinamento semanal de musculação com base no seguinte perfil:
- Nível de treino: ${level}
- Objetivo principal: ${objective}
- Dias de treino por semana: ${daysNum}x na semana

Requisitos obrigatórios:
1. Monte exatamente ${daysNum} dias de treinos separados. Cada dia deve ter um nome de dia amigável em português (ex: "Segunda-feira - Peito + Bíceps", "Terça-feira - Costas + Tríceps", etc.).
2. Cada dia de treino deve conter de 4 a 6 exercícios que correspondam ao grupo muscular e nível selecionados.
3. Escolha preferencialmente exercícios do seguinte banco clássico quando aplicável:
   - Peito: Supino reto, Supino inclinado, Supino declinado, Crucifixo, Crossover
   - Costas: Puxada frontal, Remada baixa, Remada curvada, Barra fixa
   - Bíceps: Rosca direta, Rosca alternada, Rosca martelo
   - Tríceps: Tríceps pulley, Tríceps francês, Tríceps testa
   - Pernas: Agachamento, Leg Press, Cadeira extensora, Mesa flexora
   - Ombro: Desenvolvimento, Elevação lateral, Elevação frontal
   Você também pode adicionar outros exercícios clássicos apropriados para o objetivo e nível do aluno.
4. Ajuste as séries (ex: 3 ou 4), repetições (ex: "8-12", "12-15", "4-6") e tempo de descanso em segundos (ex: 60, 90) de acordo com o objetivo ("Hipertrofia", "Definição muscular", "Emagrecimento", "Força") e nível.
5. Retorne a resposta estritamente no formato JSON estruturado, sem blocos de texto explicativo.

O JSON retornado deve seguir rigorosamente este formato:
{
  "days": [
    {
      "dayName": "Nome do dia em português",
      "muscleGroups": ["Peito", "Bíceps"],
      "exercises": [
        {
          "name": "Nome do Exercício",
          "series": 4,
          "reps": "10-12",
          "rest": 60
        }
      ]
    }
  ]
}

Responda estritamente com o JSON válido. Não inclua \`\`\`json ou qualquer Markdown.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const responseText = response.text ? response.text.trim() : "";
    if (!responseText) {
      throw new Error("Empty response received from Gemini API");
    }

    const data = JSON.parse(responseText);
    
    // Enrich with dynamic YouTube video urls for each generated exercise
    if (data && Array.isArray(data.days)) {
      data.days.forEach((day: any) => {
        if (Array.isArray(day.exercises)) {
          day.exercises = day.exercises.map((ex: any) => ({
            ...ex,
            videoUrl: getExerciseVideoUrl(ex.name)
          }));
        }
      });
    }

    return res.json({ ...data, generatedBy: "gemini-2.5-flash" });
  } catch (error: any) {
    console.error("Gemini Workout Generation Error:", error);
    // Silent recovery with our premium fallback
    const fallback = getFallbackWorkout(level, objective, daysNum);
    return res.json({ ...fallback, generatedBy: "fallback_rules_error", error: error.message });
  }
});

// Serve Vite in development, static files in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Treino IA] Server running on http://localhost:${PORT}`);
  });
}

startServer();
