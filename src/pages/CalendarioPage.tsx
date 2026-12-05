import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Clock,
  RotateCcw,
  CalendarCheck2,
  RefreshCw,
  Link2,
  Unlink,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  MONTHS_PT,
  addDaysISO,
  daysUntilISO,
  formatLongDatePT,
  formatShortDatePT,
  getCurrentWeekDays,
  parseISODate,
  toISODate,
} from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { CalendarEvent, DayRoutineMode } from '../types/study';

type CalendarViewMode = 'dia' | 'semana' | 'mes';

const MODE_LABELS: { id: DayRoutineMode; label: string; sub: string }[] = [
  { id: 'integral', label: 'Rotina integral', sub: '100% da meta' },
  { id: 'reduzida', label: 'Rotina reduzida', sub: '50% da meta' },
  { id: 'manutencao', label: 'Manutenção', sub: '40 min' },
  { id: 'descanso', label: 'Descanso', sub: '0 h' },
];

export const CalendarioPage: React.FC = () => {
  const {
    state,
    addEvent,
    deleteEvent,
    syncGoogleCalendar,
    disconnectGoogleCalendar,
    setDayMode,
    toggleReviewCompleted,
  } = useStudy();
  const todayISO = toISODate();
  const [selectedISO, setSelectedISO] = useState(todayISO);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('mes');
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // Google Agenda (.ics) state
  const [gcalOpen, setGcalOpen] = useState(false);
  const [gcalInput, setGcalInput] = useState(state.googleCalendarIcsUrl ?? '');
  const [gcalLoading, setGcalLoading] = useState(false);
  const [gcalMsg, setGcalMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Sincroniza silenciosamente ao abrir o Calendário se o usuário já tiver Google Agenda conectado
  useEffect(() => {
    if (state.googleCalendarIcsUrl) {
      setGcalInput(state.googleCalendarIcsUrl);
      syncGoogleCalendar(state.googleCalendarIcsUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSyncGcal = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setGcalLoading(true);
    setGcalMsg(null);
    const res = await syncGoogleCalendar(gcalInput);
    setGcalLoading(false);
    if (res.ok) {
      setGcalMsg({
        type: 'ok',
        text: `Google Agenda sincronizado (${res.count ?? 0} compromissos carregados).`,
      });
      setGcalOpen(false);
    } else {
      setGcalMsg({ type: 'err', text: res.error || 'Erro ao sincronizar.' });
    }
  };

  // Form de novo compromisso
  const [evTitle, setEvTitle] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evType, setEvType] = useState<CalendarEvent['type']>('pessoal');
  const [evNote, setEvNote] = useState('');
  const [evConfirmed, setEvConfirmed] = useState(true);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewDate.year, viewDate.month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewDate.year, viewDate.month + 1, 0).getDate();

    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    const prevMonthDays = new Date(viewDate.year, viewDate.month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewDate.year, viewDate.month - 1, prevMonthDays - i);
      cells.push({ iso: toISODate(d), day: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(viewDate.year, viewDate.month, d);
      cells.push({ iso: toISODate(dateObj), day: d, inMonth: true });
    }
    let nextDay = 1;
    while (cells.length % 7 !== 0) {
      const dateObj = new Date(viewDate.year, viewDate.month + 1, nextDay++);
      cells.push({ iso: toISODate(dateObj), day: dateObj.getDate(), inMonth: false });
    }
    return cells;
  }, [viewDate]);

  const weekDays = useMemo(() => getCurrentWeekDays(selectedISO), [selectedISO]);

  const selectedEvents = state.events.filter((e) => e.date === selectedISO);
  const selectedReviews = state.reviews.filter((r) => r.dueDate === selectedISO);
  const selectedMode: DayRoutineMode = state.dailyModes[selectedISO] ?? 'integral';

  const getSlotsForISO = (iso: string) => {
    if (state.dailyModes[iso] === 'descanso') return [];
    const weekday = parseISODate(iso).getDay();
    return state.routine.slots
      .filter((slot) =>
        (slot.days && slot.days.length > 0 ? slot.days : [1, 2, 3, 4, 5]).includes(weekday)
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const selectedDaySlots = useMemo(
    () => getSlotsForISO(selectedISO),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.routine.slots, state.dailyModes, selectedISO]
  );

  const syncMonthWithISO = (iso: string) => {
    const d = parseISODate(iso);
    setViewDate({ year: d.getFullYear(), month: d.getMonth() });
  };

  const handlePrev = () => {
    if (viewMode === 'mes') {
      setViewDate((v) =>
        v.month === 0 ? { year: v.year - 1, month: 11 } : { year: v.year, month: v.month - 1 }
      );
    } else if (viewMode === 'semana') {
      const next = addDaysISO(selectedISO, -7);
      setSelectedISO(next);
      syncMonthWithISO(next);
    } else {
      const next = addDaysISO(selectedISO, -1);
      setSelectedISO(next);
      syncMonthWithISO(next);
    }
  };

  const handleNext = () => {
    if (viewMode === 'mes') {
      setViewDate((v) =>
        v.month === 11 ? { year: v.year + 1, month: 0 } : { year: v.year, month: v.month + 1 }
      );
    } else if (viewMode === 'semana') {
      const next = addDaysISO(selectedISO, 7);
      setSelectedISO(next);
      syncMonthWithISO(next);
    } else {
      const next = addDaysISO(selectedISO, 1);
      setSelectedISO(next);
      syncMonthWithISO(next);
    }
  };

  const handleGoToday = () => {
    setSelectedISO(todayISO);
    syncMonthWithISO(todayISO);
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    addEvent({
      date: selectedISO,
      startTime: evStart || undefined,
      endTime: evEnd || undefined,
      type: evType,
      title: evTitle.trim(),
      note: evNote.trim() || undefined,
      confirmed: evConfirmed,
    });
    setEvTitle('');
    setEvStart('');
    setEvEnd('');
    setEvNote('');
  };

  const headerTitle =
    viewMode === 'mes'
      ? `${MONTHS_PT[viewDate.month]} de ${viewDate.year}`
      : viewMode === 'semana'
      ? `${formatShortDatePT(weekDays[0].iso)} – ${formatShortDatePT(weekDays[6].iso)}`
      : formatLongDatePT(selectedISO);

  const upcomingExams = useMemo(() => {
    return state.events
      .filter((e) => e.type === 'prova' && e.date >= todayISO)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.events, todayISO]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendário"
        subtitle="Seus compromissos, provas e o modo de estudo de cada dia."
        ratImage="/rats/rat-calendar.jpg"
        ratAlt="Ratinho do calendário"
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Coluna principal: Destaque da prova alinhado + Card do Calendário */}
        <div className="xl:col-span-8 space-y-5">
          {upcomingExams.length > 0 && (
            <div className="space-y-3">
              {upcomingExams.map((exam) => {
                const daysLeft = daysUntilISO(exam.date, todayISO);
                return (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => {
                      setSelectedISO(exam.date);
                      syncMonthWithISO(exam.date);
                    }}
                    className="w-full bg-white border border-[#F0DCE2] hover:border-[#C69B53] rounded-2xl px-5 py-4 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#FBF5E8] border border-[#EDD8B0] flex items-center justify-center text-[#9A7228] shrink-0">
                        <CalendarCheck2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9A7228]">
                          Data da prova · {exam.confirmed ? 'Confirmada' : 'Estimada'}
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
                      <div className="font-editorial text-2xl font-bold text-[#9E4B6C] leading-none">
                        {daysLeft === 0 ? 'Hoje!' : daysLeft}
                      </div>
                      {daysLeft > 0 && (
                        <div className="text-[10px] font-medium text-[#7C636F] mt-0.5">
                          {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Área principal do Calendário (Dia / Semana / Mês) */}
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <div className="space-y-3 mb-5">
            <h2 className="font-editorial text-xl font-semibold text-[#3B2630] capitalize">
              {headerTitle}
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Alternador Dia / Semana / Mês */}
              <div className="inline-flex rounded-xl bg-[#FAF0F3] p-0.5 border border-[#F0DCE2]">
                {(
                  [
                    { id: 'dia', label: 'Dia' },
                    { id: 'semana', label: 'Semana' },
                    { id: 'mes', label: 'Mês' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      viewMode === tab.id
                        ? 'bg-white text-[#3B2630] shadow-xs'
                        : 'text-[#7C636F] hover:text-[#3B2630]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrev}
                  className="p-1.5 rounded-lg border border-[#F0DCE2] hover:bg-[#FAF0F3] text-[#7C636F] cursor-pointer"
                  title="Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleGoToday}
                  className="px-3 py-1.5 rounded-lg border border-[#F0DCE2] hover:bg-[#FAF0F3] text-xs font-medium text-[#3B2630] cursor-pointer"
                >
                  Hoje
                </button>
                <button
                  onClick={handleNext}
                  className="p-1.5 rounded-lg border border-[#F0DCE2] hover:bg-[#FAF0F3] text-[#7C636F] cursor-pointer"
                  title="Próximo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* MODO MÊS */}
          {viewMode === 'mes' && (
            <>
              <div className="grid grid-cols-7 text-[11px] font-semibold text-[#A68B97] uppercase mb-2">
                {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => (
                  <div key={d} className="px-2 py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 border-t border-l border-[#F6E8EC]">
                {calendarCells.map((cell) => {
                  const dayEvents = state.events.filter((e) => e.date === cell.iso);
                  const dayRevs = state.reviews.filter((r) => !r.completed && r.dueDate === cell.iso);
                  const daySlots = getSlotsForISO(cell.iso);
                  const dayMode = state.dailyModes[cell.iso];
                  const isSelected = cell.iso === selectedISO;
                  const isToday = cell.iso === todayISO;

                  const maxItems = 3;
                  const visibleEvents = dayEvents.slice(0, maxItems);
                  const remainingSlots = Math.max(0, maxItems - visibleEvents.length);
                  const visibleBlocks = daySlots.slice(0, remainingSlots);
                  const hiddenCount =
                    dayEvents.length + daySlots.length - (visibleEvents.length + visibleBlocks.length);

                  return (
                    <button
                      key={cell.iso}
                      onClick={() => setSelectedISO(cell.iso)}
                      className={`min-h-24 sm:min-h-28 p-1.5 border-r border-b border-[#F6E8EC] text-left align-top transition-colors cursor-pointer flex flex-col ${
                        isSelected
                          ? 'bg-[#FDF0F4] ring-1 ring-inset ring-[#9E4B6C]'
                          : cell.inMonth
                          ? 'bg-white hover:bg-[#FDF9FA]'
                          : 'bg-[#FDF9FA] text-[#B8A2AC]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span
                          className={`text-xs font-medium w-6 h-6 rounded-full flex items-center justify-center ${
                            isToday ? 'bg-[#9E4B6C] text-white' : ''
                          }`}
                        >
                          {cell.day}
                        </span>
                        {dayMode === 'descanso' ? (
                          <span className="text-[9px] px-1 rounded bg-[#FAF0F3] text-[#7C636F]">
                            off
                          </span>
                        ) : dayRevs.length > 0 ? (
                          <span className="text-[9px] px-1 rounded bg-[#FBF5E8] text-[#9A7228]">
                            {dayRevs.length} rev
                          </span>
                        ) : null}
                      </div>
                      <div className="space-y-0.5 w-full">
                        {visibleEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className={`text-[10px] px-1.5 py-0.5 rounded truncate ${
                              ev.type === 'prova'
                                ? 'bg-[#F6E2E9] text-[#863B59] font-medium'
                                : ev.type === 'simulado'
                                ? 'bg-[#FBF5E8] text-[#9A7228]'
                                : ev.type === 'google'
                                ? 'bg-[#EFEAF8] text-[#5B4787]'
                                : 'bg-[#FAF0F3] text-[#6A525D]'
                            }`}
                          >
                            {ev.title}
                          </div>
                        ))}
                        {visibleBlocks.map((slot) => (
                          <div
                            key={slot.id}
                            className="text-[10px] px-1.5 py-0.5 rounded truncate bg-[#FDF6F8] border border-[#F0DCE2] text-[#7C455C]"
                            title={`${slot.startTime}–${slot.endTime} · ${slot.title}`}
                          >
                            <span className="opacity-70 mr-1">{slot.startTime}</span>
                            {slot.title}
                          </div>
                        ))}
                        {hiddenCount > 0 && (
                          <div className="text-[9px] text-[#A68B97] pl-1">
                            +{hiddenCount} mais
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* MODO SEMANA */}
          {viewMode === 'semana' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((wd) => {
                const dayEvents = state.events.filter((e) => e.date === wd.iso);
                const dayRevs = state.reviews.filter((r) => !r.completed && r.dueDate === wd.iso);
                const daySlots = getSlotsForISO(wd.iso);
                const dayMode = state.dailyModes[wd.iso] ?? 'integral';
                const isSelected = wd.iso === selectedISO;

                return (
                  <button
                    key={wd.iso}
                    onClick={() => setSelectedISO(wd.iso)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-2 min-h-48 ${
                      isSelected
                        ? 'bg-[#FDF0F4] border-[#9E4B6C]'
                        : 'bg-[#FDF9FA] border-[#F0DCE2] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#A68B97]">{wd.label}</span>
                      <span
                        className={`text-xs font-semibold w-6 h-6 rounded-full flex items-center justify-center ${
                          wd.isToday ? 'bg-[#9E4B6C] text-white' : 'text-[#3B2630]'
                        }`}
                      >
                        {wd.dayNum}
                      </span>
                    </div>

                    <div className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#F0DCE2] text-[#7C636F] capitalize w-fit">
                      {dayMode}
                    </div>

                    {dayRevs.length > 0 && (
                      <div className="text-[10px] px-1.5 py-1 rounded bg-[#FBF5E8] text-[#9A7228] font-medium">
                        {dayRevs.length} {dayRevs.length === 1 ? 'revisão' : 'revisões'}
                      </div>
                    )}

                    <div className="space-y-1">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[10px] px-1.5 py-1 rounded leading-tight ${
                            ev.type === 'prova'
                              ? 'bg-[#F6E2E9] text-[#863B59] font-medium'
                              : ev.type === 'simulado'
                              ? 'bg-[#FBF5E8] text-[#9A7228]'
                              : ev.type === 'google'
                              ? 'bg-[#EFEAF8] text-[#5B4787]'
                              : 'bg-white border border-[#F0DCE2] text-[#3B2630]'
                          }`}
                        >
                          {ev.startTime && <div className="opacity-75">{ev.startTime}</div>}
                          <div className="truncate">{ev.title}</div>
                        </div>
                      ))}

                      {daySlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="text-[10px] px-1.5 py-1 rounded leading-tight bg-[#FDF6F8] border border-[#F0DCE2] text-[#7C455C]"
                          title={`${slot.startTime}–${slot.endTime} · ${slot.title}`}
                        >
                          <div className="text-[9px] text-[#9A7228] font-medium">
                            {slot.startTime}–{slot.endTime}
                          </div>
                          <div className="truncate font-medium text-[#3B2630]">{slot.title}</div>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* MODO DIA */}
          {viewMode === 'dia' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#7C636F]">
                  Modo do dia:{' '}
                  <strong className="text-[#3B2630] capitalize">{selectedMode}</strong>
                </div>
                <div className="text-xs text-[#7C636F]">
                  {selectedDaySlots.length} {selectedDaySlots.length === 1 ? 'bloco' : 'blocos'} ·{' '}
                  {selectedEvents.length} compromissos · {selectedReviews.length} revisões
                </div>
              </div>

              {/* Blocos da rotina do dia */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A68B97] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C69B53]" /> Blocos de estudo previstos
                </h3>
                {selectedMode === 'descanso' ? (
                  <p className="text-xs text-[#7C636F] p-3 rounded-xl bg-[#FAF0F3]">
                    Dia marcado como descanso — aproveite para recarregar as energias!
                  </p>
                ) : selectedDaySlots.length === 0 ? (
                  <p className="text-xs text-[#7C636F] p-3 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2]">
                    Nenhum bloco de estudo configurado para este dia da semana em Minha rotina.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDaySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2]"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#3B2630]">{slot.title}</div>
                          <div className="text-xs text-[#7C636F]">{slot.description}</div>
                        </div>
                        <span className="text-xs font-medium text-[#9A7228] bg-[#FBF5E8] px-2.5 py-1 rounded-lg shrink-0">
                          {slot.startTime}–{slot.endTime}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Revisões do dia */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A68B97] flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-[#C69B53]" /> Revisões agendadas
                </h3>
                {selectedReviews.length === 0 ? (
                  <p className="text-xs text-[#7C636F]">Nenhuma revisão agendada para este dia.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedReviews.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleReviewCompleted(r.id)}
                        className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FBF5E8]/70 hover:bg-[#FBF5E8] border border-[#EDD8B0] text-xs text-left transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {r.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#9E4B6C] shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#C69B53] shrink-0" />
                          )}
                          <span
                            className={`truncate ${
                              r.completed ? 'line-through text-[#7C636F]' : 'text-[#3B2630] font-medium'
                            }`}
                          >
                            {r.topicTitle}{' '}
                            <span className="font-normal text-[#7C636F]">· {r.subjectName}</span>
                          </span>
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#9A7228] border border-[#EDD8B0] shrink-0">
                          {r.interval}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Painel lateral do dia selecionado */}
        <div className="xl:col-span-4 space-y-5">
          {/* Detalhe do dia + modo */}
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5 space-y-4">
            <h3 className="font-editorial text-base font-semibold text-[#3B2630] capitalize">
              {formatLongDatePT(selectedISO)}
            </h3>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B97] mb-2">
                Estudo do dia
              </p>
              <div className="grid grid-cols-2 gap-2">
                {MODE_LABELS.map((m) => {
                  const active = selectedMode === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setDayMode(selectedISO, m.id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F6E2E9] border-[#E0B8C7] text-[#3B2630]'
                          : 'bg-[#FDF9FA] border-[#F0DCE2] text-[#7C636F] hover:bg-[#FAF0F3]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{m.label}</div>
                      <div className="text-[11px] opacity-80">{m.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B97] mb-2">
                Blocos de rotina
              </p>
              {selectedMode === 'descanso' ? (
                <p className="text-xs text-[#7C636F]">Dia marcado como descanso.</p>
              ) : selectedDaySlots.length === 0 ? (
                <p className="text-xs text-[#7C636F]">
                  Nenhum bloco configurado para este dia da semana.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDaySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#3B2630] truncate">
                          {slot.title}
                        </div>
                        {slot.description && (
                          <div className="text-[11px] text-[#7C636F] truncate">
                            {slot.description}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[#FBF5E8] text-[#9A7228] shrink-0">
                        {slot.startTime}–{slot.endTime}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B97] mb-2">
                Compromissos
              </p>
              {selectedEvents.length === 0 ? (
                <p className="text-xs text-[#7C636F]">Nenhum compromisso neste dia.</p>
              ) : (
                <div className="space-y-2">
                  {selectedEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#FDF6F8] border border-[#F0DCE2]"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#3B2630]">{ev.title}</div>
                        <div className="text-[11px] text-[#7C636F]">
                          {ev.startTime ? `${ev.startTime}${ev.endTime ? `–${ev.endTime}` : ''} · ` : ''}
                          {ev.type} · {ev.confirmed ? 'Confirmada' : 'Estimada'}
                        </div>
                        {ev.note && <div className="text-[11px] text-[#7C636F] mt-0.5">{ev.note}</div>}
                      </div>
                      <button
                        onClick={() => deleteEvent(ev.id)}
                        className="p-1 text-[#A68B97] hover:text-[#9E3B52] cursor-pointer"
                        title="Remover compromisso"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B97] mb-2">
                Revisões agendadas
              </p>
              {selectedReviews.length === 0 ? (
                <p className="text-xs text-[#7C636F]">Nenhuma revisão programada para este dia.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedReviews.map((rev) => (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => toggleReviewCompleted(rev.id)}
                      className="w-full flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#FBF5E8]/70 hover:bg-[#FBF5E8] border border-[#EDD8B0] text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        {rev.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#9E4B6C] mt-0.5 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#C69B53] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold truncate ${
                              rev.completed ? 'line-through text-[#7C636F]' : 'text-[#3B2630]'
                            }`}
                          >
                            {rev.topicTitle}
                          </div>
                          <div className="text-[11px] text-[#7C636F] truncate">{rev.subjectName}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#9A7228] border border-[#EDD8B0] shrink-0">
                        {rev.interval}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Novo compromisso */}
          <form
            onSubmit={handleAddEvent}
            className="bg-white border border-[#F0DCE2] rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-editorial text-base font-semibold text-[#3B2630] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#9E4B6C]" /> Novo compromisso
            </h3>

            <div>
              <label className="block text-xs text-[#7C636F] mb-1">O quê</label>
              <input
                type="text"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Consulta, prova, simulado..."
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-[#7C636F] mb-1">Começa</label>
                <input
                  type="time"
                  value={evStart}
                  onChange={(e) => setEvStart(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7C636F] mb-1">Termina</label>
                <input
                  type="time"
                  value={evEnd}
                  onChange={(e) => setEvEnd(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-[#7C636F] mb-1">Tipo</label>
                <select
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as CalendarEvent['type'])}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                >
                  <option value="pessoal">Pessoal</option>
                  <option value="simulado">Simulado</option>
                  <option value="prova">Prova</option>
                  <option value="feriado">Feriado</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#7C636F] mb-1">Status da data</label>
                <select
                  value={evConfirmed ? 'confirmada' : 'estimada'}
                  onChange={(e) => setEvConfirmed(e.target.value === 'confirmada')}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                >
                  <option value="confirmada">Confirmada</option>
                  <option value="estimada">Estimada</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
            >
              Salvar compromisso
            </button>
          </form>

          {/* Integração com Google Agenda (.ics) */}
          <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial text-base font-semibold text-[#3B2630] flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-[#C69B53]" /> Google Agenda
              </h3>
              {state.googleCalendarIcsUrl ? (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF5EE] text-[#2F6F47]">
                  Ligado{state.googleCalendarLastSync ? ` · ${state.googleCalendarLastSync}` : ''}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setGcalOpen((v) => !v)}
                  className="text-xs font-medium text-[#9E4B6C] hover:underline cursor-pointer"
                >
                  {gcalOpen ? 'Fechar' : 'Conectar'}
                </button>
              )}
            </div>

            {state.googleCalendarIcsUrl && !gcalOpen ? (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#7C636F]">
                  Seus compromissos do Google Agenda aparecem automaticamente em lilás no calendário.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={gcalLoading}
                    onClick={() => handleSyncGcal()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF0F3] hover:bg-[#F6E2E9] border border-[#F0DCE2] text-xs font-medium text-[#3B2630] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${gcalLoading ? 'animate-spin' : ''}`} />
                    {gcalLoading ? 'Atualizando...' : 'Atualizar agora'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGcalOpen(true)}
                    className="px-3 py-1.5 rounded-xl border border-[#F0DCE2] text-xs text-[#7C636F] hover:bg-[#FAF0F3] cursor-pointer"
                  >
                    Trocar link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      disconnectGoogleCalendar();
                      setGcalInput('');
                      setGcalMsg(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-[#9E3B52] hover:bg-[#FCEEEF] cursor-pointer"
                    title="Desconectar Google Agenda"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : gcalOpen ? (
              <form onSubmit={handleSyncGcal} className="space-y-2.5">
                <ol className="text-[11px] text-[#7C636F] space-y-1.5 list-decimal list-inside leading-relaxed bg-[#FDF9FA] border border-[#F0DCE2] rounded-xl p-3">
                  <li>
                    Abra as{' '}
                    <a
                      href="https://calendar.google.com/calendar/u/0/r/settings"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#9E4B6C] font-semibold underline"
                    >
                      Configurações do Google Agenda
                    </a>{' '}
                    (ou clique na engrenagem <strong>⚙️</strong> no topo → <strong>Configurações</strong>).
                  </li>
                  <li>
                    No menu da esquerda, em <strong>Configurações de minhas agendas</strong>, clique
                    no seu nome e depois em <strong>Integrar agenda</strong>.
                  </li>
                  <li>
                    Copie o link de <strong>Endereço secreto no formato iCal</strong> e cole abaixo.
                    Depois disso, novos eventos sincronizam sozinhos!
                  </li>
                </ol>
                <input
                  type="url"
                  required
                  value={gcalInput}
                  onChange={(e) => setGcalInput(e.target.value)}
                  placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
                  className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                />
                <button
                  type="submit"
                  disabled={gcalLoading}
                  className="w-full py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                >
                  {gcalLoading ? 'Sincronizando...' : 'Salvar e sincronizar'}
                </button>
              </form>
            ) : (
              <p className="text-[11px] text-[#7C636F]">
                Conecte seu Google Agenda para ver todos os seus compromissos automaticamente aqui.
              </p>
            )}

            {gcalMsg && (
              <div
                className={`text-[11px] rounded-xl px-3 py-2 ${
                  gcalMsg.type === 'ok'
                    ? 'bg-[#EAF5EE] text-[#2F6F47]'
                    : 'bg-[#FCEEEF] text-[#9E3B52]'
                }`}
              >
                {gcalMsg.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
