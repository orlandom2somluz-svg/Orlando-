export interface Exercise {
  name: string;
  series: number;
  reps: string;
  rest: number; // in seconds
  videoUrl: string;
}

export interface WorkoutDay {
  dayName: string;
  muscleGroups: string[];
  exercises: Exercise[];
}

export interface WorkoutProgram {
  days: WorkoutDay[];
  generatedBy?: string;
}

export interface UserProfile {
  name: string;
  level: "Iniciante" | "Intermediário" | "Avançado";
  objective: "Hipertrofia" | "Definição muscular" | "Emagrecimento" | "Força";
  daysPerWeek: 2 | 3 | 4 | 5 | 6;
}

export interface ExerciseLog {
  exerciseName: string;
  seriesCompleted: number;
  weights: number[]; // weight per series
  reps: number[]; // reps per series
}

export interface HistoryEntry {
  id: string;
  date: string; // ISO String
  dayName: string;
  muscleGroups: string[];
  durationMinutes: number;
  exercises: ExerciseLog[];
  feeling: "excelente" | "bom" | "cansado" | "ruim";
}
