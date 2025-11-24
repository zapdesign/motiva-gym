import { getDatabase } from './database';
import { Exercise, ExerciseExecution, ExerciseStats } from './types';

/**
 * Cria um novo exercício personalizado
 */
export async function createExercise(exercise: Omit<Exercise, 'id' | 'createdAt'>): Promise<number> {
  const db = getDatabase();

  const result = await db.runAsync(
    `INSERT INTO exercises (name, muscleGroup, suggestedReps, notes)
     VALUES (?, ?, ?, ?)`,
    [exercise.name, exercise.muscleGroup || null, exercise.suggestedReps || null, exercise.notes || null]
  );

  return result.lastInsertRowId;
}

/**
 * Atualiza um exercício existente
 */
export async function updateExercise(id: number, exercise: Partial<Exercise>): Promise<void> {
  const db = getDatabase();

  const updates: string[] = [];
  const values: any[] = [];

  if (exercise.name !== undefined) {
    updates.push('name = ?');
    values.push(exercise.name);
  }
  if (exercise.muscleGroup !== undefined) {
    updates.push('muscleGroup = ?');
    values.push(exercise.muscleGroup);
  }
  if (exercise.suggestedReps !== undefined) {
    updates.push('suggestedReps = ?');
    values.push(exercise.suggestedReps);
  }
  if (exercise.notes !== undefined) {
    updates.push('notes = ?');
    values.push(exercise.notes);
  }

  if (updates.length === 0) return;

  values.push(id);

  await db.runAsync(
    `UPDATE exercises SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
}

/**
 * Deleta um exercício
 */
export async function deleteExercise(id: number): Promise<void> {
  const db = getDatabase();

  await db.runAsync('DELETE FROM exercises WHERE id = ?', [id]);
}

/**
 * Busca um exercício por ID
 */
export async function getExerciseById(id: number): Promise<Exercise | null> {
  const db = getDatabase();

  const result = await db.getFirstAsync<Exercise>(
    'SELECT * FROM exercises WHERE id = ?',
    [id]
  );

  return result || null;
}

/**
 * Busca todos os exercícios
 */
export async function getAllExercises(): Promise<Exercise[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<Exercise>(
    'SELECT * FROM exercises ORDER BY name ASC'
  );

  return results;
}

/**
 * Busca exercícios por grupo muscular
 */
export async function getExercisesByMuscleGroup(muscleGroup: string): Promise<Exercise[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<Exercise>(
    'SELECT * FROM exercises WHERE muscleGroup = ? ORDER BY name ASC',
    [muscleGroup]
  );

  return results;
}

/**
 * Busca o histórico completo de execuções de um exercício
 */
export async function getExerciseHistory(exerciseId: number): Promise<ExerciseExecution[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<ExerciseExecution>(
    `SELECT
      ee.*,
      e.name as exerciseName,
      e.muscleGroup,
      ws.date as workoutDate
     FROM exercise_executions ee
     JOIN exercises e ON ee.exerciseId = e.id
     JOIN workout_sessions ws ON ee.workoutSessionId = ws.id
     WHERE ee.exerciseId = ?
     ORDER BY ws.date DESC, ee.createdAt DESC`,
    [exerciseId]
  );

  return results;
}

/**
 * Busca o PR (Personal Record) de um exercício
 */
export async function getExercisePR(exerciseId: number): Promise<number> {
  const db = getDatabase();

  const result = await db.getFirstAsync<{ maxWeight: number }>(
    `SELECT MAX(weight) as maxWeight
     FROM exercise_executions
     WHERE exerciseId = ?`,
    [exerciseId]
  );

  return result?.maxWeight || 0;
}

/**
 * Busca a última execução de um exercício
 */
export async function getLastExecution(exerciseId: number): Promise<ExerciseExecution | null> {
  const db = getDatabase();

  const result = await db.getFirstAsync<ExerciseExecution>(
    `SELECT
      ee.*,
      e.name as exerciseName,
      e.muscleGroup,
      ws.date as workoutDate
     FROM exercise_executions ee
     JOIN exercises e ON ee.exerciseId = e.id
     JOIN workout_sessions ws ON ee.workoutSessionId = ws.id
     WHERE ee.exerciseId = ?
     ORDER BY ws.date DESC, ee.createdAt DESC
     LIMIT 1`,
    [exerciseId]
  );

  return result || null;
}

/**
 * Calcula estatísticas de um exercício
 */
export async function getExerciseStats(exerciseId: number): Promise<ExerciseStats | null> {
  const db = getDatabase();

  const exercise = await getExerciseById(exerciseId);
  if (!exercise) return null;

  const stats = await db.getFirstAsync<{
    totalVolume: number;
    maxWeight: number;
    avgWeight: number;
    totalSets: number;
    totalReps: number;
  }>(
    `SELECT
      SUM(weight * reps * sets) as totalVolume,
      MAX(weight) as maxWeight,
      AVG(weight) as avgWeight,
      SUM(sets) as totalSets,
      SUM(reps * sets) as totalReps
     FROM exercise_executions
     WHERE exerciseId = ?`,
    [exerciseId]
  );

  const lastExecution = await getLastExecution(exerciseId);

  return {
    exerciseId,
    exerciseName: exercise.name,
    totalVolume: stats?.totalVolume || 0,
    maxWeight: stats?.maxWeight || 0,
    avgWeight: stats?.avgWeight || 0,
    totalSets: stats?.totalSets || 0,
    totalReps: stats?.totalReps || 0,
    lastExecution: lastExecution || undefined
  };
}
