import { useState, useEffect, useCallback } from 'react';
import {
  saveMotivationLog,
  getMotivationLogByDate,
  getMotivationLogsByMonth,
  getAllMotivationLogs,
  getMotivationTrend,
  deleteMotivationLog
} from '@/db/motivationService';
import { MotivationLog, MotivationTrend } from '@/db/types';
import { getTodayISO } from '@/utils/calculations';

/**
 * Hook para gerenciar motivação
 */
export function useMotivation() {
  const [todayLog, setTodayLog] = useState<MotivationLog | null>(null);
  const [trend, setTrend] = useState<MotivationTrend | null>(null);
  const [loading, setLoading] = useState(false);

  const loadTodayLog = useCallback(async () => {
    setLoading(true);
    try {
      const today = getTodayISO();
      const log = await getMotivationLogByDate(today);
      setTodayLog(log);
    } catch (error) {
      console.error('Error loading today log:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTrend = useCallback(async () => {
    try {
      const trendData = await getMotivationTrend();
      setTrend(trendData);
    } catch (error) {
      console.error('Error loading trend:', error);
    }
  }, []);

  const saveLog = useCallback(async (log: Omit<MotivationLog, 'id' | 'createdAt'>) => {
    setLoading(true);
    try {
      await saveMotivationLog(log);
      await loadTodayLog();
      await loadTrend();
    } catch (error) {
      console.error('Error saving log:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [loadTodayLog, loadTrend]);

  useEffect(() => {
    loadTodayLog();
    loadTrend();
  }, []);

  return {
    todayLog,
    trend,
    loading,
    saveLog,
    refreshTrend: loadTrend,
    refreshToday: loadTodayLog
  };
}

/**
 * Hook para buscar logs de motivação por período
 */
export function useMotivationHistory(month?: number, year?: number) {
  const [logs, setLogs] = useState<MotivationLog[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      let data: MotivationLog[];
      if (month && year) {
        data = await getMotivationLogsByMonth(year, month);
      } else {
        data = await getAllMotivationLogs();
      }
      setLogs(data);
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadLogs();
  }, [month, year]);

  return {
    logs,
    loading,
    refresh: loadLogs
  };
}
