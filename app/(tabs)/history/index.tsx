import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useWorkoutSessions, useWorkoutFrequency } from '@/hooks/useWorkoutSessions';
import { useMotivationHistory } from '@/hooks/useMotivation';
import { formatDate } from '@/utils/calculations';

export default function HistoryScreen() {
  const router = useRouter();
  const { sessions: workouts, refresh: refreshSessions } = useWorkoutSessions();
  const { frequency, refresh: refreshFrequency } = useWorkoutFrequency();
  const { logs, refresh: refreshLogs } = useMotivationHistory();

  const streak = frequency?.streak || 0;

  // Recarregar dados quando a tela fica em foco
  useFocusEffect(
    React.useCallback(() => {
      refreshSessions();
      refreshFrequency();
      refreshLogs();
    }, [refreshSessions, refreshFrequency, refreshLogs])
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Histórico</Text>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>💪</Text>
          <Text style={styles.statValue}>{workouts.length}</Text>
          <Text style={styles.statLabel}>Treinos Realizados</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🔥</Text>
          <Text style={styles.statValue}>{streak}</Text>
          <Text style={styles.statLabel}>Dias Seguidos</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => router.push('/history/motivation')}
        >
          <Text style={styles.statIcon}>📊</Text>
          <Text style={styles.statValue}>{logs.length}</Text>
          <Text style={styles.statLabel}>Registros de Motivação</Text>
        </TouchableOpacity>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📅</Text>
          <Text style={styles.statValue}>
            {frequency?.daysWithWorkout || 0}
          </Text>
          <Text style={styles.statLabel}>Dias com Treino</Text>
        </View>
      </View>

      {/* Histórico de Treinos */}
      <Text style={styles.sectionTitle}>Últimos Treinos</Text>
      {workouts.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Nenhum treino registrado</Text>
        </View>
      ) : (
        workouts.slice(0, 10).map((workout) => (
          <TouchableOpacity
            key={workout.id}
            style={styles.historyCard}
            activeOpacity={0.7}
            onPress={() => {
              if (workout.id) {
                router.push({
                  pathname: '/workout/[sessionId]',
                  params: { sessionId: workout.id }
                } as any);
              }
            }}
          >
            <View style={styles.historyHeader}>
              <View style={styles.historyMainInfo}>
                <Text style={styles.historyIcon}>💪</Text>
                <View>
                  <Text style={styles.historyDate}>{formatDate(workout.date)}</Text>
                  {workout.time && (
                    <Text style={styles.historyTime}>às {workout.time}</Text>
                  )}
                </View>
              </View>
              <Text style={styles.historyArrow}>›</Text>
            </View>
            {workout.notes && (
              <Text style={styles.historyNotes}>{workout.notes}</Text>
            )}
          </TouchableOpacity>
        ))
      )}

      {/* Histórico de Motivação */}
      <Text style={styles.sectionTitle}>Motivação Recente</Text>
      {logs.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Nenhuma motivação registrada</Text>
        </View>
      ) : (
        logs.slice(0, 10).map((log) => (
          <View key={log.id} style={styles.motivationCard}>
            <View style={styles.motivationHeader}>
              <Text style={styles.motivationDate}>{formatDate(log.date)}</Text>
              <View style={styles.motivationScores}>
                <View style={styles.scoreChip}>
                  <Text style={styles.scoreLabel}>😊</Text>
                  <Text style={styles.scoreValue}>{log.humor}</Text>
                </View>
                <View style={styles.scoreChip}>
                  <Text style={styles.scoreLabel}>⚡</Text>
                  <Text style={styles.scoreValue}>{log.disposicao}</Text>
                </View>
                <View style={styles.scoreChip}>
                  <Text style={styles.scoreLabel}>🎯</Text>
                  <Text style={styles.scoreValue}>{log.motivacao}</Text>
                </View>
              </View>
            </View>
            {log.notes && (
              <Text style={styles.motivationNotes}>{log.notes}</Text>
            )}
          </View>
        ))
      )}
    </ScrollView>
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
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  streakCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  streakIcon: {
    fontSize: 48,
    marginRight: 16,
  },
  streakInfo: {
    flex: 1,
  },
  streakValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  streakLabel: {
    fontSize: 14,
    color: '#888',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    marginTop: 8,
  },
  emptyState: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
  },
  historyCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyMainInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyIcon: {
    fontSize: 24,
  },
  historyDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  historyTime: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  historyArrow: {
    fontSize: 24,
    color: '#888',
  },
  historyNotes: {
    fontSize: 14,
    color: '#888',
    marginTop: 12,
    marginLeft: 36,
  },
  motivationCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  motivationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  motivationDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  motivationScores: {
    flexDirection: 'row',
    gap: 8,
  },
  scoreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scoreLabel: {
    fontSize: 14,
    marginRight: 4,
  },
  scoreValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  motivationNotes: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
    fontStyle: 'italic',
  },
});
