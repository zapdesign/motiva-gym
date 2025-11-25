import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTemplateExercises } from '@/hooks/useTemplateExercises';
import { useExerciseExecutions, useWorkoutSessions } from '@/hooks/useWorkoutSessions';
import * as SQLite from 'expo-sqlite';
import * as Haptics from 'expo-haptics';

interface LastExecution {
  weight: number;
  reps: number;
  sets: number;
}

interface ExerciseData {
  weight: number;
  reps: number;
  sets: number;
  notes: string;
}

export default function ListWorkoutScreen() {
  const router = useRouter();
  const { sessionId, templateId } = useLocalSearchParams();

  const sessionIdNum = Array.isArray(sessionId) ? Number(sessionId[0]) : Number(sessionId);
  const templateIdNum = Array.isArray(templateId) ? Number(templateId[0]) : Number(templateId);

  const { exercises, loading } = useTemplateExercises(templateIdNum);
  const { saveExecution, executions } = useExerciseExecutions(sessionIdNum);
  const { completeSession } = useWorkoutSessions();

  const [lastExecutions, setLastExecutions] = useState<{ [key: number]: LastExecution | null }>({});
  const [currentExecutions, setCurrentExecutions] = useState<{ [key: number]: { id: number; weight: number; reps: number; sets: number } }>({});
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [exerciseData, setExerciseData] = useState<ExerciseData>({
    weight: 0,
    reps: 12,
    sets: 3,
    notes: ''
  });

  // Load current session executions AND last executions (for reference)
  useEffect(() => {
    const loadExecutions = async () => {
      const db = await SQLite.openDatabaseAsync('motivagym.db');
      const lastExecs: { [key: number]: LastExecution | null } = {};
      const currentExecs: { [key: number]: { id: number; weight: number; reps: number; sets: number } } = {};
      const completed = new Set<number>();

      for (const exercise of exercises) {
        // Buscar execução da sessão atual
        const currentExec = await db.getFirstAsync<{ id: number; weight: number; reps: number; sets: number }>(
          `SELECT id, weight, reps, sets FROM exercise_executions
           WHERE workoutSessionId = ? AND exerciseId = ?`,
          [sessionIdNum, exercise.exerciseId]
        );

        if (currentExec) {
          currentExecs[exercise.exerciseId] = currentExec;
          // Se peso > 0, considerar como completado
          if (currentExec.weight > 0) {
            completed.add(exercise.exerciseId);
          }
        }

        // Buscar última execução (de outras sessões) para referência
        const lastExec = await db.getFirstAsync<LastExecution>(
          `SELECT weight, reps, sets FROM exercise_executions
           WHERE exerciseId = ? AND workoutSessionId != ?
           ORDER BY createdAt DESC
           LIMIT 1`,
          [exercise.exerciseId, sessionIdNum]
        );

        lastExecs[exercise.exerciseId] = lastExec || null;
      }

      setLastExecutions(lastExecs);
      setCurrentExecutions(currentExecs);
      setCompletedExercises(completed);
    };

    if (exercises.length > 0) {
      loadExecutions();
    }
  }, [exercises, sessionIdNum]);

  const handleOpenModal = (exercise: any) => {
    setSelectedExercise(exercise);
    const currentExecution = currentExecutions[exercise.exerciseId];
    const lastExecution = lastExecutions[exercise.exerciseId];

    // Prioridade: execução atual (se peso > 0) -> última execução -> valores padrão
    setExerciseData({
      weight: (currentExecution && currentExecution.weight > 0) ? currentExecution.weight : (lastExecution?.weight || 0),
      reps: (currentExecution && currentExecution.weight > 0) ? currentExecution.reps : (lastExecution?.reps || exercise.suggestedReps || 12),
      sets: (currentExecution && currentExecution.weight > 0) ? currentExecution.sets : (lastExecution?.sets || 3),
      notes: ''
    });

    setShowModal(true);
  };

  const handleSaveExecution = async () => {
    if (!selectedExercise) return;

    if (exerciseData.weight <= 0) {
      Alert.alert('Atenção', 'Informe o peso utilizado');
      return;
    }

    try {
      const currentExec = currentExecutions[selectedExercise.exerciseId];

      // Se já existe uma execução (ID guardado), faz UPDATE
      if (currentExec) {
        const db = await SQLite.openDatabaseAsync('motivagym.db');
        await db.runAsync(
          'UPDATE exercise_executions SET weight = ?, reps = ?, sets = ?, notes = ? WHERE id = ?',
          [exerciseData.weight, exerciseData.reps, exerciseData.sets, exerciseData.notes || null, currentExec.id]
        );

        // Atualizar estado local
        setCurrentExecutions(prev => ({
          ...prev,
          [selectedExercise.exerciseId]: {
            ...currentExec,
            weight: exerciseData.weight,
            reps: exerciseData.reps,
            sets: exerciseData.sets
          }
        }));
        setCompletedExercises(prev => new Set(prev).add(selectedExercise.exerciseId));
      } else {
        // Caso não exista (fallback), cria nova
        await saveExecution(
          selectedExercise.exerciseId,
          exerciseData.weight,
          exerciseData.reps,
          exerciseData.sets,
          exerciseData.notes
        );
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowModal(false);
      setSelectedExercise(null);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar a execução');
      console.error('Error saving execution:', error);
    }
  };

  const handleFinish = async () => {
    const completed = completedExercises.size;
    const total = exercises.length;

    Alert.alert(
      'Finalizar Treino',
      `Você completou ${completed} de ${total} exercícios.\n\nDeseja finalizar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Finalizar',
          onPress: async () => {
            try {
              // Marcar sessão como concluída
              await completeSession(sessionIdNum);

              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Parabéns! 🎉', 'Treino finalizado com sucesso!', [
                { text: 'OK', onPress: () => router.push('/(tabs)') }
              ]);
            } catch (error) {
              console.error('Error completing session:', error);
              Alert.alert('Erro', 'Não foi possível finalizar o treino');
            }
          }
        }
      ]
    );
  };

  const updateValue = (field: 'weight' | 'reps' | 'sets', delta: number) => {
    setExerciseData(prev => ({
      ...prev,
      [field]: Math.max(0, prev[field] + delta)
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  const completedCount = completedExercises.size;
  const totalCount = exercises.length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Voltar</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Treino em Andamento</Text>
          <Text style={styles.headerSubtitle}>
            {completedCount}/{totalCount} exercícios
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(completedCount / totalCount) * 100}%` }]} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {exercises.map((exercise, index) => {
          const isCompleted = completedExercises.has(exercise.exerciseId);
          const lastExecution = lastExecutions[exercise.exerciseId];
          const execution = executions.find(e => e.exerciseId === exercise.exerciseId);

          return (
            <TouchableOpacity
              key={exercise.id}
              style={[styles.exerciseCard, isCompleted && styles.exerciseCardCompleted]}
              onPress={() => handleOpenModal(exercise)}
              activeOpacity={0.7}
            >
              <View style={styles.exerciseHeader}>
                <View style={styles.exerciseNumber}>
                  <Text style={styles.exerciseNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
                  {exercise.muscleGroup && (
                    <Text style={styles.muscleGroup}>{exercise.muscleGroup}</Text>
                  )}
                  {exercise.suggestedReps && (
                    <Text style={styles.suggestedReps}>
                      Sugestão: {exercise.suggestedReps} reps
                    </Text>
                  )}
                </View>
                {isCompleted && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </View>

              {/* Last Execution */}
              {lastExecution && !isCompleted && (
                <View style={styles.lastExecutionInfo}>
                  <Text style={styles.lastExecutionLabel}>Última vez:</Text>
                  <Text style={styles.lastExecutionValue}>
                    {lastExecution.weight}kg • {lastExecution.reps} reps • {lastExecution.sets} sets
                  </Text>
                </View>
              )}

              {/* Current Execution */}
              {isCompleted && execution && (
                <View style={styles.currentExecutionInfo}>
                  <Text style={styles.currentExecutionLabel}>Hoje:</Text>
                  <Text style={styles.currentExecutionValue}>
                    {execution.weight}kg • {execution.reps} reps • {execution.sets} sets
                  </Text>
                </View>
              )}

              <View style={styles.exerciseAction}>
                <Text style={styles.actionText}>
                  {isCompleted ? 'Editar ›' : 'Registrar ›'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Finish Button */}
      <TouchableOpacity style={styles.finishButton} onPress={handleFinish}>
        <Text style={styles.finishButtonText}>💾 Finalizar Treino</Text>
      </TouchableOpacity>

      {/* Modal Registrar Exercício */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                {selectedExercise && (
                  <>
                    <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>{selectedExercise.exerciseName}</Text>
                      <TouchableOpacity onPress={() => setShowModal(false)}>
                        <Text style={styles.modalClose}>✕</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Inputs */}
                    <View style={styles.inputSection}>
                      {/* Weight */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>PESO (kg)</Text>
                        <View style={styles.inputRow}>
                          <TouchableOpacity
                            style={styles.adjustButton}
                            onPress={() => updateValue('weight', -2.5)}
                          >
                            <Text style={styles.adjustButtonText}>−</Text>
                          </TouchableOpacity>
                          <TextInput
                            style={styles.valueInput}
                            value={exerciseData.weight.toString()}
                            onChangeText={(text) => {
                              const value = parseFloat(text) || 0;
                              setExerciseData(prev => ({ ...prev, weight: value }));
                            }}
                            keyboardType="decimal-pad"
                          />
                          <TouchableOpacity
                            style={styles.adjustButton}
                            onPress={() => updateValue('weight', 2.5)}
                          >
                            <Text style={styles.adjustButtonText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Reps */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>REPETIÇÕES</Text>
                        <View style={styles.inputRow}>
                          <TouchableOpacity
                            style={styles.adjustButton}
                            onPress={() => updateValue('reps', -1)}
                          >
                            <Text style={styles.adjustButtonText}>−</Text>
                          </TouchableOpacity>
                          <Text style={styles.valueDisplay}>{exerciseData.reps}</Text>
                          <TouchableOpacity
                            style={styles.adjustButton}
                            onPress={() => updateValue('reps', 1)}
                          >
                            <Text style={styles.adjustButtonText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Sets */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>SÉRIES</Text>
                        <View style={styles.inputRow}>
                          <TouchableOpacity
                            style={styles.adjustButton}
                            onPress={() => updateValue('sets', -1)}
                          >
                            <Text style={styles.adjustButtonText}>−</Text>
                          </TouchableOpacity>
                          <Text style={styles.valueDisplay}>{exerciseData.sets}</Text>
                          <TouchableOpacity
                            style={styles.adjustButton}
                            onPress={() => updateValue('sets', 1)}
                          >
                            <Text style={styles.adjustButtonText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>

                    {/* Buttons */}
                    <View style={styles.modalButtons}>
                      <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={() => setShowModal(false)}
                      >
                        <Text style={styles.cancelButtonText}>Cancelar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.saveButton}
                        onPress={handleSaveExecution}
                      >
                        <Text style={styles.saveButtonText}>Salvar</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#1A1F3A',
  },
  backButton: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '600',
    marginBottom: 12,
  },
  headerInfo: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#888',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#2A2F4A',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF6B35',
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  exerciseCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#2A2F4A',
  },
  exerciseCardCompleted: {
    borderColor: '#34C759',
    backgroundColor: '#1A2F1F',
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  exerciseNumberText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  muscleGroup: {
    fontSize: 14,
    color: '#888',
    marginBottom: 2,
  },
  suggestedReps: {
    fontSize: 12,
    color: '#FF6B35',
  },
  checkmark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#34C759',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  lastExecutionInfo: {
    backgroundColor: '#0A0E27',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  lastExecutionLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  lastExecutionValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  currentExecutionInfo: {
    backgroundColor: '#1A3F1F',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  currentExecutionLabel: {
    fontSize: 12,
    color: '#34C759',
    marginBottom: 4,
    fontWeight: '600',
  },
  currentExecutionValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  exerciseAction: {
    alignItems: 'flex-end',
  },
  actionText: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  finishButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  finishButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1A1F3A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  modalClose: {
    fontSize: 28,
    color: '#888',
    fontWeight: 'bold',
  },
  inputSection: {
    gap: 20,
    marginBottom: 24,
  },
  inputGroup: {
    gap: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#888',
    textAlign: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  adjustButton: {
    width: 56,
    height: 56,
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adjustButtonText: {
    fontSize: 28,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  valueDisplay: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    minWidth: 80,
    textAlign: 'center',
  },
  valueInput: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    minWidth: 120,
    textAlign: 'center',
    backgroundColor: '#0A0E27',
    borderRadius: 8,
    padding: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
