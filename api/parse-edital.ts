// Vercel Serverless Function — mantém a GEMINI_API_KEY segura no servidor (nunca exposta ao navegador)

const GEMINI_MODELS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash-lite',
  'gemini-3-flash-preview',
];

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
  let response: Response | null = null;
  let lastErr = '';

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const attempt = await fetch(url, {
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

    if (attempt.ok) {
      response = attempt;
      break;
    }
    lastErr = `Erro Gemini (${attempt.status}): ${(await attempt.text().catch(() => '')).slice(0, 200)}`;
    if (attempt.status !== 404 && attempt.status !== 503 && attempt.status !== 429) {
      throw new Error(lastErr);
    }
  }

  if (!response) {
    throw new Error(lastErr || 'Nenhum modelo Gemini disponível.');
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
      const prompt = `Você é um especialista em editais de concursos públicos brasileiros de TODAS as bancas (FGV, Cebraspe/CESPE, FCC, Vunesp, IBFC, Cesgranrio, AOCP, Quadrix, etc.).
Analise o texto extraído do edital abaixo e liste TODOS os cargos/especialidades distintos oferecidos no concurso (ex: "Analista Judiciário - Área Judiciária", "Analista TI - Desenvolvimento de Sistemas", "Técnico Administrativo", etc.).

Regras:
- Retorne APENAS os cargos/especialidades reais de prova, em português perfeito.
- Se houver caracteres corrompidos de fonte PDF (como símbolos estranhos no lugar de vogais/letras), RECONSTRUA as palavras corretamente em português.
- NÃO inclua seções genéricas como "Conhecimentos Gerais", "Módulo I", "Anexo I", "Requisitos" ou matérias isoladas.
- Retorne um JSON no formato exato: { "cargos": ["Cargo 1", "Cargo 2"] }

Texto do edital:
${editalExcerpt.slice(0, 60000)}`;

      const result = await callGeminiJson<{ cargos?: string[] }>(apiKey, prompt);
      const cargos = (result.cargos ?? []).map((c) => c.trim()).filter((c) => c.length > 2);
      return res.status(200).json({ cargos });
    }

    if (action === 'extract_syllabus' && syllabusText && selectedCargo) {
      const prompt = `Você é um especialista em organização de estudos para concursos públicos brasileiros de TODAS as bancas (FGV, Cebraspe, FCC, Vunesp, IBFC, Cesgranrio, AOCP, etc.).
Sua tarefa é extrair o conteúdo programático EXATO do edital abaixo EXCLUSIVAMENTE para o cargo:
"${selectedCargo}"

Regras obrigatórias:
1. Inclua APENAS:
   - As matérias de Conhecimentos Gerais / Básicos / Comuns que se aplicam ao cargo "${selectedCargo}".
   - As matérias de Conhecimentos Específicos EXCLUSIVAS do cargo "${selectedCargo}".
2. EXCLUA completamente matérias exclusivas de OUTROS cargos/especialidades.
3. EXCLUA qualquer texto sobre regras da prova, horários, inscrições, requisitos, atribuições do cargo, recursos ou declarações.
4. LIMPEZA DE TEXTO OBRIGATÓRIA: Muitos PDFs de editais têm fontes corrompidas que geram caracteres inválidos, símbolos ou marcadores (ex: "Desenvolv?mento de s?stem?s", "progr?macao", "Arqu?tetura"). RECONSTRUA e CORRIJA todas as palavras para português correto e legível. NUNCA devolva caracteres estranhos, caixas Unicode ou símbolos corrompidos.
5. QUEBRA OBRIGATÓRIA DE BLOCOS CONDENSADOS: Muitos editais colocam todos os conhecimentos específicos em um único parágrafo gigante com vários subtemas seguidos de dois-pontos (ex: "Windows e Linux: ... Serviços Web: ... Banco de Dados: ... Automação: ... Backup: ... Governança de TI: ..."). SEMPRE transforme cada subtema grande em uma matéria separada ou em tópicos individuais curtos (máximo ~200 caracteres por tópico). NUNCA devolva um bloco gigante condensado como 1 único tópico nem use o nome genérico "Conteúdo Programático".
6. Retorne um JSON estrito no formato:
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
${syllabusText.slice(0, 120000)}`;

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
