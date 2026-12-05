import React, { useMemo, useState } from 'react';
import { Clock, BookOpen, Calendar, Sparkles, ChevronLeft, ChevronRight, CalendarCheck2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { MONTHS_PT, daysUntilISO, formatLongDatePT, formatShortDatePT, toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { YearPhaseType } from '../types/study';

const PHASE_COLORS: Record<YearPhaseType, { bg: string; label: string }> = {
  base: { bg: 'bg-[#EDD8B0]', label: 'Fase 0 / Base' },
  ciclo: { bg: 'bg-[#E5B8C8]', label: 'Ciclo' },
  consolidacao: { bg: 'bg-[#C8DFD0]', label: 'Consolidação' },
  reta_final: { bg: 'bg-[#D6A575]', label: 'Reta final' },
  pos_prova: { bg: 'bg-[#D8CCE8]', label: 'Pós-prova' },
};

export const AnoPage: React.FC = () => {
  const { state, activeTrack } = useStudy();
  const today = toISODate();
  const currentYear = new Date().getFullYear();

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());

  // Descobre todos os anos presentes no histórico (sessões, revisões, eventos + ano atual e próximo)
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear + 1]);
    for (const s of state.sessions) {
      const y = Number(s.date.slice(0, 4));
      if (y >= 2020) years.add(y);
    }
    for (const r of state.reviews) {
      const y = Number((r.completedAt || r.dueDate).slice(0, 4));
      if (y >= 2020) years.add(y);
    }
    for (const e of state.events) {
      const y = Number(e.date.slice(0, 4));
      if (y >= 2020) years.add(y);
    }
    return Array.from(years).sort((a, b) => a - b);
  }, [state.sessions, state.reviews, state.events, currentYear]);

  const yearPrefix = `${selectedYear}-`;

  const yearSessions = state.sessions.filter((s) => s.date.startsWith(yearPrefix));
  const yearMinutes = yearSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const yearQuestions = yearSessions.reduce((acc, s) => acc + s.questionsTotal, 0);

  const yearReviewsCompleted = state.reviews.filter(
    (r) => r.completed && (r.completedAt || r.dueDate).startsWith(yearPrefix)
  ).length;
  const yearReviewsTotal = state.reviews.filter((r) => r.dueDate.startsWith(yearPrefix)).length;

  const allTopics = activeTrack?.subjects.flatMap((s) => s.topics) ?? [];
  const seenTopics = allTopics.filter((t) => t.status !== 'pendente').length;
  const seenPct = allTopics.length > 0 ? Math.round((seenTopics / allTopics.length) * 100) : 0;

  const upcomingEvents = state.events
    .filter((e) => e.date.startsWith(yearPrefix) && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextEvent = upcomingEvents[0];

  const yearExams = state.events
    .filter((e) => e.type === 'prova' && e.date.startsWith(yearPrefix))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Dados detalhados do mês selecionado dentro do ano selecionado
  const selectedMonthPrefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthSessions = state.sessions.filter((s) => s.date.startsWith(selectedMonthPrefix));
  const monthEvents = state.events.filter((e) => e.date.startsWith(selectedMonthPrefix));
  const monthReviewsDone = state.reviews.filter(
    (r) => r.completed && (r.completedAt || r.dueDate).startsWith(selectedMonthPrefix)
  ).length;
  const monthMinutes = monthSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`O ano · ${selectedYear}`}
        subtitle="Histórico anual preservado: alterne entre anos para acompanhar sua evolução mês a mês."
        ratImage="/rats/rat-year.jpg"
        ratAlt="Ratinho explorador do ano"
        action={
          <div className="inline-flex items-center gap-1 bg-white border border-[#F0DCE2] rounded-xl p-1">
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y - 1)}
              className="p-1.5 rounded-lg hover:bg-[#FAF0F3] text-[#7C636F] cursor-pointer"
              title="Ano anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-2 py-1 text-xs font-semibold text-[#3B2630] bg-transparent focus:outline-none cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
              {!availableYears.includes(selectedYear) && (
                <option value={selectedYear}>{selectedYear}</option>
              )}
            </select>
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y + 1)}
              className="p-1.5 rounded-lg hover:bg-[#FAF0F3] text-[#7C636F] cursor-pointer"
              title="Próximo ano"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        }
      />

      {/* Destaque de provas no ano selecionado com contagem regressiva (centralizado e consistente) */}
      {yearExams.length > 0 && (
        <div className="flex flex-wrap justify-center gap-4">
          {yearExams.map((exam) => {
            const daysLeft = daysUntilISO(exam.date, today);
            return (
              <div
                key={exam.id}
                className="w-full max-w-xl bg-white border border-[#F0DCE2] rounded-2xl px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FBF5E8] border border-[#EDD8B0] flex items-center justify-center text-[#9A7228] shrink-0">
                    <CalendarCheck2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9A7228]">
                      Prova em {selectedYear} · {exam.confirmed ? 'Confirmada' : 'Estimada'}
                    </div>
                    <div className="font-editorial text-base font-semibold text-[#3B2630] truncate">
                      {exam.title}
                    </div>
                    <div className="text-xs text-[#7C636F] capitalize">
                      {formatLongDatePT(exam.date)}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-center bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl px-4 py-2 min-w-24">
                  <div className="font-editorial text-xl font-bold text-[#9E4B6C] leading-none">
                    {daysLeft > 0 ? daysLeft : daysLeft === 0 ? 'Hoje!' : 'Realizada'}
                  </div>
                  {daysLeft > 0 && (
                    <div className="text-[10px] font-medium text-[#7C636F] mt-0.5">
                      {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4 Cards de resumo do ano selecionado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#C69B53]" /> Estudo em {selectedYear}
          </p>
          <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
            {yearMinutes >= 60
              ? `${(yearMinutes / 60).toFixed(1).replace('.', ',')} h`
              : `${yearMinutes} min`}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-0.5">
            {yearSessions.length} sessões · {yearQuestions} questões
          </p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#C69B53]" /> Edital ativo visto
          </p>
          <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
            {seenPct}%
          </div>
          <p className="text-[11px] text-[#7C636F] mt-0.5">
            {seenTopics} de {allTopics.length} itens
          </p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C69B53]" /> Revisões em {selectedYear}
          </p>
          <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
            {yearReviewsCompleted}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-0.5">
            de {yearReviewsTotal} agendadas no ano
          </p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#C69B53]" /> Próximo compromisso
          </p>
          {nextEvent ? (
            <>
              <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
                {formatShortDatePT(nextEvent.date)}
              </div>
              <p className="text-[11px] text-[#7C636F] truncate mt-0.5">{nextEvent.title}</p>
            </>
          ) : (
            <div className="text-xs text-[#7C636F] mt-2">
              Nenhum compromisso futuro em {selectedYear}.
            </div>
          )}
        </div>
      </div>

      {/* Mapa mês a mês */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630]">
            O ano de {selectedYear}, mês a mês
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#7C636F]">
            {Object.entries(PHASE_COLORS).map(([key, val]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${val.bg}`} />
                {val.label}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {MONTHS_PT.map((monthName, monthIdx) => {
            const plan = state.yearPlan[monthIdx];
            const mPrefix = `${selectedYear}-${String(monthIdx + 1).padStart(2, '0')}`;
            const mEvents = state.events.filter((e) => e.date.startsWith(mPrefix));
            const mEventsCount = mEvents.length;
            const hasExam = mEvents.some((e) => e.type === 'prova');
            const mMins = state.sessions
              .filter((s) => s.date.startsWith(mPrefix))
              .reduce((acc, s) => acc + s.durationMinutes, 0);
            const isSelected = selectedMonth === monthIdx;

            return (
              <button
                key={monthIdx}
                onClick={() => setSelectedMonth(monthIdx)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#9E4B6C] bg-[#FDF6F8]'
                    : hasExam
                    ? 'border-[#EDD8B0] bg-[#FBF5E8]/50 hover:bg-[#FBF5E8]'
                    : 'border-[#F0DCE2] bg-white hover:bg-[#FDF9FA]'
                }`}
              >
                <div className="flex items-baseline justify-between mb-2.5">
                  <span className="text-sm font-semibold text-[#3B2630]">{monthName}</span>
                  {hasExam ? (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#9E4B6C] text-white">
                      Prova
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#A68B97]">{selectedYear}</span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1 mb-2.5">
                  {(plan?.weeks ?? ['ciclo', 'ciclo', 'ciclo', 'ciclo']).map((phase, idx) => (
                    <div
                      key={idx}
                      className={`h-4 rounded ${PHASE_COLORS[phase].bg}`}
                      title={PHASE_COLORS[phase].label}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-[#7C636F]">
                  {mMins >= 60
                    ? `${(mMins / 60).toFixed(1).replace('.', ',')} h`
                    : `${mMins} min`}{' '}
                  · {mEventsCount} eventos
                </div>
              </button>
            );
          })}
        </div>

        {/* Resumo histórico do mês clicado */}
        <div className="pt-4 border-t border-[#FAF0F3] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-semibold text-[#3B2630]">
              {MONTHS_PT[selectedMonth]} de {selectedYear}:
            </span>{' '}
            <span className="text-[#7C636F]">
              {monthMinutes >= 60
                ? `${(monthMinutes / 60).toFixed(1).replace('.', ',')} h estudadas`
                : `${monthMinutes} min estudados`}{' '}
              · {monthSessions.length} sessões · {monthReviewsDone} revisões concluídas ·{' '}
              {monthEvents.length} compromissos
            </span>
          </div>
          {selectedYear < currentYear && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#FBF5E8] text-[#9A7228] text-[11px] font-medium">
              Histórico preservado
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
