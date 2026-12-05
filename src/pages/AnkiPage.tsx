import React, { useState } from 'react';
import {
  Plus,
  Download,
  Trash2,
  Layers,
  Sparkles,
  Loader2,
  Check,
  X,
  Play,
  RotateCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';
import type { AnkiCard } from '../types/study';

interface DraftAiCard {
  id: string;
  front: string;
  back: string;
  source: string;
  trap: string;
  type: AnkiCard['type'];
  subject: string;
}

export const AnkiPage: React.FC = () => {
  const { state, activeTrack, addAnkiCard, deleteAnkiCard, markAnkiCardsExported } = useStudy();
  const subjects = activeTrack?.subjects ?? [];
  const defaultSubject = subjects[0]?.name ?? 'Geral';

  // Gerar cards com IA
  const [aiSubject, setAiSubject] = useState(defaultSubject);
  const [aiText, setAiText] = useState('');
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiDrafts, setAiDrafts] = useState<DraftAiCard[]>([]);

  // Card feito à mão
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [source, setSource] = useState('');
  const [trap, setTrap] = useState('');
  const [type, setType] = useState<AnkiCard['type']>('pergunta');
  const [subject, setSubject] = useState(defaultSubject);

  // Modo de estudo / revisão interativa de flashcards
  const [studyOpen, setStudyOpen] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [expandedText, setExpandedText] = useState(false);
  const [selectedStudySubjects, setSelectedStudySubjects] = useState<string[]>([]);

  const newCards = state.ankiCards.filter((c) => !c.exported);

  // Matérias que já possuem cards cadastrados (com contagem)
  const cardSubjects = Array.from(
    state.ankiCards.reduce((map, card) => {
      map.set(card.subject, (map.get(card.subject) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  ).map(([name, count]) => ({ name, count }));

  const practiceCards =
    selectedStudySubjects.length === 0
      ? state.ankiCards
      : state.ankiCards.filter((c) => selectedStudySubjects.includes(c.subject));

  const toggleStudySubject = (subName: string) => {
    setStudyIndex(0);
    setShowAnswer(false);
    setExpandedText(false);
    setSelectedStudySubjects((prev) =>
      prev.includes(subName) ? prev.filter((s) => s !== subName) : [...prev, subName]
    );
  };

  const handleGenerateWithAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiText.trim().length < 15) {
      setAiError('Cole um texto um pouco maior (artigo de lei, tese ou resumo) para gerar cards.');
      return;
    }
    setAiError(null);
    setAiLoading(true);
    setAiDrafts([]);

    try {
      const response = await fetch('/api/generate-anki', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: aiSubject,
          text: aiText,
          count: aiCount,
        }),
      });
      const data = (await response.json()) as {
        cards?: Omit<DraftAiCard, 'id' | 'subject'>[];
        error?: string;
      };
      if (!response.ok || !data.cards) {
        setAiError(data.error || 'Não foi possível gerar cards agora.');
      } else {
        setAiDrafts(
          data.cards.map((c, idx) => ({
            ...c,
            id: `draft-${Date.now()}-${idx}`,
            subject: aiSubject,
          }))
        );
      }
    } catch {
      setAiError(
        'Não foi possível conectar ao gerador de IA. Verifique se está na Vercel com GEMINI_API_KEY configurada.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveDraft = (draft: DraftAiCard) => {
    addAnkiCard({
      front: draft.front,
      back: draft.back,
      source: draft.source,
      trap: draft.trap,
      type: draft.type,
      subject: draft.subject,
    });
    setAiDrafts((prev) => prev.filter((d) => d.id !== draft.id));
  };

  const handleSaveAllDrafts = () => {
    for (const draft of aiDrafts) {
      addAnkiCard({
        front: draft.front,
        back: draft.back,
        source: draft.source,
        trap: draft.trap,
        type: draft.type,
        subject: draft.subject,
      });
    }
    setAiDrafts([]);
    setAiText('');
  };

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
        subtitle="Gere cards com IA, pratique aqui mesmo ou baixe em .txt para o app Anki."
        ratImage="/rats/rat-anki.jpg"
        ratAlt="Ratinho com flashcards do Anki"
        action={
          state.ankiCards.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setStudyIndex(0);
                setShowAnswer(false);
                setStudyOpen((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {studyOpen ? 'Fechar prática' : `Praticar cards (${state.ankiCards.length})`}
            </button>
          ) : undefined
        }
      />

      {/* Modo interativo de revisão de flashcards dentro do StudyRat */}
      {studyOpen && state.ankiCards.length > 0 && (
        <div className="bg-white border border-[#EDD8B0] rounded-2xl p-6 space-y-4">
          {/* Seletor de matérias com cards para praticar */}
          {cardSubjects.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[#FAF0F3]">
              <span className="text-[11px] font-medium text-[#7C636F] mr-1">Praticar:</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudySubjects([]);
                  setStudyIndex(0);
                  setShowAnswer(false);
                  setExpandedText(false);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  selectedStudySubjects.length === 0
                    ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                    : 'bg-[#FAF0F3] border-[#F0DCE2] text-[#7C636F] hover:bg-white'
                }`}
              >
                Todas ({state.ankiCards.length})
              </button>
              {cardSubjects.map((sub) => {
                const active = selectedStudySubjects.includes(sub.name);
                return (
                  <button
                    key={sub.name}
                    type="button"
                    onClick={() => toggleStudySubject(sub.name)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                        : 'bg-[#FAF0F3] border-[#F0DCE2] text-[#7C636F] hover:bg-white'
                    }`}
                  >
                    {sub.name} ({sub.count})
                  </button>
                );
              })}
            </div>
          )}

          {(() => {
            const safeIdx = Math.min(studyIndex, Math.max(0, practiceCards.length - 1));
            const card = practiceCards[safeIdx];
            if (!card) return null;
            return (
              <>
                <div className="flex items-center justify-between text-xs text-[#7C636F]">
                  <span className="font-semibold text-[#9E4B6C]">
                    {card.subject} · <span className="uppercase">{card.type}</span>
                  </span>
                  <span>
                    Card {safeIdx + 1} de {practiceCards.length}
                  </span>
                </div>

                <div
                  onClick={() => {
                    setShowAnswer((v) => !v);
                    setExpandedText(false);
                  }}
                  className="min-h-40 rounded-2xl bg-[#FDF6F8] border border-[#F0DCE2] p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors hover:bg-[#FAF0F3]"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9A7228] mb-2">
                    {showAnswer ? 'Resposta (Verso)' : 'Pergunta (Frente)'}
                  </span>
                  {(() => {
                    const activeText = showAnswer ? card.back : card.front;
                    const isLong = activeText.length > 220;
                    return (
                      <>
                        <p
                          className={`text-base sm:text-lg font-medium text-[#3B2630] max-w-2xl leading-relaxed whitespace-pre-line ${
                            isLong && !expandedText ? 'line-clamp-4' : ''
                          }`}
                        >
                          {activeText}
                        </p>
                        {isLong && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedText((v) => !v);
                            }}
                            className="mt-2 text-xs font-semibold text-[#9E4B6C] hover:underline cursor-pointer"
                          >
                            {expandedText ? 'Recolher texto' : 'Expandir texto completo'}
                          </button>
                        )}
                      </>
                    );
                  })()}
                  {showAnswer && (card.source || card.trap) && (
                    <div className="mt-3 text-xs text-[#9A7228] bg-[#FBF5E8] border border-[#EDD8B0] rounded-xl px-3 py-1.5">
                      {card.source && <span>Fonte: {card.source}</span>}
                      {card.source && card.trap && ' · '}
                      {card.trap && <span>Armadilha: {card.trap}</span>}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer(false);
                      setExpandedText(false);
                      setStudyIndex((i) => (i > 0 ? i - 1 : practiceCards.length - 1));
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#F0DCE2] text-xs font-medium text-[#3B2630] hover:bg-[#FAF0F3] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> Anterior
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer((v) => !v);
                      setExpandedText(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FBF5E8] border border-[#EDD8B0] text-xs font-semibold text-[#9A7228] hover:bg-[#F4E7C8] cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    {showAnswer ? 'Ver frente' : 'Mostrar resposta'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAnswer(false);
                      setExpandedText(false);
                      setStudyIndex((i) => (i + 1) % practiceCards.length);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#F0DCE2] text-xs font-medium text-[#3B2630] hover:bg-[#FAF0F3] cursor-pointer"
                  >
                    Próximo <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Esquerda: Gerar cards com IA */}
        <div className="lg:col-span-6 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#C69B53]" /> Gerar cards com IA
          </h2>
          <p className="text-xs text-[#7C636F] leading-relaxed">
            Cole um artigo de lei, uma tese, um resumo ou os erros da semana. Os cards voltam para
            você conferir antes de guardar.
          </p>

          <form onSubmit={handleGenerateWithAI} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#7C636F] mb-1">Matéria</label>
                <select
                  value={aiSubject}
                  onChange={(e) => setAiSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                  <option value="Geral">Geral</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#7C636F] mb-1">Qtd. de cards</label>
                <select
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
                >
                  {[3, 5, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} cards
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Texto</label>
              <textarea
                rows={6}
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
                placeholder="Cole aqui o artigo de lei, súmula, anotação ou trecho do conteúdo..."
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>

            {aiError && (
              <div className="text-xs text-[#9E3B52] bg-[#FCEEEF] border border-[#F2C6CE] rounded-xl px-3 py-2">
                {aiError}
              </div>
            )}

            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Gerando cards...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Gerar cards
                </>
              )}
            </button>
          </form>

          {/* Prévia dos cards gerados pela IA para conferir antes de guardar */}
          {aiDrafts.length > 0 && (
            <div className="pt-4 border-t border-[#FAF0F3] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#3B2630]">
                  Conferir cards gerados ({aiDrafts.length})
                </span>
                <button
                  type="button"
                  onClick={handleSaveAllDrafts}
                  className="px-3 py-1.5 rounded-lg bg-[#FBF5E8] hover:bg-[#F4E7C8] border border-[#EDD8B0] text-[#9A7228] text-xs font-semibold cursor-pointer"
                >
                  Guardar todos
                </button>
              </div>
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {aiDrafts.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl bg-[#FDF9FA] border border-[#F0DCE2] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#F6E2E9] text-[#863B59]">
                        {d.type}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSaveDraft(d)}
                          className="p-1 rounded-lg bg-[#EAF5EE] text-[#2F6F47] hover:bg-[#D8EDE0] cursor-pointer"
                          title="Guardar este card"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiDrafts((prev) => prev.filter((x) => x.id !== d.id))}
                          className="p-1 rounded-lg text-[#A68B97] hover:text-[#9E3B52] cursor-pointer"
                          title="Descartar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-[#3B2630]">{d.front}</div>
                    <div className="text-xs text-[#6A525D]">{d.back}</div>
                    {(d.source || d.trap) && (
                      <div className="text-[10px] text-[#9A7228]">
                        {d.source && <span>Fonte: {d.source}</span>}
                        {d.source && d.trap && ' · '}
                        {d.trap && <span>Armadilha: {d.trap}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Direita: Card feito à mão + Exportar */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleCreate}
            className="bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4"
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
                  placeholder="Ex: Exceção"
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

            <div className="pt-4 border-t border-[#FAF0F3] space-y-2.5">
              <h3 className="text-xs font-semibold text-[#3B2630] flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-[#C69B53]" /> Exportar arquivo .txt para o Anki
              </h3>
              <p className="text-[11px] text-[#7C636F]">
                Gera um arquivo <strong>.txt</strong> compatível com o app Anki (<strong>{newCards.length}</strong> novos de{' '}
                <strong>{state.ankiCards.length}</strong>). No Anki, abra em <em>Arquivo → Importar</em> — ou clique em <strong>Praticar cards</strong> no topo para revisar aqui mesmo.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => exportToAnkiTsv(true)}
                  disabled={newCards.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                >
                  Baixar novos (.txt) ({newCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => exportToAnkiTsv(false)}
                  disabled={state.ankiCards.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-[#FAF0F3] hover:bg-[#F6E2E9] disabled:opacity-40 text-[#3B2630] border border-[#F0DCE2] text-xs font-medium cursor-pointer"
                >
                  Baixar todos (.txt) ({state.ankiCards.length})
                </button>
              </div>
            </div>
          </form>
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
