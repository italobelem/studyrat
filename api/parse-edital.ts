// Vercel Serverless Function — mantém a GEMINI_API_KEY segura no servidor (nunca exposta ao navegador)

const GEMINI_MODEL = 'gemini-2.5-flash';

interface VercelRequest {
  method?: string;
  body?: {
    action?: 'detect_cargos' | 'extract_syllabus';
    editalExcerpt?: string;
    syllabusText?: string;
    selectedCargo?: string;
  };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

async function callGeminiJson<T>(apiKey: string, prompt: string): Promise<T> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Erro Gemini (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) {
    throw new Error('A IA não retornou JSON válido.');
  }
  return JSON.parse(rawJson) as T;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'IA não configurada no servidor (defina GEMINI_API_KEY na Vercel).',
    });
  }

  const { action, editalExcerpt, syllabusText, selectedCargo } = req.body ?? {};

  try {
    if (action === 'detect_cargos' && editalExcerpt) {
      const prompt = `Você é um especialista em editais de concursos públicos brasileiros.
Analise o texto extraído do edital abaixo e liste TODOS os cargos/especialidades distintos oferecidos no concurso (ex: "Analista Judiciário - Área Judiciária", "Analista TI - Desenvolvimento de Sistemas", "Técnico Administrativo", etc.).

Regras:
- Retorne APENAS os cargos/especialidades reais de prova.
- NÃO inclua seções genéricas como "Conhecimentos Gerais", "Módulo I", "Anexo I", "Requisitos" ou matérias isoladas.
- Retorne um JSON no formato exato: { "cargos": ["Cargo 1", "Cargo 2"] }

Texto do edital:
${editalExcerpt.slice(0, 45000)}`;

      const result = await callGeminiJson<{ cargos?: string[] }>(apiKey, prompt);
      const cargos = (result.cargos ?? []).map((c) => c.trim()).filter((c) => c.length > 2);
      return res.status(200).json({ cargos });
    }

    if (action === 'extract_syllabus' && syllabusText && selectedCargo) {
      const prompt = `Você é um especialista em organização de estudos para concursos públicos brasileiros.
Sua tarefa é extrair o conteúdo programático EXATO do edital abaixo EXCLUSIVAMENTE para o cargo:
"${selectedCargo}"

Regras obrigatórias:
1. Inclua APENAS:
   - As matérias de Conhecimentos Gerais / Básicos / Comuns que se aplicam ao cargo "${selectedCargo}".
   - As matérias de Conhecimentos Específicos EXCLUSIVAS do cargo "${selectedCargo}".
2. EXCLUA completamente matérias exclusivas de OUTROS cargos/especialidades.
3. EXCLUA qualquer texto sobre regras da prova, horários, inscrições, requisitos, atribuições do cargo, recursos ou declarações.
4. Quebre cada matéria em tópicos claros, objetivos e bem separados (não junte um parágrafo gigante inteiro em um único tópico).
5. Retorne um JSON estrito no formato:
{
  "subjects": [
    {
      "name": "Nome da Matéria",
      "topics": [
        { "code": "1", "title": "Título limpo do tópico" },
        { "code": "2", "title": "Título limpo do tópico" }
      ]
    }
  ]
}

Conteúdo Programático do Edital:
${syllabusText.slice(0, 95000)}`;

      const result = await callGeminiJson<{
        subjects?: { name: string; topics: { code?: string; title: string }[] }[];
      }>(apiKey, prompt);

      return res.status(200).json({ subjects: result.subjects ?? [] });
    }

    return res.status(400).json({ error: 'Parâmetros inválidos.' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Erro interno ao processar edital.',
    });
  }
}
