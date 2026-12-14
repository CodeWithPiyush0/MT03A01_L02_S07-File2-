/* Build animation sheets from fixed high-resolution artwork. Animation uses
   rotation and translation only: no frame can squash or stretch the mascot. */
const fs = require('fs'), path = require('path');
const sharp = require(process.env.SHARP_MODULE || 'sharp');
const root = path.resolve(__dirname, '..'), source = path.join(root, 'art_source/swifty_stable');
const output = path.join(root, 'assets/swifty');
const pngUrl = buffer => 'data:image/png;base64,' + buffer.toString('base64');
const blank = (w, h) => sharp({create:{width:w,height:h,channels:4,background:'#00000000'}});

function groups(data, w, h, eligible) {
  const seen = new Uint8Array(w*h), queue = new Int32Array(w*h), result = [];
  for (let p=0;p<w*h;p++) {
    if (seen[p] || !eligible(data,p)) continue;
    let a=0,b=1; queue[0]=p; seen[p]=1;
    let l=w,t=h,r=0,bottom=0;
    while(a<b) {
      const q=queue[a++],x=q%w,y=Math.floor(q/w);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bottom=Math.max(bottom,y);
      for(const n of [x?q-1:-1,x<w-1?q+1:-1,y?q-w:-1,y<h-1?q+w:-1])
        if(n>=0&&!seen[n]&&eligible(data,n)){seen[n]=1;queue[b++]=n;}
    }
    result.push({left:l,top:t,width:r-l+1,height:bottom-t+1,area:b,cx:(l+r)/2,cy:(t+bottom)/2});
  }
  return result.sort((a,b)=>b.area-a.area);
}
async function avatar(key) {
  // Use the exact original 2D pose, not a regenerated interpretation of it.
  const p=path.join(source,key+'-reference.png');
  const {data,info}=await sharp(p).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const face=groups(data,info.width,info.height,(d,p)=>{
    const q=p*4,rgb=[d[q],d[q+1],d[q+2]];
    return d[q+3]>160&&Math.min(...rgb)>155&&Math.max(...rgb)-Math.min(...rgb)<70;
  })[0];
  if(!face)throw Error('No face: '+key);
  if(info.width!==400||info.height!==400)throw Error('Original avatar must be 400x400');
  const registered=await sharp(p).png().toBuffer();
  const d=await sharp(registered).ensureAlpha().raw().toBuffer();
  const eyes=groups(d,400,400,(d,p)=>{
    const x=p%400,y=Math.floor(p/400),q=p*4;
    return x>140&&x<260&&y>105&&y<175&&d[q+3]>160&&d[q]<100&&d[q+2]>90&&d[q+2]>d[q]*1.25;
  }).filter(e=>e.area>8).slice(0,2);
  if(eyes.length!==2)throw Error('Cannot locate eyes: '+key);
  const blink=eyes.map(e=>`<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.width*.85}" ry="${e.height*.75}" fill="#F8F7EF"/><path d="M ${e.cx-e.width*.65} ${e.cy} Q ${e.cx} ${e.cy+e.height*.25} ${e.cx+e.width*.65} ${e.cy}" fill="none" stroke="#5A4B3D" stroke-width="2.5" stroke-linecap="round"/>`).join('');
  const frames=[],transforms=[];
  for(let i=0;i<36;i++) {
    const phase=i/36*Math.PI*2;
    const angle=(key==='cheer'?1.6:key==='tryagain'?1.3:.8)*Math.sin(phase);
    const dy=(key==='cheer'?2:1)*Math.sin(phase*2);
    const closed=i===17||i===18;
    const svg=`<svg width="400" height="400"><g transform="translate(0 ${dy}) rotate(${angle} 200 145)"><image href="${pngUrl(registered)}" width="400" height="400"/>${closed?blink:''}</g></svg>`;
    frames.push(await sharp(Buffer.from(svg)).png().toBuffer());
    transforms.push({frame:i,angle,dy,scaleX:1,scaleY:1,blink:closed});
  }
  return {frames,w:400,h:400,transforms,head:{x:face.cx,y:face.cy,height:face.height},eyes,artwork:'original 2D pose'};
}
async function wave() {
  const body=await sharp(path.join(source,'wave-body.png')).resize(560,550,{fit:'contain',background:'#00000000'}).png().toBuffer();
  const arm=await sharp(path.join(source,'wave-arm.png')).resize(560,550,{fit:'contain',background:'#00000000'}).png().toBuffer();
  const frames=[],transforms=[];
  for(let i=0;i<36;i++) {
    const envelope=Math.sin(Math.PI*i/35);
    const angle=14*Math.sin(i/35*Math.PI*7)*envelope;
    const svg=`<svg width="560" height="550"><image href="${pngUrl(arm)}" width="560" height="550" transform="rotate(${angle} 345 277)"/><image href="${pngUrl(body)}" width="560" height="550"/></svg>`;
    frames.push(await sharp(Buffer.from(svg)).png().toBuffer());
    transforms.push({frame:i,armAngle:angle,scaleX:1,scaleY:1,bodyFixed:true});
  }
  return {frames,w:560,h:550,transforms};
}
async function main() {
  const metaPath=path.join(output,'sheets.js'), sandbox={window:{}};
  require('vm').runInNewContext(fs.readFileSync(metaPath,'utf8'),sandbox);
  const meta=sandbox.window.SWIFTY_SHEETS,report={method:'fixed artwork; rigid motion only',keys:{}};
  for(const key of ['wave','hint','tryagain','cheer']) {
    const result=key==='wave'?await wave():await avatar(key);
    const file=`assets/swifty/${key==='wave'?'wave-stable':key+'-flat-stable'}.webp`;
    await blank(result.w*6,result.h*6).composite(result.frames.map((input,i)=>({input,left:i%6*result.w,top:Math.floor(i/6)*result.h})))
      .webp({quality:96,alphaQuality:100,effort:5}).toFile(path.join(root,file));
    Object.assign(meta[key],{src:file,w:result.w,h:result.h,cols:6,rows:6,motion:'rigid',revision:'20261214flat2d',artStyle:'2D'});
    if(key==='wave')meta.wave.frameMap=Array.from({length:meta.wave.frames},(_,i)=>Math.min(i,35));
    report.keys[key]={file,frameWidth:result.w,frameHeight:result.h,transforms:result.transforms,head:result.head,eyes:result.eyes};
    await sharp(result.frames[0]).toFile(path.join(source,key+'-frame0.png'));
    console.log('Built',file,fs.statSync(path.join(root,file)).size,'bytes');
  }
  fs.writeFileSync(metaPath,'window.SWIFTY_SHEETS = '+JSON.stringify(meta,null,2)+';\n');
  fs.mkdirSync(path.join(root,'output/sprite-fix'),{recursive:true});
  fs.writeFileSync(path.join(root,'output/sprite-fix/stable-registration.json'),JSON.stringify(report,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
