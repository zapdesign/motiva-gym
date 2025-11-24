import { getDatabase } from './database';
import { Workout, WorkoutExercise, ExerciseExecution } from './types';

/**
 * Cria um novo treino
 */
export async function createWorkout(workout: Omit<Workout, 'id' | 'createdAt'>): Promise<number> {
  const db = getDatabase();

  const result = await db.runAsync(
    `INSERT INTO workouts (date, notes)
     VALUES (?, ?)`,
    [workout.date, workout.notes || null]
  );

  return result.lastInsertRowId;
}

/**
 * Busca treino por data
 */
export async function getWorkoutByDate(date: string): Promise<Workout | null> {
  const db = getDatabase();

  const result = await db.getFirstAsync<Workout>(
    'SELECT * FROM workouts WHERE date = ?',
    [date]
  );

  return result || null;
}

/**
 * Busca treino por ID
 */
export async function getWorkoutById(id: number): Promise<Workout | null> {
  const db = getDatabase();

  const result = await db.getFirstAsync<Workout>(
    'SELECT * FROM workouts WHERE id = ?',
    [id]
  );

  return result || null;
}

/**
 * Busca todos os treinos
 */
export async function getAllWorkouts(): Promise<Workout[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<Workout>(
    'SELECT * FROM workouts ORDER BY date DESC'
  );

  return results;
}

/**
 * Atualiza um treino
 */
export async function updateWorkout(id: number, notes: string): Promise<void> {
  const db = getDatabase();

  await db.runAsync(
    'UPDATE workouts SET notes = ? WHERE id = ?',
    [notes, id]
  );
}

/**
 * Deleta um treino e todas suas execuções
 */
export async function deleteWorkout(id: number): Promise<void> {
  const db = getDatabase();

  await db.runAsync('DELETE FROM workouts WHERE id = ?', [id]);
}

/**
 * Adiciona um exercício a um treino
 */
export async function addExerciseToWorkout(
  workoutId: number,
  exerciseId: number,
  weight: number,
  reps: number,
  sets: number
): Promise<number> {
  const db = getDatabase();

  const result = await db.runAsync(
    `INSERT INTO workout_exercises (workoutId, exerciseId, weight, reps, sets)
     VALUES (?, ?, ?, ?, ?)`,
    [workoutId, exerciseId, weight, reps, sets]
  );

  return result.lastInsertRowId;
}

/**
 * Salva uma execução de exercício
 */
export async function saveExerciseExecution(
  workoutId: number,
  exerciseId: number,
  weight: number,
  reps: number,
  sets: number
): Promise<number> {
  return addExerciseToWorkout(workoutId, exerciseId, weight, reps, sets);
}

/**
 * Busca todas as execuções de um treino
 */
export async function getWorkoutExercises(workoutId: number): Promise<ExerciseExecution[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<ExerciseExecution>(
    `SELECT
      we.*,
      e.name as exerciseName,
      e.muscleGroup,
      w.date as workoutDate
     FROM workout_exercises we
     JOIN exercises e ON we.exerciseId = e.id
     JOIN workouts w ON we.workoutId = w.id
     WHERE we.workoutId = ?
     ORDER BY we.createdAt ASC`,
    [workoutId]
  );

  return results;
}

/**
 * Atualiza uma execução de exercício
 */
export async function updateWorkoutExercise(
  id: number,
  weight: number,
  reps: number,
  sets: number
): Promise<void> {
  const db = getDatabase();

  await db.runAsync(
    `UPDATE workout_exercises
     SET weight = ?, reps = ?, sets = ?
     WHERE id = ?`,
    [weight, reps, sets, id]
  );
}

/**
 * Deleta uma execução de exercício
 */
export async function deleteWorkoutExercise(id: number): Promise<void> {
  const db = getDatabase();

  await db.runAsync('DELETE FROM workout_exercises WHERE id = ?', [id]);
}

/**
 * Busca treinos dos últimos N dias
 */
export async function getRecentWorkouts(days: number = 7): Promise<Workout[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<Workout>(
    `SELECT * FROM workouts
     WHERE date >= date('now', '-' || ? || ' days')
     ORDER BY date DESC`,
    [days]
  );

  return results;
}

/**
 * Calcula a streak de treinos (dias consecutivos)
 */
export async function calculateWorkoutStreak(): Promise<number> {
  const db = getDatabase();

  const workouts = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM workouts ORDER BY date DESC'
  );

  if (workouts.length === 0) return 0;

  let streak = 1;
  let currentDate = new Date(workouts[0].date);

  for (let i = 1; i < workouts.length; i++) {
    const prevDate = new Date(workouts[i].date);
    const diffDays = Math.floor((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak++;
      currentDate = prevDate;
    } else {
      break;
    }
  }

  return streak;
}
