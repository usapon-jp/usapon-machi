-- お守りをグッズにする受付の記録。読み書きは Edge Function（omamori-goods）だけ。
create table public.omamori_goods_setting(
  id boolean primary key default true check(id),
  mode text not null default 'rehearsal' check(mode in('off','rehearsal','live')), -- off：うけつけ中止／rehearsal：SUZURI に送らない／live：本番
  daily_cap int not null default 50,
  visitor_cap int not null default 5, -- おなじ Wi-Fi から（家族の人数分くらい）
  device_cap int not null default 1, -- スマホ1台から
  month_cap int not null default 90 -- SUZURI の規約 第7条：1か月に200点・一時点で100点以上の新規出品は 取り消されることがある
);
insert into public.omamori_goods_setting default values;
create table public.omamori_goods(
  mode text not null,
  hash text not null,
  status text not null check(status in('making','sent','done','failed')), -- sent のまま残った物は、SUZURI にできているか 人が見る
  title text not null,
  variant int not null,
  design jsonb not null,
  visitor text not null, -- その日だけの印（元の番号は残さない）
  device text, -- スマホごとの、その日だけの印
  material_id bigint,
  url text,
  image_url text,
  price int,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(mode,hash)
);
create index omamori_goods_created on public.omamori_goods(mode,created_at);
alter table public.omamori_goods_setting enable row level security;
alter table public.omamori_goods enable row level security;

create function public.omamori_goods_claim(p_hash text,p_title text,p_variant int,p_design jsonb,p_visitor text,p_device text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  s public.omamori_goods_setting;
  g public.omamori_goods;
  today timestamptz:=date_trunc('day',now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo';
begin
  perform pg_catalog.pg_advisory_xact_lock(20270101);
  select * into s from public.omamori_goods_setting;
  if s.mode='off' then return jsonb_build_object('result','closed'); end if;
  select * into g from public.omamori_goods where mode=s.mode and hash=p_hash;
  if g.status='done' then return jsonb_build_object('result','done','mode',s.mode,'url',g.url,'image_url',g.image_url,'price',g.price); end if;
  if g.status='sent' or (g.status='making' and g.updated_at>now()-interval '2 minutes') then return jsonb_build_object('result','busy'); end if;
  -- 失敗した物と、いま やりなおしている このお守りは 数えない
  if (select count(*) from public.omamori_goods where mode=s.mode and status<>'failed' and hash<>p_hash and created_at>=today and device=coalesce(p_device,p_visitor))>=s.device_cap
    then return jsonb_build_object('result','mine'); end if;
  if (select count(*) from public.omamori_goods where mode=s.mode and status<>'failed' and hash<>p_hash and created_at>now()-interval '31 days')>=s.month_cap
    then return jsonb_build_object('result','month'); end if;
  if (select count(*) from public.omamori_goods where mode=s.mode and status<>'failed' and hash<>p_hash and created_at>=today)>=s.daily_cap
    or (select count(*) from public.omamori_goods where mode=s.mode and status<>'failed' and hash<>p_hash and created_at>=today and visitor=p_visitor)>=s.visitor_cap
    then return jsonb_build_object('result','full'); end if;
  insert into public.omamori_goods(mode,hash,status,title,variant,design,visitor,device)
    values(s.mode,p_hash,'making',p_title,p_variant,p_design,p_visitor,coalesce(p_device,p_visitor))
    on conflict(mode,hash) do update set status='making',visitor=excluded.visitor,device=excluded.device,note=null,created_at=now(),updated_at=now();
  return jsonb_build_object('result','go','mode',s.mode);
end $$;

create function public.omamori_goods_finish(p_hash text,p_mode text,p_status text,p_material bigint default null,p_url text default null,p_image text default null,p_price int default null,p_note text default null)
returns void language sql security invoker set search_path='' as $$
  update public.omamori_goods set status=p_status,material_id=p_material,url=p_url,image_url=p_image,price=p_price,note=p_note,updated_at=now()
  where hash=p_hash and status in('making','sent') and mode=p_mode;
$$;
revoke all on public.omamori_goods_setting,public.omamori_goods from public,anon,authenticated;
grant all on public.omamori_goods_setting,public.omamori_goods to service_role;
revoke all on function public.omamori_goods_claim,public.omamori_goods_finish from public,anon,authenticated;
grant execute on function public.omamori_goods_claim,public.omamori_goods_finish to service_role;
