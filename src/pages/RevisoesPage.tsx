import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  RefreshCw,
  Calendar,
  AlertCircle,
  SlidersHorizontal,
  Plus,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { addDaysISO, formatDayMonth, toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';

const PRESET_INTERVALS = [1, 3, 7, 15, 30, 60];

export const RevisoesPage: React.FC = () => {
  const {
    state,
    reviewIntervals,
    updateReviewIntervals,
    toggleReviewCompleted,
    replanOverdueReviews,
  } = useStudy();
  const [replanMsg, setReplanMsg] = useState<string | null>(null);
  const [customDaysInput, setCustomDaysInput] = useState('');

  const today = toISODate();
  const next7End = addDaysISO(today, 7);

  const overdue = state.reviews.filter((r) => !r.completed && r.dueDate < today);
  const forToday = state.reviews.filter((r) => !r.completed && r.dueDate === today);
  const next7Days = state.reviews
    .filter((r) => !r.completed && r.dueDate > today && r.dueDate <= next7End)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const dueUpToToday = state.reviews.filter((r) => r.dueDate <= today);
  const completedUpToToday = dueUpToToday.filter((r) => r.completed).length;
  const onTimePct =
    dueUpToToday.length > 0 ? Math.round((completedUpToToday / dueUpToToday.length) * 100) : 100;

  const nowList = [...overdue, ...forToday].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const toggleInterval = (days: number) => {
    if (reviewIntervals.includes(days)) {
      if (reviewIntervals.length <= 1) return; // mantém pelo menos 1 intervalo ativo
      updateReviewIntervals(reviewIntervals.filter((d) => d !== days));
    } else {
      updateReviewIntervals([...reviewIntervals, days]);
    }
  };

  const handleAddCustomInterval = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.round(Number(customDaysInput));
    if (!Number.isFinite(val) || val < 1 || val > 365) return;
    updateReviewIntervals([...reviewIntervals, val]);
    setCustomDaysInput('');
  };

  const handleReplan = () => {
    const moved = replanOverdueReviews();
    setReplanMsg(
      moved > 0
        ? `${moved} revisões atrasadas redistribuídas respeitando seus dias de descanso.`
        : 'Nenhuma revisão atrasada para replanejar.'
    );
    setTimeout(() => setReplanMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revisões"
        subtitle={`Revisões automáticas (${reviewIntervals
          .map((d) => `D+${d}`)
          .join(', ')}) geradas ao registrar sessões ou marcar tópicos como estudados.`}
        ratImage="/rats/rat-happy.jpg"
        ratAlt="Ratinho comemorando revisões"
        action={
          overdue.length > 0 ? (
            <button
              onClick={handleReplan}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FBF5E8] hover:bg-[#F5E8CE] text-[#9A7228] border border-[#EDD8B0] text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Replanejar atrasadas ({overdue.length})
            </button>
          ) : undefined
        }
      />

      {/* Configuração de periodicidade das revisões automáticas */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-base font-semibold text-[#3B2630] flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-[#C69B53]" /> Periodicidade das revisões
              automáticas
            </h2>
            <p className="text-xs text-[#7C636F] mt-0.5">
              Escolha em quantos dias após estudar um assunto ele deve voltar automaticamente aqui e
              no seu Calendário.
            </p>
          </div>
          <form onSubmit={handleAddCustomInterval} className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              max={365}
              value={customDaysInput}
              onChange={(e) => setCustomDaysInput(e.target.value)}
              placeholder="+ dias"
              className="w-20 px-2.5 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-lg focus:outline-none focus:border-[#C69B53]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF0F3] hover:bg-[#F6E2E9] border border-[#F0DCE2] text-xs font-medium text-[#3B2630] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {Array.from(new Set([...PRESET_INTERVALS, ...reviewIntervals]))
            .sort((a, b) => a - b)
            .map((days) => {
              const active = reviewIntervals.includes(days);
              const isCustom = !PRESET_INTERVALS.includes(days);
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => toggleInterval(days)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                      : 'bg-[#FDF9FA] border-[#F0DCE2] text-[#7C636F] hover:bg-[#FAF0F3]'
                  }`}
                >
                  <span>D+{days}</span>
                  <span className="text-[10px] opacity-80">
                    ({days === 1 ? '1 dia' : `${days} dias`})
                  </span>
                  {isCustom && active && <X className="w-3 h-3 ml-0.5" />}
                </button>
              );
            })}
        </div>
      </div>

      {replanMsg && (
        <div className="text-xs text-[#9A7228] bg-[#FBF5E8] border border-[#EDD8B0] rounded-xl px-4 py-2.5">
          {replanMsg}
        </div>
      )}

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-[#9E4B6C]" /> Atrasadas
          </p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {overdue.length}
          </div>
        </div>
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-[#C69B53]" /> Para hoje
          </p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {forToday.length}
          </div>
        </div>
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#C69B53]" /> Próximos 7 dias
          </p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {next7Days.length}
          </div>
        </div>
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Em dia</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {onTimePct}%
          </div>
        </div>
      </div>

      {/* Duas colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630] mb-4">
            Para fazer agora
          </h2>
          {nowList.length === 0 ? (
            <p className="text-xs text-[#7C636F]">
              Nenhuma revisão pendente para hoje. Registre uma sessão de estudos ou marque tópicos
              como estudados em Editais para agendar revisões automaticamente.
            </p>
          ) : (
            <div className="divide-y divide-[#FAF0F3]">
              {nowList.map((rev) => (
                <div key={rev.id} className="py-3 flex items-start justify-between gap-3">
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
                      <div className="text-sm font-medium text-[#3B2630]">{rev.topicTitle}</div>
                      <div className="text-xs text-[#7C636F]">
                        {rev.subjectName} · estudado em {formatDayMonth(rev.studiedDate)}
                      </div>
                    </div>
                  </button>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
                      rev.dueDate < today
                        ? 'bg-[#FCEEEF] text-[#9E3B52]'
                        : 'bg-[#FBF5E8] text-[#9A7228]'
                    }`}
                  >
                    {rev.interval} · {formatDayMonth(rev.dueDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630] mb-4">
            Nos próximos 7 dias
          </h2>
          {next7Days.length === 0 ? (
            <p className="text-xs text-[#7C636F]">
              Nenhuma revisão agendada para os próximos 7 dias.
            </p>
          ) : (
            <div className="divide-y divide-[#FAF0F3]">
              {next7Days.map((rev) => (
                <div key={rev.id} className="py-3 flex items-start justify-between gap-3">
                  <button
                    onClick={() => toggleReviewCompleted(rev.id)}
                    className="flex items-start gap-3 text-left group cursor-pointer"
                  >
                    <Circle className="w-4 h-4 text-[#E6CED7] group-hover:text-[#9E4B6C] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-[#3B2630]">{rev.topicTitle}</div>
                      <div className="text-xs text-[#7C636F]">
                        {rev.subjectName} · estudado em {formatDayMonth(rev.studiedDate)}
                      </div>
                    </div>
                  </button>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FAF0F3] text-[#7C636F] shrink-0">
                    {rev.interval} · {formatDayMonth(rev.dueDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
