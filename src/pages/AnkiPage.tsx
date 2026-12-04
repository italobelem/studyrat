import React, { useState } from 'react';
import { Plus, Download, Trash2, Layers } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { AnkiCard } from '../types/study';

export const AnkiPage: React.FC = () => {
  const { state, activeTrack, addAnkiCard, deleteAnkiCard, markAnkiCardsExported } = useStudy();
  const subjects = activeTrack?.subjects ?? [];

  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [source, setSource] = useState('');
  const [trap, setTrap] = useState('');
  const [type, setType] = useState<AnkiCard['type']>('pergunta');
  const [subject, setSubject] = useState(subjects[0]?.name ?? 'Geral');

  const newCards = state.ankiCards.filter((c) => !c.exported);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    addAnkiCard({
      front: front.trim(),
      back: back.trim(),
      source: source.trim(),
      trap: trap.trim(),
      type,
      subject,
    });
    setFront('');
    setBack('');
    setSource('');
    setTrap('');
  };

  const exportToAnkiTsv = (onlyNew: boolean) => {
    const list = onlyNew ? newCards : state.ankiCards;
    if (list.length === 0) return;

    const clean = (s: string) => s.replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
    const lines = list.map((c) => {
      const extra = [c.source ? `Fonte: ${c.source}` : '', c.trap ? `Armadilha: ${c.trap}` : '']
        .filter(Boolean)
        .join(' · ');
      const backFull = extra ? `${clean(c.back)}<br><small>${clean(extra)}</small>` : clean(c.back);
      const tag = c.subject.replace(/\s+/g, '_');
      return `${clean(c.front)}\t${backFull}\t${tag}`;
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyrat-anki-${onlyNew ? 'novos-' : ''}${toISODate()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    markAnkiCardsExported(list.map((c) => c.id));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Anki"
        subtitle="Crie, organize e exporte seus flashcards diretamente para o Anki."
        ratImage="/rats/rat-anki.jpg"
        ratAlt="Ratinho com flashcards do Anki"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Criar card */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-7 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#9E4B6C]" /> Card feito à mão
          </h2>

          <div>
            <label className="block text-xs text-[#7C636F] mb-1">Frente</label>
            <textarea
              rows={2}
              required
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="Pergunta ou afirmação..."
              className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#7C636F] mb-1">Verso</label>
            <textarea
              rows={2}
              required
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Resposta objetiva..."
              className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Fonte</label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Ex: Art. 5º CF"
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Armadilha</label>
              <input
                type="text"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
                placeholder="Ex: Exceção da regra"
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Tipo</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AnkiCard['type'])}
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
              >
                <option value="pergunta">Pergunta</option>
                <option value="lacuna">Lacuna</option>
                <option value="certo_errado">Certo/Errado</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#7C636F] mb-1">Matéria</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full sm:w-64 px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
              <option value="Geral">Geral</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
          >
            Guardar card
          </button>
        </form>

        {/* Exportar para o Anki */}
        <div className="lg:col-span-5 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-1.5">
            <Download className="w-4 h-4 text-[#C69B53]" /> Exportar para o Anki
          </h2>
          <p className="text-xs text-[#7C636F] leading-relaxed">
            <strong>{newCards.length}</strong> cards novos de{' '}
            <strong>{state.ankiCards.length}</strong> no total. No Anki, vá em{' '}
            <em>Arquivo → Importar</em> e selecione o arquivo gerado (separado por tabulação).
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportToAnkiTsv(true)}
              disabled={newCards.length === 0}
              className="px-4 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
            >
              Exportar os novos ({newCards.length})
            </button>
            <button
              onClick={() => exportToAnkiTsv(false)}
              disabled={state.ankiCards.length === 0}
              className="px-4 py-2 rounded-xl bg-[#FAF0F3] hover:bg-[#F6E2E9] disabled:opacity-40 text-[#3B2630] border border-[#F0DCE2] text-xs font-medium cursor-pointer"
            >
              Exportar todos ({state.ankiCards.length})
            </button>
          </div>
        </div>
      </div>

      {/* Lista de cards */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
        <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#C69B53]" /> Seus cards ({state.ankiCards.length})
        </h2>

        {state.ankiCards.length === 0 ? (
          <p className="text-xs text-[#7C636F]">Nenhum card criado ainda.</p>
        ) : (
          <div className="divide-y divide-[#FAF0F3]">
            {state.ankiCards.map((c) => (
              <div key={c.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-[#7C636F]">
                    <span className="font-semibold text-[#9E4B6C]">{c.subject}</span>
                    <span>· {c.type}</span>
                    {c.exported && (
                      <span className="px-1.5 py-0.5 rounded bg-[#EAF5EE] text-[#2F6F47] text-[10px]">
                        Exportado
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium text-[#3B2630]">{c.front}</div>
                  <div className="text-xs text-[#6A525D]">{c.back}</div>
                </div>
                <button
                  onClick={() => deleteAnkiCard(c.id)}
                  className="p-1 text-[#A68B97] hover:text-[#9E3B52] cursor-pointer"
                  title="Remover card"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
