📱 DOCUMENTO FINAL — ESCOPO COMPLETO DO APP "MotivaGym"

## 1. 🎯 Objetivo do App

Criar um aplicativo iOS que funciona **100% offline e local**, sem backend externo, permitindo:

- ✅ Acompanhar **motivação** separadamente do treino
- ✅ Criar **treinos personalizados** (templates com exercícios)
- ✅ **Executar treinos** de forma prática na academia
- ✅ Registrar **pesos, reps e séries** por execução
- ✅ Acompanhar **progressão de carga** ao longo do tempo
- ✅ Ver **gráficos de evolução** e PRs
- ✅ Receber **lembretes** para treinar
- ✅ Tudo rodando **somente no celular**, em um único app

---

## 2. 🧱 Tecnologias Usadas

**Frontend + Backend integrados no próprio app:**

- **React Native com Expo**
- **Expo Router** (file-based navigation)
- **Expo SecureStore** (armazenar configs sensíveis)
- **Expo Notifications** (lembretes e push locais)
- **Expo SQLite** → Backend local (manipula dados com SQL direto)

**Gráficos:**
- `react-native-svg`
- `victory-native` ou `react-native-chart-kit`

---

## 3. 🗄️ Modelagem do Banco Local (SQLite)

### **Tabela: motivation_logs**
Registra a motivação diária (separado do treino).

```sql
CREATE TABLE IF NOT EXISTS motivation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,
  humor INTEGER,              -- 0-5
  disposicao INTEGER,         -- 0-5
  motivacao INTEGER,          -- 0-5
  notes TEXT,
  createdAt TEXT NOT NULL
);
```

### **Tabela: exercises**
Exercícios personalizados criados por você.

```sql
CREATE TABLE IF NOT EXISTS exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  muscleGroup TEXT,
  suggestedReps INTEGER,      -- Repetições sugeridas
  notes TEXT,
  createdAt TEXT NOT NULL
);
```

### **Tabela: workout_templates**
Templates de treinos (ex: "Treino A - Peito").

```sql
CREATE TABLE IF NOT EXISTS workout_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  notes TEXT,
  createdAt TEXT NOT NULL
);
```

### **Tabela: workout_template_exercises**
Vincula exercícios aos templates de treino.

```sql
CREATE TABLE IF NOT EXISTS workout_template_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workoutTemplateId INTEGER NOT NULL,
  exerciseId INTEGER NOT NULL,
  orderIndex INTEGER,         -- Ordem do exercício no treino
  FOREIGN KEY (workoutTemplateId) REFERENCES workout_templates(id),
  FOREIGN KEY (exerciseId) REFERENCES exercises(id)
);
```

### **Tabela: workout_sessions**
Sessões de treino executadas (quando você treina de verdade).

```sql
CREATE TABLE IF NOT EXISTS workout_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workoutTemplateId INTEGER NOT NULL,
  date TEXT NOT NULL,
  time TEXT,                  -- Horário do treino (ex: "18:30")
  notes TEXT,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (workoutTemplateId) REFERENCES workout_templates(id)
);
```

### **Tabela: exercise_executions**
Execuções de cada exercício dentro de uma sessão.

```sql
CREATE TABLE IF NOT EXISTS exercise_executions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workoutSessionId INTEGER NOT NULL,
  exerciseId INTEGER NOT NULL,
  weight REAL NOT NULL,
  reps INTEGER NOT NULL,
  sets INTEGER NOT NULL,
  notes TEXT,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (workoutSessionId) REFERENCES workout_sessions(id),
  FOREIGN KEY (exerciseId) REFERENCES exercises(id)
);
```

---

## 4. 🧠 Lógica e Funcionalidades do App

### **1. Motivação (separada do treino)**

**Motivação ≠ Treino**
- Você pode estar motivado mas não treinar
- Você pode treinar mesmo desmotivado

**Funcionalidades:**
- Registrar humor, disposição e motivação (0-5)
- Histórico mensal
- Gráfico de tendência
- Correlação com dias de treino (opcional)

---

### **2. Criação de Treinos (Templates)**

**Fluxo:**
1. Criar um treino: "Treino A - Peito"
2. Adicionar exercícios ao treino:
   - Supino Reto (sugestão: 12 reps)
   - Crucifixo (sugestão: 15 reps)
   - Supino Inclinado (sugestão: 10 reps)

**Funcionalidades:**
- Criar/editar/deletar templates
- Adicionar/remover exercícios
- Reordenar exercícios

---

### **3. Execução do Treino na Academia**

**Dois modos de execução:**

#### **🚀 Modo Sequencial (Slide)**
- Swipe horizontal entre exercícios
- Mostra um exercício por vez
- Valores já preenchidos com última execução
- Botões +/- para ajuste rápido
- Pular ou confirmar

#### **📋 Modo Lista**
- Vê todos os exercícios do treino
- Escolhe em qual ordem fazer
- Marca quais já fez (✅)
- Clica para registrar execução

**Para cada exercício você registra:**
- Peso (kg)
- Repetições feitas
- Número de séries

---

### **4. Registro Rápido (Já Treinei Hoje)**

**Se você esqueceu de registrar durante o treino:**
1. Seleciona qual treino fez
2. Informa o horário
3. Escolhe:
   - **Usar valores padrões** (copia da última execução)
   - **Preencher manualmente**

---

### **5. Progressão de Carga (CORE DO APP)**

**O app rastreia automaticamente:**
- Histórico de cada exercício
- Peso usado em cada execução
- Volume total (peso × reps × séries)
- PR (recorde pessoal)
- Gráfico de evolução de carga

**Exemplo:**
```
Supino Reto:
40kg → 42.5kg → 45kg → 47.5kg → 50kg (PR!)
```

---

### **6. Análise e Evolução**

**Para cada exercício:**
- Gráfico de peso ao longo do tempo
- Gráfico de volume total
- Últimos 5 treinos
- Média mensal de carga
- PR (destaque visual)

**Dashboard geral:**
- Frequência de treinos no mês
- Streak de treinos seguidos
- Gráfico de motivação
- Correlação motivação × treinos

---

### **7. Histórico Completo**

**Calendário:**
- Dias com motivação registrada
- Dias com treino executado
- Clica no dia → vê detalhes

**Filtros:**
- Por treino
- Por grupo muscular
- Por exercício

---

### **8. Lembretes Inteligentes (Locais)**

**Notificações via Expo:**
- Lembrete no horário de treinar
- Alerta: 2 dias sem treinar
- Alerta: queda de motivação
- Mensagens motivacionais

---

## 5. 📱 Telas Principais

### **Home / Dashboard**

```
┌─────────────────────────────────┐
│  📊 MOTIVAÇÃO DO DIA            │
│  Como você está hoje?           │
│  ⭐⭐⭐⭐⭐ (Humor)              │
│  ⭐⭐⭐⭐⭐ (Disposição)         │
│  ⭐⭐⭐⭐⭐ (Motivação)          │
│  [Salvar]                       │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│  💪 TREINO DO DIA               │
│                                 │
│  [🚀 Iniciar Treino]            │
│                                 │
│  [✅ Já Treinei Hoje]           │
└─────────────────────────────────┘
```

---

### **Fluxo: [🚀 Iniciar Treino]**

#### **1. Escolher Treino**
```
Qual treino hoje?
┌─────────────────────────┐
│ 💪 Treino A - Peito     │
│ 🔥 Treino B - Costas    │
│ 🦵 Treino C - Pernas    │
└─────────────────────────┘
```

#### **2. Escolher Modo**
```
┌──────────────────────────┐
│ 📱 Modo Sequencial       │
│ (slide exercício por     │
│  exercício)              │
└──────────────────────────┘

┌──────────────────────────┐
│ 📋 Modo Lista            │
│ (escolhe a ordem)        │
└──────────────────────────┘
```

---

### **Modo Sequencial**

```
━━━━━━━━━━━━━━━━━━━━━━━━━
        1/5
━━━━━━━━━━━━━━━━━━━━━━━━━

💪 Supino Reto
Peito • Sugestão: 12 reps

┌─────────────────────────┐
│ Última vez:             │
│ 40kg • 12 reps • 3 sets │
└─────────────────────────┘

┏━━━━━━━━━━━━━━━━━━━━━━━┓
┃  PESO (kg)              ┃
┃  [  40  ]  [-] [+]      ┃
┃                         ┃
┃  REPS                   ┃
┃  [  12  ]  [-] [+]      ┃
┃                         ┃
┃  SÉRIES                 ┃
┃  [  3   ]  [-] [+]      ┃
┗━━━━━━━━━━━━━━━━━━━━━━━┛

[⏭️ Pular]  [✅ Confirmar]

← swipe para próximo →
```

---

### **Modo Lista**

```
💪 Treino A - Peito
Iniciado às 18:30

┌─────────────────────────────┐
│ ✅ Supino Reto              │
│    40kg • 12 reps • 3 sets  │
│    [Editar]                 │
├─────────────────────────────┤
│ ⚪ Crucifixo                │
│    Último: 15kg • 15 reps   │
│    [Registrar]              │
├─────────────────────────────┤
│ ⚪ Supino Inclinado         │
│    [Registrar]              │
└─────────────────────────────┘

[💾 Finalizar Treino]
```

---

### **Fluxo: [✅ Já Treinei Hoje]**

```
┌──────────────────────────┐
│ Qual treino você fez?    │
│ • Treino A - Peito       │
│ • Treino B - Costas      │
└──────────────────────────┘

┌──────────────────────────┐
│ Que horas treinou?       │
│ [  18:30  ] 🕐           │
└──────────────────────────┘

┌──────────────────────────┐
│ [Usar valores padrões]   │
│ (últimas execuções)      │
│                          │
│ [Preencher manualmente]  │
└──────────────────────────┘
```

---

### **Outras Telas**

#### **Treinos (Templates)**
- Lista de treinos criados
- Criar/editar/deletar
- Adicionar/remover exercícios

#### **Exercícios**
- Lista de exercícios personalizados
- Criar/editar (nome, grupo, reps sugeridas)
- Ver histórico do exercício

#### **Exercício Individual**
- Gráfico de evolução de peso
- PR (recorde pessoal)
- Últimas 5 execuções
- Volume total

#### **Histórico**
- Calendário de treinos
- Filtros (treino, músculo, exercício)
- Detalhes de cada sessão

#### **Dashboard de Progresso**
- Gráfico de motivação
- Frequência de treinos
- Streak de treinos
- Evolução geral

#### **Configurações**
- Horário de lembretes
- Unidades (kg/lb)
- Exportar dados
- Backup local

---

## 6. 📦 Arquitetura dentro do Expo

```
/app
  /(tabs)
    /index.tsx              ← Home
    /workouts.tsx           ← Gerenciar treinos
    /exercises.tsx          ← Lista de exercícios
    /history.tsx            ← Histórico
  /workouts
    /[id].tsx               ← Detalhes do treino
    /execute.tsx            ← Executar treino (modo escolha)
    /sequential.tsx         ← Modo sequencial
    /list.tsx               ← Modo lista
  /exercises
    /[id].tsx               ← Detalhes do exercício
    /create.tsx             ← Criar exercício

/db
  schema.sql                ← Schema completo
  db.ts                     ← Inicialização do SQLite
  migrations.ts             ← Migrações

/hooks
  useDatabase.ts
  useExercises.ts
  useWorkouts.ts
  useMotivation.ts

/utils
  date.ts
  calculations.ts           ← PR, volume, médias
  notifications.ts

/components
  ExerciseCard.tsx
  WorkoutCard.tsx
  MotivationInput.tsx
  ExerciseExecutionForm.tsx
  Chart.tsx
```

---

## 7. 🧠 Funções-Chave do App

### **🔹 Motivação**
```typescript
saveMotivationLog(date, humor, disposicao, motivacao, notes)
getMotivationLogByDate(date)
getMotivationTrend(month)
getMotivationVsWorkoutCorrelation()
```

### **🔹 Exercícios**
```typescript
createExercise(name, muscleGroup, suggestedReps, notes)
updateExercise(id, data)
deleteExercise(id)
getAllExercises()
getExercisesByMuscleGroup(muscleGroup)
```

### **🔹 Treinos (Templates)**
```typescript
createWorkoutTemplate(name, notes)
updateWorkoutTemplate(id, data)
deleteWorkoutTemplate(id)
getAllWorkoutTemplates()
getWorkoutTemplateWithExercises(id)
addExerciseToTemplate(templateId, exerciseId, order)
removeExerciseFromTemplate(templateId, exerciseId)
reorderExercisesInTemplate(templateId, newOrder)
```

### **🔹 Execução de Treinos**
```typescript
startWorkoutSession(templateId, date, time)
saveExerciseExecution(sessionId, exerciseId, weight, reps, sets)
updateExerciseExecution(executionId, data)
deleteExerciseExecution(executionId)
finishWorkoutSession(sessionId)
getWorkoutSessionByDate(date)
didWorkoutToday(date)
```

### **🔹 Progressão / Analytics**
```typescript
getExerciseHistory(exerciseId)
getExercisePR(exerciseId)
getLastExecutionForExercise(exerciseId)
getExerciseGraphData(exerciseId)
calculateVolume(weight, reps, sets)
calculateMonthlyProgression(exerciseId)
getWorkoutStreak()
getWorkoutFrequency(month)
```

### **🔹 Notificações**
```typescript
scheduleDailyReminder(time)
checkTwoDaysWithoutTraining()
sendMotivationalNotification()
```

---

## 8. 🧪 Fluxo Completo do Usuário

### **Dia 1: Configuração**
1. Abre o app
2. Cria exercícios personalizados
3. Cria templates de treino
4. Define horário de lembretes

### **Dia 2: Primeiro Treino**
1. Registra motivação do dia
2. Clica em "Iniciar Treino"
3. Escolhe "Treino A - Peito"
4. Escolhe "Modo Sequencial"
5. Vai fazendo exercício por exercício
6. Swipe entre exercícios
7. Finaliza treino → salvou no SQLite

### **Dia 3: Usando na Academia**
1. Abre o app
2. Clica "Iniciar Treino"
3. "Treino B - Costas"
4. Modo Lista (faz em ordem livre)
5. Vê valores do último treino
6. Ajusta pesos conforme progresso

### **Dia 4: Esqueceu de Marcar**
1. Treinou mas esqueceu de registrar
2. Abre o app depois
3. "Já Treinei Hoje"
4. Seleciona treino + horário
5. "Usar valores padrões" → salvou rápido

### **Semana 2: Análise**
1. Entra no exercício "Supino Reto"
2. Vê gráfico de evolução
3. Nota que aumentou de 40kg → 45kg
4. Vê novo PR destacado

---

## 9. 🎨 Design e UX para Academia

### **Princípios:**
- **Botões grandes** (fácil clicar com luvas/mãos suadas)
- **Números grandes** (fácil ler de longe)
- **Alto contraste** (visibilidade em qualquer luz)
- **Feedback tátil** (vibração ao confirmar)
- **Poucos cliques** (rápido entre séries)
- **Modo escuro** (economia de bateria)

### **Tipografia:**
- Fonte display única e impactante
- Números grandes e legíveis
- Evitar: Inter, Roboto, Arial

### **Cores:**
- Paleta coesa e vibrante
- Cores de destaque para PRs
- Gradientes estratégicos
- Evitar: roxo genérico em branco

### **Animações:**
- Transições suaves entre exercícios
- Feedback visual ao salvar
- Stagger reveals na home
- Micro-interações em botões +/-

---

## 10. 💡 Resumo dos Modos de Treino

| Modo | Quando usar |
|------|-------------|
| **🚀 Iniciar → Sequencial** | Na academia, seguindo ordem do treino |
| **🚀 Iniciar → Lista** | Na academia, fazendo em ordem livre |
| **✅ Já treinei → Padrões** | Registrar rápido depois (esqueceu) |
| **✅ Já treinei → Manual** | Registrar depois com valores específicos |

---

## 11. 📦 Pack de Treinos (Feature Futura)

### **Conceito**
Sistema de importação rápida de treinos pré-configurados, permitindo que o usuário comece a usar o app imediatamente sem precisar criar todos os exercícios e templates manualmente.

### **Funcionalidades**

#### **🔹 Packs Pré-definidos**
Templates prontos para diferentes objetivos:
- **Pack Iniciante** (3x semana - Full Body)
- **Pack Intermediário** (4x semana - ABC)
- **Pack Avançado** (5x semana - ABCDE)
- **Pack Hipertrofia** (foco em volume)
- **Pack Força** (foco em cargas altas)
- **Pack Home Workout** (sem equipamento)

#### **🔹 Formato de Importação**
Arquivo JSON com estrutura:
```json
{
  "packName": "Pack Iniciante",
  "description": "Treino 3x semana para iniciantes",
  "exercises": [
    {
      "name": "Supino Reto",
      "muscleGroup": "Peito",
      "suggestedReps": 12
    },
    ...
  ],
  "templates": [
    {
      "name": "Treino A - Full Body",
      "exercises": ["Supino Reto", "Agachamento", "Remada"]
    },
    ...
  ]
}
```

#### **🔹 Fluxo de Uso**
1. Abre o app pela primeira vez
2. Tela de boas-vindas com opções:
   - "Começar do Zero" (modo atual)
   - "Importar Pack de Treinos"
3. Escolhe pack → importa exercícios + templates
4. Pode editar/customizar depois

#### **🔹 Compartilhamento**
- Exportar seus treinos como pack JSON
- Compartilhar com amigos
- Importar packs da comunidade

### **Implementação Técnica**

#### **Funções necessárias:**
```typescript
importWorkoutPack(jsonFile)
exportWorkoutPack(templateIds)
parsePackJSON(json)
validatePackStructure(pack)
bulkInsertExercises(exercises)
bulkInsertTemplates(templates)
```

#### **Tela de Packs:**
```
┌──────────────────────────────┐
│  📦 PACKS DE TREINO          │
│                              │
│  ┌─────────────────────────┐ │
│  │ 💪 Pack Iniciante       │ │
│  │ 3x semana - Full Body   │ │
│  │ [Importar]              │ │
│  └─────────────────────────┘ │
│                              │
│  ┌─────────────────────────┐ │
│  │ 🔥 Pack Hipertrofia     │ │
│  │ 5x semana - ABCDE       │ │
│  │ [Importar]              │ │
│  └─────────────────────────┘ │
│                              │
│  [📤 Exportar Meus Treinos]  │
│  [📥 Importar Pack Externo]  │
└──────────────────────────────┘
```

### **Vantagens**
- ⚡ Onboarding mais rápido
- 🎯 Exemplos práticos para iniciantes
- 🤝 Compartilhamento entre usuários
- 💾 Backup fácil dos treinos
- 🔄 Experimentar diferentes metodologias

---

## 12. ✅ Pronto para Desenvolver

Com esse escopo você tem:
- ✅ Tecnologia definida
- ✅ Banco de dados completo
- ✅ Funções mapeadas
- ✅ Telas desenhadas
- ✅ Fluxos claros
- ✅ UX otimizada para academia
- ✅ Tudo offline e local

**Próximos passos:**
1. Criar schema SQL completo
2. Inicializar SQLite no app
3. Criar hooks de dados
4. Implementar telas principais
5. Adicionar gráficos
6. Configurar notificações

**Features futuras:**
7. Sistema de Pack de Treinos (importação/exportação)
