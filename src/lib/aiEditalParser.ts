import type { Subject } from '../types/study';

/**
 * Chama a Vercel Serverless Function (/api/parse-edital) que usa GEMINI_API_KEY
 * com segurança no servidor — zero configuração para o usuário final.
 */
export async function detectCargosWithAI(editalExcerpt: string): Promise<string[] | null> {
  try {
    const response = await fetch('/api/parse-edital', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'detect_cargos',
        editalExcerpt,
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { cargos?: string[] };
    return Array.isArray(data.cargos) && data.cargos.length > 0 ? data.cargos : null;
  } catch {
    return null;
  }
}

export async function extractSyllabusWithAI(
  syllabusText: string,
  selectedCargo: string
): Promise<Subject[] | null> {
  try {
    const response = await fetch('/api/parse-edital', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'extract_syllabus',
        syllabusText,
        selectedCargo,
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      subjects?: { name: string; topics: { code?: string; title: string }[] }[];
    };
    const rawSubjects = data.subjects ?? [];
    if (rawSubjects.length === 0) return null;

    return rawSubjects
      .filter((s) => s && s.name && Array.isArray(s.topics) && s.topics.length > 0)
      .map((s, si) => ({
        id: `sub-ai-${Date.now()}-${si}`,
        name: s.name.trim(),
        topics: s.topics
          .filter((t) => t && t.title && t.title.trim().length > 1)
          .map((t, ti) => ({
            id: `top-ai-${Date.now()}-${si}-${ti}`,
            code: (t.code || String(ti + 1)).trim(),
            title: t.title.trim(),
            status: 'pendente' as const,
          })),
      }));
  } catch {
    return null;
  }
}
