import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useWorkoutSessionDetail } from '@/hooks/useWorkoutSessions';
import { formatDate } from '@/utils/calculations';

export default function WorkoutSessionDetailScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams();
  const { session, loading } = useWorkoutSessionDetail(Number(sessionId));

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

      <ScrollView contentContainerStyle={styles.content}>
        {/* Session Info */}
        <View style={styles.sessionCard}>
          <Text style={styles.sessionDate}>{formatDate(session.date)}</Text>
          {session.time && (
            <Text style={styles.sessionTime}>às {session.time}</Text>
          )}
          {session.notes && (
            <Text style={styles.sessionNotes}>{session.notes}</Text>
          )}
        </View>

        {/* Exercises */}
        <Text style={styles.sectionTitle}>Exercícios Realizados</Text>
        {session.executions && session.executions.length > 0 ? (
          session.executions.map((execution, index) => (
            <View key={execution.id || index} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <Text style={styles.exerciseName}>{execution.exerciseName}</Text>
                {execution.muscleGroup && (
                  <Text style={styles.muscleGroup}>{execution.muscleGroup}</Text>
                )}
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
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Nenhum exercício registrado</Text>
          </View>
        )}

        {/* Summary */}
        {session.executions && session.executions.length > 0 && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Resumo</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total de exercícios:</Text>
              <Text style={styles.summaryValue}>{session.executions.length}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Volume total:</Text>
              <Text style={styles.summaryValue}>
                {session.executions.reduce((sum, ex) => sum + (ex.weight * ex.reps * ex.sets), 0).toFixed(0)}kg
              </Text>
            </View>
          </View>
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
  },
  sessionCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B35',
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
    marginBottom: 8,
  },
  sessionNotes: {
    fontSize: 14,
    color: '#AAA',
    fontStyle: 'italic',
    marginTop: 8,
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
});
