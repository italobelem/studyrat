import React from 'react';
import { useStudy } from '../context/StudyContext';
import { toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { NavSection } from '../types/study';

interface RaioXPageProps {
  onNavigate: (section: NavSection) => void;
  onOpenSession: () => void;
}

export const RaioXPage: React.FC<RaioXPageProps> = ({ onNavigate, onOpenSession }) => {
  const { state, activeTrack, updateTargetScore } = useStudy();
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

  // Diagnóstico por matéria
  const subjectStats = (activeTrack?.subjects ?? []).map((sub) => {
    const subSessions = state.sessions.filter((s) => s.subjectName === sub.name);
    const qTotal = subSessions.reduce((acc, s) => acc + s.questionsTotal, 0);
    const qCorrect = subSessions.reduce((acc, s) => acc + s.questionsCorrect, 0);
    const overdue = state.reviews.filter(
      (r) => !r.completed && r.subjectName === sub.name && r.dueDate < today
    ).length;
    return {
      id: sub.id,
      name: sub.name,
      qTotal,
      accuracy: qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : null,
      overdue,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Raio-X"
        subtitle="Como você está indo, só com o que você registrou — sem inventar nada."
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
        {/* Meta de prova */}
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

          {totalQuestions < 20 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#7C636F] leading-relaxed">
                Ainda não há questões suficientes para estimar sua nota com precisão (mínimo de 20
                questões registradas). Registre suas sessões de estudo anotando certos e errados ao
                final de cada bloco.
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
                ({totalCorrect} acertos em {totalQuestions} questões).
              </p>
              <div className="space-y-2.5 pt-2">
                {subjectStats
                  .filter((s) => s.qTotal > 0)
                  .map((s) => (
                    <div key={s.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#3B2630]">{s.name}</span>
                        <span className="text-[#7C636F]">
                          {s.accuracy}% ({s.qTotal} questões)
                        </span>
                      </div>
                      <div className="h-2 bg-[#FAF0F3] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#C69B53] rounded-full"
                          style={{ width: `${s.accuracy ?? 0}%` }}
                        />
                      </div>
                    </div>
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
            {subjectStats.slice(0, 5).map((s) => (
              <div key={s.id} className="py-3 first:pt-0 last:pb-0">
                <div className="text-sm font-medium text-[#3B2630]">
                  {s.overdue > 0
                    ? `${s.overdue} revisões atrasadas de ${s.name}`
                    : `Registre questões de ${s.name}`}
                </div>
                <p className="text-xs text-[#7C636F] mt-0.5">
                  {s.overdue > 0
                    ? 'Priorize zerar essas revisões antes de avançar em conteúdo novo.'
                    : s.qTotal === 0
                    ? 'Nenhum item registrado ainda. Ao terminar a sessão, anote certos e errados.'
                    : `${s.qTotal} questões registradas até agora (${s.accuracy}% de acerto).`}
                </p>
              </div>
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
