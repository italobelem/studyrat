import React, { useEffect, useState } from 'react';
import { X, Play, Pause, RotateCcw, Check } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { toISODate } from '../lib/dateUtils';

interface StudySessionModalProps {
  open: boolean;
  onClose: () => void;
}

export const StudySessionModal: React.FC<StudySessionModalProps> = ({ open, onClose }) => {
  const { activeTrack, addSession } = useStudy();
  const subjects = activeTrack?.subjects ?? [];

  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [manualMinutes, setManualMinutes] = useState('');
  const [subjectName, setSubjectName] = useState(subjects[0]?.name ?? 'Estudo Geral');
  const [topicTitle, setTopicTitle] = useState('');
  const [questionsCorrect, setQuestionsCorrect] = useState('0');
  const [questionsWrong, setQuestionsWrong] = useState('0');

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.name === subjectName)) {
      setSubjectName(subjects[0].name);
    }
  }, [subjects, subjectName]);

  if (!open) return null;

  const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const durationMinutes =
      manualMinutes.trim() !== ''
        ? Math.max(1, Number(manualMinutes) || 0)
        : Math.max(1, Math.round(seconds / 60));

    const correct = Math.max(0, Number(questionsCorrect) || 0);
    const wrong = Math.max(0, Number(questionsWrong) || 0);

    addSession({
      date: toISODate(),
      durationMinutes,
      subjectName,
      topicTitle: topicTitle.trim() || undefined,
      questionsTotal: correct + wrong,
      questionsCorrect: correct,
      questionsWrong: wrong,
    });

    setRunning(false);
    setSeconds(0);
    setManualMinutes('');
    setTopicTitle('');
    setQuestionsCorrect('0');
    setQuestionsWrong('0');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3B2630]/35 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white border border-[#F0DCE2] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/rats/rat-study.jpg"
              alt="Ratinho estudando"
              className="w-10 h-10 rounded-xl object-cover border border-[#EDD8B0] bg-white"
            />
            <h2 className="font-editorial text-xl font-semibold text-[#3B2630]">
              Sessão de estudos
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7C636F] hover:bg-[#FAF0F3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cronômetro */}
        <div className="bg-[#FDF6F8] border border-[#F0DCE2] rounded-2xl p-5 text-center mb-5">
          <div className="font-editorial text-4xl font-semibold text-[#3B2630] tracking-wider mb-3">
            {hh}:{mm}:{ss}
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-xs font-medium cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pausar' : 'Iniciar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSeconds(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#F0DCE2] text-[#7C636F] hover:bg-[#FAF0F3] text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Zerar
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#7C636F] mb-1">Matéria</label>
            <select
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
              <option value="Estudo Geral">Estudo Geral</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">
                Tópico (opcional)
              </label>
              <input
                type="text"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                placeholder="Ex: Crase"
                className="w-full px-3 py-2 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">
                Minutos (manual)
              </label>
              <input
                type="number"
                min={1}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                placeholder="Usa cronômetro"
                className="w-full px-3 py-2 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">
                Questões certas
              </label>
              <input
                type="number"
                min={0}
                value={questionsCorrect}
                onChange={(e) => setQuestionsCorrect(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">
                Questões erradas
              </label>
              <input
                type="number"
                min={0}
                value={questionsWrong}
                onChange={(e) => setQuestionsWrong(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Registrar sessão
          </button>
        </form>
      </div>
    </div>
  );
};
