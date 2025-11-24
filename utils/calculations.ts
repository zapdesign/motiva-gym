import { WorkoutExercise, ExerciseExecution } from '@/db/types';

/**
 * Calcula o volume total de um exercício
 * Volume = peso × reps × séries
 */
export function calculateVolume(weight: number, reps: number, sets: number): number {
  return weight * reps * sets;
}

/**
 * Calcula o volume total de uma lista de execuções
 */
export function calculateTotalVolume(executions: ExerciseExecution[]): number {
  return executions.reduce((total, exec) => {
    return total + calculateVolume(exec.weight, exec.reps, exec.sets);
  }, 0);
}

/**
 * Calcula a progressão mensal de um exercício
 */
export function calculateMonthlyProgression(executions: ExerciseExecution[]): {
  month: string;
  avgWeight: number;
  totalVolume: number;
}[] {
  const monthlyData = new Map<string, { weights: number[]; volume: number }>();

  executions.forEach(exec => {
    const month = exec.workoutDate.substring(0, 7); // YYYY-MM
    const volume = calculateVolume(exec.weight, exec.reps, exec.sets);

    if (!monthlyData.has(month)) {
      monthlyData.set(month, { weights: [], volume: 0 });
    }

    const data = monthlyData.get(month)!;
    data.weights.push(exec.weight);
    data.volume += volume;
  });

  return Array.from(monthlyData.entries()).map(([month, data]) => ({
    month,
    avgWeight: data.weights.reduce((a, b) => a + b, 0) / data.weights.length,
    totalVolume: data.volume
  })).sort((a, b) => a.month.localeCompare(b.month));
}

/**
 * Calcula a tendência de carga (crescente, estável, decrescente)
 */
export function calculateLoadTrend(executions: ExerciseExecution[]): 'up' | 'down' | 'stable' {
  if (executions.length < 2) return 'stable';

  // Pega as últimas 5 execuções
  const recent = executions.slice(0, Math.min(5, executions.length));

  // Calcula média da primeira metade vs segunda metade
  const half = Math.floor(recent.length / 2);
  const recentAvg = recent.slice(0, half).reduce((sum, exec) => sum + exec.weight, 0) / half;
  const olderAvg = recent.slice(half).reduce((sum, exec) => sum + exec.weight, 0) / (recent.length - half);

  const diff = recentAvg - olderAvg;

  if (diff > 2) return 'up';
  if (diff < -2) return 'down';
  return 'stable';
}

/**
 * Formata data para exibição
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Formata data para ISO (YYYY-MM-DD)
 */
export function formatDateISO(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Retorna a data de hoje no formato ISO
 */
export function getTodayISO(): string {
  return formatDateISO(new Date());
}

/**
 * Calcula diferença em dias entre duas datas
 */
export function daysBetween(date1: string | Date, date2: string | Date): number {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;

  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Verifica se uma data é hoje
 */
export function isToday(date: string | Date): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();

  return d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
}

/**
 * Retorna o mês e ano atual
 */
export function getCurrentMonthYear(): { month: number; year: number } {
  const now = new Date();
  return {
    month: now.getMonth() + 1,
    year: now.getFullYear()
  };
}
