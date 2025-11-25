// ========================================
// Tipos TypeScript para MotivaGym
// ========================================

// Motivação (separada do treino)
export interface MotivationLog {
  id?: number;
  date: string;
  humor: number; // 0-5
  disposicao: number; // 0-5
  motivacao: number; // 0-5
  notes?: string;
  createdAt?: string;
}

// Exercícios Personalizados
export interface Exercise {
  id?: number;
  name: string;
  muscleGroup?: string;
  suggestedReps?: number;
  notes?: string;
  createdAt?: string;
}

// Template de Treino (ex: "Treino A - Peito")
export interface WorkoutTemplate {
  id?: number;
  name: string;
  notes?: string;
  createdAt?: string;
}

// Exercício dentro de um Template
export interface WorkoutTemplateExercise {
  id?: number;
  workoutTemplateId: number;
  exerciseId: number;
  orderIndex: number;
}

// Sessão de Treino (execução do dia)
export interface WorkoutSession {
  id?: number;
  workoutTemplateId: number;
  date: string;
  time?: string;
  status?: 'in_progress' | 'completed';
  notes?: string;
  createdAt?: string;
}

// Execução de Exercício (peso/reps/sets)
export interface ExerciseExecution {
  id?: number;
  workoutSessionId: number;
  exerciseId: number;
  weight: number;
  reps: number;
  sets: number;
  notes?: string;
  createdAt?: string;
}

// ========================================
// Tipos para Queries e Analytics
// ========================================

// Template com seus exercícios
export interface WorkoutTemplateWithExercises extends WorkoutTemplate {
  exercises: (Exercise & { orderIndex: number })[];
}

// Sessão com detalhes completos
export interface WorkoutSessionDetail extends WorkoutSession {
  templateName: string;
  executions: (ExerciseExecution & {
    exerciseName: string;
    muscleGroup?: string;
  })[];
}

// Histórico de execução de um exercício
export interface ExerciseExecutionHistory extends ExerciseExecution {
  sessionDate: string;
  sessionTime?: string;
  templateName: string;
}

// Última execução de um exercício
export interface LastExecution {
  exerciseId: number;
  weight: number;
  reps: number;
  sets: number;
  date: string;
}

// Estatísticas de um exercício
export interface ExerciseStats {
  exerciseId: number;
  exerciseName: string;
  totalVolume: number; // peso × reps × sets acumulado
  maxWeight: number; // PR (recorde pessoal)
  avgWeight: number;
  totalSets: number;
  totalReps: number;
  lastExecution?: LastExecution;
}

// Dados para gráfico de evolução
export interface ExerciseProgressionData {
  date: string;
  weight: number;
  reps: number;
  sets: number;
  volume: number;
}

// Tendência de motivação
export interface MotivationTrend {
  averageHumor: number;
  averageDisposicao: number;
  averageMotivacao: number;
  overallAverage: number;
  trend: 'up' | 'down' | 'stable';
}

// Frequência de treinos
export interface WorkoutFrequency {
  totalWorkouts: number;
  daysWithWorkout: number;
  streak: number; // dias seguidos treinando
  lastWorkoutDate?: string;
}
