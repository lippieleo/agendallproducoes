-- Homespace: regra comercial de vitrine permanente.
-- Aplicar somente no novo ambiente comercial, após foundation.sql.
-- Não altera o banco operacional da Lippi & Léo.
begin;
alter table public.hs_artists add column billing_mode text not null default 'paid'
  check (billing_mode in ('paid','founder_showcase'));
alter table public.hs_artists add constraint hs_showcase_premium
  check (billing_mode <> 'founder_showcase' or (plan = 'premium' and renewal_date is null));
create unique index hs_one_founder_showcase on public.hs_artists (billing_mode)
  where billing_mode = 'founder_showcase';
comment on column public.hs_artists.billing_mode is
  'founder_showcase: somente Lippi & Leo, Premium sem mensalidade nem vencimento. Cobrança recorrente deve ignorar este registro. Não isenta custos de infraestrutura.';
commit;
-- Atribuir a isenção ao ID confirmado da dupla na migração real,
-- por administrador autorizado. Nunca determinar isenção pelo nome exibido.
-- A integração de pagamentos deverá selecionar exclusivamente billing_mode = 'paid'
-- e nunca criar cobranças, vencimentos ou bloqueio por inadimplência para founder_showcase.
-- Antes de publicar: verificar RLS, testes de cobrança e acesso dos dois gestores.
