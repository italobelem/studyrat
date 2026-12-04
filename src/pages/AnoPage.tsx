import React, { useState } from 'react';
import { Clock, BookOpen, Calendar, Sparkles } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { MONTHS_PT, formatShortDatePT, toISODate } from '../lib/dateUtils';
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
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());

  const allTopics = activeTrack?.subjects.flatMap((s) => s.topics) ?? [];
  const seenTopics = allTopics.filter((t) => t.status !== 'pendente').length;
  const seenPct = allTopics.length > 0 ? Math.round((seenTopics / allTopics.length) * 100) : 0;

  const totalMinutes = state.sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const weeklyTargetHours =
    state.routine.weekdayHours * 5 + state.routine.saturdayHours + state.routine.sundayHours;

  const upcomingEvents = state.events
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextEvent = upcomingEvents[0];

  const currentYear = new Date().getFullYear();

  return (
    <div className="space-y-6">
      <PageHeader
        title="O ano"
        subtitle={`O mapa de ${currentYear}, mês a mês, e os números que importam.`}
        ratImage="/rats/rat-year.jpg"
        ratAlt="Ratinho explorador do ano"
      />

      {/* 4 Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#C69B53]" /> Horas registradas
          </p>
          <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
            {totalMinutes >= 60
              ? `${(totalMinutes / 60).toFixed(1).replace('.', ',')} h`
              : `${totalMinutes} min`}{' '}
            <span className="text-xs font-sans font-normal text-[#7C636F]">
              / {weeklyTargetHours.toFixed(1).replace('.', ',')} h sem.
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#C69B53]" /> Edital visto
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
            <Sparkles className="w-3.5 h-3.5 text-[#C69B53]" /> Revisões concluídas
          </p>
          <div className="font-editorial text-2xl font-semibold text-[#3B2630] mt-1">
            {state.reviews.filter((r) => r.completed).length}
          </div>
          <p className="text-[11px] text-[#7C636F] mt-0.5">
            de {state.reviews.length} agendadas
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
            <div className="text-xs text-[#7C636F] mt-2">Nenhum compromisso futuro.</div>
          )}
        </div>
      </div>

      {/* Mapa mês a mês */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630]">
            O ano de {currentYear}, mês a mês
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
          {state.yearPlan.map((m) => {
            const monthEvents = state.events.filter((e) => {
              const [y, mo] = e.date.split('-').map(Number);
              return y === m.year && mo - 1 === m.monthIndex;
            }).length;
            const isSelected = selectedMonth === m.monthIndex;

            return (
              <button
                key={m.monthIndex}
                onClick={() => setSelectedMonth(m.monthIndex)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#9E4B6C] bg-[#FDF6F8]'
                    : 'border-[#F0DCE2] bg-white hover:bg-[#FDF9FA]'
                }`}
              >
                <div className="flex items-baseline justify-between mb-2.5">
                  <span className="text-sm font-semibold text-[#3B2630]">
                    {MONTHS_PT[m.monthIndex]}
                  </span>
                  <span className="text-[10px] text-[#A68B97]">{m.year}</span>
                </div>
                <div className="grid grid-cols-4 gap-1 mb-2.5">
                  {m.weeks.map((phase, idx) => (
                    <div
                      key={idx}
                      className={`h-4 rounded ${PHASE_COLORS[phase].bg}`}
                      title={PHASE_COLORS[phase].label}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-[#7C636F]">
                  {m.weeks.length} sem. · {m.topicsTarget} tópicos · {monthEvents} eventos
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
