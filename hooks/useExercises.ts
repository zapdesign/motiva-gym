import { useState, useEffect, useCallback } from 'react';
import {
  createExercise,
  updateExercise,
  deleteExercise,
  getExerciseById,
  getAllExercises,
  getExercisesByMuscleGroup,
  getExerciseHistory,
  getExercisePR,
  getLastExecution,
  getExerciseStats
} from '@/db/exerciseService';
import { Exercise, ExerciseExecution, ExerciseStats } from '@/db/types';

/**
 * Hook para gerenciar todos os exercícios
 */
export function useExercises() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllExercises();
      setExercises(data);
    } catch (error) {
      console.error('Error loading exercises:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const addExercise = useCallback(async (exercise: Omit<Exercise, 'id' | 'createdAt'>) => {
    setLoading(true);
    try {
      await createExercise(exercise);
      await loadExercises();
    } catch (error) {
      console.error('Error creating exercise:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [loadExercises]);

  const editExercise = useCallback(async (id: number, exercise: Partial<Exercise>) => {
    setLoading(true);
    try {
      await updateExercise(id, exercise);
      await loadExercises();
    } catch (error) {
      console.error('Error updating exercise:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [loadExercises]);

  const removeExercise = useCallback(async (id: number) => {
    setLoading(true);
    try {
      await deleteExercise(id);
      await loadExercises();
    } catch (error) {
      console.error('Error deleting exercise:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [loadExercises]);

  useEffect(() => {
    loadExercises();
  }, []);

  return {
    exercises,
    loading,
    addExercise,
    editExercise,
    removeExercise,
    refresh: loadExercises
  };
}

/**
 * Hook para gerenciar um exercício específico
 */
export function useExercise(exerciseId: number) {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [history, setHistory] = useState<ExerciseExecution[]>([]);
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [pr, setPr] = useState<number>(0);
  const [lastExec, setLastExec] = useState<ExerciseExecution | null>(null);
  const [loading, setLoading] = useState(false);

  const loadExerciseData = useCallback(async () => {
    setLoading(true);
    try {
      const [exerciseData, historyData, statsData, prData, lastExecData] = await Promise.all([
        getExerciseById(exerciseId),
        getExerciseHistory(exerciseId),
        getExerciseStats(exerciseId),
        getExercisePR(exerciseId),
        getLastExecution(exerciseId)
      ]);

      setExercise(exerciseData);
      setHistory(historyData);
      setStats(statsData);
      setPr(prData);
      setLastExec(lastExecData);
    } catch (error) {
      console.error('Error loading exercise data:', error);
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadExerciseData();
  }, [exerciseId]);

  return {
    exercise,
    history,
    stats,
    pr,
    lastExec,
    loading,
    refresh: loadExerciseData
  };
}
