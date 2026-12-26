// タイトル画面を撮ってサムネイルにする。node thumbs.js [名前...] (省略時は画像がないものだけ)
// THREE_JS=ファイル で three.js をローカルから読む(CDNにつながらない環境用)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),R=__dirname;
(async()=>{fs.mkdirSync(R+'/thumbs',{recursive:true});const a=process.argv.slice(2),n=a.length?a:fs.readdirSync(R+'/src').filter(x=>!fs.existsSync(`${R}/thumbs/${x}.jpg`));if(!n.length)return;
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});let bad=0;
await Promise.all(n.map(async x=>{const p=await b.newPage({viewport:{width:1200,height:630}});p.on('pageerror',e=>{bad=1;console.log(x,'エラー',e.message)});if(process.env.THREE_JS)await p.route('**/three.min.js',r=>r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript'}));await p.goto('file://'+path.join(R,'src',x,'index.html'));await p.waitForTimeout(3000);await p.screenshot({path:`${R}/thumbs/${x}.jpg`,type:'jpeg',quality:82});console.log(x,'ok')}));await b.close();process.exit(bad)})()
