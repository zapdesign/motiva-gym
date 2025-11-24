import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { useWorkoutTemplates } from '@/hooks/useWorkoutTemplates';
import { useTemplateExercises } from '@/hooks/useTemplateExercises';
import { useWorkoutSessions, useExerciseExecutions } from '@/hooks/useWorkoutSessions';
import * as SQLite from 'expo-sqlite';
import * as Haptics from 'expo-haptics';

interface LastExecution {
  weight: number;
  reps: number;
  sets: number;
}

export default function AlreadyTrainedScreen() {
  const router = useRouter();
  const { templates, loading: loadingTemplates } = useWorkoutTemplates();
  const { startSession } = useWorkoutSessions();

  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [time, setTime] = useState('');
  const [useDefaults, setUseDefaults] = useState(true);
  const [step, setStep] = useState<'select-template' | 'select-time' | 'select-method'>('select-template');

  useEffect(() => {
    // Set current time as default
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    setTime(`${hours}:${minutes}`);
  }, []);

  const handleSelectTemplate = (templateId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTemplateId(templateId);
    setStep('select-time');
  };

  const handleContinue = () => {
    if (!time) {
      Alert.alert('Atenção', 'Informe o horário do treino');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep('select-method');
  };

  const handleConfirm = async () => {
    if (!selectedTemplateId) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const now = new Date();
      const date = now.toISOString().split('T')[0];

      const sessionId = await startSession(selectedTemplateId, date, time);

      if (useDefaults) {
        await fillWithDefaults(sessionId, selectedTemplateId);
      } else {
        router.push({
          pathname: '/workout/list',
          params: { sessionId, templateId: selectedTemplateId }
        });
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível criar o registro do treino');
      console.error('Error creating session:', error);
    }
  };

  const fillWithDefaults = async (sessionId: number, templateId: number) => {
    try {
      const db = await SQLite.openDatabaseAsync('motivagym.db');

      // Get template exercises
      const exercises = await db.getAllAsync<{ exerciseId: number }>(
        'SELECT exerciseId FROM workout_template_exercises WHERE workoutTemplateId = ? ORDER BY orderIndex',
        [templateId]
      );

      let savedCount = 0;

      // For each exercise, get last execution and save
      for (const exercise of exercises) {
        const lastExecution = await db.getFirstAsync<LastExecution>(
          `SELECT weight, reps, sets FROM exercise_executions
           WHERE exerciseId = ?
           ORDER BY createdAt DESC
           LIMIT 1`,
          [exercise.exerciseId]
        );

        if (lastExecution) {
          const createdAt = new Date().toISOString();
          await db.runAsync(
            'INSERT INTO exercise_executions (workoutSessionId, exerciseId, weight, reps, sets, notes, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [sessionId, exercise.exerciseId, lastExecution.weight, lastExecution.reps, lastExecution.sets, null, createdAt]
          );
          savedCount++;
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Sucesso! 🎉',
        `Treino registrado com ${savedCount} exercício${savedCount !== 1 ? 's' : ''}.`,
        [{ text: 'OK', onPress: () => router.push('/(tabs)') }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível preencher com os valores padrões');
      console.error('Error filling defaults:', error);
    }
  };

  if (loadingTemplates) {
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
          onPress={() => {
            if (step === 'select-template') {
              router.back();
            } else if (step === 'select-time') {
              setStep('select-template');
            } else {
              setStep('select-time');
            }
          }}
        >
          <Text style={styles.backButtonText}>‹ Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Já Treinei Hoje</Text>
        <Text style={styles.subtitle}>Registre seu treino rapidamente</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Step 1: Select Template */}
        {step === 'select-template' && (
          <>
            <Text style={styles.stepTitle}>Qual treino você fez?</Text>
            {templates.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>Nenhum treino criado</Text>
              </View>
            ) : (
              templates.map((template) => (
                <TouchableOpacity
                  key={template.id}
                  style={[
                    styles.templateCard,
                    selectedTemplateId === template.id && styles.templateCardSelected
                  ]}
                  onPress={() => handleSelectTemplate(template.id!)}
                >
                  <Text style={styles.templateName}>{template.name}</Text>
                  {template.notes && (
                    <Text style={styles.templateNotes} numberOfLines={1}>
                      {template.notes}
                    </Text>
                  )}
                </TouchableOpacity>
              ))
            )}
          </>
        )}

        {/* Step 2: Select Time */}
        {step === 'select-time' && (
          <>
            <Text style={styles.stepTitle}>Que horas você treinou?</Text>
            <View style={styles.timeInputContainer}>
              <TextInput
                style={styles.timeInput}
                value={time}
                onChangeText={setTime}
                placeholder="HH:MM"
                placeholderTextColor="#666"
                keyboardType="numbers-and-punctuation"
                maxLength={5}
              />
              <Text style={styles.timeIcon}>🕐</Text>
            </View>
            <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
              <Text style={styles.continueButtonText}>Continuar</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step 3: Select Method */}
        {step === 'select-method' && (
          <>
            <Text style={styles.stepTitle}>Como preencher os dados?</Text>

            <TouchableOpacity
              style={[styles.methodCard, useDefaults && styles.methodCardSelected]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setUseDefaults(true);
              }}
            >
              <View style={styles.methodHeader}>
                <Text style={styles.methodEmoji}>⚡</Text>
                <Text style={styles.methodName}>Usar Valores Padrões</Text>
              </View>
              <Text style={styles.methodDescription}>
                Copia automaticamente os valores da última execução de cada exercício.
                Rápido e prático!
              </Text>
              <View style={styles.methodFeatures}>
                <Text style={styles.featureItem}>✓ Rápido (1 clique)</Text>
                <Text style={styles.featureItem}>✓ Usa últimas execuções</Text>
                <Text style={styles.featureItem}>✓ Pode editar depois</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.methodCard, !useDefaults && styles.methodCardSelected]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setUseDefaults(false);
              }}
            >
              <View style={styles.methodHeader}>
                <Text style={styles.methodEmoji}>✍️</Text>
                <Text style={styles.methodName}>Preencher Manualmente</Text>
              </View>
              <Text style={styles.methodDescription}>
                Abre a tela de registro onde você pode preencher os valores de cada
                exercício individualmente.
              </Text>
              <View style={styles.methodFeatures}>
                <Text style={styles.featureItem}>✓ Controle total</Text>
                <Text style={styles.featureItem}>✓ Valores personalizados</Text>
                <Text style={styles.featureItem}>✓ Mais preciso</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
              <Text style={styles.confirmButtonText}>Confirmar</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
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
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
  templateCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#2A2F4A',
  },
  templateCardSelected: {
    borderColor: '#FF6B35',
    backgroundColor: '#2A1F1A',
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
  },
  timeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  timeInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  timeIcon: {
    fontSize: 28,
  },
  continueButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  methodCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#2A2F4A',
  },
  methodCardSelected: {
    borderColor: '#FF6B35',
    backgroundColor: '#2A1F1A',
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  methodEmoji: {
    fontSize: 32,
  },
  methodName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  methodDescription: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
    marginBottom: 16,
  },
  methodFeatures: {
    backgroundColor: '#0A0E27',
    borderRadius: 8,
    padding: 12,
  },
  featureItem: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  confirmButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
