import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { getDatabase } from '@/db/database';

export default function SettingsScreen() {
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleResetData = async () => {
    setResetting(true);
    try {
      const db = getDatabase();

      // DROP todas as tabelas (antigas e novas)
      await db.execAsync(`
        DROP TABLE IF EXISTS exercise_executions;
        DROP TABLE IF EXISTS workout_sessions;
        DROP TABLE IF EXISTS workout_template_exercises;
        DROP TABLE IF EXISTS workout_templates;
        DROP TABLE IF EXISTS exercises;
        DROP TABLE IF EXISTS motivation_logs;
        DROP TABLE IF EXISTS workout_exercises;
        DROP TABLE IF EXISTS workouts;
      `);

      // Recriar todas as tabelas com a estrutura correta
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS motivation_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL UNIQUE,
          humor INTEGER CHECK(humor >= 0 AND humor <= 5),
          disposicao INTEGER CHECK(disposicao >= 0 AND disposicao <= 5),
          motivacao INTEGER CHECK(motivacao >= 0 AND motivacao <= 5),
          notes TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS exercises (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          muscleGroup TEXT,
          suggestedReps INTEGER,
          notes TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS workout_templates (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          notes TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS workout_template_exercises (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          workoutTemplateId INTEGER NOT NULL,
          exerciseId INTEGER NOT NULL,
          orderIndex INTEGER NOT NULL DEFAULT 0,
          FOREIGN KEY (workoutTemplateId) REFERENCES workout_templates(id) ON DELETE CASCADE,
          FOREIGN KEY (exerciseId) REFERENCES exercises(id) ON DELETE CASCADE,
          UNIQUE(workoutTemplateId, exerciseId)
        );

        CREATE TABLE IF NOT EXISTS workout_sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          workoutTemplateId INTEGER NOT NULL,
          date TEXT NOT NULL,
          time TEXT,
          notes TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (workoutTemplateId) REFERENCES workout_templates(id) ON DELETE CASCADE
        );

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

        CREATE INDEX IF NOT EXISTS idx_motivation_logs_date ON motivation_logs(date);
        CREATE INDEX IF NOT EXISTS idx_workout_sessions_date ON workout_sessions(date);
        CREATE INDEX IF NOT EXISTS idx_exercise_executions_exercise ON exercise_executions(exerciseId);
        CREATE INDEX IF NOT EXISTS idx_exercise_executions_session ON exercise_executions(workoutSessionId);
        CREATE INDEX IF NOT EXISTS idx_workout_template_exercises_template ON workout_template_exercises(workoutTemplateId);
        CREATE INDEX IF NOT EXISTS idx_workout_template_exercises_exercise ON workout_template_exercises(exerciseId);
      `);

      setShowResetModal(false);
      Alert.alert(
        'Dados Resetados!',
        'Todos os dados foram apagados e o banco foi recriado. Reinicie o app para aplicar as mudanças.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error resetting data:', error);
      Alert.alert('Erro', 'Não foi possível resetar os dados.');
    } finally {
      setResetting(false);
    }
  };

  const confirmReset = () => {
    Alert.alert(
      'Resetar Todos os Dados',
      'Tem certeza? Esta ação não pode ser desfeita e todos os seus dados serão perdidos permanentemente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Resetar',
          style: 'destructive',
          onPress: () => setShowResetModal(true),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Configurações</Text>
        </View>

        {/* Seção: Dados */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gerenciar Dados</Text>

          <TouchableOpacity style={styles.settingCard} onPress={confirmReset}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingIcon}>🗑️</Text>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Resetar Todos os Dados</Text>
                <Text style={styles.settingDescription}>
                  Apaga todos os treinos, exercícios e registros de motivação
                </Text>
              </View>
            </View>
            <Text style={styles.settingArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Seção: Sobre */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre</Text>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>MotivaGym</Text>
            <Text style={styles.infoText}>Versão 1.0.0</Text>
            <Text style={styles.infoDescription}>
              App de acompanhamento de treinos 100% offline
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Modal de Confirmação Final */}
      <Modal
        visible={showResetModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalIcon}>⚠️</Text>
            <Text style={styles.modalTitle}>Última Confirmação</Text>
            <Text style={styles.modalText}>
              Você está prestes a apagar TODOS os seus dados. Esta ação é
              permanente e não pode ser desfeita.
            </Text>
            <Text style={styles.modalSubtext}>
              Deseja realmente continuar?
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowResetModal(false)}
                disabled={resetting}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleResetData}
                disabled={resetting}
              >
                <Text style={styles.modalConfirmText}>
                  {resetting ? 'Resetando...' : 'Sim, Resetar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#888',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  settingCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2A2F4A',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: '#888',
  },
  settingArrow: {
    fontSize: 24,
    color: '#888',
    marginLeft: 8,
  },
  infoCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  infoDescription: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FF6B35',
  },
  modalIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 24,
  },
  modalSubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
