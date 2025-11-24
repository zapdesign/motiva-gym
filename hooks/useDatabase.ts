import { useEffect, useState } from 'react';
import { initDatabase } from '@/db/database';
import * as SQLite from 'expo-sqlite';

/**
 * Hook para inicializar e gerenciar o banco de dados
 */
export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function init() {
      try {
        await initDatabase();
        setIsReady(true);
      } catch (err) {
        setError(err as Error);
        console.error('Failed to initialize database:', err);
      }
    }

    init();
  }, []);

  return { isReady, error };
}
