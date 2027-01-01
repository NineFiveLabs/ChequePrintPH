// NineFiveLabs support. No credentials or chat data in the parent page.
(async()=>{
 const origin='https://ninefivelabs-support.msft-xyz.workers.dev'
 if(document.getElementById('nf95-support'))return
 const container=document.createElement('div')
 container.id='nf95-support'
 const root=container.attachShadow({mode:'closed'})
 root.innerHTML=`<style>
 button{display:flex;align-items:center;gap:8px;background:#f5fffb;border:1px solid #a7d9cb;color:#114e44;padding:7px 16px 7px 7px;border-radius:40px;box-shadow:0 5px 20px #114e442b;font:bold 14px system-ui;cursor:pointer}
 button:hover{background:#dcf7ee;border-color:#6ebba7}button:focus-visible{outline:3px solid #21816f;outline-offset:2px} svg{width:34px;height:34px}button[hidden]{display:none}
 iframe{display:block;border:0;border-radius:18px;box-shadow:0 8px 40px #10483930,0 0 0 1px #cde4db;width:min(366px,calc(100vw - 32px));height:min(570px,calc(100dvh - 48px));background:white}
 button{position:relative}
 .unread{position:absolute;right:-5px;top:-7px;min-width:21px;height:21px;box-sizing:border-box;padding:0 4px;border:2px solid white;border-radius:20px;color:white;background:#c82138;text-align:center;font:700 12px/17px system-ui;font-variant-numeric:tabular-nums;box-shadow:0 1px 4px #5d102733;pointer-events:none}
 @keyframes nf95breathe{0%,100%{transform:scale(1);box-shadow:0 0 0 0 #c8213830}50%{transform:scale(1.07);box-shadow:0 0 0 5px #c8213808}}
 @media(prefers-reduced-motion:no-preference){.unread:not([hidden]){animation:nf95breathe 2.6s ease-in-out infinite}}
 iframe[hidden]{display:none}
 :host{position:fixed;left:0;top:0;width:max-content;height:max-content;z-index:10000;--safe-bottom:env(safe-area-inset-bottom,0px)}
 button{user-select:none;touch-action:none;cursor:grab;transition:transform 150ms,box-shadow 150ms;-webkit-tap-highlight-color:transparent}
 button:focus:not(:focus-visible){outline:none}
 button:focus-visible{outline:2px solid #21816f;outline-offset:3px}
 @media(hover:hover){button:hover{transform:scale(1.035);box-shadow:0 7px 25px #114e443d}}
 button.drag{cursor:grabbing;transform:scale(1.03)}
 section,iframe{position:fixed;box-sizing:border-box}
 section{max-width:calc(100vw - 32px)}
 iframe{max-height:calc(100dvh - 24px);max-width:calc(100vw - 24px)}
 @media(prefers-reduced-motion:reduce){button{transition:none}}
 </style><button type="button"><svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
<title>NineFiveLabs</title>
<circle cx="48" cy="48" r="48" fill="#105C53"/>
<circle cx="48" cy="48" r="44.5" fill="none" stroke="#D4FFEC" stroke-width="2"/>
<path fill="#D4FFEC" fill-rule="evenodd" d="M23 67l10-14C13 55 12 27 32 27c14 0 20 13 12 25L34 67zm9-31a5 5 0 1 0 0 10 5 5 0 1 0 0-10M51 28h25v9H60l-.5 5C82 36 85 68 63 68c-7 0-12-3-15-8l8-5c4 7 12 5 12 0 0-5-6-7-10-3l-8-3z"/>
</svg></button>`
 const label=/^zh/i.test(document.documentElement.lang||'')?'联系客服':'Contact us'
 const b=root.querySelector('button');const caption=document.createElement('span');caption.textContent=label;b.append(caption)
 const cn=label==='联系客服'
 const note=document.createElement('section')
 note.setAttribute('role','status')
 note.style.cssText='background:white;color:#142545;padding:15px;width:min(300px,calc(100vw - 64px));margin-bottom:10px;border-radius:14px;box-shadow:0 3px 24px #07194133;font:15px/1.55 system-ui'
 note.hidden=true;root.prepend(note)
 let frame,loading=false
 const badge=document.createElement('span')
 badge.className='unread';badge.hidden=true;badge.setAttribute('aria-live','polite');badge.setAttribute('aria-atomic','true');b.append(badge)
 const flag='nf95.support.active.v1'
 let watch,active=false
 function paint(n){
  const value=n>=60?'60+':String(n)
  badge.hidden=!n
  if(badge.textContent!==(n?value:''))badge.textContent=n?value:''
  if(n)b.setAttribute('aria-label',label+(cn?'，未读消息 '+value:', '+value+' unread '+(n===1?'reply':'replies')))
  else b.removeAttribute('aria-label')
 }
 function monitor(){
  if(!active||frame){watch?.remove();watch=null;return}
  if(watch||document.hidden)return
  watch=document.createElement('iframe');watch.hidden=true;watch.tabIndex=-1
  watch.setAttribute('aria-hidden','true');watch.referrerPolicy='no-referrer'
  watch.src=origin+'/#watch=1';root.append(watch)
 }
 function syncFlag(){
  try{active=localStorage.getItem(flag)==='1'}catch{}
  if(!active)paint(0)
  monitor()
 }
 window.addEventListener('storage',e=>{if(e.key===flag||!e.key)syncFlag()})
 document.addEventListener('visibilitychange',monitor)
 window.addEventListener('pageshow',()=>{syncFlag();layout()})
 const reset=()=>{if(location.hash==='#support')history.replaceState(null,'',location.pathname+location.search)}
 // Keep the launcher and open panel inside the visible viewport.
 const footer=document.querySelector('footer.wrap')
 const clamp=(n,max)=>Math.min(Math.max(12,max),Math.max(12,n))
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 let point=null,drag=null,suppressUntil=0,closing=false,bw=140,bh=50,anchor
 function layout(){
  const vw=document.documentElement.clientWidth,vh=window.innerHeight
  const safe=parseFloat(getComputedStyle(container).getPropertyValue('--safe-bottom'))||0
  if(!b.hidden){bw=b.offsetWidth||bw;bh=b.offsetHeight||bh}
  const mx=vw-bw-12,my=vh-bh-12-safe
  const gap=Math.max(96,Math.ceil(footer?.offsetHeight||0)+14,safe+16)
  const left=clamp(point?point.x:vw-bw-16,mx)
  const top=clamp(point?point.y:vh-bh-gap,my)
  anchor={x:left,y:top}
  container.style.left=left+'px';container.style.top=top+'px'
  if(!note.hidden){
   note.style.left=clamp(left+bw-note.offsetWidth,vw-note.offsetWidth-12)+'px'
   note.style.top=clamp(top>=note.offsetHeight+24?top-note.offsetHeight-12:top+bh+12,vh-note.offsetHeight-safe-12)+'px'
  }
  if(frame){
   const w=frame.offsetWidth,h=frame.offsetHeight
   const x=clamp(point?(left+bw/2<vw/2?left:left+bw-w):vw-w-16,vw-w-12)
   const y=clamp(point?(top+bh/2<vh/2?top:top+bh-h):vh-h-16-safe,vh-h-safe-12)
   frame.style.left=x+'px';frame.style.top=y+'px'
   const ox=left+bw/2-x,oy=top+bh/2-y
   frame.style.transformOrigin=ox+'px '+oy+'px'
   return {w,h,bw,bh,ox,oy}
  }
 }
 function move(x,y){point={x,y};layout();point=anchor}
 b.title=cn?'点击咨询 · 拖动调整位置 · 方向键移动 · Home 复位':'Click for support · Drag or use arrow keys to move · Home to reset'
 b.addEventListener('pointerdown',e=>{
  if(drag||loading||e.button!==0||e.isPrimary===false)return
  suppressUntil=0
  drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,start:anchor,moved:false}
  b.setPointerCapture(e.pointerId)
 })
 b.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy
  if(!drag.moved&&Math.hypot(dx,dy)<6)return
  drag.moved=true;b.classList.add('drag')
  move(drag.start.x+dx,drag.start.y+dy)
 })
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return
  if(drag.moved)suppressUntil=Date.now()+500
  drag=null;b.classList.remove('drag')
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,finish)
 b.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(e.key==='Home'){e.preventDefault();point=null;layout()}
  else if(delta){e.preventDefault();const step=e.shiftKey?4:20;move(anchor.x+delta[0]*step,anchor.y+delta[1]*step)}
 })
 window.addEventListener('resize',layout)
 if(footer&&window.ResizeObserver)new ResizeObserver(layout).observe(footer)
 // Use the launcher's actual center, including after dragging or resizing.
 function panelKeys(g){
 const {w,h,bw,bh,ox,oy}=g

 const dy=oy<h/2?-20:20
 const r=bh/2/.88,l=bw/2/.88,c=oy-dy/.88
 const crop='inset('+(c-r)+'px '+(w-ox-l)+'px '+(h-c-r)+'px '+(ox-l)+'px round 28px)'
 return [{opacity:.12,transform:'translateY('+dy+'px) scale(.88)',clipPath:crop},
 {opacity:1,transform:'translateY(0px) scale(1)',clipPath:'inset(0px 0px 0px 0px round 18px)'}]
}
 let motion=null
 function stopMotion(){
  const previous=motion
  motion=null
  if(previous){previous.panel.cancel();previous.launcher.cancel()}
 }
 function animatePanel(el,hide){
  stopMotion()
  if(reduced()||!el.animate||!b.animate)return
  b.hidden=false;b.inert=true;b.style.pointerEvents='none'
  const keys=panelKeys(layout())
  if(hide)keys.reverse()
  const duration=hide?240:300
  const easing=hide?'cubic-bezier(.45,0,.7,1)':'cubic-bezier(.22,.72,.2,1)'
  const launcher=b.animate(hide?[{opacity:0},{opacity:0,offset:.65},{opacity:1}]:[{opacity:1},{opacity:0,offset:.32},{opacity:0}],{duration,fill:'both'})
  const panel=el.animate(keys,{duration,easing,fill:'both'})
  motion={panel,launcher}
  return panel
 }
 function reveal(el){
  if(frame!==el||closing||el.style.visibility!=='hidden')return
  clearTimeout(revealTimer)
  note.hidden=true;el.style.visibility='visible';b.hidden=true;layout()
  const anim=animatePanel(el,false)
  if(!anim)return
  const done=()=>{
   if(motion?.panel!==anim||closing)return
   b.hidden=true;stopMotion()
  }
  anim.finished.then(done,done)
 }
 let revealTimer
 function minimize(){
  if(closing||!frame)return
  closing=true;clearTimeout(revealTimer);note.hidden=true
  const el=frame
  const done=()=>{
   if(el!==frame)return
   stopMotion();el.remove();frame=null;closing=false
   b.inert=false;b.style.pointerEvents='';b.hidden=false;reset();layout();b.focus({preventScroll:true});monitor()
  }
  el.style.pointerEvents='none'
  const anim=animatePanel(el,true)
  if(anim)anim.finished.then(done,done);else done()
 }
 b.onclick=async e=>{
  if(e?.detail&&Date.now()<suppressUntil)return
  if(frame||drag?.moved)return
  if(loading)return
  if(!note.hidden){note.hidden=true;caption.textContent=label;reset();layout();return}
  loading=true
  note.hidden=false;note.textContent=cn?'正在连接客服…':'Connecting to support…';layout()
  try{
   const r=await fetch(origin+'/status',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(6000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(data.service!=='support95-v1'||data.live!==true)throw Error()
   note.hidden=true
  }catch{
   note.textContent=cn?'私密咨询暂未开放或连接中断。尚未发送消息，请稍后重试。请勿在公开的 GitHub Issues 留下个人信息。':'Private support is currently unavailable. Nothing was sent. Please try again later. Keep personal information out of public GitHub issues.'
   caption.textContent=cn?'关闭':'Close';layout();return
  }finally{loading=false}
  if(frame)return
  frame=document.createElement('iframe');frame.title=label;frame.referrerPolicy='no-referrer'
  const el=frame
  // Animate the actual chat instead of an empty frame on slower connections.
  el.style.visibility='hidden';note.hidden=false;b.inert=true;b.style.pointerEvents='none'
  el.addEventListener('load',()=>reveal(el),{once:true})
  revealTimer=setTimeout(()=>reveal(el),1800)
  el.src=origin+'/#lang='+(cn?'zh':'en');monitor();root.append(el);layout()
 }
 window.addEventListener('message',e=>{
  if(e.origin!==origin)return
  const opened=!!frame&&e.source===frame.contentWindow
  if((opened||watch&&e.source===watch.contentWindow)&&e.data?.type==='nf95-count'){
   const {count,room}=e.data
   if(typeof room!=='boolean'||!Number.isInteger(count)||count<0||count>60)return
   active=room
   try{if(room)localStorage.setItem(flag,'1');else localStorage.removeItem(flag)}catch{}
   paint(room?count:0);monitor();return
  }
  if(frame&&e.origin===origin&&e.source===frame.contentWindow&&e.data==='nf95-close'){
   minimize()
  }
 })
 document.body.append(container);layout()
 const launch=()=>{if(location.hash==='#support'&&!frame&&note.hidden)b.click()}
 window.addEventListener('hashchange',launch);launch();syncFlag()
})().catch(()=>{})
