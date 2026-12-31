(()=>{const pick95=document.querySelector('.locale95')
document.addEventListener('click',e=>{if(!pick95.contains(e.target))pick95.open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pick95.open){pick95.open=false;pick95.querySelector('summary').focus()}})
pick95.addEventListener('focusout',e=>{if(e.relatedTarget&&!pick95.contains(e.relatedTarget))pick95.open=false})
for(const a of pick95.querySelectorAll('a'))a.addEventListener('click',e=>{
 pick95.open=false
 if(a.getAttribute('aria-current')==='true'){e.preventDefault();pick95.querySelector('summary').focus()}
 else if(/^#[\w-]+$/.test(location.hash))a.hash=location.hash
})
})()