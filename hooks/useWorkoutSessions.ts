import { useState, useEffect, useCallback } from 'react';
import {
  startWorkoutSession,
  initializeWorkoutExecutions,
  updateWorkoutSession,
  completeWorkoutSession,
  deleteWorkoutSession,
  getWorkoutSessionByDate,
  didWorkoutToday,
  getWorkoutSessionDetail,
  getAllWorkoutSessions,
  saveExerciseExecution,
  updateExerciseExecution,
  deleteExerciseExecution,
  getExerciseHistory,
  getLastExecutionForExercise,
  getExercisePR,
  getExerciseStats,
  getExerciseProgressionData,
  getWorkoutFrequency,
  calculateVolume,
} from '@/db/workoutSessionService';
import type {
  WorkoutSession,
  WorkoutSessionDetail,
  ExerciseExecution,
  ExerciseExecutionHistory,
  LastExecution,
  ExerciseStats,
  ExerciseProgressionData,
  WorkoutFrequency,
} from '@/db/types';

export function useWorkoutSessions() {
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllWorkoutSessions();
      setSessions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar sessões');
      console.error('Error loading sessions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, []);

  const startSession = useCallback(
    async (
      workoutTemplateId: number,
      date: string,
      time?: string,
      notes?: string
    ) => {
      try {
        const sessionId = await startWorkoutSession(
          workoutTemplateId,
          date,
          time,
          notes
        );
        await loadSessions();
        return sessionId;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao iniciar sessão');
        throw err;
      }
    },
    [loadSessions]
  );

  const updateSession = useCallback(
    async (id: number, data: Partial<WorkoutSession>) => {
      try {
        await updateWorkoutSession(id, data);
        await loadSessions();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao atualizar sessão');
        throw err;
      }
    },
    [loadSessions]
  );

  const removeSession = useCallback(
    async (id: number) => {
      try {
        await deleteWorkoutSession(id);
        await loadSessions();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao deletar sessão');
        throw err;
      }
    },
    [loadSessions]
  );

  const completeSession = useCallback(
    async (id: number) => {
      try {
        await completeWorkoutSession(id);
        await loadSessions();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao completar sessão');
        throw err;
      }
    },
    [loadSessions]
  );

  return {
    sessions,
    loading,
    error,
    refresh: loadSessions,
    startSession,
    updateSession,
    removeSession,
    completeSession,
  };
}

export function useWorkoutSessionDetail(sessionId: number | null) {
  const [session, setSession] = useState<WorkoutSessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    if (!sessionId) {
      setSession(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getWorkoutSessionDetail(sessionId);
      setSession(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar sessão');
      console.error('Error loading session:', err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSession();
  }, [sessionId]);

  return {
    session,
    loading,
    error,
    refresh: loadSession,
  };
}

export function useWorkoutSessionByDate(date: string) {
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [hasWorkout, setHasWorkout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorkoutSessionByDate(date);
      setSession(data);
      setHasWorkout(data !== null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar sessão');
      console.error('Error loading session by date:', err);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadSession();
  }, [date]);

  return {
    session,
    hasWorkout,
    loading,
    error,
    refresh: loadSession,
  };
}

export function useExerciseExecutions(sessionId: number | null) {
  const [executions, setExecutions] = useState<ExerciseExecution[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveExecution = useCallback(
    async (
      exerciseId: number,
      weight: number,
      reps: number,
      sets: number,
      notes?: string
    ) => {
      if (!sessionId) return;
      try {
        await saveExerciseExecution(sessionId, exerciseId, weight, reps, sets, notes);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao salvar execução');
        throw err;
      }
    },
    [sessionId]
  );

  const updateExecution = useCallback(
    async (id: number, data: Partial<ExerciseExecution>) => {
      try {
        await updateExerciseExecution(id, data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao atualizar execução');
        throw err;
      }
    },
    []
  );

  const removeExecution = useCallback(async (id: number) => {
    try {
      await deleteExerciseExecution(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao deletar execução');
      throw err;
    }
  }, []);

  return {
    executions,
    loading,
    error,
    saveExecution,
    updateExecution,
    removeExecution,
  };
}

export function useExerciseHistory(exerciseId: number | null) {
  const [history, setHistory] = useState<ExerciseExecutionHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!exerciseId) {
      setHistory([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getExerciseHistory(exerciseId);
      setHistory(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar histórico');
      console.error('Error loading exercise history:', err);
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadHistory();
  }, [exerciseId]);

  return {
    history,
    loading,
    error,
    refresh: loadHistory,
  };
}

export function useLastExecution(exerciseId: number | null) {
  const [lastExecution, setLastExecution] = useState<LastExecution | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLastExecution = useCallback(async () => {
    if (!exerciseId) {
      setLastExecution(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getLastExecutionForExercise(exerciseId);
      setLastExecution(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar última execução');
      console.error('Error loading last execution:', err);
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadLastExecution();
  }, [exerciseId]);

  return {
    lastExecution,
    loading,
    error,
    refresh: loadLastExecution,
  };
}

export function useExerciseStats(exerciseId: number | null) {
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [pr, setPr] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!exerciseId) {
      setStats(null);
      setPr(0);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const [statsData, prData] = await Promise.all([
        getExerciseStats(exerciseId),
        getExercisePR(exerciseId),
      ]);
      setStats(statsData);
      setPr(prData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar estatísticas');
      console.error('Error loading exercise stats:', err);
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadStats();
  }, [exerciseId]);

  return {
    stats,
    pr,
    loading,
    error,
    refresh: loadStats,
  };
}

export function useExerciseProgression(exerciseId: number | null) {
  const [progressionData, setProgressionData] = useState<ExerciseProgressionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProgression = useCallback(async () => {
    if (!exerciseId) {
      setProgressionData([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getExerciseProgressionData(exerciseId);
      setProgressionData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar progressão');
      console.error('Error loading exercise progression:', err);
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadProgression();
  }, [exerciseId]);

  return {
    progressionData,
    loading,
    error,
    refresh: loadProgression,
  };
}

export function useWorkoutFrequency() {
  const [frequency, setFrequency] = useState<WorkoutFrequency>({
    totalWorkouts: 0,
    daysWithWorkout: 0,
    streak: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFrequency = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorkoutFrequency();
      setFrequency(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar frequência');
      console.error('Error loading workout frequency:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFrequency();
  }, []);

  return {
    frequency,
    loading,
    error,
    refresh: loadFrequency,
  };
}

export { calculateVolume };
