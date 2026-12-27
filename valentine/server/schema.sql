-- お土産をグッズにする うけつけ。記録は お守りと おなじ表（omamori_goods）に入れて、数を あわせて数える。
-- お守りの 表・関数は 変えない。足すのは この切りかえの表と、うけつけの関数 1つだけ。
create table public.valentine_goods_setting(
  id boolean primary key default true check(id),
  mode text not null default 'rehearsal' check(mode in('off','rehearsal','live')) -- off：うけつけ中止／rehearsal：SUZURI に送らない／live：本番
);
insert into public.valentine_goods_setting default values;
alter table public.valentine_goods_setting enable row level security;

-- 上限は omamori_goods_setting の数を そのまま使う（1か月・1日・おなじWi-Fi・スマホ1台）
create function public.valentine_goods_claim(p_hash text,p_title text,p_variant int,p_design jsonb,p_visitor text,p_device text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  m text;
  s public.omamori_goods_setting;
  g public.omamori_goods;
  today timestamptz:=date_trunc('day',now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo';
begin
  perform pg_catalog.pg_advisory_xact_lock(20270101); -- お守りの うけつけと おなじ順番待ち
  select mode into m from public.valentine_goods_setting;
  select * into s from public.omamori_goods_setting;
  if m is null or m='off' then return jsonb_build_object('result','closed'); end if;
  select * into g from public.omamori_goods where mode=m and hash=p_hash;
  if g.status='done' then return jsonb_build_object('result','done','mode',m,'url',g.url,'image_url',g.image_url,'price',g.price); end if;
  if g.status='sent' or (g.status='making' and g.updated_at>now()-interval '2 minutes') then return jsonb_build_object('result','busy'); end if;
  if (select count(*) from public.omamori_goods where mode=m and status<>'failed' and hash<>p_hash and created_at>=today and device=coalesce(p_device,p_visitor))>=s.device_cap
    then return jsonb_build_object('result','mine'); end if;
  if (select count(*) from public.omamori_goods where mode=m and status<>'failed' and hash<>p_hash and created_at>now()-interval '31 days')>=s.month_cap
    then return jsonb_build_object('result','month'); end if;
  if (select count(*) from public.omamori_goods where mode=m and status<>'failed' and hash<>p_hash and created_at>=today)>=s.daily_cap
    or (select count(*) from public.omamori_goods where mode=m and status<>'failed' and hash<>p_hash and created_at>=today and visitor=p_visitor)>=s.visitor_cap
    then return jsonb_build_object('result','full'); end if;
  insert into public.omamori_goods(mode,hash,status,title,variant,design,visitor,device)
    values(m,p_hash,'making',p_title,p_variant,p_design,p_visitor,coalesce(p_device,p_visitor))
    on conflict(mode,hash) do update set status='making',visitor=excluded.visitor,device=excluded.device,note=null,created_at=now(),updated_at=now();
  return jsonb_build_object('result','go','mode',m);
end $$;
revoke all on public.valentine_goods_setting from public,anon,authenticated;
grant all on public.valentine_goods_setting to service_role;
revoke all on function public.valentine_goods_claim from public,anon,authenticated;
grant execute on function public.valentine_goods_claim to service_role;
