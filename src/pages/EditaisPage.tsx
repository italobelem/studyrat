import React, { useEffect, useRef, useState } from 'react';
import {
  FileUp,
  Plus,
  Search,
  Check,
  Trash2,
  Loader2,
  FileText,
  X,
  Sparkles,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  extractSubjectsForCargo,
  parseEditalPdfDocument,
  type ParsedEditalDocument,
} from '../lib/pdfParser';
import { detectCargosWithAI, extractSyllabusWithAI } from '../lib/aiEditalParser';
import { PageHeader } from '../components/PageHeader';
import type { Subject, TopicStatus } from '../types/study';

const STATUS_STYLE: Record<TopicStatus, { label: string; badge: string }> = {
  pendente: { label: 'Pendente', badge: 'bg-[#FAF0F3] text-[#7C636F]' },
  estudado: { label: 'Estudado', badge: 'bg-[#F6E2E9] text-[#863B59]' },
  revisado: { label: 'Revisado', badge: 'bg-[#FBF5E8] text-[#9A7228]' },
  dominado: { label: 'Dominado', badge: 'bg-[#EAF5EE] text-[#2F6F47]' },
};

export const EditaisPage: React.FC = () => {
  const {
    state,
    activeTrack,
    setActiveTrackId,
    addTrack,
    updateTrackExamDate,
    deleteTrack,
    addSubject,
    deleteSubject,
    addTopic,
    cycleTopicStatus,
    deleteTopic,
  } = useStudy();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicCode, setNewTopicCode] = useState('');
  const [newTopicTitle, setNewTopicTitle] = useState('');

  // PDF Import + RAG/IA state
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfStage, setPdfStage] = useState<'idle' | 'reading' | 'ready' | 'extracting'>('idle');
  const [pdfStatusMsg, setPdfStatusMsg] = useState('');
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<ParsedEditalDocument | null>(null);
  const [detectedCargos, setDetectedCargos] = useState<string[]>([]);
  const [selectedCargo, setSelectedCargo] = useState<string>('');
  const [customCargoInput, setCustomCargoInput] = useState<string>('');
  const [previewSubjects, setPreviewSubjects] = useState<Subject[]>([]);
  const [extractionInfo, setExtractionInfo] = useState<string | null>(null);
  const [pdfTrackName, setPdfTrackName] = useState('');
  const [pdfExamDate, setPdfExamDate] = useState('');
  const [pdfExamConfirmed, setPdfExamConfirmed] = useState(true);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeTrack && activeTrack.subjects.length > 0) {
      if (!activeTrack.subjects.some((s) => s.id === selectedSubjectId)) {
        setSelectedSubjectId(activeTrack.subjects[0].id);
      }
    } else {
      setSelectedSubjectId('');
    }
  }, [activeTrack, selectedSubjectId]);

  const allTopics = activeTrack?.subjects.flatMap((s) => s.topics) ?? [];
  const studiedCount = allTopics.filter((t) => t.status === 'estudado').length;
  const reviewedCount = allTopics.filter((t) => t.status === 'revisado').length;
  const masteredCount = allTopics.filter((t) => t.status === 'dominado').length;
  const seenCount = studiedCount + reviewedCount + masteredCount;
  const seenPct = allTopics.length > 0 ? Math.round((seenCount / allTopics.length) * 100) : 0;

  const selectedSubject = activeTrack?.subjects.find((s) => s.id === selectedSubjectId);

  const filteredTopics = (selectedSubject?.topics ?? []).filter(
    (t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Passo 1: Ler PDF + RAG preliminar + Detectar cargos (com IA se configurada)
  const handlePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfError(null);
    setPdfStage('reading');
    setPdfStatusMsg('Lendo páginas do PDF e isolando o Conteúdo Programático (RAG preliminar)...');
    setPdfDoc(null);
    setDetectedCargos([]);
    setSelectedCargo('');
    setCustomCargoInput('');
    setPreviewSubjects([]);
    setExtractionInfo(null);
    setPdfTrackName(file.name.replace(/\.pdf$/i, ''));

    try {
      const doc = await parseEditalPdfDocument(file);
      setPdfDoc(doc);

      setPdfStatusMsg('Identificando os cargos e especialidades do edital...');
      const aiCargos = await detectCargosWithAI(doc.cargoExcerptText);
      const cargosList = aiCargos ?? doc.cargos.map((c) => c.name);

      setDetectedCargos(cargosList);
      setSelectedCargo(cargosList[0] ?? '__custom__');
      setPdfStage('ready');
      setPdfStatusMsg('');
    } catch {
      setPdfError(
        'Não foi possível ler este PDF. Verifique se o arquivo possui texto selecionável.'
      );
      setPdfStage('idle');
    } finally {
      e.target.value = '';
    }
  };

  // Passo 2: Extrair matérias APENAS do cargo selecionado no Dropdown (zero lag ao digitar!)
  const handleExtractForSelectedCargo = async () => {
    if (!pdfDoc) return;
    setPdfError(null);
    setExtractionInfo(null);

    const cargoTarget =
      selectedCargo === '__custom__'
        ? customCargoInput.trim()
        : selectedCargo === '__all__'
        ? ''
        : selectedCargo;

    setPdfStage('extracting');

    try {
      if (cargoTarget) {
        setPdfStatusMsg(`Selecionando matérias e tópicos para "${cargoTarget}"...`);
        const aiSubjects = await extractSyllabusWithAI(pdfDoc.syllabusText, cargoTarget);
        if (aiSubjects && aiSubjects.length > 0) {
          setPreviewSubjects(aiSubjects);
          setExtractionInfo(
            `Conteúdo filtrado para "${cargoTarget}" (Conhecimentos Gerais + Específicos).`
          );
          setPdfStage('ready');
          return;
        }
      }

      // Fallback local (RAG) caso a API não esteja disponível localmente
      setPdfStatusMsg('Filtrando matérias do edital...');
      const res = extractSubjectsForCargo(pdfDoc, cargoTarget);
      setPreviewSubjects(res.subjects);
      if (res.matchedMode === 'cargo') {
        setExtractionInfo(`Filtro ativo: ${res.matchedSectionNames.join(' + ')}`);
      } else if (res.matchedMode === 'not_found' && cargoTarget) {
        setExtractionInfo(
          `Cargo "${cargoTarget}" não encontrado diretamente — exibindo todas as matérias detectadas.`
        );
      } else {
        setExtractionInfo('Exibindo todas as matérias detectadas no edital.');
      }
      setPdfStage('ready');
    } catch {
      setPdfError('Erro ao extrair matérias do edital. Tente novamente.');
      setPdfStage('ready');
    } finally {
      setPdfStatusMsg('');
    }
  };

  const handleConfirmPdfImport = () => {
    if (!pdfDoc || previewSubjects.length === 0) return;
    const cargoLabel =
      selectedCargo === '__custom__'
        ? customCargoInput.trim()
        : selectedCargo === '__all__'
        ? ''
        : selectedCargo;
    const baseName = pdfTrackName.trim() || 'Edital importado';
    const fullName = cargoLabel ? `${baseName} · ${cargoLabel}` : baseName;

    addTrack({
      id: `track-pdf-${Date.now()}`,
      name: fullName,
      subtitle: `Importado de PDF (${pdfDoc.pageCount} pág.)`,
      examDate: pdfExamDate || undefined,
      examConfirmed: pdfExamConfirmed,
      subjects: previewSubjects,
    });
    setPdfModalOpen(false);
    setPdfStage('idle');
    setPdfDoc(null);
    setPreviewSubjects([]);
    setDetectedCargos([]);
    setSelectedCargo('');
    setCustomCargoInput('');
    setPdfExamDate('');
    setPdfExamConfirmed(true);
    setExtractionInfo(null);
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrack || !newSubjectName.trim()) return;
    addSubject(activeTrack.id, newSubjectName);
    setNewSubjectName('');
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrack || !selectedSubject || !newTopicTitle.trim()) return;
    addTopic(activeTrack.id, selectedSubject.id, newTopicCode, newTopicTitle);
    setNewTopicCode('');
    setNewTopicTitle('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Editais e trilhas"
        subtitle="Conteúdo programático item por item: estudado, revisado e dominado."
        ratImage="/rats/rat-editais.jpg"
        ratAlt="Ratinho estudando edital"
        action={
          <button
            onClick={() => setPdfModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            Importar edital (PDF)
          </button>
        }
      />

      {/* Seletor de trilhas + excluir trilha + busca */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {state.tracks.map((track) => {
            const isSelected = track.id === activeTrack?.id;
            return (
              <div key={track.id} className="inline-flex items-center">
                <button
                  onClick={() => setActiveTrackId(track.id)}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    state.tracks.length > 1 ? 'rounded-l-xl border-r-0' : 'rounded-xl'
                  } ${
                    isSelected
                      ? 'bg-white border-[#9E4B6C] text-[#3B2630]'
                      : 'bg-[#FAF0F3] border-[#F0DCE2] text-[#7C636F] hover:bg-white'
                  }`}
                >
                  {track.name}
                </button>
                {state.tracks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Excluir o edital "${track.name}"?`)) {
                        deleteTrack(track.id);
                      }
                    }}
                    className={`px-2 py-2 rounded-r-xl border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#9E4B6C] text-[#A68B97] hover:text-[#9E3B52]'
                        : 'bg-[#FAF0F3] border-[#F0DCE2] text-[#A68B97] hover:text-[#9E3B52]'
                    }`}
                    title={`Excluir ${track.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#A68B97] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Procurar no edital..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
          />
        </div>
      </div>

      {/* Conteúdo principal */}
      {activeTrack ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna esquerda: matérias */}
          <div className="lg:col-span-4 bg-white border border-[#F0DCE2] rounded-2xl p-5 space-y-4">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-editorial text-3xl font-semibold text-[#3B2630]">
                  {seenPct}%
                </span>
                <span className="text-xs text-[#7C636F]">
                  {seenCount} de {allTopics.length} vistos
                </span>
              </div>
              <div className="h-2 bg-[#FAF0F3] rounded-full overflow-hidden mt-2 mb-2.5">
                <div
                  className="h-full bg-[#9E4B6C] rounded-full transition-all"
                  style={{ width: `${seenPct}%` }}
                />
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#7C636F]">
                <span>Estudado {studiedCount}</span>
                <span>· Revisado {reviewedCount}</span>
                <span>· Dominado {masteredCount}</span>
              </div>

              {/* Data da prova do edital ativo (integrada ao Calendário e O Ano) */}
              <div className="mt-3 pt-3 border-t border-[#FAF0F3] flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-[#7C636F] shrink-0">
                  Data da prova:
                </label>
                <input
                  type="date"
                  value={activeTrack.examDate ?? ''}
                  onChange={(e) =>
                    updateTrackExamDate(
                      activeTrack.id,
                      e.target.value,
                      Boolean(activeTrack.examConfirmed ?? true)
                    )
                  }
                  className="px-2 py-1 text-[11px] bg-[#FDF6F8] border border-[#EDD8B0] rounded-lg text-[#3B2630] focus:outline-none focus:border-[#9E4B6C]"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[#FAF0F3]">
              {activeTrack.subjects.map((sub) => {
                const subSeen = sub.topics.filter((t) => t.status !== 'pendente').length;
                const pct =
                  sub.topics.length > 0 ? Math.round((subSeen / sub.topics.length) * 100) : 0;
                const isSelected = sub.id === selectedSubjectId;

                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubjectId(sub.id)}
                    className={`w-full p-2.5 rounded-xl text-left transition-colors cursor-pointer group ${
                      isSelected ? 'bg-[#FDF0F4]' : 'hover:bg-[#FDF9FA]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1 gap-1.5">
                      <span
                        className={`font-medium truncate pr-1 ${
                          isSelected ? 'text-[#3B2630]' : 'text-[#6A525D]'
                        }`}
                      >
                        {sub.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-[#7C636F]">
                          {subSeen}/{sub.topics.length}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`Excluir a matéria "${sub.name}" e seus tópicos?`)) {
                              deleteSubject(activeTrack.id, sub.id);
                            }
                          }}
                          className={`p-0.5 rounded text-[#CBB3BD] hover:text-[#9E3B52] transition-opacity cursor-pointer ${
                            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                          title={`Excluir ${sub.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 bg-[#FAF0F3] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C69B53] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddSubject} className="pt-2 border-t border-[#FAF0F3] flex gap-2">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Nova matéria..."
                className="flex-1 px-2.5 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-lg focus:outline-none focus:border-[#C69B53]"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-lg bg-[#FAF0F3] hover:bg-[#F6E2E9] text-[#3B2630] text-xs font-medium cursor-pointer"
                title="Adicionar matéria"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Coluna direita: tópicos da matéria */}
          <div className="lg:col-span-8 bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4">
            {selectedSubject ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
                    {selectedSubject.name}{' '}
                    <span className="text-sm font-sans font-normal text-[#7C636F]">
                      · {selectedSubject.topics.filter((t) => t.status !== 'pendente').length} de{' '}
                      {selectedSubject.topics.length}
                    </span>
                  </h2>
                </div>

                <p className="text-xs text-[#7C636F]">
                  Clique no status para alternar (Pendente → Estudado → Revisado → Dominado). Ao
                  marcar como <strong>Estudado</strong>, as revisões D+1, D+7 e D+30 são agendadas
                  automaticamente.
                </p>

                <div className="divide-y divide-[#FAF0F3]">
                  {filteredTopics.map((topic) => {
                    const st = STATUS_STYLE[topic.status];
                    return (
                      <div
                        key={topic.id}
                        className="py-3.5 flex items-start justify-between gap-3 group"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            onClick={() =>
                              cycleTopicStatus(activeTrack.id, selectedSubject.id, topic.id)
                            }
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              topic.status !== 'pendente'
                                ? 'bg-[#9E4B6C] border-[#9E4B6C] text-white'
                                : 'border-[#DEC4CE] hover:border-[#9E4B6C]'
                            }`}
                            title="Alterar status"
                          >
                            {topic.status !== 'pendente' && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="min-w-0">
                            <div className="text-sm text-[#3B2630] leading-snug">
                              <span className="font-semibold mr-1.5">{topic.code}</span>
                              {topic.title}
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <button
                                onClick={() =>
                                  cycleTopicStatus(activeTrack.id, selectedSubject.id, topic.id)
                                }
                                className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md cursor-pointer ${st.badge}`}
                              >
                                {st.label}
                              </button>
                              {topic.studiedAt && (
                                <span className="text-[11px] text-[#A68B97]">
                                  Estudado em {topic.studiedAt}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() =>
                            deleteTopic(activeTrack.id, selectedSubject.id, topic.id)
                          }
                          className="p-1 text-[#CBB3BD] hover:text-[#9E3B52] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Remover tópico"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  {filteredTopics.length === 0 && (
                    <p className="py-6 text-center text-xs text-[#7C636F]">
                      Nenhum tópico encontrado. Adicione um abaixo ou importe um PDF.
                    </p>
                  )}
                </div>

                {/* Adicionar tópico */}
                <form
                  onSubmit={handleAddTopic}
                  className="pt-4 border-t border-[#FAF0F3] flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={newTopicCode}
                    onChange={(e) => setNewTopicCode(e.target.value)}
                    placeholder="Nº (ex: 1.1)"
                    className="sm:w-24 px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                  />
                  <input
                    type="text"
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    placeholder="Adicionar novo tópico nesta matéria..."
                    className="flex-1 px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
                  >
                    Adicionar
                  </button>
                </form>
              </>
            ) : (
              <p className="text-sm text-[#7C636F]">Selecione ou crie uma matéria ao lado.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#F0DCE2] rounded-2xl p-8 text-center text-sm text-[#7C636F]">
          Nenhuma trilha cadastrada. Importe um PDF de edital para começar.
        </div>
      )}

      {/* Modal de Importação de PDF com RAG preliminar + IA (CAG) + Dropdown de Cargos */}
      {pdfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3B2630]/35 backdrop-blur-[1px]">
          <div className="w-full max-w-xl bg-white border border-[#F0DCE2] rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
                Importar edital em PDF
              </h2>
              <button
                onClick={() => setPdfModalOpen(false)}
                className="p-1.5 rounded-lg text-[#7C636F] hover:bg-[#FAF0F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#7C636F] leading-relaxed">
              Envie o PDF do edital. O StudyRat identifica os cargos disponíveis para você escolher
              a sua especialidade e montar o plano automaticamente.
            </p>

            {/* Área de upload */}
            <div
              onClick={() => pdfStage !== 'reading' && pdfStage !== 'extracting' && pdfInputRef.current?.click()}
              className="border-2 border-dashed border-[#E8CED7] hover:border-[#9E4B6C] rounded-2xl p-5 text-center bg-[#FDF9FA] cursor-pointer transition-colors"
            >
              {pdfStage === 'reading' || pdfStage === 'extracting' ? (
                <div className="flex flex-col items-center gap-2 text-[#9E4B6C] py-2">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs font-medium">{pdfStatusMsg}</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-[#7C636F]">
                  <FileText className="w-6 h-6 text-[#C69B53]" />
                  <span className="text-sm font-medium text-[#3B2630]">
                    {pdfDoc ? 'Trocar arquivo PDF' : 'Clique para escolher o PDF do edital'}
                  </span>
                  <span className="text-[11px]">
                    {pdfDoc
                      ? `Carregado: ${pdfTrackName} (${pdfDoc.pageCount} páginas)`
                      : 'Editais em texto selecionável (.pdf)'}
                  </span>
                </div>
              )}
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                onChange={handlePdfSelect}
                className="hidden"
              />
            </div>

            {pdfError && (
              <div className="text-xs text-[#9E3B52] bg-[#FCEEEF] border border-[#F2C6CE] rounded-xl p-3">
                {pdfError}
              </div>
            )}

            {/* Etapa 2: Dropdown de Cargos + Botão de extração */}
            {pdfDoc && pdfStage === 'ready' && (
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#7C636F] mb-1">
                      Nome da trilha
                    </label>
                    <input
                      type="text"
                      value={pdfTrackName}
                      onChange={(e) => setPdfTrackName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#7C636F] mb-1">
                      Selecione o cargo / especialidade
                    </label>
                    <select
                      value={selectedCargo}
                      onChange={(e) => setSelectedCargo(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#EDD8B0] rounded-xl focus:outline-none focus:border-[#C69B53]"
                    >
                      {detectedCargos.map((cargo) => (
                        <option key={cargo} value={cargo}>
                          {cargo}
                        </option>
                      ))}
                      <option value="__custom__">Digitar outro cargo manualmente...</option>
                      <option value="__all__">Todos os cargos (edital completo)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#7C636F] mb-1">
                      Data da prova (integra ao Calendário)
                    </label>
                    <input
                      type="date"
                      value={pdfExamDate}
                      onChange={(e) => setPdfExamDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#EDD8B0] rounded-xl focus:outline-none focus:border-[#C69B53]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#7C636F] mb-1">
                      Status da data da prova
                    </label>
                    <select
                      value={pdfExamConfirmed ? 'confirmada' : 'estimada'}
                      onChange={(e) => setPdfExamConfirmed(e.target.value === 'confirmada')}
                      className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                    >
                      <option value="confirmada">Data confirmada no edital</option>
                      <option value="estimada">Data estimada</option>
                    </select>
                  </div>
                </div>

                {selectedCargo === '__custom__' && (
                  <div>
                    <label className="block text-xs font-medium text-[#7C636F] mb-1">
                      Nome do cargo (como está no edital)
                    </label>
                    <input
                      type="text"
                      value={customCargoInput}
                      onChange={(e) => setCustomCargoInput(e.target.value)}
                      placeholder="Ex: Desenvolvimento de Software, Analista Judiciário..."
                      className="w-full px-3 py-2 text-xs bg-[#FDF6F8] border border-[#EDD8B0] rounded-xl focus:outline-none focus:border-[#C69B53]"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleExtractForSelectedCargo}
                  className="w-full py-2.5 rounded-xl bg-[#FBF5E8] hover:bg-[#F4E7C8] border border-[#EDD8B0] text-[#9A7228] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Extrair matérias para este cargo
                </button>

                {extractionInfo && (
                  <div className="text-[11px] text-[#3B2630] bg-[#FAF0F3] border border-[#F0DCE2] rounded-xl px-3 py-2">
                    {extractionInfo}
                  </div>
                )}

                {previewSubjects.length > 0 && (
                  <div className="bg-[#FDF9FA] border border-[#F0DCE2] rounded-xl p-4 space-y-2">
                    <div className="text-xs font-semibold text-[#3B2630]">
                      Prévia ({previewSubjects.length} matérias ·{' '}
                      {previewSubjects.reduce((acc, s) => acc + s.topics.length, 0)} tópicos)
                    </div>
                    <p className="text-[11px] text-[#7C636F]">
                      Revise abaixo e remova qualquer matéria que não queira importar:
                    </p>
                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                      {previewSubjects.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-2 text-xs bg-white border border-[#F0DCE2] rounded-lg px-2.5 py-1.5"
                        >
                          <div className="truncate">
                            <span className="font-semibold text-[#9E4B6C]">{sub.name}</span>{' '}
                            <span className="text-[#7C636F]">({sub.topics.length} tópicos)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewSubjects((prev) => prev.filter((s) => s.id !== sub.id))
                            }
                            className="text-[#A68B97] hover:text-[#9E3B52] cursor-pointer shrink-0"
                            title="Remover matéria da importação"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setPdfModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#F0DCE2] text-xs font-medium text-[#7C636F] hover:bg-[#FAF0F3] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleConfirmPdfImport}
                    disabled={previewSubjects.length === 0}
                    className="px-4 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                  >
                    Importar trilha
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
