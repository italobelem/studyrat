import type { ErrorBoxConfig, StudyState } from '../types/study';
import { addDaysISO, toISODate } from './dateUtils';

export const DEFAULT_ERROR_BOXES: ErrorBoxConfig[] = [
  { id: '1', label: '1 · não sabia' },
  { id: '2', label: '2 · li errado' },
  { id: '3', label: '3 · a banca enganou' },
];

export const DEFAULT_ERROR_TRICKS: string[] = [
  'Trocou quem faz',
  'Trocou prazo ou número',
  'Palavra absoluta ou exceção virando regra',
  'Inverteu ou tirou requisito',
  'Trocou instituto parecido',
  'Contrariou a jurisprudência',
  'Acrescentou o que a lei não diz',
];

export function createInitialState(userName = 'Estudante'): StudyState {
  const today = toISODate();
  const currentYear = new Date().getFullYear();

  return {
    userName,
    studyTitle: `Guia de Estudos ${currentYear}`,
    targetScore: 85,
    activeTrackId: 'track-principal',
    tracks: [
      {
        id: 'track-principal',
        name: 'Trilha Principal',
        subtitle: 'Edital base personalizável (edite ou importe um PDF)',
        examDate: addDaysISO(today, 150),
        examConfirmed: false,
        subjects: [
          {
            id: 'sub-port',
            name: 'Língua Portuguesa',
            topics: [
              { id: 't-p1', code: '1', title: 'Compreensão e interpretação de textos', status: 'pendente' },
              { id: 't-p2', code: '2', title: 'Classes de palavras e emprego', status: 'pendente' },
              { id: 't-p3', code: '3', title: 'Sintaxe da oração e do período (coordenação e subordinação)', status: 'pendente' },
              { id: 't-p4', code: '4', title: 'Concordância verbal e nominal', status: 'pendente' },
              { id: 't-p5', code: '5', title: 'Regência verbal, nominal e crase', status: 'pendente' },
            ],
          },
          {
            id: 'sub-const',
            name: 'Direito Constitucional',
            topics: [
              { id: 't-c1', code: '1', title: 'Constituição: conceito, classificação e poder constituinte', status: 'pendente' },
              { id: 't-c2', code: '2', title: 'Princípios fundamentais', status: 'pendente' },
              { id: 't-c3', code: '3', title: 'Direitos e garantias fundamentais', status: 'pendente' },
              { id: 't-c4', code: '4', title: 'Organização político-administrativa do Estado', status: 'pendente' },
              { id: 't-c5', code: '5', title: 'Controle de constitucionalidade', status: 'pendente' },
            ],
          },
          {
            id: 'sub-adm',
            name: 'Direito Administrativo',
            topics: [
              { id: 't-a1', code: '1', title: 'Estado, administração pública, regime jurídico e princípios', status: 'pendente' },
              { id: 't-a2', code: '2', title: 'Atos administrativos: conceito, requisitos, atributos e extinção', status: 'pendente' },
              { id: 't-a3', code: '3', title: 'Poderes administrativos', status: 'pendente' },
              { id: 't-a4', code: '4', title: 'Licitações e contratos administrativos (Lei 14.133/2021)', status: 'pendente' },
            ],
          },
          {
            id: 'sub-rlm',
            name: 'Raciocínio Lógico',
            topics: [
              { id: 't-r1', code: '1', title: 'Estruturas lógicas e tabela-verdade', status: 'pendente' },
              { id: 't-r2', code: '2', title: 'Equivalências e negações lógicas', status: 'pendente' },
              { id: 't-r3', code: '3', title: 'Análise combinatória e probabilidade', status: 'pendente' },
            ],
          },
        ],
      },
      {
        id: 'track-secundaria',
        name: 'Trilha Secundária (Comparativo)',
        subtitle: 'Adicione um segundo edital para comparar matérias',
        examDate: addDaysISO(today, 210),
        examConfirmed: false,
        subjects: [
          {
            id: 'sub2-port',
            name: 'Língua Portuguesa',
            topics: [
              { id: 't2-p1', code: '1', title: 'Compreensão e interpretação de textos', status: 'pendente' },
              { id: 't2-p2', code: '2', title: 'Redação oficial', status: 'pendente' },
            ],
          },
          {
            id: 'sub2-const',
            name: 'Direito Constitucional',
            topics: [
              { id: 't2-c1', code: '1', title: 'Princípios fundamentais', status: 'pendente' },
              { id: 't2-c2', code: '2', title: 'Direitos e garantias fundamentais', status: 'pendente' },
            ],
          },
          {
            id: 'sub2-info',
            name: 'Informática',
            topics: [
              { id: 't2-i1', code: '1', title: 'Segurança da informação e redes', status: 'pendente' },
              { id: 't2-i2', code: '2', title: 'Planilhas e editores de texto', status: 'pendente' },
            ],
          },
        ],
      },
    ],
    reviews: [],
    sessions: [],
    events: [
      {
        id: 'ev-1',
        date: addDaysISO(today, 14),
        startTime: '09:00',
        endTime: '13:00',
        type: 'simulado',
        title: 'Primeiro simulado diagnóstico',
        note: 'Mapear ponto de partida sem consulta.',
        confirmed: false,
      },
    ],
    dailyModes: {},
    routine: {
      weekdayHours: 3.5,
      saturdayHours: 4,
      sundayHours: 2.5,
      slots: [
        {
          id: 'slot-1',
          startTime: '07:00',
          endTime: '07:30',
          title: 'Revisão / Anki',
          description: 'Zerar as revisões do dia antes de abrir redes sociais.',
          hours: 0.5,
        },
        {
          id: 'slot-2',
          startTime: '19:30',
          endTime: '21:30',
          title: 'Bloco principal de teoria + questões',
          description: 'Foco em um tópico do edital por sessão, sempre fechando com questões.',
          hours: 2,
        },
        {
          id: 'slot-3',
          startTime: '21:45',
          endTime: '22:45',
          title: 'Caderno de erros e revisão ativa',
          description: 'Registrar o que errou e criar cards dos pontos críticos.',
          hours: 1,
        },
      ],
      nightSteps: [
        { id: 'ns-1', minutes: 10, description: 'Responder 5 questões rápidas sobre o tópico antes de ler a teoria.' },
        { id: 'ns-2', minutes: 40, description: 'Estudar a fonte principal (lei seca, resumo ou aula) marcando exceções.' },
        { id: 'ns-3', minutes: 20, description: 'Resolver bateria de questões focadas no tópico estudado.' },
        { id: 'ns-4', minutes: 15, description: 'Anotar erros no Caderno de Erros e agendar revisões D+1, D+7 e D+30.' },
      ],
      methodIdeas: [
        {
          id: 'm1',
          title: '1. Constância vence maratona',
          body: 'Três horas bem feitas todos os dias rendem muito mais do que doze horas esporádicas.',
        },
        {
          id: 'm2',
          title: '2. Puxar da memória',
          body: 'Antes de conferir a resposta, force a lembrança ativa. O tópico volta em D+1, D+7 e D+30.',
        },
        {
          id: 'm3',
          title: '3. Questão antes da teoria',
          body: 'Errar algumas questões antes de ler mostra exatamente onde prestar atenção no conteúdo.',
        },
        {
          id: 'm4',
          title: '4. Erro em três caixas',
          body: 'Não sabia: volte à fonte. Leu errado: treine o comando. A banca enganou: anote a armadilha.',
        },
        {
          id: 'm5',
          title: '5. Dados honestos',
          body: 'O painel só mostra o que você realmente registrou. Sem números inventados, o diagnóstico é real.',
        },
        {
          id: 'm6',
          title: '6. Replanejamento sem culpa',
          body: 'Perdeu um dia? Ajuste a rotina para o modo reduzido ou manutenção e redistribua sem sobrecarregar.',
        },
      ],
    },
    milestones: [
      { id: 'ms-1', title: 'Fechar Fase 0 (base e edital)', date: addDaysISO(today, 21), confirmed: false },
      { id: 'ms-2', title: 'Primeiro simulado completo', date: addDaysISO(today, 45), confirmed: false },
      { id: 'ms-3', title: 'Semana de consolidação', date: addDaysISO(today, 90), confirmed: false },
      { id: 'ms-4', title: 'Data alvo da prova', date: addDaysISO(today, 150), confirmed: false },
    ],
    yearPlan: Array.from({ length: 12 }, (_, idx) => {
      let phase: 'base' | 'ciclo' | 'consolidacao' | 'reta_final' | 'pos_prova' = 'ciclo';
      if (idx === 0) phase = 'base';
      else if (idx === 4 || idx === 8) phase = 'consolidacao';
      else if (idx === 10) phase = 'reta_final';
      else if (idx === 11) phase = 'pos_prova';

      return {
        monthIndex: idx,
        year: currentYear,
        weeks: [phase, phase, phase, phase],
        topicsTarget: idx === 0 ? 12 : 24,
      };
    }),
    errorBoxes: DEFAULT_ERROR_BOXES,
    reviewIntervals: [1, 7, 30],
    errors: [],
    ankiCards: [],
  };
}
