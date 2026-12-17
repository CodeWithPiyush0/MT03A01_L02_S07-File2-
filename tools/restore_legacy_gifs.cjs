// Restore the original animated WebPs for the cover and header only.
// The end celebration's sheets, player, voice sync and bonus laugh are retained.
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const workspace=path.resolve(__dirname,'..'),root=path.resolve(process.argv[2]||workspace);
const historical=cp.execFileSync('git',['-C',workspace,'show','e451a9c^:app.js'],{encoding:'utf8'});
const historicalCSS=cp.execFileSync('git',['-C',workspace,'show','e451a9c^:style.css'],{encoding:'utf8'});
const appPath=path.join(root,'app.js'),cssPath=path.join(root,'style.css');
let app=fs.readFileSync(appPath,'utf8'),css=fs.readFileSync(cssPath,'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const endMarker="/* ==== HI02H11_L02_S02's celebration Swiftie";
if(!app.includes(endMarker))throw Error('End celebration marker missing');
const endHash=hash(app.slice(app.indexOf(endMarker)));
const cssEndHash=hash(css.slice(css.indexOf('.swc-sprite{')));
const a=app.indexOf('function setSwMood(m){'),b=app.indexOf('/* ===== FLN ANIMATION KIT',a);
if(a<0||b<0)throw Error('Mood function missing');
const mood=`let _legacyCheerUrl = "";
function setSwMood(m){ swMood = m;
  const img = document.getElementById("swBuddyImg"), w = document.getElementById("swBuddy");
  if(!img) return;
  if(window.SwiftieSprites) SwiftieSprites.clear(img);
  const expr = SW_POSE[m] || "talking", animated = expr !== "talking" && !SW_STILL;
  const src = "assets/" + (animated ? "gif/" : "") + "sw_head_" + expr + (animated ? "_anim" : "") + ".webp";
  img.onerror = () => { img.onerror = null; img.src = "assets/mascot.webp"; };
  img.setAttribute("data-asset", src);
  img.dataset.legacyAnimation = animated ? expr : "still";
  if(animated && expr === "celebrate"){
    if(_legacyCheerUrl.startsWith("blob:")) URL.revokeObjectURL(_legacyCheerUrl);
    img.src = _legacyCheerUrl = Assets.fresh(src);
  }else img.src = Assets.url(src);
  if(w){ w.dataset.expr = expr; w.classList.toggle("anim", animated);
    w.classList.remove("react"); void w.offsetWidth; w.classList.add("react"); }
}
`;
app=app.slice(0,a)+mood+app.slice(b);
const p0=historical.indexOf('  const sgMascotPlayer = (()=>{');
const p1=historical.indexOf('  // ---- [engine JS] r4/P2',p0);
if(p0<0||p1<0)throw Error('Original cover player missing');
let player=historical.slice(p0,p1).trimEnd();
player=player.replace('cv.className = img.className;','cv.className = img.className; cv.dataset.legacyAnimation = "wave";');
const oldPlayer='  const sgMascotPlayer = window.SwiftieSprites ? SwiftieSprites.landing(document.querySelector(".sg-mascot")) : null;';
if(!app.includes(oldPlayer))throw Error('Current cover player missing');
app=app.replace(oldPlayer,player);
app=app.replace(/  \/\* The original wave, repackaged at native resolution as a sprite sheet\.[\s\S]*?\*\/\s*(?=  const sgMascotPlayer)/,
  '  /* Original animated cover clip; decode its original frames when supported. */\n');
const oldUI='    ["hint","tryagain","cheer","idle"].forEach(k=>add("assets/swifty/"+k+"-cutout.webp", UI));';
if(!app.includes(oldUI))throw Error('Reaction preload entry missing');
app=app.replace(oldUI,'    ["hint","tryagain","celebrate"].forEach(k=>add("assets/gif/sw_head_"+k+"_anim.webp", UI));\n    ["talking","hint","tryagain","celebrate"].forEach(k=>add("assets/sw_head_"+k+".webp", UI));');
const c0=css.indexOf('.mascot-circle{'),c1=css.indexOf('.stage.gating .mascot-wrap',c0);
const h0=historicalCSS.indexOf('.mascot-circle{'),h1=historicalCSS.indexOf('.stage.gating .mascot-wrap',h0);
if(Math.min(c0,c1,h0,h1)<0)throw Error('Avatar CSS boundaries missing');
css=css.slice(0,c0)+historicalCSS.slice(h0,h1)+css.slice(c1);
if(hash(app.slice(app.indexOf(endMarker)))!==endHash||hash(css.slice(css.indexOf('.swc-sprite{')))!==cssEndHash)
  throw Error('End celebration changed');
fs.writeFileSync(appPath,app);fs.writeFileSync(cssPath,css);
for(const name of ['index.html',...fs.readdirSync(root).filter(n=>/^MT03.*\.html$/.test(n))]){
  const p=path.join(root,name);let html=fs.readFileSync(p,'utf8');
  html=html.replace(/(src="app\.js|href="style\.css)\?v=[^"]+/g,'$1?v=20261217legacygifs');
  fs.writeFileSync(p,html);
}
const report={root,restored:['cover','hint','tryagain','cheer','static header portraits'],endCelebrationHash:endHash,endCelebrationCSSHash:cssEndHash,endCelebrationUnchanged:true};
fs.mkdirSync(path.join(workspace,'output/legacy-gifs'),{recursive:true});
fs.writeFileSync(path.join(workspace,'output/legacy-gifs',root===workspace?'file2-change.json':'file1-change.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
