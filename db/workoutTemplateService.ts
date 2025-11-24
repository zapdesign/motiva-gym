import { getDatabase } from './database';
import type {
  WorkoutTemplate,
  WorkoutTemplateExercise,
  WorkoutTemplateWithExercises,
  Exercise,
} from './types';

// ========================================
// CRUD de Templates de Treino
// ========================================

/**
 * Cria um novo template de treino
 */
export async function createWorkoutTemplate(
  name: string,
  notes?: string
): Promise<number> {
  const db = getDatabase();
  const result = await db.runAsync(
    'INSERT INTO workout_templates (name, notes) VALUES (?, ?)',
    [name, notes || null]
  );
  return result.lastInsertRowId;
}

/**
 * Atualiza um template de treino
 */
export async function updateWorkoutTemplate(
  id: number,
  data: Partial<WorkoutTemplate>
): Promise<void> {
  const db = getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) {
    fields.push('name = ?');
    values.push(data.name);
  }
  if (data.notes !== undefined) {
    fields.push('notes = ?');
    values.push(data.notes);
  }

  if (fields.length === 0) return;

  values.push(id);
  await db.runAsync(
    `UPDATE workout_templates SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

/**
 * Deleta um template de treino
 */
export async function deleteWorkoutTemplate(id: number): Promise<void> {
  const db = getDatabase();
  await db.runAsync('DELETE FROM workout_templates WHERE id = ?', [id]);
}

/**
 * Busca todos os templates
 */
export async function getAllWorkoutTemplates(): Promise<WorkoutTemplate[]> {
  const db = getDatabase();
  const result = await db.getAllAsync<WorkoutTemplate>(
    'SELECT * FROM workout_templates ORDER BY createdAt DESC'
  );
  return result;
}

/**
 * Busca um template por ID
 */
export async function getWorkoutTemplateById(
  id: number
): Promise<WorkoutTemplate | null> {
  const db = getDatabase();
  const result = await db.getFirstAsync<WorkoutTemplate>(
    'SELECT * FROM workout_templates WHERE id = ?',
    [id]
  );
  return result || null;
}

// ========================================
// Gerenciamento de Exercícios no Template
// ========================================

/**
 * Adiciona um exercício ao template
 */
export async function addExerciseToTemplate(
  workoutTemplateId: number,
  exerciseId: number,
  orderIndex?: number
): Promise<number> {
  const db = getDatabase();

  // Se não informar ordem, coloca no final
  if (orderIndex === undefined) {
    const maxOrder = await db.getFirstAsync<{ maxOrder: number }>(
      'SELECT COALESCE(MAX(orderIndex), -1) as maxOrder FROM workout_template_exercises WHERE workoutTemplateId = ?',
      [workoutTemplateId]
    );
    orderIndex = (maxOrder?.maxOrder ?? -1) + 1;
  }

  const result = await db.runAsync(
    'INSERT INTO workout_template_exercises (workoutTemplateId, exerciseId, orderIndex) VALUES (?, ?, ?)',
    [workoutTemplateId, exerciseId, orderIndex]
  );

  return result.lastInsertRowId;
}

/**
 * Remove um exercício do template
 */
export async function removeExerciseFromTemplate(
  workoutTemplateId: number,
  exerciseId: number
): Promise<void> {
  const db = getDatabase();
  await db.runAsync(
    'DELETE FROM workout_template_exercises WHERE workoutTemplateId = ? AND exerciseId = ?',
    [workoutTemplateId, exerciseId]
  );
}

/**
 * Reordena exercícios no template
 */
export async function reorderExercisesInTemplate(
  workoutTemplateId: number,
  exerciseIds: number[]
): Promise<void> {
  const db = getDatabase();

  // Atualiza a ordem de cada exercício
  for (let i = 0; i < exerciseIds.length; i++) {
    await db.runAsync(
      'UPDATE workout_template_exercises SET orderIndex = ? WHERE workoutTemplateId = ? AND exerciseId = ?',
      [i, workoutTemplateId, exerciseIds[i]]
    );
  }
}

/**
 * Busca um template com todos os seus exercícios
 */
export async function getWorkoutTemplateWithExercises(
  templateId: number
): Promise<WorkoutTemplateWithExercises | null> {
  const db = getDatabase();

  const template = await getWorkoutTemplateById(templateId);
  if (!template) return null;

  const exercises = await db.getAllAsync<Exercise & { orderIndex: number }>(
    `SELECT
      e.*,
      wte.orderIndex
    FROM exercises e
    INNER JOIN workout_template_exercises wte ON e.id = wte.exerciseId
    WHERE wte.workoutTemplateId = ?
    ORDER BY wte.orderIndex ASC`,
    [templateId]
  );

  return {
    ...template,
    exercises,
  };
}

/**
 * Busca todos os templates com seus exercícios
 */
export async function getAllWorkoutTemplatesWithExercises(): Promise<
  WorkoutTemplateWithExercises[]
> {
  const templates = await getAllWorkoutTemplates();

  const templatesWithExercises = await Promise.all(
    templates.map(async (template) => {
      const fullTemplate = await getWorkoutTemplateWithExercises(template.id!);
      return fullTemplate!;
    })
  );

  return templatesWithExercises;
}
