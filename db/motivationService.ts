import { getDatabase } from './database';
import { MotivationLog, MotivationTrend } from './types';

/**
 * Salva ou atualiza o log de motivação do dia
 */
export async function saveMotivationLog(log: MotivationLog): Promise<void> {
  const db = getDatabase();

  await db.runAsync(
    `INSERT OR REPLACE INTO motivation_logs (date, humor, disposicao, motivacao, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [log.date, log.humor, log.disposicao, log.motivacao, log.notes || null]
  );
}

/**
 * Busca o log de motivação de uma data específica
 */
export async function getMotivationLogByDate(date: string): Promise<MotivationLog | null> {
  const db = getDatabase();

  const result = await db.getFirstAsync<MotivationLog>(
    'SELECT * FROM motivation_logs WHERE date = ?',
    [date]
  );

  return result || null;
}

/**
 * Busca logs de motivação de um mês específico
 */
export async function getMotivationLogsByMonth(year: number, month: number): Promise<MotivationLog[]> {
  const db = getDatabase();

  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

  const results = await db.getAllAsync<MotivationLog>(
    `SELECT * FROM motivation_logs
     WHERE date >= ? AND date <= ?
     ORDER BY date DESC`,
    [startDate, endDate]
  );

  return results;
}

/**
 * Busca todos os logs de motivação
 */
export async function getAllMotivationLogs(): Promise<MotivationLog[]> {
  const db = getDatabase();

  const results = await db.getAllAsync<MotivationLog>(
    'SELECT * FROM motivation_logs ORDER BY date DESC'
  );

  return results;
}

/**
 * Calcula a tendência de motivação dos últimos 7 dias
 */
export async function getMotivationTrend(): Promise<MotivationTrend | null> {
  const db = getDatabase();

  const results = await db.getAllAsync<MotivationLog>(
    `SELECT * FROM motivation_logs
     ORDER BY date DESC
     LIMIT 7`
  );

  if (results.length === 0) return null;

  const avgHumor = results.reduce((sum, log) => sum + log.humor, 0) / results.length;
  const avgDisposicao = results.reduce((sum, log) => sum + log.disposicao, 0) / results.length;
  const avgMotivacao = results.reduce((sum, log) => sum + log.motivacao, 0) / results.length;
  const overallAvg = (avgHumor + avgDisposicao + avgMotivacao) / 3;

  // Calcular tendência (comparando primeira metade com segunda metade)
  const halfLength = Math.floor(results.length / 2);
  const recentAvg = results.slice(0, halfLength).reduce((sum, log) =>
    sum + (log.humor + log.disposicao + log.motivacao) / 3, 0) / halfLength;
  const olderAvg = results.slice(halfLength).reduce((sum, log) =>
    sum + (log.humor + log.disposicao + log.motivacao) / 3, 0) / (results.length - halfLength);

  let trend: 'up' | 'down' | 'stable' = 'stable';
  if (recentAvg > olderAvg + 0.5) trend = 'up';
  else if (recentAvg < olderAvg - 0.5) trend = 'down';

  return {
    averageHumor: avgHumor,
    averageDisposicao: avgDisposicao,
    averageMotivacao: avgMotivacao,
    overallAverage: overallAvg,
    trend
  };
}

/**
 * Deleta um log de motivação
 */
export async function deleteMotivationLog(date: string): Promise<void> {
  const db = getDatabase();

  await db.runAsync('DELETE FROM motivation_logs WHERE date = ?', [date]);
}
