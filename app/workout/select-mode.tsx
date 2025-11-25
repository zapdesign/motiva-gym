import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useWorkoutSessions } from '@/hooks/useWorkoutSessions';
import { initializeWorkoutExecutions } from '@/db/workoutSessionService';
import * as Haptics from 'expo-haptics';

export default function SelectModeScreen() {
  const router = useRouter();
  const { templateId } = useLocalSearchParams();
  const { startSession } = useWorkoutSessions();

  const handleStartWorkout = async (mode: 'sequential' | 'list') => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const now = new Date();
      const date = now.toISOString().split('T')[0];
      const time = now.toTimeString().split(' ')[0].slice(0, 5);

      const templateIdNum = Number(templateId);
      const sessionId = await startSession(templateIdNum, date, time);

      // Inicializar TODAS as execuções com peso 0
      await initializeWorkoutExecutions(sessionId, templateIdNum);

      router.push({
        pathname: mode === 'sequential' ? '/workout/sequential' : '/workout/list',
        params: { sessionId, templateId }
      });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível iniciar o treino');
      console.error('Error starting workout:', error);
    }
  };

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
        <Text style={styles.title}>Escolha o Modo</Text>
        <Text style={styles.subtitle}>Como você prefere treinar hoje?</Text>
      </View>

      <View style={styles.content}>
        {/* Modo Sequencial */}
        <TouchableOpacity
          style={styles.modeCard}
          onPress={() => handleStartWorkout('sequential')}
          activeOpacity={0.8}
        >
          <View style={styles.modeIcon}>
            <Text style={styles.modeEmoji}>📱</Text>
          </View>
          <Text style={styles.modeName}>Modo Sequencial</Text>
          <Text style={styles.modeDescription}>
            Exercício por exercício{'\n'}
            Swipe entre as telas{'\n'}
            Foco total em cada movimento
          </Text>
          <View style={styles.modeFeatures}>
            <Text style={styles.featureItem}>✓ Interface simplificada</Text>
            <Text style={styles.featureItem}>✓ Uma tela por exercício</Text>
            <Text style={styles.featureItem}>✓ Valores pré-preenchidos</Text>
          </View>
          <View style={styles.startButtonContainer}>
            <Text style={styles.startButtonText}>Iniciar ›</Text>
          </View>
        </TouchableOpacity>

        {/* Modo Lista */}
        <TouchableOpacity
          style={styles.modeCard}
          onPress={() => handleStartWorkout('list')}
          activeOpacity={0.8}
        >
          <View style={styles.modeIcon}>
            <Text style={styles.modeEmoji}>📋</Text>
          </View>
          <Text style={styles.modeName}>Modo Lista</Text>
          <Text style={styles.modeDescription}>
            Veja todos os exercícios{'\n'}
            Faça na ordem que quiser{'\n'}
            Marque os concluídos
          </Text>
          <View style={styles.modeFeatures}>
            <Text style={styles.featureItem}>✓ Visão geral completa</Text>
            <Text style={styles.featureItem}>✓ Ordem flexível</Text>
            <Text style={styles.featureItem}>✓ Editar facilmente</Text>
          </View>
          <View style={styles.startButtonContainer}>
            <Text style={styles.startButtonText}>Iniciar ›</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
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
    flex: 1,
    padding: 20,
    gap: 16,
  },
  modeCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 20,
    padding: 24,
    borderWidth: 2,
    borderColor: '#2A2F4A',
    flex: 1,
  },
  modeIcon: {
    alignItems: 'center',
    marginBottom: 16,
  },
  modeEmoji: {
    fontSize: 48,
  },
  modeName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  modeDescription: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  modeFeatures: {
    backgroundColor: '#0A0E27',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  featureItem: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  startButtonContainer: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
