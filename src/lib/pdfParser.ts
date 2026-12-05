import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Subject } from '../types/study';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type AreaTag =
  | 'ti'
  | 'juridico'
  | 'contabilidade'
  | 'saude'
  | 'engenharia'
  | 'educacao'
  | 'fiscal'
  | 'policial'
  | 'administrativo'
  | 'geral';

export interface CargoSection {
  id: string;
  name: string;
  isGeneral: boolean;
  areaTag: AreaTag;
  rawLines: string[];
}

export interface ParsedEditalDocument {
  pageCount: number;
  cargos: { id: string; name: string; areaTag: AreaTag }[];
  sections: CargoSection[];
  syllabusLines: string[];
  syllabusText: string;
  cargoExcerptText: string;
}

export interface CargoFilterResult {
  subjects: Subject[];
  matchedMode: 'all' | 'cargo' | 'not_found';
  matchedSectionNames: string[];
}

/**
 * Extrai texto do PDF preservando espaços reais entre palavras
 * e retornando as linhas separadas por página para remover cabeçalhos/rodapés repetitivos automaticamente.
 */
/**
 * Sanitiza caracteres corrompidos de fontes PDF customizadas (Unicode Private Use Area \uE000-\uF8FF e \uFFFD)
 * para evitar caixas quebradas na UI e ajudar a IA a reconstruir as palavras corretamente.
 */
function sanitizePdfString(str: string): string {
  // Mapeamento comum de fontes FGV/InDesign onde E04C..E052 substituem vogais/letras
  return str
    .replace(/[\uE000-\uF8FF\uFFFD]/g, '?')
    .replace(/\u00AD/g, '') // soft hyphen
    .replace(/\s+/g, ' ');
}

export async function extractPagesFromPdf(
  file: File
): Promise<{ pages: string[][]; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[][] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;
    let lastEndX: number | null = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const str = sanitizePdfString(item.str);
      if (!str) continue;

      const x = item.transform[4];
      const y = Math.round(item.transform[5]);
      const width = item.width || 0;

      if (lastY !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        const gap = lastEndX !== null ? x - lastEndX : 0;
        const needsSpace =
          currentLine.length > 0 &&
          !currentLine.endsWith(' ') &&
          !str.startsWith(' ') &&
          gap > 2.2;
        currentLine += (needsSpace ? ' ' : '') + str;
      }
      lastY = y;
      lastEndX = x + width;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pages.push(lines);
  }

  return { pages, pageCount: pdf.numPages };
}

function normalizeKey(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatTitleCase(text: string): string {
  const cleaned = text.replace(/[:\-–—]+$/, '').trim();
  const letters = cleaned.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  const upperCount = (letters.match(/[A-ZÀ-Ý]/g) || []).length;
  if (letters.length > 0 && upperCount / letters.length < 0.7) {
    return cleaned;
  }
  const lowered = cleaned.toLowerCase();
  const titled = lowered.replace(/(^|\s)([a-zà-ÿ])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
  // Mantém preposições curtas em minúsculo apenas quando isoladas por espaços (evita quebrar "Noções"!)
  return titled
    .replace(/(?<=\s)(De|Da|Do|Dos|Das|E|Em|Para|Com|No|Na|À|Ao|Aos|Às)(?=\s)/g, (m) =>
      m.toLowerCase()
    )
    .replace(/(?<=^|\s)(Ti|Tic|Sql|Ia|Lgpd|Cnj|Pje|Ui|Ux|Sgbd|Nosql|Sus|Ctb|Cpp|Cpc|Cf|Lrf|Afo|Dpe|Tj|Mp)(?=\s|$)/gi, (m) =>
      m.toUpperCase()
    );
}

function detectAreaTag(name: string): AreaTag {
  const n = normalizeKey(name);
  if (
    /(ti|tic|tecnologia|sistemas|software|banco de dados|infraestrutura|governanca de ti|seguranca da informacao|inteligencia artificial|ciencia e analise de dados|dados|redes|dev|informatica)/.test(
      n
    )
  ) {
    return 'ti';
  }
  if (/(juridic|judiciar|direito|procurador|defensor|promotor|juiz|magistr|advogad|oficial de justica)/.test(n)) {
    return 'juridico';
  }
  if (/(contabil|contador|econom|financ|atuari|orcament)/.test(n)) {
    return 'contabilidade';
  }
  if (/(medic|enferm|saude|odont|psicolog|farmac|nutric|fisioterap|biomed|assistente social|servico social)/.test(n)) {
    return 'saude';
  }
  if (/(engenhari|arquitet|agronom|geolog|urbanism|edificac)/.test(n)) {
    return 'engenharia';
  }
  if (/(professor|pedagog|docent|educac|magisterio|orientador educacional)/.test(n)) {
    return 'educacao';
  }
  if (/(auditor|fiscal|tribut|receita|fazend|controle externo|controle interno)/.test(n)) {
    return 'fiscal';
  }
  if (/(policia|delegado|escrivao|investigador|agente penit|perito|bombeiro|guarda)/.test(n)) {
    return 'policial';
  }
  if (/(administrativ|gestao|tecnico adm|analista adm|assistente adm)/.test(n)) {
    return 'administrativo';
  }
  return 'geral';
}

function stripRepeatingHeadersFooters(pages: string[][]): string[] {
  const freq = new Map<string, number>();
  for (const page of pages) {
    const seenOnPage = new Set<string>();
    const edgeLines = [...page.slice(0, 3), ...page.slice(-3)];
    for (const line of edgeLines) {
      const signature = normalizeKey(line.replace(/\d+/g, ''));
      if (signature.length >= 6 && !seenOnPage.has(signature)) {
        seenOnPage.add(signature);
        freq.set(signature, (freq.get(signature) ?? 0) + 1);
      }
    }
  }

  const threshold = Math.max(3, Math.floor(pages.length * 0.25));
  const repeating = new Set<string>();
  for (const [sig, count] of freq.entries()) {
    if (count >= threshold) repeating.add(sig);
  }

  const cleanLines: string[] = [];
  for (const page of pages) {
    for (const raw of page) {
      const line = raw.replace(/\s+/g, ' ').trim();
      if (line.length < 2) continue;
      if (/^\d+$/.test(line)) continue;
      if (/^p[áa]gina\s+\d+/i.test(line)) continue;
      if (/^https?:\/\/|^www\./i.test(line)) continue;
      const sig = normalizeKey(line.replace(/\d+/g, ''));
      if (repeating.has(sig)) continue;
      cleanLines.push(line);
    }
  }
  return cleanLines;
}

const GENERIC_NOISE_RX = [
  /^o\s+conte[úu]do\s+program[áa]tico\s+contempla/i,
  /^em\s+todas\s+as\s+mat[ée]rias\s+dever[ãa]o\s+ser\s+considerados/i,
  /^as\s+altera[çc][õo]es\s+legislativas\s+ocorridas/i,
  /^hor[áa]rio\s+(oficial\s+de\s+bras[íi]lia|da\s+prova|de\s+fechamento)/i,
  /^caneta\s+esferogr[áa]fica/i,
];

function isGenericNoise(line: string): boolean {
  return GENERIC_NOISE_RX.some((rx) => rx.test(line));
}

/**
 * Detecta cabeçalhos de Cargo/Especialidade nos diversos formatos de editais brasileiros:
 * - "CARGO: ...", "CARGO 1: ...", "ESPECIALIDADE: ...", "PERFIL: ..."
 * - "PARA O CARGO DE ...", "PARA OS CARGOS DE ...", "COMUM A TODOS OS CARGOS ..."
 * - "CONHECIMENTOS BÁSICOS PARA TODOS OS CARGOS"
 * - "ANALISTA DE DEFENSORIA PÚBLICA – ...", "TÉCNICO ADMINISTRATIVO – ..."
 * - "NÍVEL SUPERIOR – ANALISTA ..."
 */
function matchCargoHeader(
  line: string
): { name: string; isGeneral: boolean; keepLineAsSubject: boolean } | null {
  if (line.length < 5 || line.length > 130) return null;
  if (/^\d+\.\d+/.test(line)) return null; // subitem numerado de tópico
  if (line.includes('. ')) return null; // frase longa de descrição

  // 1. Blocos explicitamente comuns/gerais a todos os cargos
  const commonMatch = line.match(
    /^(?:COMUM\s+A\s+TODOS\s+OS\s+CARGOS|CONHECIMENTOS\s+(?:B[ÁA]SICOS|GERAIS|COMUNS)\s*(?:[-–—:]\s*|\s+)(?:PARA\s+)?TODOS\s+OS\s+CARGOS|PARA\s+TODOS\s+OS\s+CARGOS)\s*[:\-–—]?\s*(.*)$/i
  );
  if (commonMatch) {
    const rest = (commonMatch[1] || '').trim();
    return {
      name: rest ? formatTitleCase(rest) : 'Conhecimentos Comuns',
      isGeneral: true,
      keepLineAsSubject: rest.length > 3,
    };
  }

  // 2. Prefixos explícitos: CARGO, ESPECIALIDADE, PERFIL, OPÇÃO, PARA O(S) CARGO(S) DE
  const explicitMatch = line.match(
    /^(?:(?:PARA\s+OS?\s+)?CARGOS?\s*\d*\s*(?:DE\s+|[:\-–—]\s*)|ESPECIALIDADE\s*\d*\s*[:\-–—]\s*|PERFIL\s*\d*\s*[:\-–—]\s*|OP[ÇC][ÃA]O\s*\d*\s*[:\-–—]\s*|NÍVEL\s+(?:SUPERIOR|M[ÉE]DIO|T[ÉE]CNICO)\s*[:\-–—]\s*)(.+)$/i
  );
  if (explicitMatch) {
    const rawName = explicitMatch[1].trim();
    const isAll = /TODAS\s+AS\s+ESPECIALIDADES|TODOS\s+OS\s+CARGOS/i.test(rawName);
    return {
      name: formatTitleCase(rawName),
      isGeneral: isAll,
      keepLineAsSubject: false,
    };
  }

  // 3. Títulos de cargo sem a palavra "CARGO:" na frente (muito comum em FCC, Cebraspe, Vunesp, DPE, MP, Prefeituras)
  // Ex: "ANALISTA DE DEFENSORIA PÚBLICA - ÁREA: PSICOLOGIA", "TÉCNICO ADMINISTRATIVO", "ASSISTENTE SOCIAL", "CONTADOR"
  const roleStartRx =
    /^(?:\d+\s*[-–—.)]\s*)?(ANALISTA|T[ÉE]CNICO|ASSISTENTE|AUXILIAR|AUDITOR|PROCURADOR|DEFENSOR|PROMOTOR|AGENTE|ESPECIALISTA|OFICIAL|CONTADOR|ADMINISTRADOR|ECONOMISTA|PSIC[ÓO]LOGO|PEDAGOGO|ENGENHEIRO|ARQUITETO|M[ÉE]DICO|ENFERMEIRO|PROFESSOR|BIBLIOTEC[ÁA]RIO|JORNALISTA|ESTAT[ÍI]STICO|PROGRAMADOR|DESENVOLVEDOR)\b/i;

  if (roleStartRx.test(line)) {
    const letters = line.replace(/[^a-zA-ZÀ-ÿ]/g, '');
    const upperCount = (letters.match(/[A-ZÀ-Ý]/g) || []).length;
    const isMostlyUpper = letters.length > 4 && upperCount / letters.length > 0.72;
    const hasDashOrColon = /\s[-–—:]\s/.test(line);

    if (isMostlyUpper || hasDashOrColon) {
      const cleaned = line.replace(/^\d+\s*[-–—.)]\s*/, '').trim();
      const isAll = /TODAS\s+AS\s+ESPECIALIDADES|TODOS\s+OS\s+CARGOS|COMUM/i.test(cleaned);
      return {
        name: formatTitleCase(cleaned),
        isGeneral: isAll,
        keepLineAsSubject: false,
      };
    }
  }

  return null;
}

/**
 * Passo 1 (Indexação / Chunking por Cargo — agnóstico de banca):
 */
export function indexEditalLines(allLines: string[], pageCount: number): ParsedEditalDocument {
  let startIdx = -1;
  for (let i = 0; i < allLines.length; i++) {
    const l = allLines[i];
    if (/\.{4,}\s*\d+$/.test(l)) continue;
    if (
      /CONTE[ÚU]DO\s+PROGRAM[ÁA]TICO|OBJETOS\s+DE\s+AVALIA[ÇC][ÃA]O|PROGRAMA\s+DAS\s+PROVAS/i.test(l)
    ) {
      startIdx = i + 1;
    }
  }
  if (startIdx === -1) {
    for (let i = 0; i < allLines.length; i++) {
      if (/^CONHECIMENTOS\s+(B[ÁA]SICOS|GERAIS)/i.test(allLines[i])) {
        startIdx = i;
        break;
      }
    }
  }

  const sliced = startIdx >= 0 ? allLines.slice(startIdx) : allLines;

  const syllabusLines: string[] = [];
  for (const line of sliced) {
    if (
      syllabusLines.length > 10 &&
      /^ANEXO\s+(II|III|IV|V|VI|VII|[2-9])\b|^REQUISITOS\s+E\s+ATRIBUI[ÇC][ÕO]ES|^ATRIBUI[ÇC][ÕO]ES\s+DOS?\s+CARGOS?|^CRONOGRAMA\s+(PREVISTO|DO\s+CONCURSO)|^MODELO\s+DE\s+DECLARA|^FORMUL[ÁA]RIO\s+DE\s+AUTODECLARA/i.test(
        line
      )
    ) {
      break;
    }
    if (!isGenericNoise(line)) {
      syllabusLines.push(line);
    }
  }

  const sections: CargoSection[] = [];
  let current: CargoSection = {
    id: 'sec-geral',
    name: 'Conhecimentos Gerais',
    isGeneral: true,
    areaTag: 'geral',
    rawLines: [],
  };
  sections.push(current);

  for (const line of syllabusLines) {
    const cargo = matchCargoHeader(line);
    if (cargo) {
      current = {
        id: `sec-${sections.length}`,
        name: cargo.name,
        isGeneral: cargo.isGeneral,
        areaTag: detectAreaTag(cargo.name),
        rawLines: cargo.keepLineAsSubject ? [line] : [],
      };
      sections.push(current);
      continue;
    }
    current.rawLines.push(line);
  }

  const nonEmptySections = sections.filter((s) => s.rawLines.length > 0);

  const cargoMap = new Map<string, { id: string; name: string; areaTag: AreaTag }>();
  for (const sec of nonEmptySections) {
    if (sec.isGeneral) continue;
    const key = normalizeKey(sec.name);
    if (!cargoMap.has(key)) {
      cargoMap.set(key, { id: sec.id, name: sec.name, areaTag: sec.areaTag });
    }
  }

  // Se o corte estrutural ficou muito curto (< 1200 caracteres), inclui a segunda metade do edital
  // para garantir que a IA sempre receba o conteúdo programático completo em qualquer formato de banca!
  const joinedSyllabus = syllabusLines.join('\n');
  const safeSyllabusText =
    joinedSyllabus.length >= 1200
      ? joinedSyllabus
      : allLines.slice(Math.floor(allLines.length * 0.35)).join('\n');

  return {
    pageCount,
    cargos: Array.from(cargoMap.values()),
    sections: nonEmptySections,
    syllabusLines,
    syllabusText: safeSyllabusText,
    cargoExcerptText: [...allLines.slice(0, 220), '---', ...syllabusLines.slice(0, 400)].join('\n'),
  };
}

/**
 * Passo 2 (RAG / Retrieval direcionado por Cargo):
 * 1) Tenta casar contra as seções indexadas (Gerais aplicáveis + Cargo específico).
 * 2) Se o edital tiver formato incomum e o cargo digitado não estiver nas seções indexadas,
 *    faz busca dinâmica (RAG) direto nas linhas do Conteúdo Programático para recortar
 *    os Conhecimentos Gerais + o bloco onde o cargo digitado aparece!
 */
export function extractSubjectsForCargo(
  doc: ParsedEditalDocument,
  cargoQuery: string
): CargoFilterResult {
  const queryNorm = normalizeKey(cargoQuery);

  if (!queryNorm) {
    return {
      subjects: parseLinesIntoSubjects(doc.sections.flatMap((s) => s.rawLines)),
      matchedMode: 'all',
      matchedSectionNames: doc.sections.map((s) => s.name),
    };
  }

  const stopWords = new Set(['de', 'da', 'do', 'dos', 'das', 'em', 'para', 'com', 'cargo', 'area', 'especialidade']);
  const queryWords = queryNorm.split(' ').filter((w) => w.length > 2 && !stopWords.has(w));
  const targetArea = detectAreaTag(cargoQuery);

  // Busca direta nas seções específicas de cargo
  const matchedSpecific: CargoSection[] = [];
  for (const sec of doc.sections) {
    if (sec.isGeneral) continue;
    const secNorm = normalizeKey(sec.name);
    const overlapCount = queryWords.filter((w) => secNorm.includes(w)).length;
    const strongMatch =
      secNorm.includes(queryNorm) ||
      queryNorm.includes(secNorm) ||
      (queryWords.length > 0 && overlapCount >= Math.ceil(queryWords.length * 0.6));

    const areaEquiv =
      (targetArea === 'juridico' && sec.areaTag === 'juridico' && /(analista|juridic|judiciar)/.test(secNorm)) ||
      (targetArea === 'contabilidade' && sec.areaTag === 'contabilidade');

    if (strongMatch || areaEquiv) {
      matchedSpecific.push(sec);
    }
  }

  if (matchedSpecific.length > 0) {
    const matchedGenerals = doc.sections.filter(
      (sec) => sec.isGeneral && (sec.areaTag === 'geral' || sec.areaTag === targetArea)
    );
    const combined = [...matchedGenerals, ...matchedSpecific];
    return {
      subjects: parseLinesIntoSubjects(combined.flatMap((s) => s.rawLines)),
      matchedMode: 'cargo',
      matchedSectionNames: combined.map((s) => s.name),
    };
  }

  // Fallback RAG dinâmico: procura onde o cargo digitado aparece nas linhas do conteúdo programático
  const lines = doc.syllabusLines;
  const hitIndices: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const ln = normalizeKey(lines[i]);
    if (lines[i].length > 130) continue; // ignora parágrafos longos
    const hits = queryWords.filter((w) => ln.includes(w)).length;
    if (ln.includes(queryNorm) || (queryWords.length > 0 && hits === queryWords.length)) {
      hitIndices.push(i);
    }
  }

  if (hitIndices.length > 0) {
    const dynamicLines: string[] = [];
    // Inclui bloco inicial de Conhecimentos Gerais (até o primeiro cargo ou seção específica)
    const generalSec = doc.sections.find((s) => s.isGeneral);
    if (generalSec && doc.sections.length > 1) {
      dynamicLines.push(...generalSec.rawLines);
    } else {
      // Pega até onde começam os conhecimentos específicos
      const firstSpecificIdx = lines.findIndex((l) => /CONHECIMENTOS\s+ESPEC[ÍI]FICOS/i.test(l));
      if (firstSpecificIdx > 0 && firstSpecificIdx < hitIndices[0]) {
        dynamicLines.push(...lines.slice(0, firstSpecificIdx));
      }
    }

    // Recorta cada ocorrência do cargo até o próximo cabeçalho de outro cargo
    for (const start of hitIndices) {
      let end = lines.length;
      for (let j = start + 1; j < lines.length; j++) {
        if (matchCargoHeader(lines[j])) {
          end = j;
          break;
        }
      }
      dynamicLines.push(...lines.slice(start + 1, end));
    }

    const parsed = parseLinesIntoSubjects(dynamicLines);
    if (parsed.length > 0) {
      return {
        subjects: parsed,
        matchedMode: 'cargo',
        matchedSectionNames: ['Conhecimentos Gerais', formatTitleCase(cargoQuery)],
      };
    }
  }

  // Se realmente não encontrou o cargo digitado no PDF, avisa o usuário em vez de fingir que filtrou!
  return {
    subjects: parseLinesIntoSubjects(doc.sections.flatMap((s) => s.rawLines)),
    matchedMode: 'not_found',
    matchedSectionNames: [],
  };
}

function breakLongTopic(code: string, text: string): { code: string; title: string }[] {
  const clean = text.replace(/\.$/, '').trim();
  if (clean.length <= 260) {
    return [{ code, title: clean }];
  }

  // 1. Tenta quebrar por subtemas inline com dois-pontos após ponto final
  // Ex: "Windows e Linux: ... . Serviços Web, Correio Eletrônico: ... . Banco de Dados: ..."
  const colonSections = clean
    .split(/(?<=\.)\s+(?=[A-ZÀ-Ý][A-Za-zÀ-ÿ0-9\s,/()\-–]{2,70}:\s)/)
    .map((s) => s.replace(/\.$/, '').trim())
    .filter((s) => s.length > 4);

  if (colonSections.length > 1) {
    return colonSections.flatMap((sec, idx) => {
      const subCode = `${code}.${idx + 1}`;
      if (sec.length <= 320) return [{ code: subCode, title: sec }];
      // Se ainda ficar grande, quebra por frases dentro do subtema
      const innerSentences = sec
        .split(/\.\s+(?=[A-ZÀ-Ý])/)
        .map((s) => s.replace(/\.$/, '').trim())
        .filter((s) => s.length > 6);
      return innerSentences.map((s, j) => ({ code: `${subCode}.${j + 1}`, title: s }));
    });
  }

  // 2. Quebra por frases curtas separadas por ponto final
  const sentences = clean
    .split(/\.\s+(?=[A-ZÀ-Ý])/)
    .map((s) => s.replace(/\.$/, '').trim())
    .filter((s) => s.length > 6);

  if (sentences.length > 1) {
    return sentences.map((s, i) => ({ code: `${code}.${i + 1}`, title: s }));
  }

  return [{ code, title: clean }];
}

function splitTopicsFromParagraph(paragraph: string): { code: string; title: string }[] {
  const clean = paragraph.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  // 1. Itens numerados inline: "1. Texto", "1.2 Texto", "2 Texto"
  const numberedSplit = clean.split(/(?=(?:^|\s)\d+(?:\.\d+)*\.?\s+[A-ZÀ-Ý])/g);
  if (numberedSplit.length > 1) {
    const items: { code: string; title: string }[] = [];
    for (const part of numberedSplit) {
      const p = part.trim();
      const m = p.match(/^(\d+(?:\.\d+)*)\.?\s+(.+)$/);
      if (m) {
        const title = m[2].replace(/[;.]$/, '').trim();
        if (title.length > 2) {
          items.push(...breakLongTopic(m[1], title));
        }
      }
    }
    if (items.length > 0) return items;
  }

  // 2. Item único numerado (ex: "35 Windows e Linux: ... Banco de Dados: ...")
  const singleNumbered = clean.match(/^(\d+(?:\.\d+)*)\.?\s+(.+)$/);
  if (singleNumbered) {
    return breakLongTopic(singleNumbered[1], singleNumbered[2]);
  }

  // 3. Subtemas inline com dois-pontos ou frases
  const broken = breakLongTopic('1', clean);
  if (broken.length > 1) {
    return broken.map((b, i) => ({ code: String(i + 1), title: b.title }));
  }

  // 4. Itens separados por ponto e vírgula
  if (clean.includes(';')) {
    const parts = clean
      .split(';')
      .map((p) => p.replace(/^\d+(?:\.\d+)*\s*[.\-–)]?\s*/, '').replace(/\.$/, '').trim())
      .filter((p) => p.length > 3);
    if (parts.length > 1) {
      return parts.map((title, i) => ({ code: String(i + 1), title }));
    }
  }

  return [{ code: '1', title: clean.replace(/\.$/, '') }];
}

function parseLinesIntoSubjects(lines: string[]): Subject[] {
  const subjectMap = new Map<string, Subject>();
  const subjectOrder: string[] = [];
  let currentKey: string | null = null;
  let buffer = '';

  const getOrCreate = (rawName: string): Subject => {
    const formatted = formatTitleCase(rawName);
    const key = normalizeKey(formatted);
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        id: `sub-pdf-${Date.now()}-${subjectOrder.length}`,
        name: formatted,
        topics: [],
      });
      subjectOrder.push(key);
    }
    currentKey = key;
    return subjectMap.get(key)!;
  };

  const flushBuffer = () => {
    if (!buffer.trim()) return;
    const text = buffer.trim();
    buffer = '';
    const sub =
      currentKey && subjectMap.has(currentKey)
        ? subjectMap.get(currentKey)!
        : getOrCreate('Conteúdo Programático');

    const existing = new Set(sub.topics.map((t) => normalizeKey(t.title)));
    const items = splitTopicsFromParagraph(text);
    for (const item of items) {
      const norm = normalizeKey(item.title);
      if (norm.length > 2 && !existing.has(norm)) {
        existing.add(norm);
        sub.topics.push({
          id: `top-pdf-${Date.now()}-${sub.topics.length}-${Math.random().toString(36).slice(2, 6)}`,
          code: item.code || String(sub.topics.length + 1),
          title: item.title,
          status: 'pendente',
        });
      }
    }
  };

  for (const line of lines) {
    if (/^(M[ÓO]DULO\s+[IVX0-9]+|CONHECIMENTOS\s+(B[ÁA]SICOS|GERAIS|ESPEC[ÍI]FICOS)\s*$)/i.test(line)) {
      flushBuffer();
      continue;
    }

    const commonMatch = line.match(/^COMUM\s+A\s+TODOS\s+OS\s+CARGOS\s*[:\-–—]\s*(.+)$/i);
    if (commonMatch) {
      flushBuffer();
      getOrCreate(commonMatch[1]);
      continue;
    }

    const upperInlineMatch = line.match(/^([A-ZÀ-Ý][A-ZÀ-Ý\s,/()\-]{3,65}):\s+(.+)$/);
    if (upperInlineMatch) {
      flushBuffer();
      getOrCreate(upperInlineMatch[1]);
      buffer = upperInlineMatch[2];
      continue;
    }

    const titleDashMatch = line.match(
      /^((?:Direito|Direitos|Contabilidade|Administra[çc][ãa]o|Economia|Matem[áa]tica|Estat[íi]stica|Controle|Legisla[çc][ãa]o|L[íi]ngua|Portugu[êe]s|Racioc[íi]nio|No[çc][õo]es|Inform[áa]tica|Ética|Atualidades|Reda[çc][ãa]o|Gest[ãa]o|Arquivologia|Auditoria|Finan[çc]as|Sa[úu]de|Enfermagem|Medicina|Engenharia|Pedagogia|Hist[óo]ria|Geografia|F[íi]sica|Qu[íi]mica|Biologia)[A-Za-zÀ-ÿ\s,]{0,55})\s+[-–—]\s+(.+)$/
    );
    if (titleDashMatch) {
      flushBuffer();
      getOrCreate(titleDashMatch[1]);
      buffer = titleDashMatch[2];
      continue;
    }

    const letters = line.replace(/[^a-zA-ZÀ-ÿ]/g, '');
    const upperCount = (letters.match(/[A-ZÀ-Ý]/g) || []).length;
    if (
      letters.length >= 5 &&
      line.length <= 70 &&
      !/^\d/.test(line) &&
      !line.includes('. ') &&
      upperCount / letters.length > 0.85
    ) {
      flushBuffer();
      getOrCreate(line);
      continue;
    }

    buffer = buffer ? `${buffer} ${line}` : line;
  }
  flushBuffer();

  return subjectOrder
    .map((k) => subjectMap.get(k)!)
    .filter((s) => s.topics.length > 0);
}

export async function parseEditalPdfDocument(file: File): Promise<ParsedEditalDocument> {
  const { pages, pageCount } = await extractPagesFromPdf(file);
  const cleanLines = stripRepeatingHeadersFooters(pages);
  return indexEditalLines(cleanLines, pageCount);
}
