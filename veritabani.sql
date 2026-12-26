create table ilanlar (
  id bigint generated always as identity primary key,
  baslik text not null check (char_length(baslik) <= 120),
  kategori text not null,
  fiyat numeric not null check (fiyat >= 0),
  durum text not null,
  konum text not null,
  aciklama text not null check (char_length(aciklama) <= 2000),
  foto text,
  eposta text not null,
  tarih timestamptz not null default now()
);
alter table ilanlar enable row level security;
create policy "herkes okuyabilir" on ilanlar for select to anon using (true);
create policy "herkes ilan ekleyebilir" on ilanlar for insert to anon with check (true);
grant select, insert on ilanlar to anon;
