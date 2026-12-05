// Vercel Serverless Function — Gera flashcards Anki com IA (Gemini) usando GEMINI_API_KEY segura

const GEMINI_MODELS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash-lite',
  'gemini-3-flash-preview',
];

interface VercelRequest {
  method?: string;
  body?: {
    subject?: string;
    text?: string;
    count?: number;
  };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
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

  const { subject = 'Geral', text = '', count = 5 } = req.body ?? {};
  const cleanText = text.trim();
  if (cleanText.length < 15) {
    return res.status(400).json({ error: 'Cole um texto maior (artigo de lei, resumo ou erro) para gerar cards.' });
  }

  const cardCount = Math.max(2, Math.min(12, Number(count) || 5));

  const prompt = `Você é um especialista em memorização espaçada (Anki) para concursos públicos e OAB no Brasil.
A partir do texto abaixo da matéria "${subject}", crie exatamente ${cardCount} flashcards de alta qualidade focados no que realmente cai em prova (prazos, exceções, requisitos, competências, súmulas e pegadinhas).

Regras:
- Cada card deve ter frente direta e verso objetivo.
- Varie entre os tipos "pergunta", "lacuna" (usando [...]) e "certo_errado".
- Preencha "source" com a referência citada no texto (ex: "Art. 5º CF", "Lei 14.133/2021") ou "" se não houver.
- Preencha "trap" com uma possível pegadinha de banca sobre aquele ponto (curta) ou "".
- Retorne um JSON estrito no formato:
{
  "cards": [
    {
      "front": "Frente do card",
      "back": "Verso objetivo",
      "source": "Fonte opcional",
      "trap": "Pegadinha opcional",
      "type": "pergunta"
    }
  ]
}

Texto base:
${cleanText.slice(0, 15000)}`;

  try {
    let response: Response | null = null;
    let lastErrText = '';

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
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (attempt.ok) {
        response = attempt;
        break;
      }
      lastErrText = await attempt.text().catch(() => '');
      // Tenta automaticamente o próximo modelo se der 404 (descontinuado), 429 (cota) ou 503 (alta demanda)
      if (attempt.status !== 404 && attempt.status !== 503 && attempt.status !== 429) {
        return res
          .status(502)
          .json({ error: `Erro na IA (${attempt.status}): ${lastErrText.slice(0, 180)}` });
      }
    }

    if (!response) {
      return res
        .status(502)
        .json({ error: `Nenhum modelo Gemini disponível (404): ${lastErrText.slice(0, 180)}` });
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      return res.status(502).json({ error: 'A IA não retornou cards válidos.' });
    }

    const parsed = JSON.parse(rawJson) as {
      cards?: {
        front?: string;
        back?: string;
        source?: string;
        trap?: string;
        type?: string;
      }[];
    };

    const cards = (parsed.cards ?? [])
      .filter((c) => c && c.front && c.back)
      .map((c) => ({
        front: String(c.front).trim(),
        back: String(c.back).trim(),
        source: String(c.source ?? '').trim(),
        trap: String(c.trap ?? '').trim(),
        type:
          c.type === 'lacuna' || c.type === 'certo_errado' ? c.type : ('pergunta' as const),
      }));

    return res.status(200).json({ cards });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Erro interno ao gerar cards.',
    });
  }
}
