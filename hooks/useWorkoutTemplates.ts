import { useState, useEffect, useCallback } from 'react';
import {
  getAllWorkoutTemplates,
  getAllWorkoutTemplatesWithExercises,
  getWorkoutTemplateWithExercises,
  createWorkoutTemplate,
  updateWorkoutTemplate,
  deleteWorkoutTemplate,
  addExerciseToTemplate,
  removeExerciseFromTemplate,
  reorderExercisesInTemplate,
} from '@/db/workoutTemplateService';
import type {
  WorkoutTemplate,
  WorkoutTemplateWithExercises,
} from '@/db/types';

export function useWorkoutTemplates() {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllWorkoutTemplates();
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar templates');
      console.error('Error loading templates:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, []);

  const create = useCallback(
    async (name: string, notes?: string) => {
      try {
        await createWorkoutTemplate(name, notes);
        await loadTemplates();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao criar template');
        throw err;
      }
    },
    [loadTemplates]
  );

  const update = useCallback(
    async (id: number, data: Partial<WorkoutTemplate>) => {
      try {
        await updateWorkoutTemplate(id, data);
        await loadTemplates();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao atualizar template');
        throw err;
      }
    },
    [loadTemplates]
  );

  const remove = useCallback(
    async (id: number) => {
      try {
        await deleteWorkoutTemplate(id);
        await loadTemplates();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao deletar template');
        throw err;
      }
    },
    [loadTemplates]
  );

  return {
    templates,
    loading,
    error,
    refresh: loadTemplates,
    create,
    update,
    remove,
  };
}

export function useWorkoutTemplateDetail(templateId: number | null) {
  const [template, setTemplate] = useState<WorkoutTemplateWithExercises | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTemplate = useCallback(async () => {
    if (!templateId) {
      setTemplate(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getWorkoutTemplateWithExercises(templateId);
      setTemplate(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar template');
      console.error('Error loading template:', err);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    loadTemplate();
  }, [templateId]);

  const addExercise = useCallback(
    async (exerciseId: number, orderIndex?: number) => {
      if (!templateId) return;
      try {
        await addExerciseToTemplate(templateId, exerciseId, orderIndex);
        await loadTemplate();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao adicionar exercício');
        throw err;
      }
    },
    [templateId, loadTemplate]
  );

  const removeExercise = useCallback(
    async (exerciseId: number) => {
      if (!templateId) return;
      try {
        await removeExerciseFromTemplate(templateId, exerciseId);
        await loadTemplate();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao remover exercício');
        throw err;
      }
    },
    [templateId, loadTemplate]
  );

  const reorderExercises = useCallback(
    async (exerciseIds: number[]) => {
      if (!templateId) return;
      try {
        await reorderExercisesInTemplate(templateId, exerciseIds);
        await loadTemplate();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao reordenar exercícios');
        throw err;
      }
    },
    [templateId, loadTemplate]
  );

  return {
    template,
    loading,
    error,
    refresh: loadTemplate,
    addExercise,
    removeExercise,
    reorderExercises,
  };
}

export function useWorkoutTemplatesWithExercises() {
  const [templates, setTemplates] = useState<WorkoutTemplateWithExercises[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllWorkoutTemplatesWithExercises();
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar templates');
      console.error('Error loading templates with exercises:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, []);

  return {
    templates,
    loading,
    error,
    refresh: loadTemplates,
  };
}
