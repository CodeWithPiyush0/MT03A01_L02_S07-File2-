// Undo only this session's mascot replacements. Keep all lesson content,
// original assets and unrelated edits intact.
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const metaFile=path.join(root,'assets/swifty/sheets.js');
const originalText=cp.execFileSync('git',['-c','safe.directory='+root,'-C',root,'show','HEAD:assets/swifty/sheets.js'],{encoding:'utf8'});
const parse=s=>{const scope={window:{}};vm.runInNewContext(s,scope);return scope.window.SWIFTY_SHEETS;};
const original=parse(originalText),current=parse(fs.readFileSync(metaFile,'utf8'));
for(const [key,filename] of Object.entries({wave:'wave-soft.webp',hint:'hint-cutout.webp',tryagain:'tryagain-cutout.webp',cheer:'cheer-cutout.webp'})){
  if(!original[key].src.endsWith(filename))throw Error('Unexpected original descriptor '+key);
  current[key]=original[key];
}
fs.writeFileSync(metaFile,'window.SWIFTY_SHEETS = '+JSON.stringify(current,null,2)+';\n');
const backup=path.join(root,'output/sprite-fix/rejected-sheets');fs.mkdirSync(backup,{recursive:true});
for(const name of ['wave-stable.webp','hint-stable.webp','tryagain-stable.webp','cheer-stable.webp','hint-flat-stable.webp','tryagain-flat-stable.webp','cheer-flat-stable.webp']){
  const source=path.join(root,'assets/swifty',name),dest=path.join(backup,name);
  if(fs.existsSync(source)){
    if(fs.existsSync(dest))throw Error('Backup already exists '+dest);
    fs.renameSync(source,dest);
  }
}
const appFile=path.join(root,'app.js');let app=fs.readFileSync(appFile,'utf8');
app=app.replace('["hint","tryagain","cheer","idle"].forEach(k=>add(window.SWIFTY_SHEETS?.[k]?.src || "assets/swifty/"+k+"-cutout.webp", UI));',
  '["hint","tryagain","cheer","idle"].forEach(k=>add("assets/swifty/"+k+"-cutout.webp", UI));');
app=app.replace('The restored wave uses a fixed body and a rotating waving-arm layer.','The original wave, repackaged at native resolution as a sprite sheet.')
  .replace('     Existing frame timings and play-once behavior are retained. */','     The gesture, existing frame timings and play-once behavior are retained. */');
fs.writeFileSync(appFile,app);
cp.execFileSync(process.execPath,[path.join(root,'tools/gen_asset_sizes.js')],{cwd:root,stdio:'inherit'});
// Retain the original app's dominant newline convention.
if((app.match(/\r\n/g)||[]).length>app.split('\n').length/2)
  fs.writeFileSync(appFile,fs.readFileSync(appFile,'utf8').replace(/\r?\n/g,'\r\n'));
const entries=['index.html',...fs.readdirSync(root).filter(n=>/^MT03.*\.html$/.test(n))];
for(const name of entries){const p=path.join(root,name);let html=fs.readFileSync(p,'utf8');
  html=html.replace(/assets\/swifty\/sheets\.js\?v=[^"']+/g,'assets/swifty/sheets.js?v=20261214original2d')
    .replace(/src="app\.js\?v=[^"]+/g,'src="app.js?v=20261214original2d');
  fs.writeFileSync(p,html);
}
console.log('Restored original 2D artwork, frame maps, animation poses and timings:',root);
