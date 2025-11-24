import { useState, useEffect, useCallback } from 'react';
import * as SQLite from 'expo-sqlite';

export interface TemplateExercise {
  id: number;
  workoutTemplateId: number;
  exerciseId: number;
  orderIndex: number;
  exerciseName: string;
  muscleGroup: string | null;
  suggestedReps: number | null;
}

export function useTemplateExercises(templateId: number | null) {
  const [exercises, setExercises] = useState<TemplateExercise[]>([]);
  const [loading, setLoading] = useState(true);

  const loadExercises = useCallback(async () => {
    if (!templateId) {
      setExercises([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const db = await SQLite.openDatabaseAsync('motivagym.db');

      const result = await db.getAllAsync<TemplateExercise>(
        `SELECT
          wte.id,
          wte.workoutTemplateId,
          wte.exerciseId,
          wte.orderIndex,
          e.name as exerciseName,
          e.muscleGroup,
          e.suggestedReps
        FROM workout_template_exercises wte
        INNER JOIN exercises e ON wte.exerciseId = e.id
        WHERE wte.workoutTemplateId = ?
        ORDER BY wte.orderIndex ASC`,
        [templateId]
      );

      setExercises(result);
    } catch (error) {
      console.error('Error loading template exercises:', error);
      setExercises([]);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const addExercise = async (exerciseId: number) => {
    if (!templateId) return;

    try {
      const db = await SQLite.openDatabaseAsync('motivagym.db');

      // Get the highest orderIndex
      const maxOrder = await db.getFirstAsync<{ maxOrder: number | null }>(
        'SELECT MAX(orderIndex) as maxOrder FROM workout_template_exercises WHERE workoutTemplateId = ?',
        [templateId]
      );

      const nextOrder = (maxOrder?.maxOrder ?? -1) + 1;

      await db.runAsync(
        'INSERT INTO workout_template_exercises (workoutTemplateId, exerciseId, orderIndex) VALUES (?, ?, ?)',
        [templateId, exerciseId, nextOrder]
      );

      await loadExercises();
    } catch (error) {
      console.error('Error adding exercise to template:', error);
      throw error;
    }
  };

  const removeExercise = async (id: number) => {
    try {
      const db = await SQLite.openDatabaseAsync('motivagym.db');

      await db.runAsync(
        'DELETE FROM workout_template_exercises WHERE id = ?',
        [id]
      );

      await loadExercises();
    } catch (error) {
      console.error('Error removing exercise from template:', error);
      throw error;
    }
  };

  const reorderExercises = async (reorderedExercises: TemplateExercise[]) => {
    try {
      const db = await SQLite.openDatabaseAsync('motivagym.db');

      // Update all orderIndex values
      for (let i = 0; i < reorderedExercises.length; i++) {
        await db.runAsync(
          'UPDATE workout_template_exercises SET orderIndex = ? WHERE id = ?',
          [i, reorderedExercises[i].id]
        );
      }

      await loadExercises();
    } catch (error) {
      console.error('Error reordering exercises:', error);
      throw error;
    }
  };

  return {
    exercises,
    loading,
    addExercise,
    removeExercise,
    reorderExercises,
    refresh: loadExercises
  };
}
