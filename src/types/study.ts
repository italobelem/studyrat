export type NavSection =
  | 'inicio'
  | 'raiox'
  | 'calendario'
  | 'ano'
  | 'rotina'
  | 'editais'
  | 'revisoes'
  | 'erros'
  | 'anki'
  | 'comparativo';

export type TopicStatus = 'pendente' | 'estudado' | 'revisado' | 'dominado';

export interface TopicItem {
  id: string;
  code: string;
  title: string;
  status: TopicStatus;
  studiedAt?: string; // ISO date YYYY-MM-DD
  weekLabel?: string;
}

export interface Subject {
  id: string;
  name: string;
  topics: TopicItem[];
}

export interface Track {
  id: string;
  name: string;
  subtitle?: string;
  examDate?: string; // YYYY-MM-DD
  examConfirmed?: boolean;
  subjects: Subject[];
}

export type ReviewInterval = string; // Ex: 'D+1', 'D+7', 'D+15', 'D+30'

export interface ReviewItem {
  id: string;
  trackId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  interval: ReviewInterval;
  studiedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  durationMinutes: number;
  subjectName: string;
  topicTitle?: string;
  questionsTotal: number;
  questionsCorrect: number;
  questionsWrong: number;
  notes?: string;
}

export type DayRoutineMode = 'integral' | 'reduzida' | 'manutencao' | 'descanso';

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  type: 'pessoal' | 'prova' | 'simulado' | 'feriado' | 'google';
  title: string;
  note?: string;
  confirmed: boolean;
}

export interface RoutineSlot {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  description: string;
  hours: number;
  /** Dias da semana (0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb). Se omitido, vale para dias úteis (1-5). */
  days?: number[];
}

export interface NightStep {
  id: string;
  minutes: number;
  description: string;
}

export interface RoutineConfig {
  weekdayHours: number;
  saturdayHours: number;
  sundayHours: number;
  slots: RoutineSlot[];
  nightSteps: NightStep[];
  methodIdeas: { id: string; title: string; body: string }[];
}

export interface Milestone {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  confirmed: boolean;
}

export type YearPhaseType = 'base' | 'ciclo' | 'consolidacao' | 'reta_final' | 'pos_prova';

export interface YearMonthPlan {
  monthIndex: number; // 0-11
  year: number;
  weeks: YearPhaseType[];
  topicsTarget: number;
}

export type ErrorBox = string;

export interface ErrorBoxConfig {
  id: string;
  label: string;
}

export interface ErrorEntry {
  id: string;
  date: string; // YYYY-MM-DD
  subject: string;
  topic: string;
  itemRef: string;
  thought: string;
  correction: string;
  box: ErrorBox;
  trick?: string;
}

export interface AnkiCard {
  id: string;
  front: string;
  back: string;
  source: string;
  trap: string;
  type: 'pergunta' | 'lacuna' | 'certo_errado';
  subject: string;
  exported: boolean;
  createdAt: string;
}

export interface StudyState {
  userName: string;
  studyTitle: string;
  targetScore: number;
  activeTrackId: string;
  tracks: Track[];
  reviews: ReviewItem[];
  sessions: StudySession[];
  events: CalendarEvent[];
  dailyModes: Record<string, DayRoutineMode>;
  routine: RoutineConfig;
  milestones: Milestone[];
  yearPlan: YearMonthPlan[];
  errorBoxes?: ErrorBoxConfig[];
  errorTricks?: string[];
  errors: ErrorEntry[];
  ankiCards: AnkiCard[];
  /** Intervalos em dias para agendar revisões automáticas (ex: [1, 7, 30] ou [7, 15, 30]) */
  reviewIntervals?: number[];
  googleCalendarIcsUrl?: string;
  googleCalendarLastSync?: string;
}
