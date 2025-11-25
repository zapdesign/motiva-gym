import React, { useState, useEffect } from 'react';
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
import { useMotivationHistory } from '@/hooks/useMotivation';
import { formatDate } from '@/utils/calculations';

const ITEMS_PER_PAGE = 10;

export default function HistoryScreen() {
  const router = useRouter();
  const { sessions, loading: loadingSessions } = useWorkoutSessions();
  const { logs, loading: loadingLogs } = useMotivationHistory();

  const [activeTab, setActiveTab] = useState<'workouts' | 'motivation'>('workouts');
  const [currentPage, setCurrentPage] = useState(1);

  // Recarregar quando a tela ficar em foco
  useFocusEffect(
    React.useCallback(() => {
      setCurrentPage(1);
    }, [])
  );

  const workoutData = sessions.filter(s => s.status === 'completed');
  const motivationData = logs;

  // Debug
  useEffect(() => {
    console.log('All sessions:', sessions);
    console.log('Filtered workouts:', workoutData);
    console.log('Active tab:', activeTab);
  }, [sessions, workoutData, activeTab]);

  const currentData = activeTab === 'workouts' ? workoutData : motivationData;
  const totalPages = Math.ceil(currentData.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedData = currentData.slice(startIndex, endIndex);

  const loading = loadingSessions || loadingLogs;

  const handleTabChange = (tab: 'workouts' | 'motivation') => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Histórico</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'workouts' && styles.tabActive]}
          onPress={() => handleTabChange('workouts')}
        >
          <Text style={[styles.tabText, activeTab === 'workouts' && styles.tabTextActive]}>
            Treinos ({workoutData.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'motivation' && styles.tabActive]}
          onPress={() => handleTabChange('motivation')}
        >
          <Text style={[styles.tabText, activeTab === 'motivation' && styles.tabTextActive]}>
            Motivação ({motivationData.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
      ) : (
        <>
          {/* Content */}
          <ScrollView contentContainerStyle={styles.content}>
            {paginatedData.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>
                  {activeTab === 'workouts' ? '💪' : '😊'}
                </Text>
                <Text style={styles.emptyText}>Nenhum registro encontrado</Text>
              </View>
            ) : activeTab === 'workouts' ? (
              paginatedData.map((session: any, index) => (
                <TouchableOpacity
                  key={session.id || index}
                  style={styles.card}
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
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardDate}>{formatDate(session.date)}</Text>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>✓ Concluído</Text>
                    </View>
                  </View>
                  {session.time && (
                    <Text style={styles.cardTime}>às {session.time}</Text>
                  )}
                  {session.notes && (
                    <Text style={styles.cardNotes} numberOfLines={2}>
                      {session.notes}
                    </Text>
                  )}
                </TouchableOpacity>
              ))
            ) : (
              paginatedData.map((log: any, index) => (
                <View key={log.id || index} style={styles.card}>
                  <Text style={styles.cardDate}>{formatDate(log.date)}</Text>
                  <View style={styles.motivationRow}>
                    <View style={styles.motivationItem}>
                      <Text style={styles.motivationLabel}>Humor</Text>
                      <Text style={styles.motivationValue}>
                        {['😫', '😟', '😐', '🙂', '😊', '😄'][log.humor]}
                      </Text>
                    </View>
                    <View style={styles.motivationItem}>
                      <Text style={styles.motivationLabel}>Disposição</Text>
                      <Text style={styles.motivationValue}>
                        {['😫', '😟', '😐', '🙂', '😊', '😄'][log.disposicao]}
                      </Text>
                    </View>
                    <View style={styles.motivationItem}>
                      <Text style={styles.motivationLabel}>Motivação</Text>
                      <Text style={styles.motivationValue}>
                        {['😫', '😟', '😐', '🙂', '😊', '😄'][log.motivacao]}
                      </Text>
                    </View>
                  </View>
                  {log.notes && (
                    <Text style={styles.cardNotes} numberOfLines={2}>
                      {log.notes}
                    </Text>
                  )}
                </View>
              ))
            )}
          </ScrollView>

          {/* Pagination */}
          {totalPages > 1 && (
            <View style={styles.pagination} pointerEvents="box-none">
              <TouchableOpacity
                style={[styles.pageButton, currentPage === 1 && styles.pageButtonDisabled]}
                onPress={handlePreviousPage}
                disabled={currentPage === 1}
              >
                <Text style={[styles.pageButtonText, currentPage === 1 && styles.pageButtonTextDisabled]}>
                  ← Anterior
                </Text>
              </TouchableOpacity>
              <Text style={styles.pageInfo}>
                Página {currentPage} de {totalPages}
              </Text>
              <TouchableOpacity
                style={[styles.pageButton, currentPage === totalPages && styles.pageButtonDisabled]}
                onPress={handleNextPage}
                disabled={currentPage === totalPages}
              >
                <Text style={[styles.pageButtonText, currentPage === totalPages && styles.pageButtonTextDisabled]}>
                  Próxima →
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  centerContent: {
    flex: 1,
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
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '600',
    marginBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#1A1F3A',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2F4A',
  },
  tab: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#FF6B35',
  },
  tabText: {
    fontSize: 16,
    color: '#888',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FF6B35',
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
  card: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  cardTime: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  cardNotes: {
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
  motivationRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#0A0E27',
    borderRadius: 12,
  },
  motivationItem: {
    alignItems: 'center',
  },
  motivationLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  motivationValue: {
    fontSize: 32,
  },
  pagination: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#1A1F3A',
    borderTopWidth: 1,
    borderTopColor: '#2A2F4A',
  },
  pageButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FF6B35',
    borderRadius: 8,
  },
  pageButtonDisabled: {
    backgroundColor: '#2A2F4A',
  },
  pageButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  pageButtonTextDisabled: {
    color: '#666',
  },
  pageInfo: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
