// イースターの テストページを つくる: node easter/tools/build-test-site.mjs <出力フォルダ>
// 本番のリポジトリには 何も書かない。出力を テスト専用リポジトリ（usapon-easter-test）へ置く。
//  - どのページでも shared/test-area.js を いちばん先に読み、セーブを本番と分ける
//  - トップは はじめから イースターの村（?season=valentine・?season=newyear・?season=christmas で ほかの村）
//  - 検索よけ（noindex）
import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),out=resolve(process.argv[2]??'');
if(!process.argv[2]||root===out||root.startsWith(out+'/'))throw new Error('出力フォルダを 指定してください');
if(existsSync(out)&&!existsSync(join(out,'.usapon-test-site'))&&(await readdir(out)).some(n=>n!=='.git'))throw new Error('出力先が 空ではありません: '+out);
const skip=new Set(['.git','docs','winter-test','2025','2026','trial-games','tools','.github','CNAME']);
await mkdir(out,{recursive:true});
for(const name of await readdir(out))if(name!=='.git')await rm(join(out,name),{recursive:true});
for(const name of await readdir(root))if(!skip.has(name))await cp(join(root,name),join(out,name),{recursive:true,filter:p=>!/\.(DS_Store|test\.mjs)$|easter\/tools$/.test(p)});

// 保存の名前を お正月の テストページと 分ける
const area=join(out,'shared/test-area.js');await writeFile(area,(await readFile(area,'utf8')).replace("'test-shogatsu:'","'test-easter:'"));

// ホーム画面のアプリは、本番のアプリと 別のものとして 入るように
const app=join(out,'easter/app.webmanifest'),m=JSON.parse(await readFile(app,'utf8'));m.id='/usapon-easter-test/';m.name+='（テスト版）';m.short_name='イースター（テスト）';m.related_applications[0].id='https://usapon-jp.github.io/usapon-easter-test/';await writeFile(app,JSON.stringify(m,null,2)+'\n');

const SITE='https://usapon-jp.github.io/usapon-easter-test/',CARD={title:'うさぽん村のイースター（テスト版）',text:'たまごに 絵をつけて、お花ばたけを かけぬけて、村に かくれた たまごを さがそう。'};
let pages=0;
async function walk(dir){
  for(const e of await readdir(dir,{withFileTypes:true})){
    const path=join(dir,e.name);
    if(e.isDirectory()){if(e.name!=='.git')await walk(path);continue;}
    if(!e.name.endsWith('.html'))continue;
    let html=await readFile(path,'utf8');
    const up=relative(dir,join(out,'shared/test-area.js'));
    const tags=`<script src="${up}"></script><meta name="robots" content="noindex,nofollow">`;
    if(!/<head[^>]*>/i.test(html))throw new Error('head がない: '+path);
    html=html.replace(/<head[^>]*>/i,m=>m+tags);
    if(path===join(out,'index.html')){
      const before="const now='christmas'";
      if(!html.includes(before))throw new Error('季節の切りかえが みつからない');
      html=html.replace(before,"const now='easter'").replace(/(apple-mobile-web-app-title" content=")[^"]*/,'$1イースター（テスト）');
    }
    // LINEなどに リンクを送ったときの 題名と画像
    const card={'index.html':'','easter/index.html':'easter/'}[relative(out,path)];
    if(card!==undefined){
      html=html.replace(/<meta (?:property="og:|name="(?:twitter:|description"))[^>]*>\n?/g,'').replace(/<title>[^<]*<\/title>/,m=>`<title>${CARD.title}</title>`+
        `<meta name="description" content="${CARD.text}"><meta property="og:type" content="website"><meta property="og:site_name" content="うさぽん"><meta property="og:title" content="${CARD.title}"><meta property="og:description" content="${CARD.text}"><meta property="og:url" content="${SITE+card}"><meta property="og:image" content="${SITE}easter/ogp-easter-test.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="パステルのお城と お花ばたけに ならぶ 3羽のピヨちゃん"><meta name="twitter:card" content="summary_large_image">`);
      if(!html.includes('ogp-easter-test.jpg')||html.includes('ogp-christmas'))throw new Error('リンクのカードを 変えられない: '+path);
    }
    await writeFile(path,html);pages++;
  }
}
await walk(out);
const commit=execFileSync('git',['-C',root,'rev-parse','--short','HEAD']).toString().trim();
await writeFile(join(out,'.usapon-test-site'),commit+'\n');
await writeFile(join(out,'.nojekyll'),'');
await writeFile(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
await writeFile(join(out,'README.md'),`# うさぽん村のイースター テスト用ページ\n\n確認用の書き出しです。直接なおさず、もとの usapon-machi の easter-2027/integration から作り直します（easter/tools/build-test-site.mjs）。\n\nもと: ${commit}\n`);
console.log('pages',pages,'from',commit);
