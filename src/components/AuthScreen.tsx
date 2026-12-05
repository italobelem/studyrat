import React, { useState } from 'react';
import { BookOpen, Sparkles, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useStudy } from '../context/StudyContext';

export const AuthScreen: React.FC = () => {
  const { isSupabaseConfigured, signInWithEmail, signUpWithEmail, enterLocalMode } = useStudy();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    if (mode === 'login') {
      const err = await signInWithEmail(email, password);
      if (err) setError(err);
    } else {
      const err = await signUpWithEmail(email, password, name);
      if (err) setError(err);
      else setInfo('Conta criada! Verifique seu e-mail se a confirmação estiver ativada no Supabase.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#FDF6F8] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#F0DCE2] rounded-2xl p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-32 h-32 flex items-center justify-center mb-2">
            <img
              src="/rats/rat-login.jpg"
              alt="Ratinho StudyRat no teclado"
              className="w-full h-full object-contain mix-blend-multiply select-none"
            />
          </div>
          <h1 className="font-editorial text-2xl font-bold text-[#3B2630] leading-tight">
            StudyRat
          </h1>
          <p className="text-xs text-[#9A7228] font-medium mt-0.5">
            Guia de Estudos Pessoal
          </p>
        </div>

        <h2 className="font-editorial text-2xl font-semibold text-[#3B2630] mb-1">
          {mode === 'login' ? 'Entrar na sua conta' : 'Criar conta gratuita'}
        </h2>
        <p className="text-sm text-[#7C636F] mb-6">
          Organize seus editais, revisões D+1/D+7/D+30, rotina e caderno de erros em um só lugar.
        </p>

        {isSupabaseConfigured ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-[#7C636F] mb-1">Seu nome</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#A68B97] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Como prefere ser chamado(a)"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A68B97] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#7C636F] mb-1">Senha</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A68B97] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FDF6F8] border border-[#F0DCE2] rounded-xl focus:outline-none focus:border-[#C69B53]"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-[#9E3B52] bg-[#FCEEEF] border border-[#F2C6CE] rounded-xl px-3 py-2">
                {error}
              </div>
            )}
            {info && (
              <div className="text-xs text-[#9A7228] bg-[#FBF5E8] border border-[#EDD8B0] rounded-xl px-3 py-2">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#9E4B6C] hover:bg-[#863B59] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
            </button>

            <div className="text-center text-xs text-[#7C636F]">
              {mode === 'login' ? (
                <>
                  Ainda não tem conta?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-[#9E4B6C] font-medium hover:underline cursor-pointer"
                  >
                    Criar agora
                  </button>
                </>
              ) : (
                <>
                  Já tem conta?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-[#9E4B6C] font-medium hover:underline cursor-pointer"
                  >
                    Fazer login
                  </button>
                </>
              )}
            </div>
          </form>
        ) : (
          <div className="bg-[#FBF5E8] border border-[#EDD8B0] rounded-xl p-4 mb-5 text-xs text-[#7C5F27] space-y-1.5">
            <p className="font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Modo local pronto para uso
            </p>
            <p>
              Para ativar login na nuvem, configure <code className="font-mono">VITE_SUPABASE_URL</code> e{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> no arquivo <code className="font-mono">.env</code>.
            </p>
          </div>
        )}

        <div className="mt-5 pt-5 border-t border-[#F0DCE2]">
          <button
            type="button"
            onClick={() => enterLocalMode(name || undefined)}
            className="w-full py-2.5 rounded-xl bg-[#FAF0F3] hover:bg-[#F6E2E9] text-[#3B2630] border border-[#F0DCE2] text-sm font-medium transition-colors cursor-pointer"
          >
            Continuar no modo local (salvo no navegador)
          </button>
        </div>
      </div>
    </div>
  );
};
