import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { toISODate } from '../lib/dateUtils';
import { PageHeader } from '../components/PageHeader';

export const ErrosPage: React.FC = () => {
  const {
    state,
    activeTrack,
    errorBoxes,
    addErrorBox,
    deleteErrorBox,
    errorTricks,
    addErrorTrick,
    deleteErrorTrick,
    addError,
    deleteError,
  } = useStudy();
  const subjects = activeTrack?.subjects ?? [];

  const [date, setDate] = useState(toISODate());
  const [subject, setSubject] = useState(subjects[0]?.name ?? 'Geral');
  const [topic, setTopic] = useState('');
  const [itemRef, setItemRef] = useState('');
  const [thought, setThought] = useState('');
  const [correction, setCorrection] = useState('');
  const [box, setBox] = useState<string>(errorBoxes[0]?.id ?? '1');
  const [trick, setTrick] = useState('');
  const [filterBox, setFilterBox] = useState<string>('all');

  // Nova caixa personalizada
  const [showNewBox, setShowNewBox] = useState(false);
  const [newBoxLabel, setNewBoxLabel] = useState('');

  // Novo truque da banca personalizado
  const [showNewTrick, setShowNewTrick] = useState(false);
  const [newTrickLabel, setNewTrickLabel] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !correction.trim()) return;
    addError({
      date,
      subject,
      topic: topic.trim(),
      itemRef: itemRef.trim(),
      thought: thought.trim(),
      correction: correction.trim(),
      box,
      trick: trick || undefined,
    });
    setTopic('');
    setItemRef('');
    setThought('');
    setCorrection('');
    setTrick('');
  };

  const handleCreateBox = () => {
    if (!newBoxLabel.trim()) return;
    addErrorBox(newBoxLabel.trim());
    setNewBoxLabel('');
    setShowNewBox(false);
  };

  const handleCreateTrick = () => {
    const trimmed = newTrickLabel.trim();
    if (!trimmed) return;
    addErrorTrick(trimmed);
    setTrick(trimmed);
    setNewTrickLabel('');
    setShowNewTrick(false);
  };

  const getBoxLabel = (boxId: string | number) => {
    const strId = String(boxId);
    return errorBoxes.find((b) => b.id === strId)?.label ?? `Caixa ${strId}`;
  };

  const totalErrors = state.errors.length;
  const filteredErrors =
    filterBox === 'all'
      ? state.errors
      : state.errors.filter((e) => String(e.box) === filterBox);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Caderno de erros"
        subtitle="Organize seus erros por caixas personalizadas e mapeie os truques da banca."
        ratImage="/rats/rat-errors.jpg"
        ratAlt="Ratinho revisando o caderno de erros"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630] flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#9E4B6C]" /> Anotar um erro
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Matéria</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Tópico</label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex: Controle de constitucionalidade"
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7C636F] mb-1">Item (prova e número)</label>
              <input
                type="text"
                value={itemRef}
                onChange={(e) => setItemRef(e.target.value)}
                placeholder="Ex: Simulado 1, questão 42"
                className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#7C636F] mb-1">O que eu pensei</label>
            <textarea
              rows={2}
              value={thought}
              onChange={(e) => setThought(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs text-[#7C636F] mb-1">O certo, com a fonte</label>
            <textarea
              rows={2}
              required
              value={correction}
              onChange={(e) => setCorrection(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
            />
          </div>

          {/* Caixas personalizáveis */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A68B97]">
                Caixa / Categoria
              </label>
              <button
                type="button"
                onClick={() => setShowNewBox((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9E4B6C] hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Nova caixa
              </button>
            </div>

            {showNewBox && (
              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  value={newBoxLabel}
                  onChange={(e) => setNewBoxLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateBox();
                    }
                  }}
                  placeholder="Ex: 4 · faltou atenção, Decoreba..."
                  className="flex-1 px-3 py-1.5 text-xs bg-[#FDF6F8] border border-[#EDD8B0] rounded-xl focus:outline-none focus:border-[#C69B53]"
                />
                <button
                  type="button"
                  onClick={handleCreateBox}
                  className="px-3 py-1.5 rounded-xl bg-[#FBF5E8] border border-[#EDD8B0] text-[#9A7228] text-xs font-semibold cursor-pointer"
                >
                  Criar
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {errorBoxes.map((b) => {
                const isSelected = box === b.id;
                const isDefault = b.id === '1' || b.id === '2' || b.id === '3';
                return (
                  <div key={b.id} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => setBox(b.id)}
                      className={`px-3 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                        !isDefault ? 'rounded-l-xl border-r-0' : 'rounded-xl'
                      } ${
                        isSelected
                          ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                          : 'bg-white border-[#F0DCE2] text-[#7C636F] hover:bg-[#FAF0F3]'
                      }`}
                    >
                      {b.label}
                    </button>
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteErrorBox(b.id);
                          if (box === b.id) setBox(errorBoxes[0]?.id ?? '1');
                        }}
                        className={`px-1.5 py-1.5 rounded-r-xl border text-xs cursor-pointer ${
                          isSelected
                            ? 'bg-[#863B59] border-[#9E4B6C] text-white'
                            : 'bg-[#FAF0F3] border-[#F0DCE2] text-[#A68B97] hover:text-[#9E3B52]'
                        }`}
                        title="Remover caixa personalizada"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs text-[#7C636F]">
                Truque da banca (opcional)
              </label>
              <button
                type="button"
                onClick={() => setShowNewTrick((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9E4B6C] hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Novo marcador
              </button>
            </div>

            {showNewTrick && (
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newTrickLabel}
                  onChange={(e) => setNewTrickLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateTrick();
                    }
                  }}
                  placeholder="Ex: Cobrou letra fria da lei, Súmula recente..."
                  className="flex-1 px-3 py-1.5 text-xs bg-[#FDF6F8] border border-[#EDD8B0] rounded-xl focus:outline-none focus:border-[#C69B53]"
                />
                <button
                  type="button"
                  onClick={handleCreateTrick}
                  className="px-3 py-1.5 rounded-xl bg-[#FBF5E8] border border-[#EDD8B0] text-[#9A7228] text-xs font-semibold cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            )}

            <select
              value={trick}
              onChange={(e) => setTrick(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl"
            >
              <option value="">Nenhum / não se aplica</option>
              {errorTricks.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
          >
            Guardar o erro
          </button>
        </form>

        {/* Estatísticas */}
        <div className="lg:col-span-5 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-5">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630]">
            O que os erros dizem
          </h2>

          <div className="space-y-3">
            {errorBoxes.map((b) => {
              const count = state.errors.filter((e) => String(e.box) === b.id).length;
              const pct = totalErrors > 0 ? Math.round((count / totalErrors) * 100) : 0;
              return (
                <div key={b.id} className="space-y-1">
                  <div className="flex justify-between text-xs text-[#3B2630]">
                    <span>{b.label}</span>
                    <span className="text-[#7C636F]">{count}</span>
                  </div>
                  <div className="h-1.5 bg-[#FAF0F3] rounded-full overflow-hidden">
                    <div className="h-full bg-[#9E4B6C]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#FAF0F3] space-y-2.5">
            <h3 className="text-xs font-semibold text-[#3B2630]">
              Truques da banca que te pegaram
            </h3>
            {errorTricks.map((t) => {
              const c = state.errors.filter((e) => e.trick === t).length;
              const pct = totalErrors > 0 ? Math.round((c / totalErrors) * 100) : 0;
              return (
                <div key={t} className="space-y-1 group">
                  <div className="flex justify-between items-center text-[11px] text-[#6A525D] gap-2">
                    <span className="truncate">{t}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => deleteErrorTrick(t)}
                        className="opacity-0 group-hover:opacity-100 text-[#CBB3BD] hover:text-[#9E3B52] cursor-pointer"
                        title="Remover marcador"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="h-1 bg-[#FBF5E8] rounded-full overflow-hidden">
                    <div className="h-full bg-[#C69B53]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lista de erros */}
      <div className="bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-lg font-semibold text-[#3B2630]">
            Todos os erros ({filteredErrors.length})
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setFilterBox('all')}
              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                filterBox === 'all'
                  ? 'bg-[#9E4B6C] text-white'
                  : 'bg-[#FAF0F3] text-[#7C636F] hover:bg-[#F6E2E9]'
              }`}
            >
              Todos
            </button>
            {errorBoxes.map((b) => (
              <button
                key={b.id}
                onClick={() => setFilterBox(b.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  filterBox === b.id
                    ? 'bg-[#9E4B6C] text-white'
                    : 'bg-[#FAF0F3] text-[#7C636F] hover:bg-[#F6E2E9]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {filteredErrors.length === 0 ? (
          <p className="text-xs text-[#7C636F]">Nenhum erro anotado nesta categoria ainda.</p>
        ) : (
          <div className="divide-y divide-[#FAF0F3]">
            {filteredErrors.map((err) => (
              <div key={err.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#3B2630]">{err.topic}</span>
                    <span className="text-[#7C636F]">· {err.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FBF5E8] text-[#9A7228] text-[10px] font-medium">
                      {getBoxLabel(err.box)}
                    </span>
                    {err.trick && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF0F3] text-[#863B59] text-[10px]">
                        {err.trick}
                      </span>
                    )}
                  </div>
                  {err.thought && (
                    <p className="text-xs text-[#7C636F]">
                      <strong>Pensei:</strong> {err.thought}
                    </p>
                  )}
                  <p className="text-xs text-[#3B2630]">
                    <strong>Certo:</strong> {err.correction}
                  </p>
                </div>
                <button
                  onClick={() => deleteError(err.id)}
                  className="p-1 text-[#A68B97] hover:text-[#9E3B52] cursor-pointer"
                  title="Remover erro"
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
