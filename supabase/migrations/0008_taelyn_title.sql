-- Salima's pick (2026-12-28): Taelyn Fordham's title. No change to access.
update public.profiles set role_title = 'Head of Hospitality and Care'
where full_name ilike 'Taelyn %' and role_title ilike 'Head of Hospitality%';
