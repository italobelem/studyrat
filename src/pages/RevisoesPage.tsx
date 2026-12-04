import React, { useState } from 'react';
import { CheckCircle2, Circle, RefreshCw, Calendar, AlertCircle } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { addDaysISO, formatDayMonth, toISODate } from '../lib/dateUtils';

export const RevisoesPage: React.FC = () => {
  const { state, toggleReviewCompleted, replanOverdueReviews } = useStudy();
  const [replanMsg, setReplanMsg] = useState<string | null>(null);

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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#3B2630]">Revisões</h1>
          <p className="text-sm text-[#7C636F] mt-1">
            D+1, D+7 e D+30 automáticas de cada tópico que você marcou como estudado.
          </p>
        </div>

        {overdue.length > 0 && (
          <button
            onClick={handleReplan}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FBF5E8] hover:bg-[#F5E8CE] text-[#9A7228] border border-[#EDD8B0] text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Replanejar atrasadas ({overdue.length})
          </button>
        )}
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
              Nenhuma revisão pendente para hoje. Marque tópicos como estudados na aba Editais para
              gerar revisões automaticamente.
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
