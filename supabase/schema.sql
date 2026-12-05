-- Execute este SQL no SQL Editor do seu projeto Supabase
-- Cria a tabela de estado do usuário com Row Level Security (RLS) e permissões para usuários autenticados

create table if not exists public.study_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.study_profiles to authenticated;

alter table public.study_profiles enable row level security;

drop policy if exists "Usuário lê apenas seus próprios dados" on public.study_profiles;
create policy "Usuário lê apenas seus próprios dados"
  on public.study_profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Usuário insere apenas seus próprios dados" on public.study_profiles;
create policy "Usuário insere apenas seus próprios dados"
  on public.study_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuário atualiza apenas seus próprios dados" on public.study_profiles;
create policy "Usuário atualiza apenas seus próprios dados"
  on public.study_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
