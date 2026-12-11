/* Sprite playback for the cover and background-free avatars. The avatar circle
   and border belong to CSS; only the character frames animate. */
(function(global){
  'use strict';
  const sheets=global.SWIFTY_SHEETS||{},cache=new Map(),players=new WeakMap();
  function prepare(key){
    if(!sheets[key])return Promise.resolve(null);
    if(!cache.has(key))cache.set(key,new Promise(resolve=>{
      const image=new Image(); image.onload=()=>resolve({image,meta:sheets[key]});image.onerror=()=>resolve(null);image.src=sheets[key].src;
    }));return cache.get(key);
  }
  function clear(img){const p=players.get(img);if(p)p.stop();players.delete(img);delete img.dataset.swiftieSprite;delete img.dataset.swiftieFrame;
    ['background-image','background-size','background-position','background-repeat'].forEach(k=>img.style.removeProperty(k));}
  function frameAt(m,t){let n=0;const total=m.delays.reduce((a,b)=>a+b,0);t=m.once?Math.min(t,total-1):t%total;while(n<m.frames-1&&t>=m.delays[n])t-=m.delays[n++];return n;}
  function image(img,key,options={}){
    clear(img);let stopped=false,raf=0,resize;
    const player={stop(){stopped=true;cancelAnimationFrame(raf);if(resize)resize.disconnect();}};players.set(img,player);
    prepare(key).then(asset=>{
      // The lesson's Assets observer may swap the original URL for a cached
      // blob while this sheet decodes. The player token tracks pose changes.
      if(!asset||stopped||!img.isConnected)return;
      const m=asset.meta;img.dataset.swiftieSprite=key;
      img.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.w}" height="${m.h}"/>`);
      img.style.backgroundImage=`url("${m.src}")`;img.style.backgroundRepeat='no-repeat';
      let index=0;const paint=()=>{const w=img.clientWidth,h=img.clientHeight;if(!w||!h)return;const cell=m.frameMap?m.frameMap[index]:index;
        const cover=getComputedStyle(img).objectFit==='cover',scale=(cover?Math.max:Math.min)(w/m.w,h/m.h),fw=m.w*scale,fh=m.h*scale;
        img.style.backgroundSize=`${fw*m.cols}px ${fh*m.rows}px`;img.style.backgroundPosition=`${(w-fw)/2-cell%m.cols*fw}px ${(h-fh)/2-Math.floor(cell/m.cols)*fh}px`;img.dataset.swiftieFrame=index;
      };
      resize=new ResizeObserver(paint);resize.observe(img);const start=performance.now();
      const tick=now=>{if(stopped||!img.isConnected){player.stop();return;}index=options.still?0:frameAt(m,now-start);paint();if(!options.still&&(!m.once||index<m.frames-1))raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);paint();
    });return player;
  }
  function landing(img){
    if(!img)return null;
    let asset=null,cv=null,raf=0;
    const ready=prepare('wave').then(a=>{asset=a;});
    function start(){if(!asset||!img.isConnected)return false;const m=asset.meta;
      cv=document.createElement('canvas');cv.className=img.className;cv.width=m.w;cv.height=m.h;cv.setAttribute('role','img');cv.setAttribute('aria-label',img.alt||'Swifty');cv.dataset.swiftieSprite='wave';
      const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';const t0=performance.now();
      const tick=t=>{if(!cv.isConnected)return;const i=frameAt(m,t-t0),cell=m.frameMap?m.frameMap[i]:i;ctx.clearRect(0,0,m.w,m.h);ctx.drawImage(asset.image,cell%m.cols*m.w,Math.floor(cell/m.cols)*m.h,m.w,m.h,0,0,m.w,m.h);cv.dataset.swiftieFrame=i;if(i<m.frames-1)raf=requestAnimationFrame(tick);};
      img.replaceWith(cv);tick(t0);return true;
    }
    return{ready,start,restart(){if(!start()){img.removeAttribute('data-src');img.src='assets/gif/new_landing_swiftee_anim.webp';}},stop(){cancelAnimationFrame(raf);}};
  }
  global.SwiftieSprites={prepare,image,clear,landing};
})(window);
