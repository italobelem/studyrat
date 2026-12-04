import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Subject, TopicItem } from '../types/study';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedEditalResult {
  rawTextPreview: string;
  pageCount: number;
  subjects: Subject[];
}

export async function extractTextFromPdf(file: File): Promise<{ text: string; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageTexts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = item.str;
      } else {
        currentLine += (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
      }
      lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pageTexts.push(lines.join('\n'));
  }

  return {
    text: pageTexts.join('\n'),
    pageCount: pdf.numPages,
  };
}

/**
 * Heurística para extrair matérias e tópicos numerados de editais brasileiros.
 * Suporta cabeçalhos em CAIXA ALTA (ex: LÍNGUA PORTUGUESA, DIREITO CONSTITUCIONAL)
 * e tópicos numerados (ex: 1. ..., 1.1 ..., 2 ...).
 */
export function parseEditalText(rawText: string): Subject[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 2);

  // Tenta localizar onde começa o conteúdo programático se o PDF for um edital completo
  const startIdx = lines.findIndex((l) =>
    /CONTE[ÚU]DO\s+PROGRAM[ÁA]TICO|CONHECIMENTOS\s+(B[ÁA]SICOS|ESPEC[ÍI]FICOS|GERAIS)/i.test(l)
  );
  const relevantLines = startIdx >= 0 ? lines.slice(startIdx) : lines;

  const subjects: Subject[] = [];
  let currentSubject: Subject | null = null;
  let topicCounter = 1;

  const isLikelySubjectHeader = (line: string): boolean => {
    if (line.length < 4 || line.length > 75) return false;
    if (/^\d/.test(line)) return false;
    if (/^(ANEXO|EDITAL|P[ÁA]GINA|CONCURSO|PROVA|CARGO|OBS|NOTA)/i.test(line)) return false;
    // Maioria em caixa alta ou padrão "DIREITO X:" / "NOÇÕES DE X"
    const letters = line.replace(/[^a-zA-ZÀ-ÿ]/g, '');
    if (letters.length < 4) return false;
    const upperCount = (letters.match(/[A-ZÀ-Ý]/g) || []).length;
    const upperRatio = upperCount / letters.length;
    return upperRatio > 0.78 || /^(NO[ÇC][ÕO]ES\s+DE|DIREITO\s+|L[ÍI]NGUA\s+|RACIOC[ÍI]NIO|INFORM[ÁA]TICA|MATEM[ÁA]TICA|LEGISLA[ÇC][ÃA]O|CONTABILIDADE|ADMINISTRA[ÇC][ÃA]O)/i.test(line);
  };

  const formatSubjectName = (line: string): string => {
    const cleaned = line.replace(/[:\-–—]+$/, '').trim();
    return cleaned
      .toLowerCase()
      .replace(/(^|\s)([a-zà-ÿ])/g, (m) => m.toUpperCase())
      .replace(/\b(De|Da|Do|Dos|Das|E|Em|Para|Com|No|Na)\b/g, (m) => m.toLowerCase());
  };

  const ensureSubject = (name = 'Conteúdo Programático') => {
    if (!currentSubject) {
      currentSubject = {
        id: `sub-pdf-${Date.now()}-${subjects.length}`,
        name,
        topics: [],
      };
      subjects.push(currentSubject);
    }
    return currentSubject;
  };

  for (const line of relevantLines) {
    // Ignora cabeçalhos genéricos de seção
    if (/^CONTE[ÚU]DO\s+PROGRAM[ÁA]TICO/i.test(line)) continue;

    if (isLikelySubjectHeader(line)) {
      const name = formatSubjectName(line);
      // Evita duplicar matéria vazia imediatamente anterior
      if (currentSubject && currentSubject.topics.length === 0) {
        currentSubject.name = name;
      } else {
        currentSubject = {
          id: `sub-pdf-${Date.now()}-${subjects.length}`,
          name,
          topics: [],
        };
        subjects.push(currentSubject);
        topicCounter = 1;
      }
      continue;
    }

    // Tópico numerado: "1. Texto", "1.2 Texto", "2) Texto", "2 - Texto"
    const numberedMatch = line.match(/^(\d+(?:\.\d+)*)\s*[.\-–)]\s*(.+)$/);
    if (numberedMatch) {
      const sub = ensureSubject();
      const code = numberedMatch[1];
      const title = numberedMatch[2].trim();
      if (title.length > 2) {
        sub.topics.push({
          id: `top-pdf-${Date.now()}-${sub.topics.length}-${Math.random().toString(36).slice(2, 6)}`,
          code,
          title,
          status: 'pendente',
        });
        topicCounter++;
      }
      continue;
    }

    // Linha com múltiplos itens separados por ponto e vírgula ou número inline (comum em editais do Cebraspe/FGV)
    if (line.includes(';') && line.length > 30) {
      const sub = ensureSubject();
      const parts = line
        .split(';')
        .map((p) => p.replace(/^\d+(?:\.\d+)*\s*[.\-–)]?\s*/, '').trim())
        .filter((p) => p.length > 4);

      for (const part of parts) {
        sub.topics.push({
          id: `top-pdf-${Date.now()}-${sub.topics.length}-${Math.random().toString(36).slice(2, 6)}`,
          code: String(topicCounter++),
          title: part.replace(/\.$/, ''),
          status: 'pendente',
        });
      }
      continue;
    }

    // Continuação do tópico anterior se já existe um tópico na matéria atual
    if (currentSubject && currentSubject.topics.length > 0 && line.length < 180) {
      const lastTopic: TopicItem = currentSubject.topics[currentSubject.topics.length - 1];
      if (lastTopic.title.length < 220) {
        lastTopic.title = `${lastTopic.title} ${line}`;
      }
    }
  }

  // Filtra matérias que ficaram sem tópicos
  const validSubjects = subjects.filter((s) => s.topics.length > 0);

  // Fallback: se a heurística não achou estrutura numerada, quebra por linhas maiores
  if (validSubjects.length === 0 && relevantLines.length > 0) {
    const fallbackTopics: TopicItem[] = relevantLines.slice(0, 40).map((line, i) => ({
      id: `top-fb-${Date.now()}-${i}`,
      code: String(i + 1),
      title: line,
      status: 'pendente',
    }));
    return [
      {
        id: `sub-fb-${Date.now()}`,
        name: 'Tópicos extraídos do PDF',
        topics: fallbackTopics,
      },
    ];
  }

  return validSubjects;
}

export async function parseEditalPdf(file: File): Promise<ParsedEditalResult> {
  const { text, pageCount } = await extractTextFromPdf(file);
  const subjects = parseEditalText(text);
  return {
    rawTextPreview: text.slice(0, 1200),
    pageCount,
    subjects,
  };
}
