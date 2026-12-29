-- Schema do Mural de Troca de Cards (Supabase SQL Editor)
-- Lembrete: em Authentication -> Providers -> Email, desative "Confirm email".

create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  tiktok_handle text unique not null,
  created_at timestamptz not null default now(),
  constraint tiktok_handle_formato check (tiktok_handle ~ '^[a-z0-9._]{2,24}$')
);

create table if not exists public.figurinhas (
  id smallint primary key,
  numero smallint unique not null,
  nome text not null,
  raridade text not null check (raridade in ('classica', 'rara', 'lendaria'))
);

create table if not exists public.album_usuario (
  user_id uuid not null references public.perfis(id) on delete cascade,
  figurinha_id smallint not null references public.figurinhas(id) on delete cascade,
  quantidade smallint not null check (quantidade >= 1 and quantidade <= 99),
  updated_at timestamptz not null default now(),
  primary key (user_id, figurinha_id)
);

create index if not exists idx_album_repetidas
  on public.album_usuario (figurinha_id)
  where quantidade > 1;

alter table public.perfis enable row level security;
alter table public.figurinhas enable row level security;
alter table public.album_usuario enable row level security;

-- Perfis: leitura pública para exibir o @ nas trocas; escrita só pelo dono
drop policy if exists "perfis_select_publico" on public.perfis;
create policy "perfis_select_publico"
  on public.perfis for select
  using (true);

drop policy if exists "perfis_insert_proprio" on public.perfis;
create policy "perfis_insert_proprio"
  on public.perfis for insert
  with check (auth.uid() = id);

drop policy if exists "perfis_update_proprio" on public.perfis;
create policy "perfis_update_proprio"
  on public.perfis for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "perfis_delete_proprio" on public.perfis;
create policy "perfis_delete_proprio"
  on public.perfis for delete
  using (auth.uid() = id);

-- Figurinhas: catálogo somente leitura
drop policy if exists "figurinhas_select_publico" on public.figurinhas;
create policy "figurinhas_select_publico"
  on public.figurinhas for select
  using (true);

-- Álbum: leitura pública para cruzar trocas; escrita só pelo dono
drop policy if exists "album_select_publico" on public.album_usuario;
create policy "album_select_publico"
  on public.album_usuario for select
  using (true);

drop policy if exists "album_insert_proprio" on public.album_usuario;
create policy "album_insert_proprio"
  on public.album_usuario for insert
  with check (auth.uid() = user_id);

drop policy if exists "album_update_proprio" on public.album_usuario;
create policy "album_update_proprio"
  on public.album_usuario for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "album_delete_proprio" on public.album_usuario;
create policy "album_delete_proprio"
  on public.album_usuario for delete
  using (auth.uid() = user_id);

-- Seed das 44 figurinhas (21 Clássicas, 14 Raras, 9 Lendárias)
-- Pode ser reexecutado quando as figurinhas ocultas forem reveladas.
insert into public.figurinhas (id, numero, nome, raridade) values
  -- Clássicas (21)
  (1, 1, 'Alvo Dumbledore', 'classica'),
  (2, 2, 'Draco Malfoy', 'classica'),
  (3, 3, 'Harry Potter', 'classica'),
  (4, 4, 'Hermione Granger', 'classica'),
  (5, 5, 'Minerva McGonagall', 'classica'),
  (6, 6, 'Rony Weasley', 'classica'),
  (7, 7, 'Rúbeo Hagrid', 'classica'),
  (8, 8, 'Severo Snape', 'classica'),
  (9, 9, 'Duda Dursley', 'classica'),
  (10, 10, 'Filius Flitwick', 'classica'),
  (11, 11, 'Gregory Goyle', 'classica'),
  (12, 12, 'Petúnia Dursley', 'classica'),
  (13, 13, 'Vicent Crabbe', 'classica'),
  (14, 14, 'Valter Dursley', 'classica'),
  (15, 15, 'Clássica #15 (Em breve)', 'classica'),
  (16, 16, 'Clássica #16 (Em breve)', 'classica'),
  (17, 17, 'Clássica #17 (Em breve)', 'classica'),
  (18, 18, 'Clássica #18 (Em breve)', 'classica'),
  (19, 19, 'Clássica #19 (Em breve)', 'classica'),
  (20, 20, 'Clássica #20 (Em breve)', 'classica'),
  (21, 21, 'Clássica #21 (Em breve)', 'classica'),

  -- Raras (14)
  (22, 22, 'Lilá Brown', 'rara'),
  (23, 23, 'Neville Longbottom', 'rara'),
  (24, 24, 'Parvati Patil', 'rara'),
  (25, 25, 'Simas Finnigan', 'rara'),
  (26, 26, 'Fred Weasley', 'rara'),
  (27, 27, 'Jorge Weasley', 'rara'),
  (28, 28, 'Rara #28 (Em breve)', 'rara'),
  (29, 29, 'Rara #29 (Em breve)', 'rara'),
  (30, 30, 'Rara #30 (Em breve)', 'rara'),
  (31, 31, 'Rara #31 (Em breve)', 'rara'),
  (32, 32, 'Rara #32 (Em breve)', 'rara'),
  (33, 33, 'Rara #33 (Em breve)', 'rara'),
  (34, 34, 'Rara #34 (Em breve)', 'rara'),
  (35, 35, 'Rara #35 (Em breve)', 'rara'),

  -- Lendárias (9)
  (36, 36, 'Edwiges', 'lendaria'),
  (37, 37, 'Bebê Edwiges', 'lendaria'),
  (38, 38, 'Chapéu Seletor', 'lendaria'),
  (39, 39, 'Lendária #39 (Em breve)', 'lendaria'),
  (40, 40, 'Lendária #40 (Em breve)', 'lendaria'),
  (41, 41, 'Lendária #41 (Em breve)', 'lendaria'),
  (42, 42, 'Lendária #42 (Em breve)', 'lendaria'),
  (43, 43, 'Lendária #43 (Em breve)', 'lendaria'),
  (44, 44, 'Lendária #44 (Em breve)', 'lendaria')
on conflict (id) do update
set
  numero = excluded.numero,
  nome = excluded.nome,
  raridade = excluded.raridade;
