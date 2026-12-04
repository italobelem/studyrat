import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { MONTHS_PT, formatLongDatePT, toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { CalendarEvent, DayRoutineMode } from '../types/study';

const MODE_LABELS: { id: DayRoutineMode; label: string; sub: string }[] = [
  { id: 'integral', label: 'Rotina integral', sub: '100% da meta' },
  { id: 'reduzida', label: 'Rotina reduzida', sub: '50% da meta' },
  { id: 'manutencao', label: 'Manutenção', sub: '40 min' },
  { id: 'descanso', label: 'Descanso', sub: '0 h' },
];

export const CalendarioPage: React.FC = () => {
  const { state, addEvent, deleteEvent, setDayMode } = useStudy();
  const todayISO = toISODate();
  const [selectedISO, setSelectedISO] = useState(todayISO);
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // Form de novo compromisso
  const [evTitle, setEvTitle] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evType, setEvType] = useState<CalendarEvent['type']>('pessoal');
  const [evNote, setEvNote] = useState('');
  const [evConfirmed, setEvConfirmed] = useState(true);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewDate.year, viewDate.month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Seg=0 ... Dom=6
    const daysInMonth = new Date(viewDate.year, viewDate.month + 1, 0).getDate();

    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    // Dias do mês anterior
    const prevMonthDays = new Date(viewDate.year, viewDate.month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewDate.year, viewDate.month - 1, prevMonthDays - i);
      cells.push({ iso: toISODate(d), day: d.getDate(), inMonth: false });
    }
    // Dias do mês atual
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(viewDate.year, viewDate.month, d);
      cells.push({ iso: toISODate(dateObj), day: d, inMonth: true });
    }
    // Completar até múltiplo de 7
    let nextDay = 1;
    while (cells.length % 7 !== 0) {
      const dateObj = new Date(viewDate.year, viewDate.month + 1, nextDay++);
      cells.push({ iso: toISODate(dateObj), day: dateObj.getDate(), inMonth: false });
    }
    return cells;
  }, [viewDate]);

  const selectedEvents = state.events.filter((e) => e.date === selectedISO);
  const selectedMode: DayRoutineMode = state.dailyModes[selectedISO] ?? 'integral';

  const handlePrevMonth = () => {
    setViewDate((v) =>
      v.month === 0 ? { year: v.year - 1, month: 11 } : { year: v.year, month: v.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setViewDate((v) =>
      v.month === 11 ? { year: v.year + 1, month: 0 } : { year: v.year, month: v.month + 1 }
    );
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendário"
        subtitle="Seus compromissos, provas e o modo de estudo de cada dia."
        ratImage="/rats/rat-calendar.jpg"
        ratAlt="Ratinho do calendário"
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Grade do mês */}
        <div className="xl:col-span-8 bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
              {MONTHS_PT[viewDate.month]} de {viewDate.year}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg border border-[#F0DCE2] hover:bg-[#FAF0F3] text-[#7C636F] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  setViewDate({ year: now.getFullYear(), month: now.getMonth() });
                  setSelectedISO(todayISO);
                }}
                className="px-3 py-1.5 rounded-lg border border-[#F0DCE2] hover:bg-[#FAF0F3] text-xs font-medium text-[#3B2630] cursor-pointer"
              >
                Este mês
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg border border-[#F0DCE2] hover:bg-[#FAF0F3] text-[#7C636F] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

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
              const dayMode = state.dailyModes[cell.iso];
              const isSelected = cell.iso === selectedISO;
              const isToday = cell.iso === todayISO;

              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedISO(cell.iso)}
                  className={`min-h-20 sm:min-h-24 p-1.5 border-r border-b border-[#F6E8EC] text-left align-top transition-colors cursor-pointer flex flex-col ${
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
                    {dayMode === 'descanso' && (
                      <span className="text-[9px] px-1 rounded bg-[#FAF0F3] text-[#7C636F]">
                        off
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5 w-full">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`text-[10px] px-1.5 py-0.5 rounded truncate ${
                          ev.type === 'prova'
                            ? 'bg-[#F6E2E9] text-[#863B59] font-medium'
                            : ev.type === 'simulado'
                            ? 'bg-[#FBF5E8] text-[#9A7228]'
                            : 'bg-[#FAF0F3] text-[#6A525D]'
                        }`}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[9px] text-[#A68B97] pl-1">
                        +{dayEvents.length - 2} mais
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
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
        </div>
      </div>
    </div>
  );
};
