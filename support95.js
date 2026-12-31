// NineFiveLabs support. No credentials or chat data in the parent page.
(async()=>{
 const origin='https://ninefivelabs-support.msft-xyz.workers.dev'
 if(document.getElementById('nf95-support'))return
 const container=document.createElement('div')
 container.id='nf95-support'
 const root=container.attachShadow({mode:'closed'})
 root.innerHTML=`<style>
 :host{position:fixed;right:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:10000}
 button{display:flex;align-items:center;gap:8px;background:#f5fffb;border:1px solid #a7d9cb;color:#114e44;padding:7px 16px 7px 7px;border-radius:40px;box-shadow:0 5px 20px #114e442b;font:bold 14px system-ui;cursor:pointer}
 button:hover{background:#dcf7ee;border-color:#6ebba7}button:focus-visible{outline:3px solid #21816f;outline-offset:2px} svg{width:34px;height:34px}button[hidden]{display:none}
 iframe{display:block;border:0;border-radius:18px;box-shadow:0 8px 40px #10483930,0 0 0 1px #cde4db;width:min(366px,calc(100vw - 32px));height:min(570px,calc(100dvh - 48px));background:white}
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
 const reset=()=>{if(location.hash==='#support')history.replaceState(null,'',location.pathname+location.search)}
 b.onclick=async()=>{
  if(loading)return
  if(!note.hidden){note.hidden=true;caption.textContent=label;reset();return}
  loading=true
  note.hidden=false;note.textContent=cn?'正在连接客服…':'Connecting to support…'
  try{
   const r=await fetch(origin+'/status',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(6000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(data.service!=='support95-v1'||data.live!==true)throw Error()
   note.hidden=true
  }catch{
   note.textContent=cn?'私密咨询暂未开放或连接中断。尚未发送消息，请稍后重试。请勿在公开的 GitHub Issues 留下个人信息。':'Private support is currently unavailable. Nothing was sent. Please try again later. Keep personal information out of public GitHub issues.'
   caption.textContent=cn?'关闭':'Close';return
  }finally{loading=false}
  if(frame)return
  frame=document.createElement('iframe');frame.title=label;frame.referrerPolicy='no-referrer'
  frame.src=origin+'/#lang='+(cn?'zh':'en');root.append(frame);b.hidden=true
 }
 window.addEventListener('message',e=>{
  if(frame&&e.origin===origin&&e.source===frame.contentWindow&&e.data==='nf95-close'){
   frame.remove();frame=null;b.hidden=false;reset();b.focus()
  }
 })
 document.body.append(container)
 const launch=()=>{if(location.hash==='#support'&&!frame&&note.hidden)b.click()}
 window.addEventListener('hashchange',launch);launch()
})().catch(()=>{})
