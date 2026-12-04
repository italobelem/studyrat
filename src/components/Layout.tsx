import React, { useRef, useState } from 'react';
import {
  Home,
  Activity,
  Calendar,
  CalendarRange,
  Clock,
  BookOpen,
  RotateCcw,
  AlertCircle,
  Layers,
  GitCompare,
  Search,
  Download,
  Upload,
  LogOut,
  Play,
  Menu,
  X,
  Cloud,
  HardDrive,
} from 'lucide-react';
import type { NavSection } from '../types/study';
import { useStudy } from '../context/StudyContext';
import { toISODate } from '../lib/dateUtils';

interface LayoutProps {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenSession: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  active,
  onNavigate,
  onOpenSession,
  children,
}) => {
  const { state, auth, exportBackupJson, importBackupJson, signOut } = useStudy();
  const [search, setSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = toISODate();
  const pendingReviewsCount = state.reviews.filter(
    (r) => !r.completed && r.dueDate <= today
  ).length;

  const navGroups: {
    label?: string;
    items: { id: NavSection; label: string; icon: React.ReactNode; badge?: number }[];
  }[] = [
    {
      items: [
        { id: 'inicio', label: 'Início', icon: <Home className="w-4 h-4" /> },
        { id: 'raiox', label: 'Raio-X', icon: <Activity className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Planejamento',
      items: [
        { id: 'calendario', label: 'Calendário', icon: <Calendar className="w-4 h-4" /> },
        { id: 'ano', label: 'O ano', icon: <CalendarRange className="w-4 h-4" /> },
        { id: 'rotina', label: 'Minha rotina', icon: <Clock className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Estudos',
      items: [
        { id: 'editais', label: 'Editais e trilhas', icon: <BookOpen className="w-4 h-4" /> },
        {
          id: 'revisoes',
          label: 'Revisões',
          icon: <RotateCcw className="w-4 h-4" />,
          badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
        },
        { id: 'erros', label: 'Caderno de erros', icon: <AlertCircle className="w-4 h-4" /> },
        { id: 'anki', label: 'Anki', icon: <Layers className="w-4 h-4" /> },
        { id: 'comparativo', label: 'Comparativo', icon: <GitCompare className="w-4 h-4" /> },
      ],
    },
  ];

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''));
      setBackupMsg(res.ok ? 'Backup restaurado!' : res.error || 'Erro ao restaurar.');
      setTimeout(() => setBackupMsg(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#F0DCE2]">
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/rats/rat-mascot.jpg"
              alt="Mascote StudyRat"
              className="w-12 h-12 object-contain mix-blend-multiply shrink-0 select-none"
            />
            <h1 className="font-editorial text-2xl font-bold text-[#3B2630] tracking-tight leading-none">
              StudyRat
            </h1>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#7C636F] hover:bg-[#FAF0F3]"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 relative">
          <Search className="w-3.5 h-3.5 text-[#A68B97] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar menu..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FDF6F8] border border-[#F0DCE2] rounded-lg focus:outline-none focus:border-[#C69B53] placeholder:text-[#A68B97]"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {navGroups.map((group, gi) => {
          const filtered = group.items.filter((item) =>
            item.label.toLowerCase().includes(search.toLowerCase())
          );
          if (filtered.length === 0) return null;
          return (
            <div key={gi}>
              {group.label && (
                <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A68B97]">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {filtered.map((item) => {
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F6E2E9] text-[#3B2630] font-semibold'
                          : 'text-[#6A525D] hover:bg-[#FAF0F3] hover:text-[#3B2630]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={isActive ? 'text-[#9E4B6C]' : 'text-[#9D828E]'}>
                          {item.icon}
                        </span>
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#9E4B6C] text-white text-[11px] font-semibold flex items-center justify-center">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Rodapé da Sidebar: Backup & Conta */}
      <div className="p-3 border-t border-[#F0DCE2] bg-[#FDF9FA] space-y-2">
        {backupMsg && (
          <div className="text-[11px] text-[#9A7228] bg-[#FBF5E8] border border-[#EDD8B0] rounded-lg px-2.5 py-1.5">
            {backupMsg}
          </div>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={exportBackupJson}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs text-[#6A525D] bg-white hover:bg-[#FAF0F3] border border-[#F0DCE2] rounded-lg transition-colors cursor-pointer"
            title="Baixar cópia de segurança em JSON"
          >
            <Download className="w-3.5 h-3.5 text-[#9A7228]" />
            Backup
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs text-[#6A525D] bg-white hover:bg-[#FAF0F3] border border-[#F0DCE2] rounded-lg transition-colors cursor-pointer"
            title="Restaurar cópia de segurança JSON"
          >
            <Upload className="w-3.5 h-3.5 text-[#9A7228]" />
            Restaurar
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <div className="flex items-center justify-between px-2 pt-1 text-xs text-[#7C636F]">
          <span className="flex items-center gap-1.5 truncate">
            {auth.user ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#9A7228] shrink-0" />
                <span className="truncate">{auth.user.email}</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-[#9A7228] shrink-0" />
                <span>Modo local</span>
              </>
            )}
          </span>
          <button
            onClick={signOut}
            className="p-1 text-[#9D828E] hover:text-[#9E4B6C] cursor-pointer"
            title="Sair / trocar conta"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FDF6F8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[82vw] h-full">{SidebarContent}</div>
          <div
            className="flex-1 bg-[#3B2630]/30 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#F0DCE2] px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 -ml-1.5 rounded-lg text-[#3B2630] hover:bg-[#FAF0F3]"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-editorial font-semibold text-[#3B2630]">StudyRat</span>
          <div className="w-8" />
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation with central "Estudar" button */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#F0DCE2] px-2 py-1.5">
        <div className="max-w-md mx-auto grid grid-cols-5 items-center">
          <button
            onClick={() => handleNav('inicio')}
            className={`flex flex-col items-center py-1 text-[10px] ${
              active === 'inicio' ? 'text-[#9E4B6C] font-semibold' : 'text-[#7C636F]'
            }`}
          >
            <Home className="w-4 h-4 mb-0.5" />
            Início
          </button>
          <button
            onClick={() => handleNav('calendario')}
            className={`flex flex-col items-center py-1 text-[10px] ${
              active === 'calendario' ? 'text-[#9E4B6C] font-semibold' : 'text-[#7C636F]'
            }`}
          >
            <Calendar className="w-4 h-4 mb-0.5" />
            Agenda
          </button>
          <div className="flex justify-center -mt-5">
            <button
              onClick={onOpenSession}
              className="flex flex-col items-center justify-center w-14 h-14 rounded-full bg-[#9E4B6C] text-white border-4 border-[#FDF6F8]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span className="text-[9px] font-semibold mt-0.5">Estudar</span>
            </button>
          </div>
          <button
            onClick={() => handleNav('editais')}
            className={`flex flex-col items-center py-1 text-[10px] ${
              active === 'editais' ? 'text-[#9E4B6C] font-semibold' : 'text-[#7C636F]'
            }`}
          >
            <BookOpen className="w-4 h-4 mb-0.5" />
            Editais
          </button>
          <button
            onClick={() => handleNav('revisoes')}
            className={`relative flex flex-col items-center py-1 text-[10px] ${
              active === 'revisoes' ? 'text-[#9E4B6C] font-semibold' : 'text-[#7C636F]'
            }`}
          >
            <RotateCcw className="w-4 h-4 mb-0.5" />
            Revisões
            {pendingReviewsCount > 0 && (
              <span className="absolute top-0 right-3 w-4 h-4 rounded-full bg-[#9E4B6C] text-white text-[9px] flex items-center justify-center">
                {pendingReviewsCount}
              </span>
            )}
          </button>
        </div>
      </nav>
    </div>
  );
};
