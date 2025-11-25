import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useWorkoutSessions } from '@/hooks/useWorkoutSessions';
import { formatDate } from '@/utils/calculations';

const ITEMS_PER_PAGE = 10;

export default function WorkoutsHistoryScreen() {
  const router = useRouter();
  const { sessions, loading } = useWorkoutSessions();
  const [currentPage, setCurrentPage] = useState(1);

  // Recarregar quando a tela ficar em foco
  useFocusEffect(
    React.useCallback(() => {
      setCurrentPage(1);
    }, [])
  );

  const completedWorkouts = sessions.filter(s => s.status === 'completed');

  const totalPages = Math.ceil(completedWorkouts.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentWorkouts = completedWorkouts.slice(startIndex, endIndex);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>← Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Histórico de Treinos</Text>
          <Text style={styles.subtitle}>
            {completedWorkouts.length} {completedWorkouts.length === 1 ? 'treino' : 'treinos'} concluído{completedWorkouts.length === 1 ? '' : 's'}
          </Text>
        </View>

        {/* Lista de treinos */}
        {loading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color="#FF6B35" />
          </View>
        ) : currentWorkouts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💪</Text>
            <Text style={styles.emptyText}>Nenhum treino registrado</Text>
          </View>
        ) : (
          <>
            {currentWorkouts.map((session) => (
              <TouchableOpacity
                key={session.id}
                style={styles.workoutCard}
                activeOpacity={0.7}
                onPress={() => {
                  console.log('Navigating to workout:', session.id, session);
                  if (session.id) {
                    router.push({
                      pathname: '/workout/[sessionId]',
                      params: { sessionId: session.id }
                    } as any);
                  }
                }}
              >
                <View style={styles.workoutHeader}>
                  <Text style={styles.workoutDate}>{formatDate(session.date)}</Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>✓ Concluído</Text>
                  </View>
                </View>
                {session.time && (
                  <Text style={styles.workoutTime}>às {session.time}</Text>
                )}
                {session.notes && (
                  <Text style={styles.workoutNotes} numberOfLines={2}>
                    {session.notes}
                  </Text>
                )}
              </TouchableOpacity>
            ))}

            {/* Paginação */}
            {totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[
                    styles.paginationButton,
                    currentPage === 1 && styles.paginationButtonDisabled,
                  ]}
                  onPress={goToPreviousPage}
                  disabled={currentPage === 1}
                >
                  <Text
                    style={[
                      styles.paginationButtonText,
                      currentPage === 1 && styles.paginationButtonTextDisabled,
                    ]}
                  >
                    ← Anterior
                  </Text>
                </TouchableOpacity>

                <View style={styles.paginationInfo}>
                  <Text style={styles.paginationText}>
                    Página {currentPage} de {totalPages}
                  </Text>
                  <Text style={styles.paginationSubtext}>
                    {startIndex + 1}-{Math.min(endIndex, completedWorkouts.length)} de {completedWorkouts.length}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.paginationButton,
                    currentPage === totalPages && styles.paginationButtonDisabled,
                  ]}
                  onPress={goToNextPage}
                  disabled={currentPage === totalPages}
                >
                  <Text
                    style={[
                      styles.paginationButtonText,
                      currentPage === totalPages &&
                        styles.paginationButtonTextDisabled,
                    ]}
                  >
                    Próxima →
                  </Text>
                </TouchableOpacity>
              </View>
            )}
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
  content: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    marginBottom: 24,
  },
  backButton: {
    fontSize: 16,
    color: '#FF6B35',
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
  },
  emptyState: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
  workoutCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  workoutDate: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  workoutTime: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  workoutNotes: {
    fontSize: 14,
    color: '#AAA',
    fontStyle: 'italic',
    marginTop: 8,
  },
  statusBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    gap: 12,
  },
  paginationButton: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2A2F4A',
    minWidth: 100,
    alignItems: 'center',
  },
  paginationButtonDisabled: {
    opacity: 0.4,
  },
  paginationButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  paginationButtonTextDisabled: {
    color: '#666',
  },
  paginationInfo: {
    flex: 1,
    alignItems: 'center',
  },
  paginationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  paginationSubtext: {
    fontSize: 12,
    color: '#888',
  },
});
