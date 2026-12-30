// スマホ確認用のテストページを つくる: node tools/build-test-site.mjs <出力フォルダ>
// 本番のリポジトリには 何も書かない。出力を テスト専用リポジトリ（usapon-shogatsu-test）へ置く。
//  - どのページでも shared/test-area.js を いちばん先に読み、セーブを本番と分ける
//  - トップは はじめから お正月の村（?season=christmas で クリスマスの村）
//  - 検索よけ（noindex）
//  - 貼った時の絵・名前・アイコンを「テスト版」にする（tools/test-site/ の絵）
import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=resolve(process.argv[2]??'');
if(!process.argv[2]||root===out||root.startsWith(out+'/'))throw new Error('出力フォルダを 指定してください');
if(existsSync(out)&&!existsSync(join(out,'.usapon-test-site'))&&(await readdir(out)).some(n=>n!=='.git'))throw new Error('出力先が 空ではありません: '+out);
const skip=new Set(['.git','docs','winter-test','2025','tools','.github','CNAME']);
await mkdir(out,{recursive:true});
for(const name of await readdir(out))if(name!=='.git')await rm(join(out,name),{recursive:true});
for(const name of await readdir(root))if(!skip.has(name))await cp(join(root,name),join(out,name),{recursive:true,filter:p=>!/\.(DS_Store|test\.mjs)$/.test(p)});

const commit=execFileSync('git',['-C',root,'rev-parse','--short','HEAD']).toString().trim();
const SITE='https://usapon-jp.github.io/usapon-shogatsu-test/',LOOK='test-site';
await cp(join(root,'tools',LOOK),join(out,LOOK),{recursive:true});
const NAMES={'index.html':'うさぽん村のお正月','omamori/index.html':'お守り屋さん','suzuri/index.html':'お守りをグッズに'};
function dress(html,page){
  const name='【テスト】'+NAMES[page],up='../'.repeat(page.split('/').length-1)+LOOK,note='公開前の 確認用ページです。',image=`${SITE}${LOOK}/ogp-test.jpg?v=${commit}`;
  html=html.replace(/<meta (?:property="og:|name="(?:twitter:|description"|apple-mobile-web-app-title"))[^>]*>\n?/g,'').replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>\n?/g,'');
  return html.replace(/<title>[^<]*<\/title>/,`<title>${name}</title>
<meta name="description" content="${note}">
<meta property="og:type" content="website">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${note}">
<meta property="og:url" content="${SITE}${page.replace('index.html','')}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image}">
<meta name="apple-mobile-web-app-title" content="お正月テスト">
<link rel="icon" href="${up}/icon-192.png">
<link rel="apple-touch-icon" href="${up}/icon-180.png">`);
}
const manifest=JSON.parse(await readFile(join(out,'manifest.webmanifest'),'utf8'));
delete manifest.related_applications;
Object.assign(manifest,{name:'【テスト】うさぽん村のお正月',short_name:'お正月テスト',description:'公開前の 確認用',icons:[192,512].map(n=>({src:`${LOOK}/icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png',purpose:'any'}))});
await writeFile(join(out,'manifest.webmanifest'),JSON.stringify(manifest,null,2)+'\n');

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
    const page=relative(out,path);
    if(NAMES[page])html=dress(html,page);
    if(page==='index.html'){
      const now=/const now='(?:christmas|newyear)'/; // 本番が もう お正月でも つくれる
      if(!now.test(html))throw new Error('お正月の切りかえが みつからない');
      html=html.replace(now,"const now='newyear'");
    }
    await writeFile(path,html);pages++;
  }
}
await walk(out);
await writeFile(join(out,'.usapon-test-site'),commit+'\n');
await writeFile(join(out,'.nojekyll'),'');
await writeFile(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
await writeFile(join(out,'README.md'),`# うさぽん村のお正月 テスト用ページ\n\n確認用の書き出しです。直接なおさず、もとの usapon-machi の shogatsu-2027/integration から作り直します（tools/build-test-site.mjs）。\n\nもと: ${commit}\n`);
console.log('pages',pages,'from',commit);
