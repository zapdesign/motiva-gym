# 💪 MotivaGym

> **100% offline workout tracker que separa motivação de execução**

Um app iOS feito para quem quer acompanhar evolução real na academia, sem distrações de redes sociais ou gamificação forçada.

---

## 🎯 O Problema

Apps de treino tradicionais misturam tudo: motivação, treino, rede social, conquistas...

**MotivaGym** faz diferente:

- ✅ Você pode estar motivado mas não treinar
- ✅ Você pode treinar mesmo desmotivado
- ✅ Motivação e treino são **rastreados separadamente**

---

## ⚡ Features

### Motivação Independente

- Registre humor, disposição e motivação (0-5)
- Veja tendências ao longo do mês
- Compare motivação vs dias de treino

### Treinos Personalizados

- Crie templates de treino do seu jeito
- Adicione seus exercícios favoritos
- Reordene como quiser

### Execução Prática na Academia

**Dois modos:**

- **🚀 Sequencial**: Swipe entre exercícios (ideal para seguir ordem)
- **📋 Lista**: Escolha a ordem livre (flexibilidade total)

### Progressão Automática

- Rastreamento de peso, reps e séries
- Gráficos de evolução por exercício
- PRs destacados automaticamente
- Volume total calculado

### 100% Offline

- Tudo roda localmente com SQLite
- Sem servidor, sem cadastro, sem login
- Seus dados ficam **só no seu celular**

---

## 🛠️ Tech Stack

- **React Native** + **Expo**
- **Expo Router** (file-based navigation)
- **Expo SQLite** (banco local)
- **Expo Notifications** (lembretes locais)
- **Victory Native** / **React Native Chart Kit** (gráficos)

---

## 🧠 Arquitetura

```
Motivação → Separada do treino
    ↓
Templates → Treinos personalizados
    ↓
Execução → Na academia (sequencial ou lista)
    ↓
Histórico → Gráficos e PRs
```

**Banco de dados:**

- `motivation_logs` → Registro diário de motivação
- `exercises` → Exercícios personalizados
- `workout_templates` → Templates de treino
- `workout_sessions` → Sessões executadas
- `exercise_executions` → Peso/reps/séries por exercício

---

## 🚀 Como Rodar

```bash
# Clone o projeto
git clone https://github.com/zapdesign/motiva-gym.git

# Entre na pasta
cd MotivaGym

# Instale dependências
npm install

# Rode o app
npx expo start
```

---

## 📱 Telas Principais

### Home

- Registro de motivação do dia
- Botões: "Iniciar Treino" ou "Já Treinei Hoje"

### Execução

- **Modo Sequencial**: Slide entre exercícios com swipe
- **Modo Lista**: Veja todos os exercícios e marque conforme faz

### Análise

- Gráficos de evolução por exercício
- Histórico completo com calendário
- PRs destacados

---

## 🎨 Design Philosophy

- **Botões grandes** → Fácil usar na academia
- **Alto contraste** → Visível sob qualquer luz
- **Poucos cliques** → Rápido entre séries
- **Modo escuro** → Economia de bateria

---

## 🧪 Status do Projeto

🚧 **Em desenvolvimento ativo**

### Banco de Dados & Infraestrutura
- [x] Modelagem do banco de dados
- [x] Schema SQL completo
- [x] Migrations e setup do SQLite
- [x] Hooks de acesso aos dados

### Funcionalidades Core
- [x] Documentação completa (CLAUDE.md)
- [x] Setup inicial do Expo
- [x] Sistema de navegação (Expo Router)
- [x] Criação de exercícios personalizados
- [x] Criação de templates de treino
- [x] Sistema de sessões de treino
- [x] Execução de treinos (modo sequencial e lista)
- [x] Registro de peso, reps e séries
- [x] Auto-save de execuções
- [x] Registro de motivação diária

### Telas Implementadas
- [x] Home / Dashboard
- [x] Listagem de treinos
- [x] Seleção de modo de treino
- [x] Modo sequencial (swipe entre exercícios)
- [x] Modo lista (ordem livre)
- [x] Histórico de treinos
- [x] Histórico de motivação

### Em Desenvolvimento
- [ ] Sistema de gráficos e análise
- [ ] Visualização de PRs (recordes pessoais)
- [ ] Notificações locais
- [ ] Correlação motivação × treinos

### Roadmap Futuro
- [ ] 📦 **Pack de Treinos** - Importação/exportação rápida de templates
  - Packs pré-definidos (Iniciante, Intermediário, Avançado)
  - Importar/exportar em formato JSON
  - Compartilhar treinos com amigos
  - Onboarding mais rápido para novos usuários
- [ ] Backup e restauração de dados
- [ ] Integração com Apple Health (opcional)

---

## 💭 Vibecoding com IA

Este projeto foi desenvolvido através de **vibecoding** — usando IA (Claude Code) para acelerar drasticamente o processo de desenvolvimento, desde a idealização até a implementação.

**Como a IA acelerou o desenvolvimento:**

- 🤖 **Modelagem do banco** → Estrutura completa do SQLite em minutos
- 📋 **Planejamento de features** → Escopo detalhado gerado colaborativamente
- 🎯 **Arquitetura** → Decisões técnicas validadas e otimizadas
- 📝 **Documentação** → CLAUDE.md completo com todos os fluxos e telas
- ⚡ **Velocidade** → Da ideia à estrutura completa em horas, não semanas

**Princípios aplicados:**

- 🎯 Resolver um problema real (motivação ≠ treino)
- ⚡ Simplicidade técnica (SQLite local, sem backend)
- 🚀 Foco na experiência de uso (academia first)
- 🎨 Design intencional (legibilidade e rapidez)
- 🤖 IA como copiloto (acelerar sem perder qualidade)

---

## 📄 Licença

MIT

---

## 🤝 Contribuindo

Sinta-se livre para abrir issues ou PRs. Este é um projeto open source feito com ❤️ para a comunidade fitness.

---

**Feito com vibecoding + IA 🤖🌊**

_Da ideia à estrutura completa usando [Claude Code](https://claude.ai) como copiloto de desenvolvimento_
