import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Inicializa o banco de dados SQLite local
 * Cria todas as tabelas necessárias para o MotivaGym
 */
export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  try {
    db = await SQLite.openDatabaseAsync('motivagym.db');

    // Migração: Adicionar coluna suggestedReps se não existir
    try {
      await db.execAsync(`
        ALTER TABLE exercises ADD COLUMN suggestedReps INTEGER;
      `);
      console.log('✅ Migration: Added suggestedReps column');
    } catch (error: any) {
      // Se a coluna já existir, vai dar erro "duplicate column name" - isso é normal
      if (!error.message.includes('duplicate column')) {
        console.error('Migration error:', error);
      }
    }

    // Migração: Adicionar coluna status na tabela workout_sessions
    try {
      await db.execAsync(`
        ALTER TABLE workout_sessions ADD COLUMN status TEXT DEFAULT 'completed';
      `);
      console.log('✅ Migration: Added status column to workout_sessions');

      // Atualizar sessões existentes (antigas) para 'completed'
      // Novas sessões virão com 'in_progress' através do INSERT
      await db.execAsync(`
        UPDATE workout_sessions SET status = 'completed' WHERE status IS NULL;
      `);
      console.log('✅ Migration: Updated existing sessions to completed');
    } catch (error: any) {
      if (!error.message.includes('duplicate column')) {
        console.error('Migration error:', error);
      }
    }

    // Criar tabelas
    await db.execAsync(`
      -- Tabela de Motivação (separada do treino)
      CREATE TABLE IF NOT EXISTS motivation_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL UNIQUE,
        humor INTEGER CHECK(humor >= 0 AND humor <= 5),
        disposicao INTEGER CHECK(disposicao >= 0 AND disposicao <= 5),
        motivacao INTEGER CHECK(motivacao >= 0 AND motivacao <= 5),
        notes TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- Tabela de Exercícios Personalizados
      CREATE TABLE IF NOT EXISTS exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        muscleGroup TEXT,
        suggestedReps INTEGER,
        notes TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- Tabela de Templates de Treino
      CREATE TABLE IF NOT EXISTS workout_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- Tabela de Exercícios dentro dos Templates
      CREATE TABLE IF NOT EXISTS workout_template_exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workoutTemplateId INTEGER NOT NULL,
        exerciseId INTEGER NOT NULL,
        orderIndex INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (workoutTemplateId) REFERENCES workout_templates(id) ON DELETE CASCADE,
        FOREIGN KEY (exerciseId) REFERENCES exercises(id) ON DELETE CASCADE,
        UNIQUE(workoutTemplateId, exerciseId)
      );

      -- Tabela de Sessões de Treino (execuções do dia)
      CREATE TABLE IF NOT EXISTS workout_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workoutTemplateId INTEGER NOT NULL,
        date TEXT NOT NULL,
        time TEXT,
        status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress', 'completed')),
        notes TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (workoutTemplateId) REFERENCES workout_templates(id) ON DELETE CASCADE
      );

      -- Tabela de Execuções de Exercícios
      CREATE TABLE IF NOT EXISTS exercise_executions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workoutSessionId INTEGER NOT NULL,
        exerciseId INTEGER NOT NULL,
        weight REAL NOT NULL CHECK(weight >= 0),
        reps INTEGER NOT NULL CHECK(reps > 0),
        sets INTEGER NOT NULL CHECK(sets > 0),
        notes TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (workoutSessionId) REFERENCES workout_sessions(id) ON DELETE CASCADE,
        FOREIGN KEY (exerciseId) REFERENCES exercises(id) ON DELETE CASCADE
      );

      -- Índices para Performance
      CREATE INDEX IF NOT EXISTS idx_motivation_logs_date ON motivation_logs(date);
      CREATE INDEX IF NOT EXISTS idx_workout_sessions_date ON workout_sessions(date);
      CREATE INDEX IF NOT EXISTS idx_exercise_executions_exercise ON exercise_executions(exerciseId);
      CREATE INDEX IF NOT EXISTS idx_exercise_executions_session ON exercise_executions(workoutSessionId);
      CREATE INDEX IF NOT EXISTS idx_workout_template_exercises_template ON workout_template_exercises(workoutTemplateId);
      CREATE INDEX IF NOT EXISTS idx_workout_template_exercises_exercise ON workout_template_exercises(exerciseId);
    `);

    console.log('✅ Database initialized successfully');
    return db;
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  }
}

/**
 * Retorna a instância do banco de dados
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Fecha o banco de dados
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}
