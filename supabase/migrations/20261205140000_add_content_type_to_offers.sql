alter table public."Offers"
  add column if not exists type text not null default 'offer';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'Offers_type_check'
      and conrelid = 'public."Offers"'::regclass
  ) then
    alter table public."Offers"
      add constraint "Offers_type_check"
      check (type in ('offer', 'announcement'));
  end if;
end
$$;

create index if not exists offers_type_created_at_idx
  on public."Offers" (type, created_at desc);
