// スマホ確認用のテストページを つくる: node tools/build-test-site.mjs <出力フォルダ>
// 本番のリポジトリには 何も書かない。出力を テスト専用リポジトリ（usapon-shogatsu-test）へ置く。
//  - どのページでも shared/test-area.js を いちばん先に読み、セーブを本番と分ける
//  - トップは はじめから お正月の村（?season=christmas で クリスマスの村）
//  - 検索よけ（noindex）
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
      const before="get('season')==='newyear'";
      if(!html.includes(before))throw new Error('お正月の切りかえが みつからない');
      html=html.replace(before,"get('season')!=='christmas'");
    }
    await writeFile(path,html);pages++;
  }
}
await walk(out);
const commit=execFileSync('git',['-C',root,'rev-parse','--short','HEAD']).toString().trim();
await writeFile(join(out,'.usapon-test-site'),commit+'\n');
await writeFile(join(out,'.nojekyll'),'');
await writeFile(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
await writeFile(join(out,'README.md'),`# うさぽん村のお正月 テスト用ページ\n\n確認用の書き出しです。直接なおさず、もとの usapon-machi の shogatsu-2027/integration から作り直します（tools/build-test-site.mjs）。\n\nもと: ${commit}\n`);
console.log('pages',pages,'from',commit);
