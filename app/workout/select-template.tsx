import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { useWorkoutTemplates } from '@/hooks/useWorkoutTemplates';
import { useTemplateExercises } from '@/hooks/useTemplateExercises';
import * as Haptics from 'expo-haptics';

export default function SelectTemplateScreen() {
  const router = useRouter();
  const { templates, loading } = useWorkoutTemplates();

  const handleSelectTemplate = (templateId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/workout/select-mode',
      params: { templateId }
    });
  };

  if (loading) {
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
        <Text style={styles.title}>Escolha o Treino</Text>
        <Text style={styles.subtitle}>Qual treino você vai fazer hoje?</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {templates.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏋️</Text>
            <Text style={styles.emptyText}>Nenhum treino criado</Text>
            <Text style={styles.emptySubtext}>
              Crie um treino primeiro em "Meus Treinos"
            </Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => router.push('/(tabs)/workouts')}
            >
              <Text style={styles.createButtonText}>Ir para Meus Treinos</Text>
            </TouchableOpacity>
          </View>
        ) : (
          templates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onPress={() => handleSelectTemplate(template.id!)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

interface TemplateCardProps {
  template: any;
  onPress: () => void;
}

function TemplateCard({ template, onPress }: TemplateCardProps) {
  const { exercises, loading } = useTemplateExercises(template.id);

  return (
    <TouchableOpacity style={styles.templateCard} onPress={onPress}>
      <View style={styles.templateHeader}>
        <Text style={styles.templateName}>{template.name}</Text>
        {!loading && (
          <Text style={styles.exerciseCount}>
            {exercises.length} exercício{exercises.length !== 1 ? 's' : ''}
          </Text>
        )}
      </View>

      {template.notes && (
        <Text style={styles.templateNotes} numberOfLines={2}>
          {template.notes}
        </Text>
      )}

      {!loading && exercises.length > 0 && (
        <View style={styles.exercisePreview}>
          {exercises.slice(0, 3).map((exercise, index) => (
            <Text key={exercise.id} style={styles.exercisePreviewText}>
              {index + 1}. {exercise.exerciseName}
            </Text>
          ))}
          {exercises.length > 3 && (
            <Text style={styles.exercisePreviewMore}>
              +{exercises.length - 3} mais
            </Text>
          )}
        </View>
      )}

      <View style={styles.templateFooter}>
        <Text style={styles.startButton}>Iniciar ›</Text>
      </View>
    </TouchableOpacity>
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
  },
  content: {
    padding: 20,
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
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  templateCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  templateName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  exerciseCount: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600',
  },
  templateNotes: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
    lineHeight: 20,
  },
  exercisePreview: {
    backgroundColor: '#0A0E27',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  exercisePreviewText: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  exercisePreviewMore: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
    marginTop: 4,
  },
  templateFooter: {
    alignItems: 'flex-end',
  },
  startButton: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: 'bold',
  },
});
