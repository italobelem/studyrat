import React, { useState } from 'react';
import { Clock, Sparkles, Plus, Trash2, Pencil, X, Check } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { PageHeader } from '../components/PageHeader';
import type { RoutineSlot } from '../types/study';

const WEEKDAYS = [
  { id: 1, short: 'Seg', full: 'Segunda' },
  { id: 2, short: 'Ter', full: 'Terça' },
  { id: 3, short: 'Qua', full: 'Quarta' },
  { id: 4, short: 'Qui', full: 'Quinta' },
  { id: 5, short: 'Sex', full: 'Sexta' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
  { id: 0, short: 'Dom', full: 'Domingo' },
];

const DEFAULT_WEEKDAYS = [1, 2, 3, 4, 5];

function getSlotDays(slot: RoutineSlot): number[] {
  return slot.days && slot.days.length > 0 ? slot.days : DEFAULT_WEEKDAYS;
}

function formatDaysLabel(days: number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Todos os dias';
  if (sorted.length === 5 && [1, 2, 3, 4, 5].every((d) => sorted.includes(d))) return 'Dias úteis';
  if (sorted.length === 2 && sorted.includes(0) && sorted.includes(6)) return 'Fim de semana';
  return WEEKDAYS.filter((w) => sorted.includes(w.id))
    .map((w) => w.short)
    .join(' · ');
}

function calcHours(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(eh)) return 1;
  const diff = eh * 60 + (em || 0) - (sh * 60 + (sm || 0));
  return diff > 0 ? Math.round((diff / 60) * 10) / 10 : 1;
}

export const RotinaPage: React.FC = () => {
  const { state, updateRoutine } = useStudy();
  const { routine } = state;

  const [dayFilter, setDayFilter] = useState<'all' | 'weekdays' | number>('all');

  // Modal de criar / editar bloco
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [selectedDays, setSelectedDays] = useState<number[]>(DEFAULT_WEEKDAYS);

  const weeklyTotal = routine.weekdayHours * 5 + routine.saturdayHours + routine.sundayHours;

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setStartTime('18:00');
    setEndTime('19:00');
    setSelectedDays(
      typeof dayFilter === 'number'
        ? [dayFilter]
        : dayFilter === 'weekdays'
        ? DEFAULT_WEEKDAYS
        : DEFAULT_WEEKDAYS
    );
    setModalOpen(true);
  };

  const openEditModal = (slot: RoutineSlot) => {
    setEditingId(slot.id);
    setTitle(slot.title);
    setDescription(slot.description);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setSelectedDays(getSlotDays(slot));
    setModalOpen(true);
  };

  const toggleDay = (dayId: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayId)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayId)
          : prev
        : [...prev, dayId]
    );
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const hours = calcHours(startTime, endTime);
    const days = selectedDays.length > 0 ? selectedDays : DEFAULT_WEEKDAYS;

    if (editingId) {
      updateRoutine({
        ...routine,
        slots: routine.slots.map((s) =>
          s.id === editingId
            ? {
                ...s,
                title: title.trim(),
                description: description.trim(),
                startTime,
                endTime,
                hours,
                days,
              }
            : s
        ),
      });
    } else {
      updateRoutine({
        ...routine,
        slots: [
          ...routine.slots,
          {
            id: `slot-${Date.now()}`,
            title: title.trim(),
            description: description.trim(),
            startTime,
            endTime,
            hours,
            days,
          },
        ],
      });
    }

    setModalOpen(false);
  };

  const handleRemoveSlot = (id: string) => {
    updateRoutine({
      ...routine,
      slots: routine.slots.filter((s) => s.id !== id),
    });
  };

  const filteredSlots = routine.slots
    .filter((slot) => {
      const days = getSlotDays(slot);
      if (dayFilter === 'all') return true;
      if (dayFilter === 'weekdays') return [1, 2, 3, 4, 5].some((d) => days.includes(d));
      return days.includes(dayFilter);
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Minha rotina"
        subtitle="Configure seus blocos por dia útil, fim de semana ou personalize cada dia da semana."
        ratImage="/rats/rat-routine.jpg"
        ratAlt="Ratinho da rotina de estudos"
      />

      {/* 4 cards de carga horária editáveis */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Dia útil</p>
          <div className="flex items-baseline gap-1 mt-1">
            <input
              type="number"
              step={0.5}
              min={0}
              max={16}
              value={routine.weekdayHours}
              onChange={(e) =>
                updateRoutine({ ...routine, weekdayHours: Math.max(0, Number(e.target.value)) })
              }
              className="w-16 font-editorial text-3xl font-semibold text-[#3B2630] bg-transparent border-b border-dashed border-[#E8CED7] focus:outline-none focus:border-[#9E4B6C]"
            />
            <span className="font-editorial text-xl text-[#3B2630]">h</span>
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">segunda a sexta</p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Sábado</p>
          <div className="flex items-baseline gap-1 mt-1">
            <input
              type="number"
              step={0.5}
              min={0}
              max={16}
              value={routine.saturdayHours}
              onChange={(e) =>
                updateRoutine({ ...routine, saturdayHours: Math.max(0, Number(e.target.value)) })
              }
              className="w-16 font-editorial text-3xl font-semibold text-[#3B2630] bg-transparent border-b border-dashed border-[#E8CED7] focus:outline-none focus:border-[#9E4B6C]"
            />
            <span className="font-editorial text-xl text-[#3B2630]">h</span>
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">revisão e simulados</p>
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Domingo</p>
          <div className="flex items-baseline gap-1 mt-1">
            <input
              type="number"
              step={0.5}
              min={0}
              max={16}
              value={routine.sundayHours}
              onChange={(e) =>
                updateRoutine({ ...routine, sundayHours: Math.max(0, Number(e.target.value)) })
              }
              className="w-16 font-editorial text-3xl font-semibold text-[#3B2630] bg-transparent border-b border-dashed border-[#E8CED7] focus:outline-none focus:border-[#9E4B6C]"
            />
            <span className="font-editorial text-xl text-[#3B2630]">h</span>
          </div>
          <p className="text-[11px] text-[#7C636F] mt-1">descanso ou revisão leve</p>
        </div>

        <div className="bg-[#FBF5E8] border border-[#EDD8B0] rounded-2xl p-5">
          <p className="text-xs text-[#9A7228] font-medium">Semana típica</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {weeklyTotal.toFixed(1).replace('.', ',')} h
          </div>
          <p className="text-[11px] text-[#9A7228] mt-1">meta semanal líquida</p>
        </div>
      </div>

      {/* Método */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6">
        <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-[#C69B53]" /> Princípios do seu método
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {routine.methodIdeas.map((idea) => (
            <div
              key={idea.id}
              className="p-4 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2] space-y-1"
            >
              <div className="text-xs font-semibold text-[#3B2630]">{idea.title}</div>
              <p className="text-xs text-[#7C636F] leading-relaxed">{idea.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Blocos modulares por dia da semana + Passo a passo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#9E4B6C]" /> Blocos da semana
            </h2>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar bloco
            </button>
          </div>

          {/* Filtro por dia da semana */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'weekdays', label: 'Dias úteis' },
                ...WEEKDAYS.map((w) => ({ id: w.id, label: w.short })),
              ] as { id: 'all' | 'weekdays' | number; label: string }[]
            ).map((tab) => (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setDayFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  dayFilter === tab.id
                    ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                    : 'bg-[#FAF0F3] border-[#F0DCE2] text-[#7C636F] hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredSlots.length === 0 ? (
            <p className="text-xs text-[#7C636F] py-4 text-center">
              Nenhum bloco configurado para este dia. Clique em <strong>Adicionar bloco</strong>.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2] hover:border-[#E8C5D2] transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#9A7228] bg-[#FBF5E8] border border-[#EDD8B0] px-2 py-0.5 rounded-md">
                        {slot.startTime}–{slot.endTime}
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F6E2E9] text-[#863B59]">
                        {formatDaysLabel(getSlotDays(slot))}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[#3B2630]">{slot.title}</div>
                    {slot.description && (
                      <p className="text-xs text-[#7C636F] leading-relaxed">{slot.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(slot)}
                      className="p-1.5 rounded-lg text-[#7C636F] hover:text-[#9E4B6C] hover:bg-white cursor-pointer"
                      title="Editar bloco"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(slot.id)}
                      className="p-1.5 rounded-lg text-[#A68B97] hover:text-[#9E3B52] hover:bg-white cursor-pointer"
                      title="Remover bloco"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630]">
            A sessão principal, passo a passo
          </h2>
          <div className="divide-y divide-[#FAF0F3]">
            {routine.nightSteps.map((step) => (
              <div key={step.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                <span className="text-xs font-semibold text-[#9A7228] bg-[#FBF5E8] border border-[#EDD8B0] px-2 py-0.5 rounded-lg shrink-0">
                  {step.minutes} min
                </span>
                <p className="text-xs text-[#3B2630] leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal de Criar / Editar Bloco de Rotina */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3B2630]/35 backdrop-blur-[1px]">
          <form
            onSubmit={handleSaveSlot}
            className="w-full max-w-md bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
                {editingId ? 'Editar bloco de rotina' : 'Novo bloco de rotina'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#7C636F] hover:bg-[#FAF0F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">
                Nome do bloco
              </label>
              <input
                type="text"
                required
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Ankis de Constitucional, Questões erradas..."
                className="w-full px-3 py-2 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">
                Descrição (opcional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Revisar caderno de erros e resolver 20 questões da banca."
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#7C636F] mb-1">Início</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#7C636F] mb-1">Fim</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#7C636F]">
                Dias em que este bloco acontece
              </label>

              {/* Atalhos rápidos */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDays([1, 2, 3, 4, 5])}
                  className="px-2.5 py-1 rounded-lg bg-[#FBF5E8] border border-[#EDD8B0] text-[11px] font-medium text-[#9A7228] cursor-pointer"
                >
                  Dias úteis (Seg–Sex)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays([6])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF0F3] border border-[#F0DCE2] text-[11px] font-medium text-[#6A525D] cursor-pointer"
                >
                  Só Sábado
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays([0])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF0F3] border border-[#F0DCE2] text-[11px] font-medium text-[#6A525D] cursor-pointer"
                >
                  Só Domingo
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays([0, 1, 2, 3, 4, 5, 6])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF0F3] border border-[#F0DCE2] text-[11px] font-medium text-[#6A525D] cursor-pointer"
                >
                  Todos os dias
                </button>
              </div>

              {/* Dias individuais */}
              <div className="grid grid-cols-7 gap-1 pt-1">
                {WEEKDAYS.map((w) => {
                  const active = selectedDays.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleDay(w.id)}
                      className={`py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                          : 'bg-[#FDF9FA] border-[#F0DCE2] text-[#7C636F] hover:bg-[#FAF0F3]'
                      }`}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#F0DCE2] text-xs font-medium text-[#7C636F] hover:bg-[#FAF0F3] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {editingId ? 'Salvar alterações' : 'Criar bloco'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
