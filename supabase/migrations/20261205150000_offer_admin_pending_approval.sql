create table if not exists public.offer_admin_pending_actions (
  session_id text primary key,
  draft_id uuid not null,
  action jsonb not null check (jsonb_typeof(action) = 'object'),
  snapshot jsonb,
  state text not null default 'pending'
    check (state in ('pending', 'editing')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (length(session_id) between 1 and 100)
);

alter table public.offer_admin_pending_actions enable row level security;
revoke all on public.offer_admin_pending_actions from public, anon, authenticated;
grant select, insert, update, delete
  on public.offer_admin_pending_actions to service_role;

create or replace function public.offer_admin_publish_pending(
  p_session_id text,
  p_draft_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pending public.offer_admin_pending_actions%rowtype;
  v_action jsonb;
  v_snapshot jsonb;
  v_record jsonb;
  v_update jsonb;
  v_current public."Offers"%rowtype;
  v_content_type text;
  v_operation text;
  v_count integer := 0;
  v_id bigint;
begin
  select *
    into v_pending
    from public.offer_admin_pending_actions
   where session_id = p_session_id
     and draft_id = p_draft_id
   for update;

  if not found then
    return jsonb_build_object(
      'status', 'not_applied',
      'message', 'This draft is no longer available.'
    );
  end if;

  if v_pending.expires_at <= now() then
    delete from public.offer_admin_pending_actions
     where session_id = p_session_id
       and draft_id = p_draft_id;
    return jsonb_build_object(
      'status', 'expired',
      'message', 'This draft expired. Please create it again.'
    );
  end if;

  if v_pending.state <> 'pending' then
    return jsonb_build_object(
      'status', 'not_applied',
      'message', 'Review or finish editing this draft before publishing.'
    );
  end if;

  v_action := v_pending.action;
  v_content_type := v_action->>'contentType';
  v_operation := v_action->>'operation';

  if v_content_type is null
     or v_content_type not in ('offer', 'announcement')
     or v_operation is null
     or v_operation not in ('create', 'update', 'delete') then
    raise exception 'Invalid pending content action';
  end if;

  if v_operation = 'create' then
    if jsonb_typeof(v_action->'records') is distinct from 'array' then
      raise exception 'Invalid create proposal';
    end if;
    if jsonb_array_length(v_action->'records') not between 1 and 100
       or v_pending.snapshot is not null then
      raise exception 'Invalid create proposal';
    end if;

    for v_record in
      select value from jsonb_array_elements(v_action->'records')
    loop
      if jsonb_typeof(v_record) is distinct from 'object'
         or jsonb_typeof(v_record->'title') is distinct from 'string'
         or length(btrim(v_record->>'title')) not between 1 and 120
         or not (v_record ? 'description')
         or (
           jsonb_typeof(v_record->'description') is distinct from 'string'
           and jsonb_typeof(v_record->'description') is distinct from 'null'
         )
         or length(v_record->>'description') > 2000 then
        raise exception 'Invalid content in create proposal';
      end if;

      if v_content_type = 'offer' then
        if not (v_record ? 'expiresAt')
           or (
             jsonb_typeof(v_record->'expiresAt') is distinct from 'string'
             and jsonb_typeof(v_record->'expiresAt') is distinct from 'null'
           ) then
          raise exception 'Invalid offer expiry in create proposal';
        end if;

        insert into public."Offers" (
          title, description, "expiresAt", type
        )
        values (
          btrim(v_record->>'title'),
          case
            when v_record->'description' = 'null'::jsonb then null
            else v_record->>'description'
          end,
          case
            when v_record->'expiresAt' = 'null'::jsonb then null
            else (v_record->>'expiresAt')::timestamptz
          end,
          v_content_type
        );
      else
        if v_record ? 'expiresAt' then
          raise exception 'Announcements cannot have an expiry';
        end if;

        insert into public."Offers" (title, description, "expiresAt", type)
        values (
          btrim(v_record->>'title'),
          case
            when v_record->'description' = 'null'::jsonb then null
            else v_record->>'description'
          end,
          null,
          v_content_type
        );
      end if;
      v_count := v_count + 1;
    end loop;
  elsif v_operation = 'update' then
    if jsonb_typeof(v_action->'updates') is distinct from 'array'
       or jsonb_typeof(v_pending.snapshot) is distinct from 'array' then
      raise exception 'Invalid update proposal';
    end if;
    if jsonb_array_length(v_action->'updates') not between 1 and 100
       or jsonb_array_length(v_pending.snapshot) <>
         jsonb_array_length(v_action->'updates') then
      raise exception 'Invalid update proposal';
    end if;

    for v_update in
      select value from jsonb_array_elements(v_action->'updates')
    loop
      if jsonb_typeof(v_update) is distinct from 'object'
         or jsonb_typeof(v_update->'id') is distinct from 'number'
         or (v_update->>'id') !~ '^[1-9][0-9]*$'
         or not exists (
           select 1
             from jsonb_array_elements(v_pending.snapshot) as item(value)
            where item.value->>'id' = v_update->>'id'
         )
         or (
           v_update ? 'title'
           and (
             jsonb_typeof(v_update->'title') is distinct from 'string'
             or length(btrim(v_update->>'title')) not between 1 and 120
           )
         )
         or (
           v_update ? 'description'
           and jsonb_typeof(v_update->'description') is distinct from 'string'
           and jsonb_typeof(v_update->'description') is distinct from 'null'
         )
         or (
           v_update ? 'description'
           and length(v_update->>'description') > 2000
         )
         or (
           v_update ? 'expiresAt'
           and (
             v_content_type <> 'offer'
             or (
               jsonb_typeof(v_update->'expiresAt') is distinct from 'string'
               and jsonb_typeof(v_update->'expiresAt') is distinct from 'null'
             )
           )
         ) then
        raise exception 'Invalid update item';
      end if;
    end loop;

    if (
      select count(distinct value->>'id')
        from jsonb_array_elements(v_action->'updates')
    ) <> jsonb_array_length(v_action->'updates') then
      raise exception 'Duplicate record in update proposal';
    end if;

    for v_snapshot in
      select value from jsonb_array_elements(v_pending.snapshot)
    loop
      if jsonb_typeof(v_snapshot->'id') is distinct from 'number' then
        raise exception 'Invalid update snapshot';
      end if;

      select *
        into v_current
        from public."Offers"
       where id = (v_snapshot->>'id')::bigint
         and type = v_content_type
       for update;

      if not found
         or v_current.title is distinct from v_snapshot->>'title'
         or v_current.description is distinct from v_snapshot->>'description'
         or (
           v_content_type = 'offer'
           and v_current."expiresAt" is distinct from
             (v_snapshot->>'expiresAt')::timestamptz
         ) then
        delete from public.offer_admin_pending_actions
         where session_id = p_session_id
           and draft_id = p_draft_id;
        return jsonb_build_object(
          'status', 'stale',
          'message', 'The content changed while this draft was waiting. Please review it again.'
        );
      end if;
    end loop;

    for v_update in
      select value from jsonb_array_elements(v_action->'updates')
    loop
      if jsonb_typeof(v_update->'id') is distinct from 'number'
         or not (
           (v_update ? 'title')
           or (v_update ? 'description')
           or (v_content_type = 'offer' and v_update ? 'expiresAt')
         ) then
        raise exception 'Invalid update item';
      end if;

      v_id := (v_update->>'id')::bigint;
      update public."Offers"
         set title = case
               when v_update ? 'title' then btrim(v_update->>'title')
               else title
             end,
             description = case
               when v_update ? 'description'
                 and v_update->'description' = 'null'::jsonb then null
               when v_update ? 'description' then v_update->>'description'
               else description
             end,
             "expiresAt" = case
               when v_content_type <> 'offer' then "expiresAt"
               when v_update ? 'expiresAt'
                 and v_update->'expiresAt' = 'null'::jsonb then null
               when v_update ? 'expiresAt'
                 then (v_update->>'expiresAt')::timestamptz
               else "expiresAt"
             end
       where id = v_id
         and type = v_content_type;
      if not found then
        raise exception 'Content disappeared during approval';
      end if;
      v_count := v_count + 1;
    end loop;
  else
    if jsonb_typeof(v_action->'ids') is distinct from 'array'
       or jsonb_typeof(v_pending.snapshot) is distinct from 'array' then
      raise exception 'Invalid delete proposal';
    end if;
    if jsonb_array_length(v_action->'ids') not between 1 and 100
       or jsonb_array_length(v_pending.snapshot) <>
         jsonb_array_length(v_action->'ids') then
      raise exception 'Invalid delete proposal';
    end if;

    for v_record in
      select value from jsonb_array_elements(v_action->'ids')
    loop
      if jsonb_typeof(v_record) is distinct from 'number'
         or v_record #>> '{}' !~ '^[1-9][0-9]*$'
         or not exists (
           select 1
             from jsonb_array_elements(v_pending.snapshot) as item(value)
            where item.value->>'id' = v_record #>> '{}'
         ) then
        raise exception 'Invalid delete item';
      end if;
    end loop;

    if (
      select count(distinct value #>> '{}')
        from jsonb_array_elements(v_action->'ids')
    ) <> jsonb_array_length(v_action->'ids') then
      raise exception 'Duplicate record in delete proposal';
    end if;

    for v_snapshot in
      select value from jsonb_array_elements(v_pending.snapshot)
    loop
      select *
        into v_current
        from public."Offers"
       where id = (v_snapshot->>'id')::bigint
         and type = v_content_type
       for update;

      if not found
         or v_current.title is distinct from v_snapshot->>'title'
         or v_current.description is distinct from v_snapshot->>'description'
         or (
           v_content_type = 'offer'
           and v_current."expiresAt" is distinct from
             (v_snapshot->>'expiresAt')::timestamptz
         ) then
        delete from public.offer_admin_pending_actions
         where session_id = p_session_id
           and draft_id = p_draft_id;
        return jsonb_build_object(
          'status', 'stale',
          'message', 'The content changed while this draft was waiting. Please review it again.'
        );
      end if;
    end loop;

    delete from public."Offers"
     where type = v_content_type
       and id in (
         select (value #>> '{}')::bigint
           from jsonb_array_elements(v_action->'ids')
       );
    get diagnostics v_count = row_count;

    if v_count <> jsonb_array_length(v_action->'ids') then
      raise exception 'Content disappeared during approval';
    end if;
  end if;

  delete from public.offer_admin_pending_actions
   where session_id = p_session_id
     and draft_id = p_draft_id;

  return jsonb_build_object(
    'status', 'applied',
    'operation', v_operation,
    'contentType', v_content_type,
    'count', v_count
  );
end;
$$;

revoke all on function public.offer_admin_publish_pending(text, uuid)
  from public, anon, authenticated;
grant execute on function public.offer_admin_publish_pending(text, uuid)
  to service_role;
