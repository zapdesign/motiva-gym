import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useWorkoutSessionDetail, useWorkoutSessions, useExerciseExecutions } from '@/hooks/useWorkoutSessions';
import { formatDate } from '@/utils/calculations';
import * as Haptics from 'expo-haptics';

export default function WorkoutSessionDetailScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams();
  const sessionIdNum = Array.isArray(sessionId) ? Number(sessionId[0]) : Number(sessionId);

  const { session, loading, refresh } = useWorkoutSessionDetail(sessionIdNum);
  const { completeSession, removeSession } = useWorkoutSessions();
  const { updateExecution, removeExecution } = useExerciseExecutions(sessionIdNum);

  const [editingExecution, setEditingExecution] = useState<number | null>(null);
  const [editWeight, setEditWeight] = useState('');
  const [editReps, setEditReps] = useState('');
  const [editSets, setEditSets] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);

  const handleEditExecution = (execution: any) => {
    setEditingExecution(execution.id);
    setEditWeight(execution.weight.toString());
    setEditReps(execution.reps.toString());
    setEditSets(execution.sets.toString());
    setShowEditModal(true);
  };

  const saveEdit = async () => {
    if (!editingExecution) return;

    const weight = parseFloat(editWeight);
    const reps = parseInt(editReps);
    const sets = parseInt(editSets);

    if (isNaN(weight) || weight <= 0) {
      Alert.alert('Erro', 'Peso inválido');
      return;
    }
    if (isNaN(reps) || reps <= 0) {
      Alert.alert('Erro', 'Repetições inválidas');
      return;
    }
    if (isNaN(sets) || sets <= 0) {
      Alert.alert('Erro', 'Séries inválidas');
      return;
    }

    try {
      await updateExecution(editingExecution, { weight, reps, sets });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowEditModal(false);
      await refresh();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar a execução');
      console.error('Error updating execution:', error);
    }
  };

  const handleDeleteExecution = (executionId: number, exerciseName: string) => {
    Alert.alert(
      'Remover Exercício',
      `Deseja remover "${exerciseName}" deste treino?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeExecution(executionId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await refresh();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível remover a execução');
            }
          }
        }
      ]
    );
  };

  const handleCompleteSession = () => {
    Alert.alert(
      'Marcar como Concluído',
      'Deseja marcar este treino como concluído?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Concluir',
          onPress: async () => {
            try {
              await completeSession(sessionIdNum);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await refresh();
              Alert.alert('Sucesso', 'Treino marcado como concluído!');
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível completar o treino');
            }
          }
        }
      ]
    );
  };

  const handleDeleteSession = () => {
    Alert.alert(
      'Excluir Treino',
      'Tem certeza que deseja excluir este treino? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeSession(sessionIdNum);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.back();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível excluir o treino');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorText}>Treino não encontrado</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isCompleted = session.status === 'completed';
  const hasExecutions = session.executions && session.executions.length > 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalhes do Treino</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Session Info */}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sessionCard}>
          <View style={styles.sessionHeader}>
            <View>
              <Text style={styles.sessionDate}>{formatDate(session.date)}</Text>
              {session.time && (
                <Text style={styles.sessionTime}>às {session.time}</Text>
              )}
            </View>
            <View style={[styles.statusBadge, isCompleted ? styles.statusCompleted : styles.statusInProgress]}>
              <Text style={styles.statusText}>
                {isCompleted ? '✓ Concluído' : '⏱ Em Andamento'}
              </Text>
            </View>
          </View>
          {session.notes && (
            <Text style={styles.sessionNotes}>{session.notes}</Text>
          )}
        </View>

        {/* Exercises */}
        <Text style={styles.sectionTitle}>Exercícios Realizados</Text>
        {hasExecutions ? (
          session.executions.map((execution, index) => (
            <View key={execution.id || index} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{execution.exerciseName}</Text>
                  {execution.muscleGroup && (
                    <Text style={styles.muscleGroup}>{execution.muscleGroup}</Text>
                  )}
                </View>
              </View>
              <View style={styles.executionStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Peso</Text>
                  <Text style={styles.statValue}>{execution.weight}kg</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Reps</Text>
                  <Text style={styles.statValue}>{execution.reps}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Séries</Text>
                  <Text style={styles.statValue}>{execution.sets}</Text>
                </View>
              </View>
              {execution.notes && (
                <Text style={styles.executionNotes}>{execution.notes}</Text>
              )}
              {/* Action Buttons */}
              <View style={styles.executionActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEditExecution(execution)}
                >
                  <Text style={styles.editButtonText}>✎ Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteExecution(execution.id!, execution.exerciseName)}
                >
                  <Text style={styles.deleteButtonText}>✕ Remover</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Nenhum exercício registrado</Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Buttons */}
      <View style={styles.bottomActions}>
        {!isCompleted && hasExecutions && (
          <TouchableOpacity style={styles.completeButton} onPress={handleCompleteSession}>
            <Text style={styles.completeButtonText}>✓ Marcar como Concluído</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.deleteSessionButton} onPress={handleDeleteSession}>
          <Text style={styles.deleteSessionButtonText}>🗑 Excluir Treino</Text>
        </TouchableOpacity>
      </View>

      {/* Edit Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowEditModal(false);
          Keyboard.dismiss();
        }}
      >
        <TouchableWithoutFeedback onPress={() => {
          setShowEditModal(false);
          Keyboard.dismiss();
        }}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Editar Execução</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Peso (kg)</Text>
                  <TextInput
                    style={styles.input}
                    value={editWeight}
                    onChangeText={setEditWeight}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Repetições</Text>
                  <TextInput
                    style={styles.input}
                    value={editReps}
                    onChangeText={setEditReps}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Séries</Text>
                  <TextInput
                    style={styles.input}
                    value={editSets}
                    onChangeText={setEditSets}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalCancelButton}
                    onPress={() => {
                      setShowEditModal(false);
                      Keyboard.dismiss();
                    }}
                  >
                    <Text style={styles.modalCancelText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSaveButton}
                    onPress={saveEdit}
                  >
                    <Text style={styles.modalSaveText}>Salvar</Text>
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
  errorText: {
    color: '#FF6B35',
    fontSize: 16,
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#1A1F3A',
  },
  backIcon: {
    fontSize: 32,
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    padding: 20,
    paddingBottom: 160,
  },
  sessionCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B35',
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionDate: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sessionTime: {
    fontSize: 16,
    color: '#888',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusCompleted: {
    backgroundColor: '#34C759',
  },
  statusInProgress: {
    backgroundColor: '#FF6B35',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sessionNotes: {
    fontSize: 14,
    color: '#AAA',
    fontStyle: 'italic',
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  exerciseCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  exerciseHeader: {
    marginBottom: 12,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  muscleGroup: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600',
  },
  executionStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#0A0E27',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#2A2F4A',
  },
  executionNotes: {
    fontSize: 14,
    color: '#888',
    marginTop: 12,
    fontStyle: 'italic',
  },
  executionActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
  },
  summaryCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#888',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  bottomActions: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    gap: 12,
  },
  completeButton: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deleteSessionButton: {
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  deleteSessionButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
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
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#888',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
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
  modalSaveButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
