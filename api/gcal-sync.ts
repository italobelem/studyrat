// Vercel Serverless Function — Lê e converte o feed iCal (.ics) do Google Agenda em eventos do StudyRat

interface VercelRequest {
  method?: string;
  body?: {
    icsUrl?: string;
  };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

interface ParsedGCalEvent {
  id: string;
  date: string;
  startTime?: string;
  endTime?: string;
  title: string;
  note?: string;
}

function unescapeIcsText(str: string): string {
  return str
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcsDateTime(rawValue: string): { date: string; time?: string } | null {
  const val = rawValue.trim();

  // Formato somente data (evento de dia inteiro): YYYYMMDD
  const dateOnly = val.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnly) {
    return { date: `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}` };
  }

  // Formato data e hora: YYYYMMDDTHHMMSS(Z opcional)
  const dtMatch = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!dtMatch) return null;

  const [, y, m, d, hh, mm, ss, isUtc] = dtMatch;
  if (isUtc === 'Z') {
    // Converte UTC para horário de Brasília (America/Sao_Paulo)
    const utcDate = new Date(
      Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss))
    );
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(utcDate);

    const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
    return {
      date: `${get('year')}-${get('month')}-${get('day')}`,
      time: `${get('hour')}:${get('minute')}`,
    };
  }

  return {
    date: `${y}-${m}-${d}`,
    time: `${hh}:${mm}`,
  };
}

function parseIcsContent(icsText: string): ParsedGCalEvent[] {
  // Desdobra linhas continuadas (RFC 5545: quebra de linha seguida de espaço ou tab)
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: ParsedGCalEvent[] = [];
  let inEvent = false;
  let uid = '';
  let summary = '';
  let description = '';
  let dtStart = '';
  let dtEnd = '';

  const now = new Date();
  const minYear = now.getFullYear() - 1;
  const maxYear = now.getFullYear() + 3;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      uid = '';
      summary = '';
      description = '';
      dtStart = '';
      dtEnd = '';
      continue;
    }

    if (line === 'END:VEVENT') {
      inEvent = false;
      if (summary && dtStart) {
        const start = parseIcsDateTime(dtStart);
        const end = dtEnd ? parseIcsDateTime(dtEnd) : null;
        if (start) {
          const year = Number(start.date.slice(0, 4));
          if (year >= minYear && year <= maxYear) {
            events.push({
              id: `gcal-${uid || `${start.date}-${events.length}`}`,
              date: start.date,
              startTime: start.time,
              endTime: end?.time,
              title: unescapeIcsText(summary).slice(0, 120),
              note: description ? unescapeIcsText(description).slice(0, 200) : undefined,
            });
          }
        }
      }
      continue;
    }

    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx).toUpperCase();
    const keyName = keyPart.split(';')[0];
    const value = line.slice(colonIdx + 1);

    if (keyName === 'UID') uid = value.trim();
    else if (keyName === 'SUMMARY') summary = value;
    else if (keyName === 'DESCRIPTION') description = value;
    else if (keyName === 'DTSTART') dtStart = value;
    else if (keyName === 'DTEND') dtEnd = value;
  }

  // Ordena por data e limita aos 400 eventos mais relevantes
  return events.sort((a, b) => a.date.localeCompare(b.date)).slice(-400);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const rawUrl = req.body?.icsUrl?.trim();
  if (!rawUrl) {
    return res.status(400).json({ error: 'Informe o link iCal (.ics) do Google Agenda.' });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: 'URL inválida. Copie o link completo começando com https://.' });
  }

  if (parsedUrl.protocol !== 'https:') {
    return res.status(400).json({ error: 'O link da agenda deve usar HTTPS.' });
  }

  // Permite apenas domínios públicos de agenda (Google Calendar / iCloud / Outlook)
  const allowedHosts = [
    'calendar.google.com',
    'outlook.live.com',
    'outlook.office365.com',
    'p10-caldav.icloud.com',
  ];
  const isAllowed =
    allowedHosts.some((h) => parsedUrl.hostname === h || parsedUrl.hostname.endsWith(`.${h}`)) ||
    parsedUrl.pathname.toLowerCase().endsWith('.ics');

  if (!isAllowed || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(parsedUrl.hostname)) {
    return res.status(400).json({
      error: 'Link não reconhecido como agenda iCal (.ics) pública/secreta válida.',
    });
  }

  try {
    const response = await fetch(parsedUrl.toString());
    if (!response.ok) {
      return res.status(502).json({
        error: `Não foi possível acessar a agenda (${response.status}). Verifique se copiou o "Endereço secreto no formato iCal".`,
      });
    }

    const icsText = await response.text();
    if (!icsText.includes('BEGIN:VCALENDAR')) {
      return res.status(400).json({
        error: 'O link informado não retornou um arquivo de agenda (.ics) válido.',
      });
    }

    const events = parseIcsContent(icsText);
    return res.status(200).json({ events });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Erro ao sincronizar Google Agenda.',
    });
  }
}
