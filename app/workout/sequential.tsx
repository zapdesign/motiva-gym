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
import { useExerciseExecutions } from '@/hooks/useWorkoutSessions';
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
  const { exercises, loading } = useTemplateExercises(Number(templateId));
  const { saveExecution } = useExerciseExecutions(Number(sessionId));

  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [exerciseData, setExerciseData] = useState<{ [key: number]: { weight: number; reps: number; sets: number; notes: string } }>({});
  const [lastExecutions, setLastExecutions] = useState<{ [key: number]: LastExecution | null }>({});
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(new Set());
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [tempWeight, setTempWeight] = useState('');

  // Load last executions
  useEffect(() => {
    const loadLastExecutions = async () => {
      const db = await SQLite.openDatabaseAsync('motivagym.db');
      const executions: { [key: number]: LastExecution | null } = {};

      for (const exercise of exercises) {
        const result = await db.getFirstAsync<LastExecution>(
          `SELECT weight, reps, sets FROM exercise_executions
           WHERE exerciseId = ?
           ORDER BY createdAt DESC
           LIMIT 1`,
          [exercise.exerciseId]
        );

        executions[exercise.exerciseId] = result || null;

        // Pre-fill with last execution data
        if (result) {
          setExerciseData(prev => ({
            ...prev,
            [exercise.exerciseId]: {
              weight: result.weight,
              reps: result.reps,
              sets: result.sets,
              notes: ''
            }
          }));
        } else {
          // Pre-fill with suggested reps
          setExerciseData(prev => ({
            ...prev,
            [exercise.exerciseId]: {
              weight: 0,
              reps: exercise.suggestedReps || 12,
              sets: 3,
              notes: ''
            }
          }));
        }
      }

      setLastExecutions(executions);
    };

    if (exercises.length > 0) {
      loadLastExecutions();
    }
  }, [exercises]);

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

    const data = exerciseData[currentExercise.exerciseId];

    if (!data || data.weight <= 0) {
      Alert.alert('Atenção', 'Informe o peso utilizado');
      return;
    }

    try {
      await saveExecution(
        currentExercise.exerciseId,
        data.weight,
        data.reps,
        data.sets,
        data.notes
      );

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCompletedExercises(prev => new Set(prev).add(currentExercise.exerciseId));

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

  const handleFinish = () => {
    const completed = completedExercises.size;
    const total = exercises.length;

    Alert.alert(
      'Finalizar Treino',
      `Você completou ${completed} de ${total} exercícios.\n\nDeseja finalizar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Finalizar',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Parabéns! 🎉', 'Treino finalizado com sucesso!', [
              { text: 'OK', onPress: () => router.push('/(tabs)') }
            ]);
          }
        }
      ]
    );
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
    const currentData = exerciseData[currentExercise.exerciseId];
    setTempWeight(currentData?.weight?.toString() || '0');
    setShowWeightModal(true);
  };

  const saveWeightFromModal = () => {
    const weight = parseFloat(tempWeight) || 0;
    setExerciseData(prev => ({
      ...prev,
      [currentExercise.exerciseId]: {
        ...(prev[currentExercise.exerciseId] || { weight: 0, reps: 12, sets: 3, notes: '' }),
        weight
      }
    }));
    setShowWeightModal(false);
    Keyboard.dismiss();
  };

  if (loading || !currentExercise) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  const data = exerciseData[currentExercise.exerciseId] || { weight: 0, reps: 12, sets: 3, notes: '' };
  const lastExecution = lastExecutions[currentExercise.exerciseId];
  const isCompleted = completedExercises.has(currentExercise.exerciseId);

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
                onPress={() => updateValue(currentExercise.exerciseId, 'weight', -1)}
              >
                <Text style={styles.adjustButtonText}>−</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={openWeightModal}>
                <Text style={styles.valueDisplay}>{data.weight}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.exerciseId, 'weight', 1)}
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
                onPress={() => updateValue(currentExercise.exerciseId, 'reps', -1)}
              >
                <Text style={styles.adjustButtonText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.valueDisplay}>{data.reps}</Text>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.exerciseId, 'reps', 1)}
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
                onPress={() => updateValue(currentExercise.exerciseId, 'sets', -1)}
              >
                <Text style={styles.adjustButtonText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.valueDisplay}>{data.sets}</Text>
              <TouchableOpacity
                style={styles.adjustButton}
                onPress={() => updateValue(currentExercise.exerciseId, 'sets', 1)}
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
