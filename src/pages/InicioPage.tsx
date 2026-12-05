import React, { useState } from 'react';
import { Clock, Target, Layers, Play, Calendar as CalendarIcon, CheckCircle2, Circle, Pencil, Check } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  formatLongDatePT,
  formatShortDatePT,
  getCurrentWeekDays,
  getGreeting,
  parseISODate,
  toISODate,
} from '../lib/dateUtils';
import type { NavSection } from '../types/study';

interface InicioPageProps {
  onNavigate: (section: NavSection) => void;
  onOpenSession: () => void;
}

export const InicioPage: React.FC<InicioPageProps> = ({ onNavigate, onOpenSession }) => {
  const { state, activeTrack, toggleReviewCompleted, updateUserName } = useStudy();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(state.userName);
  const today = toISODate();
  const weekDays = getCurrentWeekDays(today);

  const allTopics = activeTrack?.subjects.flatMap((s) => s.topics) ?? [];
  const totalTopics = allTopics.length;
  const seenTopics = allTopics.filter((t) => t.status !== 'pendente').length;
  const masteredTopics = allTopics.filter((t) => t.status === 'dominado').length;
  const seenPct = totalTopics > 0 ? Math.round((seenTopics / totalTopics) * 100) : 0;
  const masteredPct = totalTopics > 0 ? Math.round((masteredTopics / totalTopics) * 100) : 0;

  const totalMinutes = state.sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const totalHoursLabel =
    totalMinutes >= 60
      ? `${(totalMinutes / 60).toFixed(1).replace('.', ',')} h`
      : `${totalMinutes} min`;

  const totalQuestions = state.sessions.reduce((acc, s) => acc + s.questionsTotal, 0);
  const totalCorrect = state.sessions.reduce((acc, s) => acc + s.questionsCorrect, 0);
  const accuracyPct =
    totalQuestions > 0 ? `${Math.round((totalCorrect / totalQuestions) * 100)}%` : '—';

  const todayReviews = state.reviews.filter((r) => !r.completed && r.dueDate <= today);
  const visibleReviews = todayReviews.slice(0, 3);
  const extraReviewsCount = Math.max(0, todayReviews.length - 3);

  const todayWeekday = parseISODate(today).getDay();
  const todaySlots = state.routine.slots
    .filter((slot) =>
      (slot.days && slot.days.length > 0 ? slot.days : [1, 2, 3, 4, 5]).includes(todayWeekday)
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Coluna principal */}
      <div className="xl:col-span-8 space-y-6">
        {/* Saudação integrada com mascote */}
        <div className="bg-gradient-to-r from-[#FAF0F3] via-[#FDF6F8] to-white border border-[#F0DCE2] rounded-2xl px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9A7228] mb-1">
              {formatLongDatePT(today)}
            </p>
            {editingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (nameDraft.trim()) updateUserName(nameDraft.trim());
                  setEditingName(false);
                }}
                className="flex items-center gap-2"
              >
                <span className="font-editorial text-2xl sm:text-3xl font-semibold text-[#3B2630]">
                  {getGreeting()},
                </span>
                <input
                  type="text"
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="font-editorial text-2xl sm:text-3xl font-semibold text-[#3B2630] bg-white border border-[#EDD8B0] rounded-xl px-2.5 py-0.5 w-48 focus:outline-none focus:border-[#9E4B6C]"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded-lg bg-[#9E4B6C] text-white cursor-pointer"
                  title="Salvar nome"
                >
                  <Check className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 group">
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#3B2630]">
                  {getGreeting()}, {state.userName}.
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(state.userName);
                    setEditingName(true);
                  }}
                  className="p-1.5 rounded-lg text-[#B89CA8] hover:text-[#9E4B6C] hover:bg-[#FAF0F3] cursor-pointer"
                  title="Alterar seu nome"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-sm text-[#7C636F] mt-1">
              {activeTrack ? activeTrack.name : 'Nenhuma trilha ativa'}
            </p>
          </div>
          <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
            <img
              src="/rats/rat-mascot.jpg"
              alt="Ratinho StudyRat"
              className="w-full h-full object-contain mix-blend-multiply select-none"
            />
          </div>
        </div>

        {/* Progresso do edital */}
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6">
          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-xs font-medium text-[#7C636F]">
                {activeTrack ? activeTrack.name : 'Edital ativo'}
              </p>
              <div className="font-editorial text-4xl font-semibold text-[#3B2630] mt-0.5">
                {seenPct}%
              </div>
            </div>
            <p className="text-xs text-[#7C636F]">
              {seenTopics} de {totalTopics} itens vistos
            </p>
          </div>

          <div className="h-2 w-full bg-[#FAF0F3] rounded-full overflow-hidden mb-5">
            <div
              className="h-full bg-[#9E4B6C] rounded-full transition-all duration-300"
              style={{ width: `${seenPct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#F6E8EC]">
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#C69B53] mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#3B2630]">{totalHoursLabel}</div>
                <div className="text-[11px] text-[#7C636F]">de estudo registrado</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Target className="w-4 h-4 text-[#C69B53] mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#3B2630]">{accuracyPct}</div>
                <div className="text-[11px] text-[#7C636F]">
                  {totalQuestions > 0 ? `${totalQuestions} questões` : 'registre questões'}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Layers className="w-4 h-4 text-[#C69B53] mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#3B2630]">{masteredPct}%</div>
                <div className="text-[11px] text-[#7C636F]">de domínio</div>
              </div>
            </div>
          </div>
        </div>

        {/* Seu plano de hoje */}
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
              Seu plano de hoje
            </h2>
            <span className="text-xs text-[#7C636F]">
              {todayReviews.length} {todayReviews.length === 1 ? 'revisão' : 'revisões'} ·{' '}
              {todaySlots.length} {todaySlots.length === 1 ? 'bloco' : 'blocos'}
            </span>
          </div>

          <div className="space-y-3">
            {visibleReviews.map((rev) => (
              <div
                key={rev.id}
                className="flex items-start justify-between gap-3 py-2 border-b border-[#FAF0F3] last:border-0"
              >
                <button
                  onClick={() => toggleReviewCompleted(rev.id)}
                  className="flex items-start gap-3 text-left group cursor-pointer"
                >
                  {rev.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#9E4B6C] mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#D8BCC6] group-hover:text-[#9E4B6C] mt-0.5 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-medium text-[#3B2630]">
                      Revisão {rev.interval}
                    </div>
                    <div className="text-xs text-[#7C636F]">
                      {rev.topicTitle} · {rev.subjectName}
                    </div>
                  </div>
                </button>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FBF5E8] text-[#9A7228] border border-[#EDD8B0] shrink-0">
                  revisão
                </span>
              </div>
            ))}

            {extraReviewsCount > 0 && (
              <button
                onClick={() => onNavigate('revisoes')}
                className="text-xs text-[#9E4B6C] hover:underline font-medium cursor-pointer"
              >
                + mais {extraReviewsCount} revisões pendentes
              </button>
            )}

            {todaySlots.length === 0 && visibleReviews.length === 0 && (
              <p className="text-xs text-[#7C636F] py-2">
                Nenhum bloco ou revisão agendado para hoje.
              </p>
            )}

            {todaySlots.map((slot) => (
              <div
                key={slot.id}
                className="flex items-start justify-between gap-3 py-2 border-b border-[#FAF0F3] last:border-0"
              >
                <div className="flex items-start gap-3">
                  <Circle className="w-4 h-4 text-[#E6CED7] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-[#3B2630]">{slot.title}</div>
                    <div className="text-xs text-[#7C636F]">{slot.description}</div>
                  </div>
                </div>
                <span className="text-xs text-[#7C636F] shrink-0">
                  {slot.startTime}–{slot.endTime}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenSession}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Iniciar sessão de estudos
            </button>
            <button
              onClick={() => onNavigate('calendario')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF0F3] text-[#3B2630] border border-[#F0DCE2] text-sm font-medium transition-colors cursor-pointer"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-[#9A7228]" />
              Ver calendário
            </button>
          </div>

          <div className="mt-3">
            <button
              onClick={() => onNavigate('rotina')}
              className="text-xs text-[#9E4B6C] hover:underline cursor-pointer"
            >
              Dia apertado? Ajustar a rotina
            </button>
          </div>
        </div>
      </div>

      {/* Coluna lateral direita */}
      <div className="xl:col-span-4 space-y-5">
        {/* Semana atual */}
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-base font-semibold text-[#3B2630]">
              Semana atual
            </h3>
            <button
              onClick={() => onNavigate('calendario')}
              className="text-xs text-[#9E4B6C] hover:underline cursor-pointer"
            >
              Ver planejamento →
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {weekDays.map((d) => (
              <div
                key={d.iso}
                className={`py-2 rounded-xl border ${
                  d.isToday
                    ? 'bg-[#F6E2E9] border-[#E8C5D2] text-[#3B2630] font-semibold'
                    : 'bg-transparent border-transparent text-[#7C636F]'
                }`}
              >
                <div className="text-[10px] tracking-wide">{d.label}</div>
                <div className="text-sm mt-0.5">{d.dayNum}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Companheiro StudyRat */}
        <div className="bg-gradient-to-br from-[#FDF6F8] to-white border border-[#F0DCE2] rounded-2xl p-5 flex items-center gap-4">
          <div className="w-24 h-24 shrink-0 flex items-center justify-center">
            <img
              src="/rats/rat-focus.jpg"
              alt="Ratinho focado nos estudos"
              className="w-full h-full object-contain mix-blend-multiply select-none"
            />
          </div>
          <div className="min-w-0">
            <h3 className="font-editorial text-sm font-semibold text-[#3B2630]">
              Foco constante
            </h3>
            <p className="text-xs text-[#7C636F] mt-0.5 leading-relaxed">
              Um bloco de cada vez. Seu ratinho de estudos guarda seu progresso!
            </p>
          </div>
        </div>

        {/* Próximos marcos */}
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-base font-semibold text-[#3B2630]">
              Próximos marcos
            </h3>
            <button
              onClick={() => onNavigate('ano')}
              className="text-xs text-[#9E4B6C] hover:underline cursor-pointer"
            >
              Ver o ano →
            </button>
          </div>

          {state.milestones.length === 0 ? (
            <p className="text-xs text-[#7C636F]">Nenhum marco cadastrado ainda.</p>
          ) : (
            <ul className="space-y-3">
              {state.milestones.slice(0, 5).map((ms) => (
                <li key={ms.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C69B53] shrink-0" />
                    <span className="text-[#3B2630] truncate">{ms.title}</span>
                    <span
                      className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        ms.confirmed
                          ? 'bg-[#EAF5EE] text-[#2F6F47]'
                          : 'bg-[#FBF5E8] text-[#9A7228]'
                      }`}
                    >
                      {ms.confirmed ? 'Confirmada' : 'Estimada'}
                    </span>
                  </div>
                  <span className="text-[#7C636F] font-medium shrink-0">
                    {formatShortDatePT(ms.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
