import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  BookOpen,
  Play,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatLongDatePT, toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { NavSection } from '../types/study';

interface RaioXPageProps {
  onNavigate: (section: NavSection) => void;
  onOpenSession: () => void;
}

const SUBJECT_PALETTE = [
  { bar: '#9E4B6C', softBg: '#F6E2E9', text: '#863B59' }, // Rosa antigo
  { bar: '#C69B53', softBg: '#FBF5E8', text: '#9A7228' }, // Dourado suave
  { bar: '#5F8D73', softBg: '#EAF5EE', text: '#2F6F47' }, // Verde sálvia
  { bar: '#7B68A8', softBg: '#EFEAF8', text: '#5B4787' }, // Lavanda
  { bar: '#C97B63', softBg: '#FCEEE9', text: '#9E4F38' }, // Terracota pastel
  { bar: '#5C7FA3', softBg: '#EBF2F8', text: '#3B5C7E' }, // Azul ardósia
  { bar: '#B85D85', softBg: '#FBEAF1', text: '#8E3A5F' }, // Framboesa suave
  { bar: '#8B8D55', softBg: '#F4F4E6', text: '#636535' }, // Oliva claro
  { bar: '#4E8A8A', softBg: '#E9F4F4', text: '#2F6868' }, // Petróleo suave
  { bar: '#A8745B', softBg: '#F7EFEA', text: '#7D503A' }, // Caramelo rosado
];

function getSubjectColor(index: number) {
  return SUBJECT_PALETTE[index % SUBJECT_PALETTE.length];
}

function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}min` : `${h}h`;
  }
  return `${minutes} min`;
}

export const RaioXPage: React.FC<RaioXPageProps> = ({ onNavigate, onOpenSession }) => {
  const { state, activeTrack, updateTargetScore } = useStudy();
  const [selectedSubjectName, setSelectedSubjectName] = useState<string | null>(null);
  const today = toISODate();

  const totalQuestions = state.sessions.reduce((acc, s) => acc + s.questionsTotal, 0);
  const totalCorrect = state.sessions.reduce((acc, s) => acc + s.questionsCorrect, 0);
  const totalWrong = state.sessions.reduce((acc, s) => acc + s.questionsWrong, 0);
  const netPct =
    totalQuestions > 0 ? Math.round(((totalCorrect - totalWrong) / totalQuestions) * 100) : null;

  const dueReviews = state.reviews.filter((r) => r.dueDate <= today);
  const completedDueReviews = dueReviews.filter((r) => r.completed).length;
  const reviewsOnTimePct =
    dueReviews.length > 0 ? Math.round((completedDueReviews / dueReviews.length) * 100) : null;

  const allTopics = activeTrack?.subjects.flatMap((s) => s.topics) ?? [];
  const masteredCount = allTopics.filter((t) => t.status === 'dominado').length;

  // Reúne matérias do edital ativo + quaisquer matérias extras que tenham sessões registradas
  const subjectNamesSet = new Set<string>((activeTrack?.subjects ?? []).map((s) => s.name));
  for (const ses of state.sessions) {
    subjectNamesSet.add(ses.subjectName);
  }
  const allSubjectNames = Array.from(subjectNamesSet);

  const subjectStats = allSubjectNames.map((name, idx) => {
    const subSessions = state.sessions.filter((s) => s.subjectName === name);
    const qTotal = subSessions.reduce((acc, s) => acc + s.questionsTotal, 0);
    const qCorrect = subSessions.reduce((acc, s) => acc + s.questionsCorrect, 0);
    const qWrong = subSessions.reduce((acc, s) => acc + s.questionsWrong, 0);
    const minutes = subSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const overdue = state.reviews.filter(
      (r) => !r.completed && r.subjectName === name && r.dueDate < today
    ).length;

    return {
      name,
      color: getSubjectColor(idx),
      sessions: subSessions,
      qTotal,
      qCorrect,
      qWrong,
      minutes,
      accuracy: qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : null,
      overdue,
    };
  });

  // Tela detalhada da matéria selecionada
  const selectedStat = selectedSubjectName
    ? subjectStats.find((s) => s.name === selectedSubjectName) ?? null
    : null;

  if (selectedStat) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedSubjectName(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF0F3] border border-[#F0DCE2] text-xs font-medium text-[#3B2630] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar ao Raio-X
          </button>

          <button
            type="button"
            onClick={onOpenSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Nova sessão de estudos
          </button>
        </div>

        {/* Cabeçalho colorido da matéria */}
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span
              className="w-4 h-12 rounded-full shrink-0"
              style={{ backgroundColor: selectedStat.color.bar }}
            />
            <div>
              <span
                className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1"
                style={{
                  backgroundColor: selectedStat.color.softBg,
                  color: selectedStat.color.text,
                }}
              >
                Histórico de sessões
              </span>
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#3B2630]">
                {selectedStat.name}
              </h1>
            </div>
          </div>

          <div className="text-right">
            <div className="font-editorial text-3xl font-semibold text-[#3B2630]">
              {selectedStat.accuracy !== null ? `${selectedStat.accuracy}%` : '—'}
            </div>
            <div className="text-xs text-[#7C636F]">aproveitamento geral</div>
          </div>
        </div>

        {/* 4 KPIs da matéria */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
            <p className="text-xs text-[#7C636F]">Tempo estudado</p>
            <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
              {formatDuration(selectedStat.minutes)}
            </div>
            <p className="text-[11px] text-[#7C636F] mt-0.5">
              {selectedStat.sessions.length}{' '}
              {selectedStat.sessions.length === 1 ? 'sessão' : 'sessões'}
            </p>
          </div>
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
            <p className="text-xs text-[#7C636F]">Questões feitas</p>
            <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
              {selectedStat.qTotal}
            </div>
            <p className="text-[11px] text-[#7C636F] mt-0.5">no total registrado</p>
          </div>
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
            <p className="text-xs text-[#7C636F]">Certas</p>
            <div className="font-editorial text-2xl font-semibold text-[#2F6F47] mt-1">
              {selectedStat.qCorrect}
            </div>
            <p className="text-[11px] text-[#7C636F] mt-0.5">acertos</p>
          </div>
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
            <p className="text-xs text-[#7C636F]">Erradas</p>
            <div className="font-editorial text-2xl font-semibold text-[#9E3B52] mt-1">
              {selectedStat.qWrong}
            </div>
            <p className="text-[11px] text-[#7C636F] mt-0.5">erros</p>
          </div>
        </div>

        {/* Lista expandida de sessões */}
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
            Sessões registradas ({selectedStat.sessions.length})
          </h2>

          {selectedStat.sessions.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-[#7C636F]">
                Nenhuma sessão de estudo registrada para <strong>{selectedStat.name}</strong> ainda.
              </p>
              <button
                type="button"
                onClick={onOpenSession}
                className="px-4 py-2 rounded-xl bg-[#FAF0F3] hover:bg-[#F6E2E9] text-[#3B2630] border border-[#F0DCE2] text-xs font-medium cursor-pointer"
              >
                Registrar primeira sessão
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedStat.sessions.map((ses) => {
                const sesPct =
                  ses.questionsTotal > 0
                    ? Math.round((ses.questionsCorrect / ses.questionsTotal) * 100)
                    : null;
                return (
                  <div
                    key={ses.id}
                    className="p-4 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C636F]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#3B2630] capitalize">
                          <Calendar className="w-3.5 h-3.5 text-[#C69B53]" />
                          {formatLongDatePT(ses.date)}
                        </span>
                        {ses.time && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#F0DCE2] text-[11px]">
                            às {ses.time}
                          </span>
                        )}
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium"
                          style={{
                            backgroundColor: selectedStat.color.softBg,
                            color: selectedStat.color.text,
                          }}
                        >
                          <Clock className="w-3 h-3" />
                          {formatDuration(ses.durationMinutes)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-sm font-medium text-[#3B2630]">
                        <BookOpen className="w-3.5 h-3.5 text-[#9E4B6C] shrink-0" />
                        <span>{ses.topicTitle || 'Estudo geral da matéria'}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-[#F0DCE2] text-[#3B2630] font-medium">
                        {ses.questionsTotal} {ses.questionsTotal === 1 ? 'questão' : 'questões'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF5EE] text-[#2F6F47] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {ses.questionsCorrect} certas
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FCEEEF] text-[#9E3B52] font-medium">
                        <XCircle className="w-3.5 h-3.5" />
                        {ses.questionsWrong} erradas
                      </span>
                      {sesPct !== null && (
                        <span
                          className="px-2.5 py-1 rounded-lg font-semibold"
                          style={{
                            backgroundColor: selectedStat.color.softBg,
                            color: selectedStat.color.text,
                          }}
                        >
                          {sesPct}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Raio-X"
        subtitle="Como você está indo, só com o que você registrou — clique em qualquer matéria para ver todas as sessões."
        ratImage="/rats/rat-detective.jpg"
        ratAlt="Ratinho detetive analisando dados"
      />

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Itens registrados</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {totalQuestions}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">questões nas sessões</p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Líquido geral</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {netPct !== null ? `${netPct}%` : '—'}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">certos menos errados, sobre o total</p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Revisões em dia</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {reviewsOnTimePct !== null ? `${reviewsOnTimePct}%` : '—'}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">
            {dueReviews.length > 0
              ? `${completedDueReviews} de ${dueReviews.length} que já venceram`
              : 'nenhuma revisão vencida ainda'}
          </p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Dominado</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {masteredCount} de {allTopics.length}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">itens do edital ativo</p>
        </div>
      </div>

      {/* Grid inferior */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Meta de prova + barras coloridas por matéria */}
        <div className="lg:col-span-7 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
              Meta: {state.targetScore}% da prova
            </h2>
            <div className="flex items-center gap-2 text-xs text-[#7C636F]">
              <label htmlFor="targetScore">Ajustar meta:</label>
              <input
                id="targetScore"
                type="number"
                min={50}
                max={100}
                value={state.targetScore}
                onChange={(e) => updateTargetScore(Number(e.target.value))}
                className="w-16 px-2 py-1 bg-[#FDF6F8] border border-[#F0DCE2] rounded-lg text-center text-[#3B2630]"
              />
              <span>%</span>
            </div>
          </div>

          {totalQuestions === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#7C636F] leading-relaxed">
                Ainda não há questões registradas. Registre suas sessões de estudo anotando certos e
                errados ao final de cada bloco.
              </p>
              <button
                onClick={onOpenSession}
                className="px-4 py-2 rounded-xl bg-[#FAF0F3] hover:bg-[#F6E2E9] text-[#3B2630] border border-[#F0DCE2] text-xs font-medium cursor-pointer"
              >
                Registrar primeira sessão de questões
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-[#7C636F]">
                Aproveitamento bruto atual:{' '}
                <strong className="text-[#3B2630]">
                  {Math.round((totalCorrect / totalQuestions) * 100)}%
                </strong>{' '}
                ({totalCorrect} acertos em {totalQuestions} questões). Clique em uma matéria para
                ver as sessões detalhadas:
              </p>
              <div className="space-y-2.5 pt-2">
                {subjectStats
                  .filter((s) => s.sessions.length > 0)
                  .map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setSelectedSubjectName(s.name)}
                      className="w-full text-left p-3 rounded-xl hover:bg-[#FDF6F8] border border-transparent hover:border-[#F0DCE2] transition-colors cursor-pointer group space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 font-semibold text-[#3B2630] truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: s.color.bar }}
                          />
                          <span className="truncate group-hover:text-[#9E4B6C] transition-colors">
                            {s.name}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5 text-[#7C636F] shrink-0">
                          <span>
                            {s.accuracy !== null ? `${s.accuracy}%` : '—'} ({s.qTotal} questões ·{' '}
                            {formatDuration(s.minutes)})
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#CBB3BD] group-hover:text-[#9E4B6C]" />
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#FAF0F3] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${s.accuracy ?? 0}%`,
                            backgroundColor: s.color.bar,
                          }}
                        />
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* O que fazer agora */}
        <div className="lg:col-span-5 bg-white border border-[#F0DCE2] rounded-2xl p-6">
          <h2 className="font-editorial text-xl font-semibold text-[#3B2630] mb-4">
            O que fazer agora
          </h2>
          <div className="divide-y divide-[#FAF0F3]">
            {subjectStats.slice(0, 6).map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => setSelectedSubjectName(s.name)}
                className="w-full py-3 first:pt-0 last:pb-0 text-left flex items-start justify-between gap-2 group cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#3B2630] group-hover:text-[#9E4B6C] transition-colors">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: s.color.bar }}
                    />
                    <span className="truncate">
                      {s.overdue > 0
                        ? `${s.overdue} revisões atrasadas de ${s.name}`
                        : `Registre questões de ${s.name}`}
                    </span>
                  </div>
                  <p className="text-xs text-[#7C636F] mt-0.5 pl-4">
                    {s.overdue > 0
                      ? 'Priorize zerar essas revisões antes de avançar em conteúdo novo.'
                      : s.qTotal === 0
                      ? 'Nenhum item registrado ainda. Ao terminar a sessão, anote certos e errados.'
                      : `${s.qTotal} questões registradas até agora (${s.accuracy}% de acerto).`}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#D8BCC6] group-hover:text-[#9E4B6C] mt-0.5 shrink-0" />
              </button>
            ))}
          </div>

          <button
            onClick={() => onNavigate('revisoes')}
            className="mt-4 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF0F3] border border-[#F0DCE2] text-xs font-medium text-[#3B2630] cursor-pointer"
          >
            Ajustar o plano
          </button>
        </div>
      </div>
    </div>
  );
};
