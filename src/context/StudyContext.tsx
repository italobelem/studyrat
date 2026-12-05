import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { createInitialState, DEFAULT_ERROR_BOXES, DEFAULT_ERROR_TRICKS } from '../lib/defaultData';
import { addDaysISO, toISODate } from '../lib/dateUtils';
import type {
  AnkiCard,
  CalendarEvent,
  DayRoutineMode,
  ErrorBoxConfig,
  ErrorEntry,
  Milestone,
  ReviewInterval,
  RoutineConfig,
  StudySession,
  StudyState,
  Subject,
  TopicStatus,
  Track,
} from '../types/study';

const STORAGE_KEY = 'studyrat_state_v1';
const LOCAL_USER_KEY = 'studyrat_local_user_v1';

interface AuthState {
  user: User | null;
  localMode: boolean;
  loading: boolean;
  syncStatus: 'idle' | 'saving' | 'saved' | 'error';
  syncError: string | null;
}

interface StudyContextValue {
  state: StudyState;
  auth: AuthState;
  activeTrack: Track | undefined;
  isSupabaseConfigured: boolean;
  // Auth
  signInWithEmail: (email: string, password: string) => Promise<string | null>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  enterLocalMode: (name?: string) => void;
  // Profile & Backup
  updateUserName: (name: string) => void;
  updateTargetScore: (score: number) => void;
  setActiveTrackId: (trackId: string) => void;
  exportBackupJson: () => void;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  // Tracks & Topics
  addTrack: (track: Track) => void;
  updateTrackExamDate: (trackId: string, examDate: string, confirmed: boolean) => void;
  deleteTrack: (trackId: string) => void;
  addSubject: (trackId: string, name: string) => void;
  deleteSubject: (trackId: string, subjectId: string) => void;
  addTopic: (trackId: string, subjectId: string, code: string, title: string) => void;
  cycleTopicStatus: (trackId: string, subjectId: string, topicId: string, nextStatus?: TopicStatus) => void;
  deleteTopic: (trackId: string, subjectId: string, topicId: string) => void;
  // Reviews
  reviewIntervals: number[];
  updateReviewIntervals: (days: number[]) => void;
  toggleReviewCompleted: (reviewId: string) => void;
  replanOverdueReviews: () => number;
  // Sessions
  addSession: (session: Omit<StudySession, 'id'>) => void;
  // Calendar & Routine
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  deleteEvent: (eventId: string) => void;
  syncGoogleCalendar: (icsUrl?: string) => Promise<{ ok: boolean; count?: number; error?: string }>;
  disconnectGoogleCalendar: () => void;
  setDayMode: (isoDate: string, mode: DayRoutineMode) => void;
  updateRoutine: (routine: RoutineConfig) => void;
  addMilestone: (milestone: Omit<Milestone, 'id'>) => void;
  deleteMilestone: (id: string) => void;
  // Errors
  errorBoxes: ErrorBoxConfig[];
  addErrorBox: (label: string) => void;
  deleteErrorBox: (id: string) => void;
  errorTricks: string[];
  addErrorTrick: (label: string) => void;
  deleteErrorTrick: (label: string) => void;
  addError: (entry: Omit<ErrorEntry, 'id'>) => void;
  deleteError: (id: string) => void;
  // Anki
  addAnkiCard: (card: Omit<AnkiCard, 'id' | 'createdAt' | 'exported'>) => void;
  deleteAnkiCard: (id: string) => void;
  markAnkiCardsExported: (ids: string[]) => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function loadLocalState(): StudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudyState;
      if (parsed && Array.isArray(parsed.tracks)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return createInitialState();
}

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudyState>(() => loadLocalState());
  const [auth, setAuth] = useState<AuthState>({
    user: null,
    localMode: localStorage.getItem(LOCAL_USER_KEY) === 'true' || !isSupabaseConfigured,
    loading: isSupabaseConfigured,
    syncStatus: 'idle',
    syncError: null,
  });
  // Garante que nunca sobrescrevemos os dados da nuvem antes de carregar o perfil do usuário em um novo dispositivo
  const cloudLoadedUserIdRef = useRef<string | null>(null);

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Sync with Supabase Auth
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      setAuth((prev) => ({
        ...prev,
        user,
        loading: false,
        localMode: user ? false : prev.localMode,
      }));
      if (user) {
        loadFromSupabase(user);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setAuth((prev) => ({
        ...prev,
        user,
        loading: false,
        localMode: user ? false : prev.localMode,
      }));
      if (user) {
        loadFromSupabase(user);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadFromSupabase = async (user: User) => {
    if (!supabase) return;
    const metaName =
      (user.user_metadata?.name as string | undefined)?.trim() ||
      user.email?.split('@')[0] ||
      '';

    const { data, error } = await supabase
      .from('study_profiles')
      .select('data')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      cloudLoadedUserIdRef.current = user.id;
      setAuth((prev) => ({ ...prev, syncStatus: 'error', syncError: error.message }));
      return;
    }

    if (data?.data && Array.isArray((data.data as StudyState).tracks)) {
      const loaded = data.data as StudyState;
      const resolvedName =
        loaded.userName && loaded.userName !== 'Estudante'
          ? loaded.userName
          : metaName || loaded.userName || 'Estudante';
      setState({ ...loaded, userName: resolvedName });
    } else if (metaName) {
      setState((prev) => ({
        ...prev,
        userName: prev.userName && prev.userName !== 'Estudante' ? prev.userName : metaName,
      }));
    }
    cloudLoadedUserIdRef.current = user.id;
    setAuth((prev) => ({ ...prev, syncStatus: 'saved', syncError: null }));
  };

  // Debounced save to Supabase when authenticated (somente após carregar o estado da nuvem)
  useEffect(() => {
    if (!supabase || !auth.user) return;
    if (cloudLoadedUserIdRef.current !== auth.user.id) return;
    const userId = auth.user.id;
    setAuth((prev) => ({ ...prev, syncStatus: 'saving', syncError: null }));

    const timer = setTimeout(async () => {
      const { error } = await supabase!.from('study_profiles').upsert(
        {
          user_id: userId,
          data: state,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      setAuth((prev) => ({
        ...prev,
        syncStatus: error ? 'error' : 'saved',
        syncError: error ? error.message : null,
      }));
    }, 900);

    return () => clearTimeout(timer);
  }, [state, auth.user]);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!supabase) return 'Supabase não configurado neste ambiente.';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, name: string): Promise<string | null> => {
      if (!supabase) return 'Supabase não configurado neste ambiente.';
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });
      if (!error && name.trim()) {
        setState((prev) => ({ ...prev, userName: name.trim() }));
      }
      return error ? error.message : null;
    },
    []
  );

  const signOut = useCallback(async () => {
    cloudLoadedUserIdRef.current = null;
    if (supabase && auth.user) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_USER_KEY);
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    setAuth({ user: null, localMode: false, loading: false, syncStatus: 'idle', syncError: null });
  }, [auth.user]);

  const enterLocalMode = useCallback((name?: string) => {
    localStorage.setItem(LOCAL_USER_KEY, 'true');
    if (name && name.trim()) {
      setState((prev) => ({ ...prev, userName: name.trim() }));
    }
    setAuth((prev) => ({ ...prev, localMode: true, loading: false }));
  }, []);

  const activeTrack = useMemo(
    () => state.tracks.find((t) => t.id === state.activeTrackId) ?? state.tracks[0],
    [state.tracks, state.activeTrackId]
  );

  const updateUserName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, userName: name }));
  }, []);

  const updateTargetScore = useCallback((score: number) => {
    setState((prev) => ({ ...prev, targetScore: Math.max(1, Math.min(100, score)) }));
  }, []);

  const setActiveTrackId = useCallback((trackId: string) => {
    setState((prev) => ({ ...prev, activeTrackId: trackId }));
  }, []);

  const exportBackupJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyrat-backup-${toISODate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as StudyState;
      if (!parsed || !Array.isArray(parsed.tracks)) {
        return { ok: false, error: 'Arquivo inválido: estrutura de trilhas não encontrada.' };
      }
      setState(parsed);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Não foi possível ler o arquivo JSON.' };
    }
  }, []);

  const addTrack = useCallback((track: Track) => {
    setState((prev) => {
      const nextEvents = track.examDate
        ? [
            ...prev.events.filter((e) => e.id !== `exam-track-${track.id}`),
            {
              id: `exam-track-${track.id}`,
              date: track.examDate,
              type: 'prova' as const,
              title: `Prova · ${track.name}`,
              confirmed: Boolean(track.examConfirmed),
            },
          ]
        : prev.events;

      return {
        ...prev,
        tracks: [...prev.tracks, track],
        activeTrackId: track.id,
        events: nextEvents,
      };
    });
  }, []);

  const updateTrackExamDate = useCallback(
    (trackId: string, examDate: string, confirmed: boolean) => {
      setState((prev) => {
        const targetTrack = prev.tracks.find((t) => t.id === trackId);
        const tracks = prev.tracks.map((t) =>
          t.id === trackId ? { ...t, examDate: examDate || undefined, examConfirmed: confirmed } : t
        );
        const filteredEvents = prev.events.filter((e) => e.id !== `exam-track-${trackId}`);
        const events =
          examDate && targetTrack
            ? [
                ...filteredEvents,
                {
                  id: `exam-track-${trackId}`,
                  date: examDate,
                  type: 'prova' as const,
                  title: `Prova · ${targetTrack.name}`,
                  confirmed,
                },
              ]
            : filteredEvents;

        return { ...prev, tracks, events };
      });
    },
    []
  );

  const deleteTrack = useCallback((trackId: string) => {
    setState((prev) => {
      const remaining = prev.tracks.filter((t) => t.id !== trackId);
      return {
        ...prev,
        tracks: remaining,
        activeTrackId: prev.activeTrackId === trackId ? remaining[0]?.id ?? '' : prev.activeTrackId,
        events: prev.events.filter((e) => e.id !== `exam-track-${trackId}`),
      };
    });
  }, []);

  const addSubject = useCallback((trackId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newSubject: Subject = {
      id: `sub-${Date.now()}`,
      name: trimmed,
      topics: [],
    };
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) =>
        t.id === trackId ? { ...t, subjects: [...t.subjects, newSubject] } : t
      ),
    }));
  }, []);

  const deleteSubject = useCallback((trackId: string, subjectId: string) => {
    setState((prev) => {
      const targetTrack = prev.tracks.find((t) => t.id === trackId);
      const targetSub = targetTrack?.subjects.find((s) => s.id === subjectId);
      const removedTopicIds = new Set((targetSub?.topics ?? []).map((top) => top.id));

      return {
        ...prev,
        tracks: prev.tracks.map((t) =>
          t.id === trackId
            ? { ...t, subjects: t.subjects.filter((s) => s.id !== subjectId) }
            : t
        ),
        reviews: prev.reviews.filter((r) => !removedTopicIds.has(r.topicId)),
      };
    });
  }, []);

  const addTopic = useCallback((trackId: string, subjectId: string, code: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) =>
        t.id === trackId
          ? {
              ...t,
              subjects: t.subjects.map((s) =>
                s.id === subjectId
                  ? {
                      ...s,
                      topics: [
                        ...s.topics,
                        {
                          id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          code: code.trim() || String(s.topics.length + 1),
                          title: trimmed,
                          status: 'pendente',
                        },
                      ],
                    }
                  : s
              ),
            }
          : t
      ),
    }));
  }, []);

  const cycleTopicStatus = useCallback(
    (trackId: string, subjectId: string, topicId: string, explicitStatus?: TopicStatus) => {
      const order: TopicStatus[] = ['pendente', 'estudado', 'revisado', 'dominado'];
      const today = toISODate();

      setState((prev) => {
        let topicTitle = '';
        let subjectName = '';
        let becameStudied = false;

        const tracks = prev.tracks.map((t) => {
          if (t.id !== trackId) return t;
          return {
            ...t,
            subjects: t.subjects.map((s) => {
              if (s.id !== subjectId) return s;
              subjectName = s.name;
              return {
                ...s,
                topics: s.topics.map((top) => {
                  if (top.id !== topicId) return top;
                  topicTitle = top.title;
                  const next =
                    explicitStatus ?? order[(order.indexOf(top.status) + 1) % order.length];
                  if (top.status === 'pendente' && next !== 'pendente') {
                    becameStudied = true;
                  }
                  return {
                    ...top,
                    status: next,
                    studiedAt: next === 'pendente' ? undefined : top.studiedAt ?? today,
                  };
                }),
              };
            }),
          };
        });

        let reviews = prev.reviews;
        if (becameStudied && topicTitle) {
          const alreadyExists = reviews.some((r) => r.topicId === topicId);
          if (!alreadyExists) {
            const activeIntervals =
              Array.isArray(prev.reviewIntervals) && prev.reviewIntervals.length > 0
                ? prev.reviewIntervals
                : [1, 7, 30];
            const created = activeIntervals.map((days) => ({
              id: `rev-${topicId}-D+${days}`,
              trackId,
              subjectName,
              topicId,
              topicTitle,
              interval: `D+${days}`,
              studiedDate: today,
              dueDate: addDaysISO(today, days),
              completed: false,
            }));
            reviews = [...reviews, ...created];
          }
        }

        return { ...prev, tracks, reviews };
      });
    },
    []
  );

  const deleteTopic = useCallback((trackId: string, subjectId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) =>
        t.id === trackId
          ? {
              ...t,
              subjects: t.subjects.map((s) =>
                s.id === subjectId
                  ? { ...s, topics: s.topics.filter((top) => top.id !== topicId) }
                  : s
              ),
            }
          : t
      ),
      reviews: prev.reviews.filter((r) => r.topicId !== topicId),
    }));
  }, []);

  const reviewIntervals = useMemo(() => {
    const raw = state.reviewIntervals;
    if (Array.isArray(raw) && raw.length > 0) {
      return [...new Set(raw.filter((n) => Number.isFinite(n) && n >= 1 && n <= 365))].sort(
        (a, b) => a - b
      );
    }
    return [1, 7, 30];
  }, [state.reviewIntervals]);

  const updateReviewIntervals = useCallback((days: number[]) => {
    const cleaned = [...new Set(days.filter((n) => Number.isFinite(n) && n >= 1 && n <= 365))].sort(
      (a, b) => a - b
    );
    setState((prev) => ({ ...prev, reviewIntervals: cleaned }));
  }, []);

  const toggleReviewCompleted = useCallback((reviewId: string) => {
    const today = toISODate();
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId
          ? { ...r, completed: !r.completed, completedAt: !r.completed ? today : undefined }
          : r
      ),
    }));
  }, []);

  const replanOverdueReviews = useCallback((): number => {
    const today = toISODate();
    let count = 0;
    setState((prev) => {
      // Distribui revisões atrasadas respeitando no máximo 4 por dia e pulando dias de descanso
      const overdue = prev.reviews.filter((r) => !r.completed && r.dueDate < today);
      count = overdue.length;
      if (count === 0) return prev;

      const updatedIds = new Map<string, string>();
      let dayOffset = 0;
      let usedInDay = 0;

      for (const rev of overdue) {
        let targetDate = addDaysISO(today, dayOffset);
        while (prev.dailyModes[targetDate] === 'descanso') {
          dayOffset++;
          targetDate = addDaysISO(today, dayOffset);
        }
        updatedIds.set(rev.id, targetDate);
        usedInDay++;
        if (usedInDay >= 4) {
          dayOffset++;
          usedInDay = 0;
        }
      }

      return {
        ...prev,
        reviews: prev.reviews.map((r) =>
          updatedIds.has(r.id) ? { ...r, dueDate: updatedIds.get(r.id)! } : r
        ),
      };
    });
    return count;
  }, []);

  const addSession = useCallback((session: Omit<StudySession, 'id'>) => {
    const sessionId = `ses-${Date.now()}`;
    setState((prev) => {
      const activeIntervals =
        Array.isArray(prev.reviewIntervals) && prev.reviewIntervals.length > 0
          ? prev.reviewIntervals
          : [1, 7, 30];

      const reviewLabel = session.topicTitle?.trim() || session.subjectName;
      const autoReviews = activeIntervals.map((days) => ({
        id: `rev-${sessionId}-D+${days}`,
        trackId: prev.activeTrackId || 'session',
        subjectName: session.subjectName,
        topicId: sessionId,
        topicTitle: reviewLabel,
        interval: `D+${days}`,
        studiedDate: session.date,
        dueDate: addDaysISO(session.date, days),
        completed: false,
      }));

      return {
        ...prev,
        sessions: [{ ...session, id: sessionId }, ...prev.sessions],
        reviews: [...prev.reviews, ...autoReviews],
      };
    });
  }, []);

  const addEvent = useCallback((event: Omit<CalendarEvent, 'id'>) => {
    setState((prev) => ({
      ...prev,
      events: [...prev.events, { ...event, id: `ev-${Date.now()}` }],
    }));
  }, []);

  const deleteEvent = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== eventId),
    }));
  }, []);

  const syncGoogleCalendar = useCallback(
    async (explicitUrl?: string): Promise<{ ok: boolean; count?: number; error?: string }> => {
      const targetUrl = (explicitUrl ?? state.googleCalendarIcsUrl ?? '').trim();
      if (!targetUrl) {
        return { ok: false, error: 'Cole o link iCal (.ics) do seu Google Agenda.' };
      }

      try {
        const response = await fetch('/api/gcal-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ icsUrl: targetUrl }),
        });
        const data = (await response.json()) as {
          events?: {
            id: string;
            date: string;
            startTime?: string;
            endTime?: string;
            title: string;
            note?: string;
          }[];
          error?: string;
        };

        if (!response.ok || !data.events) {
          return { ok: false, error: data.error || 'Não foi possível sincronizar o Google Agenda.' };
        }

        const syncedEvents: CalendarEvent[] = data.events.map((ev) => ({
          id: ev.id,
          date: ev.date,
          startTime: ev.startTime,
          endTime: ev.endTime,
          type: 'google',
          title: ev.title,
          note: ev.note,
          confirmed: true,
        }));

        const nowTime = new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        });

        setState((prev) => ({
          ...prev,
          googleCalendarIcsUrl: targetUrl,
          googleCalendarLastSync: nowTime,
          events: [...prev.events.filter((e) => e.type !== 'google'), ...syncedEvents],
        }));

        return { ok: true, count: syncedEvents.length };
      } catch {
        return { ok: false, error: 'Erro de conexão ao buscar o Google Agenda.' };
      }
    },
    [state.googleCalendarIcsUrl]
  );

  const disconnectGoogleCalendar = useCallback(() => {
    setState((prev) => ({
      ...prev,
      googleCalendarIcsUrl: undefined,
      googleCalendarLastSync: undefined,
      events: prev.events.filter((e) => e.type !== 'google'),
    }));
  }, []);

  const setDayMode = useCallback((isoDate: string, mode: DayRoutineMode) => {
    setState((prev) => ({
      ...prev,
      dailyModes: { ...prev.dailyModes, [isoDate]: mode },
    }));
  }, []);

  const updateRoutine = useCallback((routine: RoutineConfig) => {
    setState((prev) => ({ ...prev, routine }));
  }, []);

  const addMilestone = useCallback((milestone: Omit<Milestone, 'id'>) => {
    setState((prev) => ({
      ...prev,
      milestones: [...prev.milestones, { ...milestone, id: `ms-${Date.now()}` }].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
  }, []);

  const deleteMilestone = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
  }, []);

  const errorBoxes = useMemo(
    () => (state.errorBoxes && state.errorBoxes.length > 0 ? state.errorBoxes : DEFAULT_ERROR_BOXES),
    [state.errorBoxes]
  );

  const addErrorBox = useCallback((label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    setState((prev) => {
      const current = prev.errorBoxes && prev.errorBoxes.length > 0 ? prev.errorBoxes : DEFAULT_ERROR_BOXES;
      return {
        ...prev,
        errorBoxes: [...current, { id: `box-${Date.now()}`, label: trimmed }],
      };
    });
  }, []);

  const deleteErrorBox = useCallback((id: string) => {
    setState((prev) => {
      const current = prev.errorBoxes && prev.errorBoxes.length > 0 ? prev.errorBoxes : DEFAULT_ERROR_BOXES;
      if (current.length <= 1) return prev;
      return {
        ...prev,
        errorBoxes: current.filter((b) => b.id !== id),
      };
    });
  }, []);

  const errorTricks = useMemo(
    () =>
      state.errorTricks && state.errorTricks.length > 0
        ? state.errorTricks
        : DEFAULT_ERROR_TRICKS,
    [state.errorTricks]
  );

  const addErrorTrick = useCallback((label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    setState((prev) => {
      const current =
        prev.errorTricks && prev.errorTricks.length > 0
          ? prev.errorTricks
          : DEFAULT_ERROR_TRICKS;
      if (current.some((t) => t.toLowerCase() === trimmed.toLowerCase())) return prev;
      return { ...prev, errorTricks: [...current, trimmed] };
    });
  }, []);

  const deleteErrorTrick = useCallback((label: string) => {
    setState((prev) => {
      const current =
        prev.errorTricks && prev.errorTricks.length > 0
          ? prev.errorTricks
          : DEFAULT_ERROR_TRICKS;
      return { ...prev, errorTricks: current.filter((t) => t !== label) };
    });
  }, []);

  const addError = useCallback((entry: Omit<ErrorEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      errors: [{ ...entry, id: `err-${Date.now()}` }, ...prev.errors],
    }));
  }, []);

  const deleteError = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      errors: prev.errors.filter((e) => e.id !== id),
    }));
  }, []);

  const addAnkiCard = useCallback((card: Omit<AnkiCard, 'id' | 'createdAt' | 'exported'>) => {
    setState((prev) => ({
      ...prev,
      ankiCards: [
        {
          ...card,
          id: `anki-${Date.now()}`,
          exported: false,
          createdAt: toISODate(),
        },
        ...prev.ankiCards,
      ],
    }));
  }, []);

  const deleteAnkiCard = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      ankiCards: prev.ankiCards.filter((c) => c.id !== id),
    }));
  }, []);

  const markAnkiCardsExported = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      ankiCards: prev.ankiCards.map((c) => (idSet.has(c.id) ? { ...c, exported: true } : c)),
    }));
  }, []);

  const value: StudyContextValue = {
    state,
    auth,
    activeTrack,
    isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    enterLocalMode,
    updateUserName,
    updateTargetScore,
    setActiveTrackId,
    exportBackupJson,
    importBackupJson,
    addTrack,
    updateTrackExamDate,
    deleteTrack,
    addSubject,
    deleteSubject,
    addTopic,
    cycleTopicStatus,
    deleteTopic,
    reviewIntervals,
    updateReviewIntervals,
    toggleReviewCompleted,
    replanOverdueReviews,
    addSession,
    addEvent,
    deleteEvent,
    syncGoogleCalendar,
    disconnectGoogleCalendar,
    setDayMode,
    updateRoutine,
    addMilestone,
    deleteMilestone,
    errorBoxes,
    addErrorBox,
    deleteErrorBox,
    errorTricks,
    addErrorTrick,
    deleteErrorTrick,
    addError,
    deleteError,
    addAnkiCard,
    deleteAnkiCard,
    markAnkiCardsExported,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy deve ser usado dentro de StudyProvider');
  return ctx;
}
