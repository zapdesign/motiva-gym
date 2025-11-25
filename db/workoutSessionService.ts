import { getDatabase } from './database';
import type {
  WorkoutSession,
  WorkoutSessionDetail,
  ExerciseExecution,
  ExerciseExecutionHistory,
  LastExecution,
  ExerciseStats,
  ExerciseProgressionData,
  WorkoutFrequency,
} from './types';

// ========================================
// Gerenciamento de Sessões de Treino
// ========================================

/**
 * Inicia uma nova sessão de treino
 */
export async function startWorkoutSession(
  workoutTemplateId: number,
  date: string,
  time?: string,
  notes?: string
): Promise<number> {
  const db = getDatabase();
  const result = await db.runAsync(
    'INSERT INTO workout_sessions (workoutTemplateId, date, time, status, notes) VALUES (?, ?, ?, ?, ?)',
    [workoutTemplateId, date, time || null, 'in_progress', notes || null]
  );
  return result.lastInsertRowId;
}

/**
 * Inicializa todas as execuções de exercícios de um treino com peso 0
 * Isso permite que o usuário continue de onde parou
 */
export async function initializeWorkoutExecutions(
  sessionId: number,
  templateId: number
): Promise<void> {
  const db = getDatabase();

  // Buscar todos os exercícios do template
  const exercises = await db.getAllAsync<{ exerciseId: number; suggestedReps: number | null }>(
    `SELECT wte.exerciseId, e.suggestedReps
     FROM workout_template_exercises wte
     INNER JOIN exercises e ON wte.exerciseId = e.id
     WHERE wte.workoutTemplateId = ?
     ORDER BY wte.orderIndex ASC`,
    [templateId]
  );

  // Criar uma execução com peso 0 para cada exercício
  for (const exercise of exercises) {
    await db.runAsync(
      'INSERT INTO exercise_executions (workoutSessionId, exerciseId, weight, reps, sets, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [sessionId, exercise.exerciseId, 0, exercise.suggestedReps || 12, 3, null]
    );
  }
}

/**
 * Atualiza uma sessão de treino
 */
export async function updateWorkoutSession(
  id: number,
  data: Partial<WorkoutSession>
): Promise<void> {
  const db = getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (data.time !== undefined) {
    fields.push('time = ?');
    values.push(data.time);
  }
  if (data.notes !== undefined) {
    fields.push('notes = ?');
    values.push(data.notes);
  }
  if (data.status !== undefined) {
    fields.push('status = ?');
    values.push(data.status);
  }

  if (fields.length === 0) return;

  values.push(id);
  await db.runAsync(
    `UPDATE workout_sessions SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

/**
 * Marca uma sessão de treino como concluída
 */
export async function completeWorkoutSession(id: number): Promise<void> {
  await updateWorkoutSession(id, { status: 'completed' });
}

/**
 * Deleta uma sessão de treino
 */
export async function deleteWorkoutSession(id: number): Promise<void> {
  const db = getDatabase();
  await db.runAsync('DELETE FROM workout_sessions WHERE id = ?', [id]);
}

/**
 * Busca sessão por data (qualquer status)
 */
export async function getWorkoutSessionByDate(
  date: string
): Promise<WorkoutSession | null> {
  const db = getDatabase();
  const result = await db.getFirstAsync<WorkoutSession>(
    'SELECT * FROM workout_sessions WHERE date = ? ORDER BY createdAt DESC LIMIT 1',
    [date]
  );
  return result || null;
}

/**
 * Busca sessão completa por data
 */
export async function getCompletedWorkoutSessionByDate(
  date: string
): Promise<WorkoutSession | null> {
  const db = getDatabase();
  const result = await db.getFirstAsync<WorkoutSession>(
    'SELECT * FROM workout_sessions WHERE date = ? AND status = ? ORDER BY createdAt DESC LIMIT 1',
    [date, 'completed']
  );
  return result || null;
}

/**
 * Verifica se treinou hoje (apenas treinos completos)
 */
export async function didWorkoutToday(date: string): Promise<boolean> {
  const session = await getCompletedWorkoutSessionByDate(date);
  return session !== null;
}

/**
 * Busca sessão com detalhes completos (template + execuções)
 */
export async function getWorkoutSessionDetail(
  sessionId: number
): Promise<WorkoutSessionDetail | null> {
  const db = getDatabase();

  const session = await db.getFirstAsync<
    WorkoutSession & { templateName: string }
  >(
    `SELECT
      ws.*,
      wt.name as templateName
    FROM workout_sessions ws
    INNER JOIN workout_templates wt ON ws.workoutTemplateId = wt.id
    WHERE ws.id = ?`,
    [sessionId]
  );

  if (!session) return null;

  const executions = await db.getAllAsync<
    ExerciseExecution & { exerciseName: string; muscleGroup?: string }
  >(
    `SELECT
      ee.*,
      e.name as exerciseName,
      e.muscleGroup
    FROM exercise_executions ee
    INNER JOIN exercises e ON ee.exerciseId = e.id
    WHERE ee.workoutSessionId = ?
    ORDER BY ee.createdAt ASC`,
    [sessionId]
  );

  return {
    ...session,
    executions,
  };
}

/**
 * Busca todas as sessões (histórico)
 */
export async function getAllWorkoutSessions(): Promise<WorkoutSession[]> {
  const db = getDatabase();
  return await db.getAllAsync<WorkoutSession>(
    'SELECT * FROM workout_sessions ORDER BY date DESC, time DESC'
  );
}

// ========================================
// Gerenciamento de Execuções de Exercícios
// ========================================

/**
 * Salva uma execução de exercício
 */
export async function saveExerciseExecution(
  workoutSessionId: number,
  exerciseId: number,
  weight: number,
  reps: number,
  sets: number,
  notes?: string
): Promise<number> {
  const db = getDatabase();
  const result = await db.runAsync(
    'INSERT INTO exercise_executions (workoutSessionId, exerciseId, weight, reps, sets, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [workoutSessionId, exerciseId, weight, reps, sets, notes || null]
  );
  return result.lastInsertRowId;
}

/**
 * Atualiza uma execução de exercício
 */
export async function updateExerciseExecution(
  id: number,
  data: Partial<ExerciseExecution>
): Promise<void> {
  const db = getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (data.weight !== undefined) {
    fields.push('weight = ?');
    values.push(data.weight);
  }
  if (data.reps !== undefined) {
    fields.push('reps = ?');
    values.push(data.reps);
  }
  if (data.sets !== undefined) {
    fields.push('sets = ?');
    values.push(data.sets);
  }
  if (data.notes !== undefined) {
    fields.push('notes = ?');
    values.push(data.notes);
  }

  if (fields.length === 0) return;

  values.push(id);
  await db.runAsync(
    `UPDATE exercise_executions SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

/**
 * Deleta uma execução de exercício
 */
export async function deleteExerciseExecution(id: number): Promise<void> {
  const db = getDatabase();
  await db.runAsync('DELETE FROM exercise_executions WHERE id = ?', [id]);
}

// ========================================
// Analytics e Progressão
// ========================================

/**
 * Busca o histórico de execuções de um exercício
 */
export async function getExerciseHistory(
  exerciseId: number
): Promise<ExerciseExecutionHistory[]> {
  const db = getDatabase();
  return await db.getAllAsync<ExerciseExecutionHistory>(
    `SELECT
      ee.*,
      ws.date as sessionDate,
      ws.time as sessionTime,
      wt.name as templateName
    FROM exercise_executions ee
    INNER JOIN workout_sessions ws ON ee.workoutSessionId = ws.id
    INNER JOIN workout_templates wt ON ws.workoutTemplateId = wt.id
    WHERE ee.exerciseId = ?
    ORDER BY ws.date DESC, ws.time DESC`,
    [exerciseId]
  );
}

/**
 * Busca a última execução de um exercício
 */
export async function getLastExecutionForExercise(
  exerciseId: number
): Promise<LastExecution | null> {
  const db = getDatabase();
  const result = await db.getFirstAsync<LastExecution>(
    `SELECT
      ee.exerciseId,
      ee.weight,
      ee.reps,
      ee.sets,
      ws.date
    FROM exercise_executions ee
    INNER JOIN workout_sessions ws ON ee.workoutSessionId = ws.id
    WHERE ee.exerciseId = ?
    ORDER BY ws.date DESC, ws.time DESC
    LIMIT 1`,
    [exerciseId]
  );
  return result || null;
}

/**
 * Calcula o PR (recorde pessoal) de um exercício
 */
export async function getExercisePR(exerciseId: number): Promise<number> {
  const db = getDatabase();
  const result = await db.getFirstAsync<{ maxWeight: number }>(
    'SELECT MAX(weight) as maxWeight FROM exercise_executions WHERE exerciseId = ?',
    [exerciseId]
  );
  return result?.maxWeight || 0;
}

/**
 * Busca estatísticas de um exercício
 */
export async function getExerciseStats(
  exerciseId: number
): Promise<ExerciseStats | null> {
  const db = getDatabase();

  const stats = await db.getFirstAsync<{
    exerciseId: number;
    exerciseName: string;
    totalVolume: number;
    maxWeight: number;
    avgWeight: number;
    totalSets: number;
    totalReps: number;
  }>(
    `SELECT
      e.id as exerciseId,
      e.name as exerciseName,
      SUM(ee.weight * ee.reps * ee.sets) as totalVolume,
      MAX(ee.weight) as maxWeight,
      AVG(ee.weight) as avgWeight,
      SUM(ee.sets) as totalSets,
      SUM(ee.reps * ee.sets) as totalReps
    FROM exercises e
    LEFT JOIN exercise_executions ee ON e.id = ee.exerciseId
    WHERE e.id = ?
    GROUP BY e.id`,
    [exerciseId]
  );

  if (!stats) return null;

  const lastExecution = await getLastExecutionForExercise(exerciseId);

  return {
    ...stats,
    lastExecution: lastExecution || undefined,
  };
}

/**
 * Busca dados para gráfico de progressão de um exercício
 */
export async function getExerciseProgressionData(
  exerciseId: number
): Promise<ExerciseProgressionData[]> {
  const db = getDatabase();
  return await db.getAllAsync<ExerciseProgressionData>(
    `SELECT
      ws.date,
      ee.weight,
      ee.reps,
      ee.sets,
      (ee.weight * ee.reps * ee.sets) as volume
    FROM exercise_executions ee
    INNER JOIN workout_sessions ws ON ee.workoutSessionId = ws.id
    WHERE ee.exerciseId = ?
    ORDER BY ws.date ASC, ws.time ASC`,
    [exerciseId]
  );
}

/**
 * Calcula frequência de treinos
 */
export async function getWorkoutFrequency(): Promise<WorkoutFrequency> {
  const db = getDatabase();

  const stats = await db.getFirstAsync<{
    totalWorkouts: number;
    daysWithWorkout: number;
    lastWorkoutDate: string;
  }>(
    `SELECT
      COUNT(*) as totalWorkouts,
      COUNT(DISTINCT date) as daysWithWorkout,
      MAX(date) as lastWorkoutDate
    FROM workout_sessions`
  );

  // Calcular streak (dias seguidos treinando)
  const sessions = await getAllWorkoutSessions();
  let streak = 0;

  if (sessions.length > 0) {
    const today = new Date();
    const dates = sessions.map((s) => new Date(s.date).getTime()).sort((a, b) => b - a);

    for (let i = 0; i < dates.length; i++) {
      const current = new Date(dates[i]);
      const dayDiff = Math.floor((today.getTime() - current.getTime()) / (1000 * 60 * 60 * 24));

      if (dayDiff === streak) {
        streak++;
      } else {
        break;
      }
    }
  }

  return {
    totalWorkouts: stats?.totalWorkouts || 0,
    daysWithWorkout: stats?.daysWithWorkout || 0,
    streak,
    lastWorkoutDate: stats?.lastWorkoutDate,
  };
}

/**
 * Calcula volume total (peso × reps × sets)
 */
export function calculateVolume(
  weight: number,
  reps: number,
  sets: number
): number {
  return weight * reps * sets;
}
