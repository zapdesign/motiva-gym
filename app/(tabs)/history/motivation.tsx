import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useMotivationHistory } from '@/hooks/useMotivation';
import { formatDate } from '@/utils/calculations';

const ITEMS_PER_PAGE = 10;

export default function MotivationHistoryScreen() {
  const router = useRouter();
  const { logs, loading, refresh } = useMotivationHistory();
  const [currentPage, setCurrentPage] = useState(1);

  // Recarregar quando a tela ficar em foco
  useFocusEffect(
    React.useCallback(() => {
      refresh();
      setCurrentPage(1);
    }, [refresh])
  );

  const totalPages = Math.ceil(logs.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentLogs = logs.slice(startIndex, endIndex);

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
          <Text style={styles.title}>Histórico de Motivação</Text>
          <Text style={styles.subtitle}>
            {logs.length} {logs.length === 1 ? 'registro' : 'registros'}
          </Text>
        </View>

        {/* Lista de motivações */}
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Carregando...</Text>
          </View>
        ) : currentLogs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Nenhuma motivação registrada</Text>
          </View>
        ) : (
          <>
            {currentLogs.map((log) => (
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
                    {startIndex + 1}-{Math.min(endIndex, logs.length)} de {logs.length}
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
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
  motivationCard: {
    backgroundColor: '#1A1F3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    marginTop: 12,
    fontStyle: 'italic',
    lineHeight: 20,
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
