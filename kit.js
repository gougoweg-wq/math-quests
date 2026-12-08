/* kit.js — общий слой Math Quests.
   MQ.MG.make(topic, level)  — генератор примеров (add/sub/mul/div/mix; level 0..2)
   MQ.good(x,y) / MQ.bad()   — серия, конфетти, вспышка ошибки
   MQ.menu({...})            — стартовое меню «тема + сложность» (запоминается)
   <script src="kit.js" data-pause> — кнопка ⏸ (P / Esc): замораживает время страницы
   Кнопка 🏠 ведёт на список игр. */
var MG=(function(){
  function R(a,b){return a+Math.floor(Math.random()*(b-a+1));}
  var ADD=[10,50,500],MULT=[5,10,12];
  var F={
    add:function(l){var m=ADD[l],x=R(1,m),y=R(1,m);return{q:x+' + '+y,a:x+y,hint:'Сложи сначала десятки, потом единицы'};},
    sub:function(l){var m=ADD[l]*2,x=R(2,m),y=R(1,x-1);return{q:x+' − '+y,a:x-y,hint:'Проверь сложением: ответ + '+y+' = '+x};},
    mul:function(l){var t=MULT[l],x=R(2,t),y=l==2?R(3,25):R(2,t);return{q:x+' × '+y,a:x*y,hint:x+' раз по '+y};},
    div:function(l){var t=MULT[l],y=R(2,t),a=l==2?R(3,25):R(2,t);return{q:(a*y)+' ÷ '+y,a:a,hint:'Какое число × '+y+' даёт '+(a*y)+'?'};}
  };
  function choices(a,n){n=n||4;var s={},out=[a],spread=Math.max(3,Math.round(Math.abs(a)*0.2)),g=0;s[a]=1;
    while(out.length<n&&g++<300){var c=a+R(-spread,spread);if(Math.random()<0.25)c=a+(Math.random()<.5?10:-10);if(c<0||s[c])continue;s[c]=1;out.push(c);}
    for(var i=out.length-1;i>0;i--){var j=R(0,i),t=out[i];out[i]=out[j];out[j]=t;}return out;}
  function make(topic,level,n){var t=topic=='mix'?['add','sub','mul','div'][R(0,3)]:topic;var p=F[t](Math.max(0,Math.min(2,level|0)));p.topic=t;p.choices=choices(p.a,n);return p;}
  return{make:make,choices:choices,R:R};
})();
if(typeof module!=='undefined'&&module.exports){module.exports=MG;}else(function(){
var S=document.currentScript,HUB=S.src.replace(/kit\.js.*$/,'index.html'),PAUSE=S.hasAttribute('data-pause');
var EN=/^en/i.test(document.documentElement.lang||''),T=EN?{t:'Topic',l:'Level',best:'Best streak',play:'Play ▶',pause:'⏸ Paused',pauseS:'Press ▶, P or Esc to continue',home:'All games',streak:'Streak',rec:'best',
  W:{3:'Streak ×3!',5:'On fire! ×5',7:'Unstoppable! ×7',10:'LEGEND ×10!',15:'Master! ×15',20:'×20!!!'}}:
  {t:'Тема',l:'Сложность',best:'Лучшая серия',play:'Играть ▶',pause:'⏸ Пауза',pauseS:'Нажми ▶, P или Esc, чтобы продолжить',home:'Все игры',streak:'Серия',rec:'рекорд',
  W:{3:'Серия ×3!',5:'Огонь! ×5',7:'Неудержимо! ×7',10:'ЛЕГЕНДА ×10!',15:'Мастер! ×15',20:'×20!!!'}};
var TOPICS=EN?[['add','➕ Addition'],['sub','➖ Subtraction'],['mul','✖️ Multiplication'],['div','➗ Division'],['mix','🎲 Mixed']]:[['add','➕ Сложение'],['sub','➖ Вычитание'],['mul','✖️ Умножение'],['div','➗ Деление'],['mix','🎲 Смешанное']],
    LEVELS=EN?['🙂 Easy','😎 Medium','🔥 Hard']:['🙂 Лёгкий','😎 Средний','🔥 Сложный'];
var css='.mqk{position:fixed;left:max(10px,env(safe-area-inset-left,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;gap:8px}'+
'.mqk a,.mqk button{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;border:2px solid rgba(255,255,255,.35);background:rgba(15,18,35,.72);color:#fff;font:800 20px system-ui,sans-serif;text-decoration:none;cursor:pointer;backdrop-filter:blur(6px);box-shadow:0 4px 14px rgba(0,0,0,.3)}'+
'.mqk.tl{bottom:auto;top:max(10px,env(safe-area-inset-top,0px))}.mqk.lm{bottom:auto;top:50%;transform:translateY(-50%);flex-direction:column}'+
'.mqk a:hover,.mqk button:hover{background:rgba(40,46,80,.9)}'+
'.mqp{position:fixed;inset:0;z-index:2147482999;background:rgba(8,10,25,.35);display:flex;justify-content:center;align-items:flex-start;padding-top:12vh}'+
'.mqp div{background:#141832;color:#fff;border:3px solid #ffd43b;border-radius:22px;padding:18px 28px;font:900 30px system-ui,sans-serif;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.45)}'+
'.mqp small{display:block;font:700 15px system-ui,sans-serif;opacity:.75;margin-top:6px}'+
'.mqs{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147482998;pointer-events:none;background:linear-gradient(135deg,#ff922b,#f03e3e);color:#fff;font:900 22px system-ui,sans-serif;padding:6px 16px;border-radius:999px;box-shadow:0 6px 20px rgba(240,62,62,.45);opacity:0;transition:opacity .25s}'+
'.mqs.on{opacity:1}.mqs.pop{animation:mqpop .45s cubic-bezier(.2,1.8,.4,1)}@keyframes mqpop{0%{transform:translateX(-50%) scale(.6)}100%{transform:translateX(-50%) scale(1)}}'+
'.mqbig{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:2147482998;pointer-events:none;font:900 clamp(34px,7vw,64px) system-ui,sans-serif;color:#ffd43b;-webkit-text-stroke:2px #7a2e00;text-shadow:0 6px 0 #7a2e00;animation:mqbig 1.1s ease-out forwards}'+
'@keyframes mqbig{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}20%{transform:translate(-50%,-50%) scale(1.15);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-80%) scale(1);opacity:0}}'+
'.mqv{position:fixed;inset:0;z-index:2147482997;pointer-events:none;box-shadow:inset 0 0 90px 20px rgba(255,40,40,.55);animation:mqv .45s ease-out forwards}@keyframes mqv{to{opacity:0}}'+
'#mqfx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147482996}'+
'.mqm{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;padding:16px;background:rgba(6,8,22,.72);backdrop-filter:blur(4px);font-family:system-ui,sans-serif}'+
'.mqm .box{width:min(560px,100%);max-height:94vh;overflow:auto;background:#141832;color:#fff;border:2px solid #3b4275;border-radius:26px;padding:24px;display:flex;flex-direction:column;gap:14px;box-shadow:0 20px 60px rgba(0,0,0,.5);animation:mqpop2 .35s cubic-bezier(.2,1.5,.4,1)}@keyframes mqpop2{from{transform:scale(.8);opacity:0}}'+
'.mqm h2{margin:0;font:900 30px system-ui,sans-serif;text-align:center}.mqm h3{margin:4px 0 0;font:800 14px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#9aa3d9}'+
'.mqm .chips{display:flex;flex-wrap:wrap;gap:8px}.mqm .chips button{flex:1 1 auto;min-height:52px;padding:0 16px;border-radius:16px;border:2px solid #3b4275;background:#1d2246;color:#fff;font:800 18px system-ui,sans-serif;cursor:pointer}'+
'.mqm .chips button[aria-pressed="true"]{background:#ffd43b;border-color:#ffd43b;color:#241a00}'+
'.mqm .go{min-height:60px;border:0;border-radius:18px;background:linear-gradient(135deg,#51cf66,#2f9e44);color:#fff;font:900 24px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 0 #1e6e2e}.mqm .go:active{transform:translateY(4px);box-shadow:0 2px 0 #1e6e2e}'+
'.mqm .best{text-align:center;color:#ffd43b;font-weight:800}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- пауза: виртуальное время ---------- */
var paused=false,pAt=0,off=0,pn=performance.now.bind(performance),dn=Date.now,rRAF=window.requestAnimationFrame.bind(window),rCAF=window.cancelAnimationFrame.bind(window),
    rST=window.setTimeout.bind(window),rCT=window.clearTimeout.bind(window),rSI=window.setInterval.bind(window),nid=0,rafMap=new Map(),heldR=new Map(),heldT=new Map(),anims=[];
if(PAUSE){
  performance.now=function(){return (paused?pAt:pn())-off};
  Date.now=function(){return dn()-off-(paused?pn()-pAt:0)};
  var queue=function(id,cb){rafMap.set(id,rRAF(function(t){rafMap.delete(id);if(paused){heldR.set(id,cb);return}cb(t-off)}))};
  window.requestAnimationFrame=function(cb){var id=++nid;queue(id,cb);return id};
  window.cancelAnimationFrame=function(id){var r=rafMap.get(id);if(r!=null)rCAF(r);rafMap.delete(id);heldR.delete(id)};
  window.setTimeout=function(fn,ms){var a=[].slice.call(arguments,2),id=rST(function(){if(paused){heldT.set(id,function(){fn.apply(null,a)});return}fn.apply(null,a)},ms);return id};
  window.clearTimeout=function(id){rCT(id);heldT.delete(id)};
  window.setInterval=function(fn,ms){var a=[].slice.call(arguments,2);return rSI(function(){if(!paused)fn.apply(null,a)},ms)};
}
var pv=null;
function setPause(p){if(!PAUSE||p===paused)return;
  if(p){if(document.querySelector('.mqm'))return;pAt=pn();paused=true;
    anims=document.getAnimations?document.getAnimations().filter(function(a){return a.playState==='running'}):[];anims.forEach(function(a){a.pause()});
    pv=document.createElement('div');pv.className='mqp';pv.innerHTML='<div>'+T.pause+'<small>'+T.pauseS+'</small></div>';pv.onclick=function(){setPause(false)};document.body.appendChild(pv)}
  else{off+=pn()-pAt;paused=false;if(pv)pv.remove();pv=null;anims.forEach(function(a){try{a.play()}catch(e){}});anims=[];
    heldR.forEach(function(cb,id){queue(id,cb)});heldR.clear();var t=[];heldT.forEach(function(f){t.push(f)});heldT.clear();t.forEach(function(f){rST(f,0)})}
  if(pb){pb.textContent=paused?'▶':'⏸';pb.setAttribute('aria-label',paused?'Продолжить':'Пауза')}}
var pb=null;
function bar(){var k=document.createElement('div');k.className='mqk '+(S.getAttribute('data-pos')||'');
  var h=document.createElement('a');h.href=HUB;h.textContent='🏠';h.title=T.home;h.setAttribute('aria-label',T.home);k.appendChild(h);
  if(PAUSE){pb=document.createElement('button');pb.type='button';pb.textContent='⏸';pb.title='Пауза (P)';pb.setAttribute('aria-label','Пауза');pb.onclick=function(e){e.stopPropagation();setPause(!paused)};k.appendChild(pb)}
  document.body.appendChild(k)}
if(PAUSE){
  addEventListener('keydown',function(e){if(e.key==='p'||e.key==='P'||e.key==='з'||e.key==='З'||e.key==='Escape'){if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;setPause(!paused);e.preventDefault();e.stopImmediatePropagation();return}if(paused){e.stopImmediatePropagation();e.preventDefault()}},true);
  ['pointerdown','click','touchstart'].forEach(function(t){addEventListener(t,function(e){if(paused&&!(e.target.closest&&e.target.closest('.mqk,.mqp'))){e.stopImmediatePropagation();e.preventDefault()}},true)});
  document.addEventListener('visibilitychange',function(){if(document.hidden)setPause(true)});
}

/* ---------- сок: серия, конфетти, вспышка ---------- */
var KEY='mq:'+location.pathname.replace(/\/index\.html$/,'/'),streak=0,best=+(localStorage.getItem(KEY+':best')||0),badge=null,cv=null,cx=null,parts=[],on=false;
function fxInit(){if(cv)return;cv=document.createElement('canvas');cv.id='mqfx';document.body.appendChild(cv);cx=cv.getContext('2d');size();addEventListener('resize',size)}
function size(){var d=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*d;cv.height=innerHeight*d;cx.setTransform(d,0,0,d,0,0)}
var COL=['#ffd43b','#ff6b6b','#51cf66','#4dabf7','#cc5de8','#fff'];
function burst(x,y,n){fxInit();for(var i=0;i<n;i++){var a=Math.random()*6.283,s=3+Math.random()*7;parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-4,l:1,r:3+Math.random()*4,c:COL[i%COL.length],w:Math.random()*6})}if(!on){on=true;rRAF(loop)}}
function loop(){cx.clearRect(0,0,innerWidth,innerHeight);var k=0;for(var i=0;i<parts.length;i++){var p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.25;p.vx*=.99;p.l-=.016;if(p.l>0){parts[k++]=p;cx.globalAlpha=p.l;cx.fillStyle=p.c;cx.fillRect(p.x-p.r,p.y-p.r*.6,p.r*2,p.r*1.2)}}parts.length=k;cx.globalAlpha=1;if(k)rRAF(loop);else{on=false;cx.clearRect(0,0,innerWidth,innerHeight)}}
function big(t){var d=document.createElement('div');d.className='mqbig';d.textContent=t;document.body.appendChild(d);rST(function(){d.remove()},1150)}
function showBadge(){if(!badge){badge=document.createElement('div');badge.className='mqs';document.body.appendChild(badge)}
  badge.textContent='🔥 '+T.streak+' '+streak+(best>=3?'  ·  '+T.rec+' '+best:'');badge.classList.toggle('on',streak>=2);badge.classList.remove('pop');void badge.offsetWidth;if(streak>=2)badge.classList.add('pop')}
var WORDS=T.W;
function good(x,y){streak++;if(streak>best){best=streak;try{localStorage.setItem(KEY+':best',best)}catch(e){}}
  burst(x==null?innerWidth/2:x,y==null?innerHeight*.4:y,streak>=5?60:34);if(WORDS[streak]){big(WORDS[streak]);rST(function(){burst(innerWidth*.3,innerHeight*.3,40);burst(innerWidth*.7,innerHeight*.3,40)},120)}showBadge()}
function bad(){streak=0;showBadge();var v=document.createElement('div');v.className='mqv';document.body.appendChild(v);rST(function(){v.remove()},480)}
function win(){for(var i=0;i<5;i++)rST(function(){burst(innerWidth*(.15+Math.random()*.7),innerHeight*(.2+Math.random()*.3),50)},i*160)}

/* ---------- меню темы и сложности ---------- */
function menu(o){var mk=KEY+':menu',saved={};try{saved=JSON.parse(localStorage.getItem(mk)||'{}')}catch(e){}
  var topics=(o.original?[o.original]:[]).concat(o.topics||TOPICS),topic=saved.t&&topics.some(function(t){return t[0]===saved.t})?saved.t:topics[0][0],lvl=saved.l!=null?saved.l:(o.level||0);
  var m=document.createElement('div');m.className='mqm';var b=document.createElement('div');b.className='box';m.appendChild(b);
  b.innerHTML='<h2>'+(o.title||document.title)+'</h2>'+(o.intro?'<p style="margin:0;text-align:center;color:#c5cbf0;font-weight:700;font-size:18px">'+o.intro+'</p>':'')+'<h3>'+T.t+'</h3><div class="chips" data-g="t"></div>'+(o.levels===false?'':'<h3>'+T.l+'</h3><div class="chips" data-g="l"></div>')+(best?'<div class="best">🏆 '+T.best+': '+best+'</div>':'')+'<button class="go" type="button">'+(o.play||T.play)+'</button>';
  function chips(g,list,cur,set){var c=b.querySelector('[data-g="'+g+'"]');if(!c)return;list.forEach(function(it,i){var v=g==='t'?it[0]:i,x=document.createElement('button');x.type='button';x.textContent=g==='t'?it[1]:it;x.setAttribute('aria-pressed',String(v===cur));x.onclick=function(){c.querySelectorAll('button').forEach(function(y){y.setAttribute('aria-pressed','false')});x.setAttribute('aria-pressed','true');set(v)};c.appendChild(x)})}
  chips('t',topics,topic,function(v){topic=v});chips('l',LEVELS,lvl,function(v){lvl=v});
  b.querySelector('.go').onclick=function(){try{localStorage.setItem(mk,JSON.stringify({t:topic,l:lvl}))}catch(e){}m.remove();o.onStart(topic,lvl)};
  (document.body||document.documentElement).appendChild(m);return m}

window.MQ={MG:MG,EN:EN,good:good,bad:bad,win:win,burst:burst,menu:menu,TOPICS:TOPICS,LEVELS:LEVELS,get streak(){return streak},pause:setPause,
  sound:function(v){if(v!=null){try{localStorage.setItem('mg-sound',v?'1':'0')}catch(e){}}return localStorage.getItem('mg-sound')==='1'}};
if(document.body)bar();else addEventListener('DOMContentLoaded',bar);
})();
