-- Registro de la nueva versión informativa de legalprevent.com. Aplicar solo al
-- autorizar su publicación, antes del nuevo frontend; no modifica registros,
-- consentimientos históricos, límites, tratamientos ni versión comercial.
-- La versión anterior permanece activa para las páginas ya cacheadas o abiertas.
begin;
insert into private.consent_versions (kind, version, active, published_at, description)
values ('privacy', '2026-12-20', true, '2026-12-20', 'Política de Privacidad de legalprevent.com revisada el 20/12/2026')
on conflict (kind, version) do nothing;
do $$
begin
  if not exists (
    select 1 from private.consent_versions
    where kind = 'privacy' and version = '2026-12-20' and active
  ) then
    raise exception 'La versión corporativa de privacidad 2026-12-20 no está activa';
  end if;
end $$;
commit;
