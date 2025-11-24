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
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useExercises } from '@/hooks/useExercises';

const MUSCLE_GROUPS = [
  'Peito',
  'Costas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Pernas',
  'Glúteos',
  'Abdômen',
  'Cardio',
  'Outro'
];

export default function ExercisesScreen() {
  const router = useRouter();
  const { exercises, addExercise, removeExercise, loading, refresh } = useExercises();

  // Recarregar dados quando a tela fica em foco
  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('Peito');
  const [suggestedReps, setSuggestedReps] = useState('');
  const [notes, setNotes] = useState('');

  const handleCreateExercise = async () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Preencha o nome do exercício');
      return;
    }

    try {
      await addExercise({
        name: name.trim(),
        muscleGroup,
        suggestedReps: suggestedReps ? parseInt(suggestedReps) : undefined,
        notes: notes.trim()
      });

      setShowModal(false);
      setName('');
      setMuscleGroup('Peito');
      setSuggestedReps('');
      setNotes('');

      Alert.alert('Sucesso', 'Exercício criado!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível criar o exercício');
    }
  };

  const handleDeleteExercise = (id: number, name: string) => {
    Alert.alert(
      'Excluir Exercício',
      `Deseja excluir "${name}"? Isso removerá todos os registros deste exercício.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => removeExercise(id)
        }
      ]
    );
  };

  // Agrupa exercícios por grupo muscular
  const groupedExercises = exercises.reduce((acc, exercise) => {
    const group = exercise.muscleGroup || 'Outro';
    if (!acc[group]) acc[group] = [];
    acc[group].push(exercise);
    return acc;
  }, {} as Record<string, typeof exercises>);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Exercícios</Text>
          <Text style={styles.subtitle}>
            {exercises.length} exercício{exercises.length !== 1 ? 's' : ''} cadastrado{exercises.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Lista de Exercícios Agrupados */}
        {exercises.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💪</Text>
            <Text style={styles.emptyText}>Nenhum exercício cadastrado</Text>
            <Text style={styles.emptySubtext}>Crie seu primeiro exercício personalizado!</Text>
          </View>
        ) : (
          Object.keys(groupedExercises).sort().map((group) => (
            <View key={group} style={styles.groupSection}>
              <Text style={styles.groupTitle}>{group}</Text>
              {groupedExercises[group].map((exercise) => (
                <TouchableOpacity
                  key={exercise.id}
                  style={styles.exerciseCard}
                  onPress={() => router.push(`/exercise/${exercise.id}`)}
                  onLongPress={() => handleDeleteExercise(exercise.id!, exercise.name)}
                >
                  <View style={styles.exerciseInfo}>
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    {exercise.notes && (
                      <Text style={styles.exerciseNotes} numberOfLines={1}>
                        {exercise.notes}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.exerciseArrow}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
      </ScrollView>

      {/* Botão Adicionar */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowModal(true)}
      >
        <Text style={styles.addButtonText}>+ Criar Exercício</Text>
      </TouchableOpacity>

      {/* Modal Criar Exercício */}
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
            <Text style={styles.modalTitle}>Novo Exercício</Text>

            <Text style={styles.inputLabel}>Nome do Exercício</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Supino Reto"
              placeholderTextColor="#666"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.inputLabel}>Grupo Muscular</Text>
            <ScrollView style={styles.muscleGroupList} nestedScrollEnabled>
              {MUSCLE_GROUPS.map((group) => (
                <TouchableOpacity
                  key={group}
                  style={[
                    styles.muscleGroupOption,
                    muscleGroup === group && styles.muscleGroupOptionSelected
                  ]}
                  onPress={() => setMuscleGroup(group)}
                >
                  <Text style={[
                    styles.muscleGroupText,
                    muscleGroup === group && styles.muscleGroupTextSelected
                  ]}>
                    {group}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.inputLabel}>Reps Sugeridas (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 12"
              placeholderTextColor="#666"
              keyboardType="number-pad"
              value={suggestedReps}
              onChangeText={setSuggestedReps}
            />

            <Text style={styles.inputLabel}>Notas (opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ex: Lembrar de manter as escápulas retraídas"
              placeholderTextColor="#666"
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            {/* Botões */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmButton}
                onPress={handleCreateExercise}
              >
                <Text style={styles.confirmButtonText}>Criar</Text>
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
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 100,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
  },
  groupSection: {
    marginBottom: 24,
  },
  groupTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 12,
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
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  exerciseNotes: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  exerciseArrow: {
    fontSize: 24,
    color: '#888',
    marginLeft: 12,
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  muscleGroupList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  muscleGroupOption: {
    padding: 12,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  muscleGroupOptionSelected: {
    borderColor: '#FF6B35',
    backgroundColor: '#FF6B35',
  },
  muscleGroupText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  muscleGroupTextSelected: {
    color: '#FFFFFF',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
