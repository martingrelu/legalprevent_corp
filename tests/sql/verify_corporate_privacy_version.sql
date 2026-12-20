-- Ejecutar solo en una base local o de pruebas con la migración aplicada.
begin;
do $$
begin
  if private.resolve_consent_version('privacy', '2026-12-20') <> '2026-12-20' then
    raise exception 'La versión nueva no se acepta';
  end if;
  if private.resolve_consent_version('privacy', '2026-06-04') <> '2026-06-04' then
    raise exception 'Incompatibilidad de formularios anteriores';
  end if;
  if private.resolve_consent_version('commercial', '2026-06-04') <> '2026-06-04' then
    raise exception 'La versión comercial histórica se ha alterado';
  end if;
end $$;
select 'OK: ambas versiones de privacidad y la comercial permanecen aceptadas';
rollback;
