import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useWorkoutTemplates } from '@/hooks/useWorkoutTemplates';
import { useTemplateExercises, TemplateExercise } from '@/hooks/useTemplateExercises';
import { useExercises } from '@/hooks/useExercises';
import * as Haptics from 'expo-haptics';

export default function TemplateDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const templateId = Number(id);

  const { templates } = useWorkoutTemplates();
  const { exercises: templateExercises, loading: loadingTemplate, addExercise, removeExercise, reorderExercises } = useTemplateExercises(templateId);
  const { exercises: allExercises, loading: loadingExercises } = useExercises();

  const [showAddModal, setShowAddModal] = useState(false);
  const [draggedItem, setDraggedItem] = useState<TemplateExercise | null>(null);
  const [orderedExercises, setOrderedExercises] = useState<TemplateExercise[]>([]);

  const template = templates.find(t => t.id === templateId);

  useEffect(() => {
    setOrderedExercises(templateExercises);
  }, [templateExercises]);

  const handleAddExercise = async (exerciseId: number) => {
    try {
      await addExercise(exerciseId);
      setShowAddModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Sucesso', 'Exercício adicionado ao treino!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível adicionar o exercício');
    }
  };

  const handleRemoveExercise = (exercise: TemplateExercise) => {
    Alert.alert(
      'Remover Exercício',
      `Deseja remover "${exercise.exerciseName}" deste treino?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeExercise(exercise.id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível remover o exercício');
            }
          }
        }
      ]
    );
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;

    const newOrder = [...orderedExercises];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    setOrderedExercises(newOrder);
    reorderExercises(newOrder);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleMoveDown = (index: number) => {
    if (index === orderedExercises.length - 1) return;

    const newOrder = [...orderedExercises];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setOrderedExercises(newOrder);
    reorderExercises(newOrder);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Filter out exercises already in template
  const availableExercises = allExercises.filter(
    exercise => !templateExercises.some(te => te.exerciseId === exercise.id)
  );

  if (!template) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Treino não encontrado</Text>
      </View>
    );
  }

  if (loadingTemplate || loadingExercises) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>‹ Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{template.name}</Text>
        {template.notes && (
          <Text style={styles.notes}>{template.notes}</Text>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Exercícios */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Exercícios ({orderedExercises.length})
          </Text>

          {orderedExercises.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💪</Text>
              <Text style={styles.emptyText}>Nenhum exercício adicionado</Text>
              <Text style={styles.emptySubtext}>
                Adicione exercícios para montar seu treino
              </Text>
            </View>
          ) : (
            orderedExercises.map((exercise, index) => (
              <View key={exercise.id} style={styles.exerciseCard}>
                <View style={styles.exerciseInfo}>
                  <View style={styles.exerciseHeader}>
                    <Text style={styles.orderNumber}>{index + 1}</Text>
                    <View style={styles.exerciseDetails}>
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
                  </View>
                </View>

                <View style={styles.exerciseActions}>
                  {/* Botões de reordenação */}
                  <View style={styles.reorderButtons}>
                    <TouchableOpacity
                      style={[
                        styles.reorderButton,
                        index === 0 && styles.reorderButtonDisabled
                      ]}
                      onPress={() => handleMoveUp(index)}
                      disabled={index === 0}
                    >
                      <Text style={[
                        styles.reorderButtonText,
                        index === 0 && styles.reorderButtonTextDisabled
                      ]}>▲</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.reorderButton,
                        index === orderedExercises.length - 1 && styles.reorderButtonDisabled
                      ]}
                      onPress={() => handleMoveDown(index)}
                      disabled={index === orderedExercises.length - 1}
                    >
                      <Text style={[
                        styles.reorderButtonText,
                        index === orderedExercises.length - 1 && styles.reorderButtonTextDisabled
                      ]}>▼</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Botão remover */}
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveExercise(exercise)}
                  >
                    <Text style={styles.removeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Botão Adicionar Exercício */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowAddModal(true)}
      >
        <Text style={styles.addButtonText}>+ Adicionar Exercício</Text>
      </TouchableOpacity>

      {/* Modal Adicionar Exercício */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Adicionar Exercício</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {availableExercises.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>Todos os exercícios já foram adicionados</Text>
                <TouchableOpacity
                  style={styles.createExerciseButton}
                  onPress={() => {
                    setShowAddModal(false);
                    router.push('/(tabs)/exercises');
                  }}
                >
                  <Text style={styles.createExerciseButtonText}>
                    Criar Novo Exercício
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={availableExercises}
                keyExtractor={(item) => item.id!.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.exerciseOption}
                    onPress={() => handleAddExercise(item.id!)}
                  >
                    <View>
                      <Text style={styles.exerciseOptionName}>{item.name}</Text>
                      {item.muscleGroup && (
                        <Text style={styles.exerciseOptionMuscle}>
                          {item.muscleGroup}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.addIcon}>+</Text>
                  </TouchableOpacity>
                )}
              />
            )}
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#1A1F3A',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2F4A',
  },
  backButton: {
    marginBottom: 12,
  },
  backButtonText: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  notes: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  exerciseCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginRight: 12,
    minWidth: 30,
  },
  exerciseDetails: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  muscleGroup: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  suggestedReps: {
    fontSize: 12,
    color: '#FF6B35',
  },
  exerciseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reorderButtons: {
    gap: 4,
  },
  reorderButton: {
    width: 32,
    height: 32,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reorderButtonDisabled: {
    opacity: 0.3,
  },
  reorderButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  reorderButtonTextDisabled: {
    color: '#666',
  },
  removeButton: {
    width: 32,
    height: 32,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  addButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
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
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  modalClose: {
    fontSize: 24,
    color: '#888',
    fontWeight: 'bold',
  },
  exerciseOption: {
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseOptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  exerciseOptionMuscle: {
    fontSize: 14,
    color: '#888',
  },
  addIcon: {
    fontSize: 24,
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  createExerciseButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  createExerciseButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#FF3B30',
    textAlign: 'center',
  },
});
