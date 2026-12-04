import React from 'react';
import { Check, Minus } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { PageHeader } from '../components/PageHeader';

export const ComparativoPage: React.FC = () => {
  const { state } = useStudy();
  const tracks = state.tracks;

  // Reúne todas as matérias únicas (normalizando caixa)
  const subjectMap = new Map<string, { displayName: string; trackIds: Set<string> }>();
  for (const track of tracks) {
    for (const sub of track.subjects) {
      const key = sub.name.trim().toLowerCase();
      if (!subjectMap.has(key)) {
        subjectMap.set(key, { displayName: sub.name, trackIds: new Set() });
      }
      subjectMap.get(key)!.trackIds.add(track.id);
    }
  }

  const rows = Array.from(subjectMap.values()).sort(
    (a, b) => b.trackIds.size - a.trackIds.size || a.displayName.localeCompare(b.displayName)
  );

  const commonCount = rows.filter((r) => r.trackIds.size === tracks.length && tracks.length > 1).length;
  const exclusiveCount = rows.filter((r) => r.trackIds.size === 1).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comparativo"
        subtitle="Suas trilhas e editais lado a lado: o que é núcleo comum e o que é exclusivo."
        ratImage="/rats/rat-compare.jpg"
        ratAlt="Ratinho comparando editais"
      />

      {/* Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Trilhas comparadas</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {tracks.length}
          </div>
        </div>
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Matérias no núcleo comum</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {commonCount}
          </div>
        </div>
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-5">
          <p className="text-xs text-[#7C636F]">Matérias exclusivas</p>
          <div className="font-editorial text-3xl font-semibold text-[#3B2630] mt-1">
            {exclusiveCount}
          </div>
        </div>
      </div>

      {/* Tabela matéria por matéria */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 overflow-x-auto">
        <h2 className="font-editorial text-lg font-semibold text-[#3B2630] mb-4">
          Matéria por matéria
        </h2>

        {rows.length === 0 ? (
          <p className="text-xs text-[#7C636F]">
            Adicione trilhas e matérias na aba Editais para comparar.
          </p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F0DCE2] text-[11px] font-semibold uppercase tracking-wider text-[#A68B97]">
                <th className="py-2.5 pr-4">Matéria</th>
                {tracks.map((t) => (
                  <th key={t.id} className="py-2.5 px-3 text-center">
                    {t.name}
                  </th>
                ))}
                <th className="py-2.5 pl-3 text-right">No plano</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FAF0F3] text-xs">
              {rows.map((row) => {
                const isCore = row.trackIds.size === tracks.length && tracks.length > 1;
                return (
                  <tr key={row.displayName}>
                    <td className="py-3 pr-4 font-medium text-[#3B2630]">{row.displayName}</td>
                    {tracks.map((t) => {
                      const has = row.trackIds.has(t.id);
                      return (
                        <td key={t.id} className="py-3 px-3 text-center">
                          {has ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF5EE] text-[#2F6F47] text-[10px] font-semibold">
                              <Check className="w-3 h-3" /> SIM
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF0F3] text-[#A68B97] text-[10px]">
                              <Minus className="w-3 h-3" /> NÃO
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3 pl-3 text-right">
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                          isCore
                            ? 'bg-[#F6E2E9] text-[#863B59]'
                            : 'bg-[#FBF5E8] text-[#9A7228]'
                        }`}
                      >
                        {isCore ? 'Núcleo Comum' : 'Específica'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
