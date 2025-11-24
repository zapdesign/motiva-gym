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
import { useWorkoutTemplates } from '@/hooks/useWorkoutTemplates';

export default function WorkoutsScreen() {
  const router = useRouter();
  const { templates, create, remove, loading, refresh } = useWorkoutTemplates();

  // Recarregar dados quando a tela fica em foco
  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');

  const handleCreateTemplate = async () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Preencha o nome do treino');
      return;
    }

    try {
      await create(name.trim(), notes.trim());
      setShowModal(false);
      setName('');
      setNotes('');
      Alert.alert('Sucesso', 'Treino criado!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível criar o treino');
    }
  };

  const handleDeleteTemplate = (id: number, name: string) => {
    Alert.alert(
      'Excluir Treino',
      `Deseja excluir "${name}"? Isso removerá todos os registros deste treino.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => remove(id)
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Meus Treinos</Text>
          <Text style={styles.subtitle}>
            {templates.length} treino{templates.length !== 1 ? 's' : ''} criado{templates.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Lista de Templates */}
        {templates.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏋️</Text>
            <Text style={styles.emptyText}>Nenhum treino criado</Text>
            <Text style={styles.emptySubtext}>
              Crie seu primeiro treino personalizado!
            </Text>
          </View>
        ) : (
          templates.map((template) => (
            <TouchableOpacity
              key={template.id}
              style={styles.templateCard}
              onPress={() => router.push(`/workouts/template/${template.id}`)}
              onLongPress={() => handleDeleteTemplate(template.id!, template.name)}
            >
              <View style={styles.templateInfo}>
                <Text style={styles.templateName}>{template.name}</Text>
                {template.notes && (
                  <Text style={styles.templateNotes} numberOfLines={2}>
                    {template.notes}
                  </Text>
                )}
              </View>
              <Text style={styles.templateArrow}>›</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Botão Adicionar */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowModal(true)}
      >
        <Text style={styles.addButtonText}>+ Criar Treino</Text>
      </TouchableOpacity>

      {/* Modal Criar Treino */}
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
                <Text style={styles.modalTitle}>Novo Treino</Text>

                <Text style={styles.inputLabel}>Nome do Treino</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Treino A - Peito e Tríceps"
                  placeholderTextColor="#666"
                  value={name}
                  onChangeText={setName}
                />

                <Text style={styles.inputLabel}>Notas (opcional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Ex: Foco em hipertrofia"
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
                    onPress={handleCreateTemplate}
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
    textAlign: 'center',
  },
  templateCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  templateInfo: {
    flex: 1,
  },
  templateName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  templateNotes: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
  },
  templateArrow: {
    fontSize: 28,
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
