import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  ScrollView,
  TextInput,
  Modal,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTemplateExercises } from '@/hooks/useTemplateExercises';
import { useExerciseExecutions, useWorkoutSessions } from '@/hooks/useWorkoutSessions';
import * as SQLite from 'expo-sqlite';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

interface LastExecution {
  weight: number;
  reps: number;
  sets: number;
}

export default function SequentialWorkoutScreen() {
  const router = useRouter();
  const { sessionId, templateId } = useLocalSearchParams();

  // Garantir que sessionId e templateId são números válidos
  const sessionIdNum = Array.isArray(sessionId) ? Number(sessionId[0]) : Number(sessionId);
  const templateIdNum = Array.isArray(templateId) ? Number(templateId[0]) : Number(templateId);

  const { exercises, loading } = useTemplateExercises(templateIdNum || null);
  const { saveExecution } = useExerciseExecutions(sessionIdNum);
  const { completeSession } = useWorkoutSessions();

  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [exerciseData, setExerciseData] = useState<{ [key: number]: { weight: number; reps: number; sets: number; notes: string; executionId?: number } }>({});
  const [lastExecutions, setLastExecutions] = useState<{ [key: number]: LastExecution | null }>({});
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(new Set());
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [tempWeight, setTempWeight] = useState('');

  // Debug logs
  useEffect(() => {
    console.log('SequentialWorkoutScreen - sessionId:', sessionId, '→', sessionIdNum);
    console.log('SequentialWorkoutScreen - templateId:', templateId, '→', templateIdNum);
    console.log('SequentialWorkoutScreen - exercises:', exercises);
    console.log('SequentialWorkoutScreen - loading:', loading);
  }, [sessionId, templateId, sessionIdNum, templateIdNum, exercises, loading]);

  // Load current session executions AND last executions (for reference)
  useEffect(() => {
    const loadExecutions = async () => {
      const db = await SQLite.openDatabaseAsync('motivagym.db');
      const executions: { [key: number]: LastExecution | null } = {};

      for (const exercise of exercises) {
        // Buscar execução da sessão atual
        const currentExec = await db.getFirstAsync<{ id: number; weight: number; reps: number; sets: number }>(
          `SELECT id, weight, reps, sets FROM exercise_executions
           WHERE workoutSessionId = ? AND exerciseId = ?`,
          [sessionIdNum, exercise.exerciseId]
        );

        // Buscar última execução (de outras sessões) para referência
        const lastExec = await db.getFirstAsync<LastExecution>(
          `SELECT weight, reps, sets FROM exercise_executions
           WHERE exerciseId = ? AND workoutSessionId != ?
           ORDER BY createdAt DESC
           LIMIT 1`,
          [exercise.exerciseId, sessionIdNum]
        );

        executions[exercise.id] = lastExec || null;

        // Pre-fill com dados da execução atual (se peso > 0) ou última execução
        if (currentExec && currentExec.weight > 0) {
          // Já foi preenchido nesta sessão
          setExerciseData(prev => ({
            ...prev,
            [exercise.id]: {
              weight: currentExec.weight,
              reps: currentExec.reps,
              sets: currentExec.sets,
              notes: '',
              executionId: currentExec.id // Guardar ID para UPDATE
            }
          }));
        } else if (lastExec) {
          // Usar valores da última execução
          setExerciseData(prev => ({
            ...prev,
            [exercise.id]: {
              weight: lastExec.weight,
              reps: lastExec.reps,
              sets: lastExec.sets,
              notes: '',
              executionId: currentExec?.id // Guardar ID para UPDATE
            }
          }));
        } else {
          // Valores padrão
          setExerciseData(prev => ({
            ...prev,
            [exercise.id]: {
              weight: 0,
              reps: exercise.suggestedReps || 12,
              sets: 3,
              notes: '',
              executionId: currentExec?.id // Guardar ID para UPDATE
            }
          }));
        }
      }

      setLastExecutions(executions);
      console.log('Loaded executions for exercises:', exercises.map(e => e.id));
    };

    if (exercises.length > 0) {
      loadExecutions();
    }
  }, [exercises, sessionIdNum]);

  const currentExercise = exercises[currentIndex];

  const handleNext = () => {
    if (currentIndex < exercises.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentIndex(currentIndex + 1);
      scrollViewRef.current?.scrollTo({ x: width * (currentIndex + 1), animated: true });
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentIndex(currentIndex - 1);
      scrollViewRef.current?.scrollTo({ x: width * (currentIndex - 1), animated: true });
    }
  };

  const handleSkip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentIndex < exercises.length - 1) {
      handleNext();
    } else {
      handleFinish();
    }
  };

  const handleConfirm = async () => {
    if (!currentExercise) return;

    const data = exerciseData[currentExercise.id];

    if (!data || data.weight <= 0) {
      Alert.alert('Atenção', 'Informe o peso utilizado');
      return;
    }

    try {
      // Se já existe uma execução (ID guardado), faz UPDATE
      if (data.executionId) {
        const db = await SQLite.openDatabaseAsync('motivagym.db');
        await db.runAsync(
          'UPDATE exercise_executions SET weight = ?, reps = ?, sets = ?, notes = ? WHERE id = ?',
          [data.weight, data.reps, data.sets, data.notes || null, data.executionId]
        );
      } else {
        // Caso não exista (fallback), cria nova
        await saveExecution(
          currentExercise.exerciseId,
          data.weight,
          data.reps,
          data.sets,
          data.notes
        );
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Adicionar ao conjunto de exercícios completados
      setCompletedExercises(prev => {
        const newSet = new Set(prev);
        newSet.add(currentExercise.id);
        console.log('Exercício completado:', currentExercise.id, 'Total completados:', newSet.size);
        return newSet;
      });

      if (currentIndex < exercises.length - 1) {
        handleNext();
      } else {
        handleFinish();
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar a execução');
      console.error('Error saving execution:', error);
    }
  };

  const handleFinish = async () => {
    // Salvar exercício atual se tiver dados válidos e ainda não foi marcado como completo
    if (currentExercise) {
      const currentData = exerciseData[currentExercise.id];
      const isCurrentCompleted = completedExercises.has(currentExercise.id);

      // Se tem peso válido e ainda não está marcado como completo, salvar automaticamente
      if (currentData && currentData.weight > 0 && !isCurrentCompleted) {
        try {
          if (currentData.executionId) {
            const db = await SQLite.openDatabaseAsync('motivagym.db');
            await db.runAsync(
              'UPDATE exercise_executions SET weight = ?, reps = ?, sets = ?, notes = ? WHERE id = ?',
              [currentData.weight, currentData.reps, currentData.sets, currentData.notes || null, currentData.executionId]
            );
          } else {
            await saveExecution(
              currentExercise.exerciseId,
              currentData.weight,
              currentData.reps,
              currentData.sets,
              currentData.notes
            );
          }

          // Marcar como completo
          setCompletedExercises(prev => {
            const newSet = new Set(prev);
            newSet.add(currentExercise.id);
            return newSet;
          });
        } catch (error) {
          console.error('Error auto-saving current exercise:', error);
        }
      }
    }

    // Aguardar um momento para garantir que o state foi atualizado
    setTimeout(() => {
      const completed = completedExercises.size + (currentExercise && exerciseData[currentExercise.id]?.weight > 0 && !completedExercises.has(currentExercise.id) ? 1 : 0);
      const total = exercises.length;

      console.log('handleFinish - completedExercises:', Array.from(completedExercises));
      console.log('handleFinish - exercises IDs:', exercises.map(e => e.id));
      console.log('handleFinish - completed:', completed, 'total:', total);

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
    }, 100);
  };

  const updateValue = (exerciseId: number, field: 'weight' | 'reps' | 'sets', delta: number) => {
    setExerciseData(prev => {
      const current = prev[exerciseId] || { weight: 0, reps: 12, sets: 3, notes: '' };
      const newValue = Math.max(0, current[field] + delta);

      return {
        ...prev,
        [exerciseId]: { ...current, [field]: newValue }
      };
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const openWeightModal = () => {
    if (!currentExercise) return;
    const currentData = exerciseData[currentExercise.id];
    setTempWeight(currentData?.weight?.toString() || '0');
    setShowWeightModal(true);
  };

  const saveWeightFromModal = () => {
    if (!currentExercise) return;
    const weight = parseFloat(tempWeight) || 0;
    setExerciseData(prev => ({
      ...prev,
      [currentExercise.id]: {
        ...(prev[currentExercise.id] || { weight: 0, reps: 12, sets: 3, notes: '' }),
        weight
      }
    }));
    setShowWeightModal(false);
    Keyboard.dismiss();
  };

  // Validação de parâmetros
  if (!templateIdNum || isNaN(templateIdNum)) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Erro: Template inválido</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: '#FF6B35' }}>← Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Estado de carregamento
  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Carregando exercícios...</Text>
      </View>
    );
  }

  // Validação de exercícios
  if (exercises.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Nenhum exercício encontrado</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: '#FF6B35' }}>← Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Validação do exercício atual
  if (!currentExercise) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Erro ao carregar exercício</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: '#FF6B35' }}>← Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const data = exerciseData[currentExercise.id] || { weight: 0, reps: 12, sets: 3, notes: '' };
  const lastExecution = lastExecutions[currentExercise.id];
  const isCompleted = completedExercises.has(currentExercise.id);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>✕</Text>
        </TouchableOpacity>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            {currentIndex + 1}/{exercises.length}
          </Text>
        </View>
        <TouchableOpacity onPress={handleFinish}>
          <Text style={styles.finishButton}>Finalizar</Text>
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${((currentIndex + 1) / exercises.length) * 100}%` }]} />
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.content}>
        {/* Exercise Info */}
        <View style={styles.exerciseHeader}>
          <Text style={styles.exerciseName}>{currentExercise.exerciseName}</Text>
          {currentExercise.muscleGroup && (
            <Text style={styles.muscleGroup}>{currentExercise.muscleGroup}</Text>
          )}
          {currentExercise.suggestedReps && (
            <Text style={styles.suggestedReps}>
              Sugestão: {currentExercise.suggestedReps} reps
            </Text>
          )}
          {isCompleted && (
            <View style={styles.completedBadge}>
              <Text style={styles.completedText}>✓ Concluído</Text>
            </View>
          )}
        </View>

        {/* Last Execution */}
        {lastExecution && (
          <View style={styles.lastExecutionCard}>
            <Text style={styles.lastExecutionTitle}>Última vez:</Text>
            <Text style={styles.lastExecutionText}>
              {lastExecution.weight}kg • {lastExecution.reps} reps • {lastExecution.sets} sets
            </Text>
          </View>
        )}

        {/* Input Section */}
        <View style={styles.inputSection}>
          {/* Weight */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PESO (kg)</Text>
            <View style={styles.inputRow}>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.id, 'weight', -1)}
              >
                <Text style={styles.adjustButtonText}>−</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={openWeightModal}>
                <Text style={styles.valueDisplay}>{data.weight}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.id, 'weight', 1)}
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
                onPress={() => updateValue(currentExercise.id, 'reps', -1)}
              >
                <Text style={styles.adjustButtonText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.valueDisplay}>{data.reps}</Text>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.id, 'reps', 1)}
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
                onPress={() => updateValue(currentExercise.id, 'sets', -1)}
              >
                <Text style={styles.adjustButtonText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.valueDisplay}>{data.sets}</Text>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.id, 'sets', 1)}
              >
                <Text style={styles.adjustButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Navigation Hint */}
        <Text style={styles.swipeHint}>← swipe para navegação →</Text>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipButtonText}>⏭ Pular</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
          <Text style={styles.confirmButtonText}>✓ Confirmar</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de Peso */}
      <Modal
        visible={showWeightModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => {
          setShowWeightModal(false);
          Keyboard.dismiss();
        }}
      >
        <TouchableWithoutFeedback onPress={() => {
          setShowWeightModal(false);
          Keyboard.dismiss();
        }}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Digite o Peso</Text>
                <TextInput
                  style={styles.modalInput}
                  value={tempWeight}
                  onChangeText={setTempWeight}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor="#666"
                  autoFocus
                  selectTextOnFocus
                  returnKeyType="done"
                  onSubmitEditing={saveWeightFromModal}
                />
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalCancelButton}
                    onPress={() => {
                      setShowWeightModal(false);
                      Keyboard.dismiss();
                    }}
                  >
                    <Text style={styles.modalCancelText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalConfirmButton}
                    onPress={saveWeightFromModal}
                  >
                    <Text style={styles.modalConfirmText}>OK</Text>
                  </TouchableOpacity>
                </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#1A1F3A',
  },
  backButton: {
    fontSize: 28,
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  progressContainer: {
    flex: 1,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  finishButton: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '600',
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
    paddingBottom: 140,
  },
  exerciseHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  exerciseName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  muscleGroup: {
    fontSize: 16,
    color: '#888',
    marginBottom: 4,
  },
  suggestedReps: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600',
  },
  completedBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 8,
  },
  completedText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  lastExecutionCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B35',
  },
  lastExecutionTitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
  lastExecutionText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  inputSection: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    gap: 20,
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
  swipeHint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 24,
    fontStyle: 'italic',
  },
  actionButtons: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    gap: 12,
  },
  skipButton: {
    flex: 1,
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  skipButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  confirmButton: {
    flex: 2,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 320,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 16,
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalConfirmButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
