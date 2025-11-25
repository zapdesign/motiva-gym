import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useMotivation } from '@/hooks/useMotivation';
import { useWorkoutSessionByDate } from '@/hooks/useWorkoutSessions';
import { getTodayISO, formatDate } from '@/utils/calculations';

export default function HomeScreen() {
  const router = useRouter();
  const { todayLog, trend, saveLog, loading, refreshToday, refreshTrend } = useMotivation();
  const { session: workout, refresh: refreshWorkout } = useWorkoutSessionByDate(getTodayISO());

  const [humor, setHumor] = useState(todayLog?.humor ?? 3);
  const [disposicao, setDisposicao] = useState(todayLog?.disposicao ?? 3);
  const [motivacao, setMotivacao] = useState(todayLog?.motivacao ?? 3);
  const [notes, setNotes] = useState(todayLog?.notes ?? '');
  const [showMotivationForm, setShowMotivationForm] = useState(false);

  // Recarregar dados quando a tela fica em foco
  useFocusEffect(
    React.useCallback(() => {
      refreshToday();
      refreshTrend();
      refreshWorkout();
    }, [refreshToday, refreshTrend, refreshWorkout])
  );

  // Atualizar formulário quando todayLog mudar
  useEffect(() => {
    if (todayLog) {
      setHumor(todayLog.humor);
      setDisposicao(todayLog.disposicao);
      setMotivacao(todayLog.motivacao);
      setNotes(todayLog.notes || '');
    }
  }, [todayLog]);

  const handleSaveMotivation = async () => {
    try {
      await saveLog({
        date: getTodayISO(),
        humor,
        disposicao,
        motivacao,
        notes
      });
      setShowMotivationForm(false);
      Alert.alert('Salvo!', 'Motivação registrada com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar');
    }
  };

  const getRatingEmoji = (value: number) => {
    const emojis = ['😫', '😟', '😐', '🙂', '😊', '😄'];
    return emojis[value] || '😐';
  };

  const getTrendIcon = () => {
    if (!trend) return '📊';
    if (trend.trend === 'up') return '📈';
    if (trend.trend === 'down') return '📉';
    return '➡️';
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>MotivaGym</Text>
        <Text style={styles.date}>{formatDate(new Date())}</Text>
      </View>

      {/* Motivação do dia */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Como você está hoje?</Text>
          {!todayLog && !showMotivationForm ? (
            <TouchableOpacity onPress={() => setShowMotivationForm(true)}>
              <Text style={styles.editButton}>Registrar</Text>
            </TouchableOpacity>
          ) : todayLog && (
            <TouchableOpacity onPress={() => setShowMotivationForm(!showMotivationForm)}>
              <Text style={styles.editButton}>
                {showMotivationForm ? 'Cancelar' : 'Editar'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {!todayLog && !showMotivationForm ? (
          <View style={styles.motivationPrompt}>
            <Text style={styles.motivationPromptText}>
              Registre como você está se sentindo hoje
            </Text>
          </View>
        ) : showMotivationForm ? (
          <View>
            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>Humor {getRatingEmoji(humor)}</Text>
              <View style={styles.ratingButtons}>
                {[0, 1, 2, 3, 4, 5].map(v => (
                  <TouchableOpacity
                    key={v}
                    style={[styles.ratingButton, humor === v && styles.ratingButtonActive]}
                    onPress={() => setHumor(v)}
                  >
                    <Text style={[styles.ratingText, humor === v && styles.ratingTextActive]}>
                      {v}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>Disposição {getRatingEmoji(disposicao)}</Text>
              <View style={styles.ratingButtons}>
                {[0, 1, 2, 3, 4, 5].map(v => (
                  <TouchableOpacity
                    key={v}
                    style={[styles.ratingButton, disposicao === v && styles.ratingButtonActive]}
                    onPress={() => setDisposicao(v)}
                  >
                    <Text style={[styles.ratingText, disposicao === v && styles.ratingTextActive]}>
                      {v}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>Motivação {getRatingEmoji(motivacao)}</Text>
              <View style={styles.ratingButtons}>
                {[0, 1, 2, 3, 4, 5].map(v => (
                  <TouchableOpacity
                    key={v}
                    style={[styles.ratingButton, motivacao === v && styles.ratingButtonActive]}
                    onPress={() => setMotivacao(v)}
                  >
                    <Text style={[styles.ratingText, motivacao === v && styles.ratingTextActive]}>
                      {v}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TextInput
              style={styles.notesInput}
              placeholder="Notas (opcional)"
              placeholderTextColor="#666"
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSaveMotivation}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>
                {loading ? 'Salvando...' : 'Salvar'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.motivationSummary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Humor:</Text>
              <Text style={styles.summaryValue}>{getRatingEmoji(todayLog?.humor ?? 0)} {todayLog?.humor}/5</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Disposição:</Text>
              <Text style={styles.summaryValue}>{getRatingEmoji(todayLog?.disposicao ?? 0)} {todayLog?.disposicao}/5</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Motivação:</Text>
              <Text style={styles.summaryValue}>{getRatingEmoji(todayLog?.motivacao ?? 0)} {todayLog?.motivacao}/5</Text>
            </View>
            {todayLog?.notes && (
              <Text style={styles.summaryNotes}>{todayLog.notes}</Text>
            )}
          </View>
        )}

        {/* Tendência */}
        {trend && (
          <View style={styles.trendBox}>
            <Text style={styles.trendIcon}>{getTrendIcon()}</Text>
            <Text style={styles.trendText}>
              Média 7 dias: {trend.overallAverage.toFixed(1)}/5
            </Text>
          </View>
        )}
      </View>

      {/* Treino do dia */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Treino de Hoje</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/history/workouts')}>
            <Text style={styles.viewAllButton}>Ver Todos →</Text>
          </TouchableOpacity>
        </View>

        {workout ? (
          workout.status === 'completed' ? (
            // Treino concluído
            <View>
              <View style={styles.completedBadge}>
                <Text style={styles.completedBadgeText}>✓ Treino Concluído</Text>
              </View>
              <Text style={styles.workoutTimeText}>
                {workout.time ? `Realizado às ${workout.time}` : 'Treino realizado'}
              </Text>
              <TouchableOpacity
                style={styles.viewWorkoutButton}
                onPress={() => {
                  if (workout.id) {
                    router.push(`/workout/${workout.id}` as any);
                  }
                }}
              >
                <Text style={styles.viewWorkoutButtonText}>Ver Detalhes do Treino</Text>
              </TouchableOpacity>
            </View>
          ) : (
            // Treino em andamento
            <View>
              <View style={styles.inProgressBadge}>
                <Text style={styles.inProgressBadgeText}>⏱ Em Andamento</Text>
              </View>
              <Text style={styles.workoutTimeText}>
                {workout.time ? `Iniciado às ${workout.time}` : 'Treino iniciado'}
              </Text>
              <View style={styles.workoutActionsColumn}>
                <TouchableOpacity
                  style={styles.continueButtonSequential}
                  onPress={() => {
                    if (workout.id) {
                      router.push({
                        pathname: '/workout/sequential',
                        params: { sessionId: workout.id, templateId: workout.workoutTemplateId }
                      } as any);
                    }
                  }}
                >
                  <Text style={styles.continueButtonIcon}>📱</Text>
                  <Text style={styles.continueButtonText}>Modo Sequencial</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.continueButtonList}
                  onPress={() => {
                    if (workout.id) {
                      router.push({
                        pathname: '/workout/list',
                        params: { sessionId: workout.id, templateId: workout.workoutTemplateId }
                      } as any);
                    }
                  }}
                >
                  <Text style={styles.continueButtonIcon}>📋</Text>
                  <Text style={styles.continueButtonText}>Modo Lista</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.viewDetailsButtonSecondary}
                  onPress={() => {
                    if (workout.id) {
                      router.push(`/workout/${workout.id}` as any);
                    }
                  }}
                >
                  <Text style={styles.viewDetailsButtonText}>Ver Detalhes</Text>
                </TouchableOpacity>
              </View>
            </View>
          )
        ) : (
          // Nenhum treino hoje
          <View style={styles.workoutActions}>
            <TouchableOpacity
              style={styles.primaryActionButton}
              onPress={() => router.push('/workout/select-template')}
            >
              <Text style={styles.primaryActionIcon}>🚀</Text>
              <Text style={styles.primaryActionText}>Iniciar Treino</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryActionButton}
              onPress={() => router.push('/workout/already-trained')}
            >
              <Text style={styles.secondaryActionIcon}>✅</Text>
              <Text style={styles.secondaryActionText}>Já Treinei Hoje</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/exercises')}
        >
          <Text style={styles.actionIcon}>💪</Text>
          <Text style={styles.actionText}>Exercícios</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/history')}
        >
          <Text style={styles.actionIcon}>📊</Text>
          <Text style={styles.actionText}>Histórico</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 4,
  },
  date: {
    fontSize: 16,
    color: '#888',
  },
  card: {
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  viewAllButton: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '600',
  },
  editButton: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '600',
  },
  ratingRow: {
    marginBottom: 16,
  },
  ratingLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 8,
    fontWeight: '600',
  },
  ratingButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ratingButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2A2F4A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ratingButtonActive: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF8C5A',
  },
  ratingText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#888',
  },
  ratingTextActive: {
    color: '#FFFFFF',
  },
  notesInput: {
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  saveButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  motivationSummary: {
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 16,
    color: '#888',
  },
  summaryValue: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  summaryNotes: {
    fontSize: 14,
    color: '#AAA',
    fontStyle: 'italic',
    marginTop: 8,
  },
  motivationPrompt: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  motivationPromptText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  trendBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
  },
  trendIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  trendText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  startButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  exerciseCount: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  exerciseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2F4A',
  },
  exerciseName: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  exerciseDetails: {
    fontSize: 14,
    color: '#888',
  },
  moreText: {
    fontSize: 14,
    color: '#FF6B35',
    marginTop: 8,
    textAlign: 'center',
  },
  viewWorkoutButton: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#2A2F4A',
    borderRadius: 8,
    alignItems: 'center',
  },
  viewWorkoutButtonText: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '600',
  },
  completedBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  completedBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  inProgressBadge: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  inProgressBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  workoutTimeText: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  workoutActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  workoutActionsColumn: {
    gap: 12,
  },
  continueButton: {
    flex: 2,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  continueButtonSequential: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueButtonList: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueButtonIcon: {
    fontSize: 20,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  viewDetailsButton: {
    flex: 1,
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  viewDetailsButtonSecondary: {
    backgroundColor: '#2A2F4A',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  viewDetailsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#1A1F3A',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2F4A',
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  workoutActions: {
    gap: 12,
  },
  primaryActionButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  primaryActionIcon: {
    fontSize: 24,
  },
  primaryActionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  secondaryActionButton: {
    backgroundColor: '#2A2F4A',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#3A3F5A',
  },
  secondaryActionIcon: {
    fontSize: 20,
  },
  secondaryActionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
