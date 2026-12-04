-- Execute este SQL no SQL Editor do seu projeto Supabase
-- Cria a tabela de estado do usuário com Row Level Security (RLS)

create table if not exists public.study_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.study_profiles enable row level security;

create policy "Usuário lê apenas seus próprios dados"
  on public.study_profiles for select
  using (auth.uid() = user_id);

create policy "Usuário insere apenas seus próprios dados"
  on public.study_profiles for insert
  with check (auth.uid() = user_id);

create policy "Usuário atualiza apenas seus próprios dados"
  on public.study_profiles for update
  using (auth.uid() = user_id);
