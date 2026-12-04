import React from 'react';
import { Clock, Sparkles, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { PageHeader } from '../components/PageHeader';

export const RotinaPage: React.FC = () => {
  const { state, updateRoutine } = useStudy();
  const { routine } = state;

  const weeklyTotal = routine.weekdayHours * 5 + routine.saturdayHours + routine.sundayHours;

  const handleSlotChange = (
    id: string,
    field: 'startTime' | 'endTime' | 'title' | 'description',
    value: string
  ) => {
    updateRoutine({
      ...routine,
      slots: routine.slots.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    });
  };

  const handleAddSlot = () => {
    updateRoutine({
      ...routine,
      slots: [
        ...routine.slots,
        {
          id: `slot-${Date.now()}`,
          startTime: '18:00',
          endTime: '19:00',
          title: 'Novo bloco de estudo',
          description: 'Descreva o foco deste horário.',
          hours: 1,
        },
      ],
    });
  };

  const handleRemoveSlot = (id: string) => {
    updateRoutine({
      ...routine,
      slots: routine.slots.filter((s) => s.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Minha rotina"
        subtitle="Seu método de estudo, encaixado na sua realidade."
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

      {/* Horários do dia útil + Passo a passo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#9E4B6C]" /> Dia útil
            </h2>
            <button
              onClick={handleAddSlot}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF0F3] hover:bg-[#F6E2E9] text-xs font-medium text-[#3B2630] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar bloco
            </button>
          </div>

          <div className="space-y-3">
            {routine.slots.map((slot) => (
              <div
                key={slot.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2]"
              >
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="time"
                    value={slot.startTime}
                    onChange={(e) => handleSlotChange(slot.id, 'startTime', e.target.value)}
                    className="px-2 py-1 text-xs bg-white border border-[#F0DCE2] rounded-lg"
                  />
                  <span className="text-xs text-[#A68B97]">–</span>
                  <input
                    type="time"
                    value={slot.endTime}
                    onChange={(e) => handleSlotChange(slot.id, 'endTime', e.target.value)}
                    className="px-2 py-1 text-xs bg-white border border-[#F0DCE2] rounded-lg"
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <input
                    type="text"
                    value={slot.title}
                    onChange={(e) => handleSlotChange(slot.id, 'title', e.target.value)}
                    className="w-full text-xs font-semibold text-[#3B2630] bg-transparent focus:outline-none"
                  />
                  <input
                    type="text"
                    value={slot.description}
                    onChange={(e) => handleSlotChange(slot.id, 'description', e.target.value)}
                    className="w-full text-[11px] text-[#7C636F] bg-transparent focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => handleRemoveSlot(slot.id)}
                  className="p-1 text-[#A68B97] hover:text-[#9E3B52] self-end sm:self-center cursor-pointer"
                  title="Remover bloco"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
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
    </div>
  );
};
