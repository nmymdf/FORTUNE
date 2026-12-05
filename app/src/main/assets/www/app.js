(function(){
'use strict';
var VER='v1.7';
var onShow={};
var Q=window.QIAN;
var CATS=['工作','財運','健康','感情','出門','家宅','買賣','官司','搬家','尋物','考試','其他'];
var VL=['不宜','待時','宜'];
var VL_H=['小心','留意','平安'];
var $=function(id){return document.getElementById(id)};
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
$$('.ver').forEach(function(e){e.textContent=VER});

/* ---------- 原生介面 ---------- */
var N=window.Android||null;
function vibrate(ms){try{if(N&&N.vibrate)N.vibrate(String(ms));else if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}}

/* ---------- 聲音（即時合成） ---------- */
var AC=null;
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function knock(t,freq,vol){var c=ac();if(!c)return;var o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
  o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.55,t+.08);
  f.type='bandpass';f.frequency.value=freq*1.5;f.Q.value=3;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);
  o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.14)}
function rattle(sec){var c=ac();if(!c)return;var t=c.currentTime;for(var i=0;i<sec*22;i++){knock(t+i/22+Math.random()*.03,900+Math.random()*900,.25)}}
function clack(){var c=ac();if(!c)return;var t=c.currentTime;knock(t,420,.9);knock(t+.09,380,.6);knock(t+.2,460,.5);knock(t+.27,400,.3)}
function bell(){var c=ac();if(!c)return;var t=c.currentTime;[880,1320,1760].forEach(function(f,i){var o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.25/(i+1),t);g.gain.exponentialRampToValueAtTime(.001,t+2.2);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+2.3)})}

/* ---------- 頁面切換 ---------- */
var stack=[];var cur='splash';
function show(name,push){
  if(push!==false&&cur&&cur!==name)stack.push(cur);
  var old=$('pg-'+cur),nw=$('pg-'+name);
  if(old){old.classList.remove('vis');old.classList.remove('show')}
  nw.classList.add('show');void nw.offsetWidth;nw.classList.add('vis');
  cur=name;
  if(onShow[name])onShow[name]();
}
function back(){
  if($('modal').classList.contains('show')){closeModal();return true}
  if(busy)return true;
  if(cur==='home'||cur==='splash')return false;
  var to=stack.pop()||'home';
  if(cur==='result'&&fromFlow){to='home';stack=[]}
  if(cur==='today'){to='home';stack=[]}
  if(cur==='cal'&&to==='alm'&&calReturn)almDate=calReturn;
  if(['shake','got','jiao'].indexOf(to)>=0){to=mode==='today'?'home':'cat';while(stack.length&&stack[stack.length-1]!=='home')stack.pop()}
  show(to,false);return true;
}
window.goBack=function(){return back()?'true':'false'};
$$('.back').forEach(function(b){b.onclick=back});
$$('[data-go]').forEach(function(b){b.onclick=function(){var g=b.getAttribute('data-go');if(g==='home'){stack=[];show('home',false)}else if(g==='today'){startToday()}else if(g==='alm'){var t=new Date();openAlm(t.getFullYear(),t.getMonth()+1,t.getDate())}else show(g)}});

/* ---------- 開啟畫面 ---------- */
var splashDone=false;
function endSplash(){if(splashDone)return;splashDone=true;stack=[];show('home',false)}
$('pg-splash').classList.add('vis');
$('pg-splash').onclick=endSplash;
setTimeout(endSplash,1800);

/* ---------- 工具 ---------- */
var CN='零一二三四五六七八九';
function cnum(n){if(n===100)return '一百';var s='';var t=Math.floor(n/10),o=n%10;if(t>0)s+=(t===1?'':CN[t])+'十';if(o>0)s+=CN[o];return s}
function rnd(n){try{var a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(e){return Math.floor(Math.random()*n)}}
function pad(n){return (n<10?'0':'')+n}
function fmtDate(d){return d.getFullYear()+'/'+pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
var WK='日一二三四五六';
function vl(ci,v){return ci===2?VL_H[v]:VL[v]}

/* ---------- 求籤流程 ---------- */
var askCat=0,drawn=0,busy=false,fromFlow=false,mode='ask';
var grid=$('cat-grid');
CATS.forEach(function(c,i){var b=document.createElement('button');b.className='cat-btn serif';b.textContent=c;
  b.onclick=function(){askCat=i;mode='ask';
    var r=askedToday(i);
    if(r){openModal('今天已經問過「'+CATS[i]+'」了<br>抽到第'+cnum(r.n)+'籤<br><span class="modal-sub">傳統上同一件事，一天只求一次。<br>誠心最重要。</span>',
      function(){goSub(i)},'還是要求','看上次的籤',function(){openResult(r.n,i,false,r.s)})}
    else goSub(i)};grid.appendChild(b)});
var askSub=-1;
function goSub(i){askCat=i;askSub=-1;if(window.SUBS&&SUBS[i])show('sub');else show('shake')}
function askLabel(ci,si){return CATS[ci]+((si>=0&&SUBS[ci])?'．'+SUBS[ci][si][0]:'')}
onShow.sub=function(){$('sub-title').textContent=CATS[askCat];var g=$('sub-grid');g.innerHTML='';
  SUBS[askCat].forEach(function(s,k){var b=document.createElement('button');b.className='cat-btn serif';b.textContent=s[0];b.onclick=function(){askSub=k;show('shake')};g.appendChild(b)});
  var a=document.createElement('button');a.className='cat-btn serif sub-all';a.textContent='整體運勢';a.onclick=function(){askSub=-1;show('shake')};g.appendChild(a)};
function askedToday(ci){var t=new Date(),k=dkey(t);var a=load().filter(function(r){return r.c===ci&&dkey(new Date(r.ts))===k});return a[0]||null}

onShow.shake=function(){
  var d=new Date();
  var u=getUser(),who=u.name?'弟子 '+esc(u.name)+' ':'';
  if(mode==='today'){$('shake-title').textContent='今日運勢';$('pray-text').innerHTML=(who?who+'<br>':(d.getMonth()+1)+'/'+d.getDate()+'　星期'+WK[d.getDay()]+'<br>')+'<b>誠心祈求今日平安</b>';$('btn-shake').textContent='求今日籤'}
  else{$('shake-title').textContent='求籤';$('pray-text').innerHTML=(who?who+'心中默念':'心中默念所問之事')+'<br><b>'+askLabel(askCat,askSub)+'</b>';$('btn-shake').textContent='搖籤'}
  $('stick-out').className='stick-out';$('tong').className='tong';
  $('btn-shake').style.visibility='visible';$('shake-hint').textContent='搖一搖手機，或按下面按鈕';
};
function doShake(){
  if(busy||cur!=='shake')return;busy=true;
  $('btn-shake').style.visibility='hidden';$('shake-hint').textContent='誠心祈求中……';
  $('tong').classList.add('shaking');rattle(1.8);vibrate(1700);
  drawn=rnd(100)+1;
  if(mode==='today')setToday(drawn);
  setTimeout(function(){
    $('tong').classList.remove('shaking');
    $('stick-out').classList.add('fly');knock(ac()?AC.currentTime:0,300,.8);vibrate(80);
    setTimeout(function(){busy=false;gotDone=false;show('got')},1100);
  },1900);
}
$('btn-shake').onclick=doShake;
onShow.got=function(){
  $('got-num').textContent='第'+cnum(drawn)+'籤';
  var img=document.querySelector('.got-stick img');img.style.animation='none';void img.offsetWidth;img.style.animation='';
  if(mode==='today'){$('got-title').textContent='今日運勢';$('got-label').textContent=gotDone?'今日已求得':'今日之籤';$('got-hint').textContent=gotDone?'每天一支，明天可以再求':'這是你今天的籤';$('btn-got').textContent='看今日運勢';$('btn-got').onclick=function(){stack=['home'];show('today',false)}}
  else{$('got-title').textContent='得籤';$('got-label').textContent='';$('got-hint').textContent='請擲筊，請示神明是否應允';$('btn-got').textContent='擲筊請示';$('btn-got').onclick=function(){show('jiao')}}
};
var gotDone=false;
function dkey(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function getToday(){try{var o=JSON.parse(localStorage.getItem('gy_today2')||'null');if(o&&o.d===dkey(new Date())&&o.n>=1&&o.n<=100)return o.n}catch(e){}return 0}
function setToday(n){try{localStorage.setItem('gy_today2',JSON.stringify({d:dkey(new Date()),n:n}))}catch(e){}}
function startToday(){mode='today';var n=getToday();
  if(n){gotDone=true;drawn=n;show('got')}else{gotDone=false;show('shake')}}

/* 擲筊 */
var J={flat:'img/jiao_flat.webp',round:'img/jiao_round.webp'};
onShow.jiao=function(){
  $('jr-name').innerHTML='&nbsp;';$('jr-desc').innerHTML='雙手合十，心中默念<br>再按「擲筊」';
  $('btn-jiao').textContent='擲筊';$('btn-jiao').onclick=doJiao;
};
function doJiao(){
  if(busy)return;busy=true;
  $('jr-name').innerHTML='&nbsp;';$('jr-desc').innerHTML='&nbsp;';
  var a=rnd(2),b=rnd(2);
  var j1=document.querySelector('.j1'),j2=document.querySelector('.j2');
  j1.classList.remove('toss');j2.classList.remove('toss');void j1.offsetWidth;j1.classList.add('toss');j2.classList.add('toss');
  setTimeout(function(){$('j1').src=a?J.flat:J.round;$('j2').src=b?J.flat:J.round},420);
  setTimeout(function(){clack();vibrate(60)},760);
  setTimeout(function(){
    busy=false;var nm=$('jr-name');nm.classList.remove('pop');void nm.offsetWidth;nm.classList.add('pop');
    if(a!==b){
      nm.textContent='聖筊';$('jr-desc').innerHTML='一平一凸，神明應允';bell();vibrate([0,120,80,120]);
      $('btn-jiao').textContent='看籤詩';$('btn-jiao').onclick=function(){openResult(drawn,askCat,true,askSub)};
    }else if(a===1){
      nm.textContent='笑筊';$('jr-desc').innerHTML='兩面皆平，神明笑而不答<br>請重新求籤';
      $('btn-jiao').textContent='重新求籤';$('btn-jiao').onclick=function(){show('shake',false)};
    }else{
      nm.textContent='陰筊';$('jr-desc').innerHTML='兩面皆凸，神明不允此籤<br>請重新求籤';
      $('btn-jiao').textContent='重新求籤';$('btn-jiao').onclick=function(){show('shake',false)};
    }
  },1000);
}

/* ---------- 籤詩顯示 ---------- */
function fillHead(q,pre){
  $(pre+'-no').textContent='第'+cnum(q.n)+'籤';
  var g=$(pre+'-grade');g.textContent=q.g;g.className='res-grade g-'+q.g;
  $(pre+'-title').textContent=q.t;
  $(pre+'-poem').innerHTML=q.p.map(function(l){return '<span>'+l+'</span>'}).join('');
}
function openResult(n,ci,flow,si){
  var q=Q[n-1];fromFlow=!!flow;if(si===undefined||si===null||!(ci>=0&&SUBS[ci]))si=-1;
  fillHead(q,'res');
  $('res-bar').textContent='第'+cnum(n)+'籤';
  var v=ci>=0?q.c[ci][0]:0;
  var adv=ci>=0?(si>=0?SUBS[ci][si][1][v]:ADV[ci][v][n%2]):'';
  $('res-ask').innerHTML=(ci>=0?'<div class="ask-q">所問：'+askLabel(ci,si)+'</div><div class="ask-v v'+v+' serif">'+vl(ci,v)+'</div><div class="ask-t">'+q.c[ci][1]+'</div><div class="adv"><b>具體建議：</b>'+adv+'</div>':'');
  $('res-lines').innerHTML=q.p.map(function(l,i){return '<div class="line"><b>'+l+'</b><span>'+q.w[i]+'</span></div>'}).join('');
  $('res-ask').style.display=ci>=0?'':'none';
  $('res-mean').textContent=q.m;
  $('res-sy').innerHTML=q.sy.join('<br>');
  $('res-story').textContent=q.st;
  var h='';q.c.forEach(function(c,i){h+='<div class="cat-row"><div class="cat-name">'+CATS[i]+'</div><div class="cat-body"><span class="cat-chip bg'+c[0]+'">'+vl(i,c[0])+'</span><div class="cat-text">'+c[1]+'</div></div></div>'});
  $('res-cats').innerHTML=h;
  $('res-btns').style.display='';
  if(flow){saveRecord(n,ci,si);stack=['home']}
  show('result',!flow);
  $('res-scroll').scrollTop=0;
}

/* ---------- 今日運勢 ---------- */
onShow.today=function(){
  var d=new Date(),n=getToday()||drawn,q=Q[n-1];
  $('td-date').textContent=d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+'　星期'+WK[d.getDay()];
  fillHead(q,'td');
  var yi=[],dai=[],no=[];q.c.forEach(function(c,i){if(i===2)return;(c[0]===2?yi:c[0]===1?dai:no).push(CATS[i])});
  var h='';[['宜','v2',yi],['緩','v1',dai],['忌','v0',no]].forEach(function(g){h+='<div class="yj"><div class="yj-k '+g[1]+' serif">'+g[0]+'</div><div class="yj-v">'+(g[2].length?g[2].join('<br>'):'—')+'</div></div>'});
  $('td-yiji').innerHTML=h;
  $('td-mean').textContent=q.m;
  $('td-lines').innerHTML=q.p.map(function(l,i){return '<div class="line"><b>'+l+'</b><span>'+q.w[i]+'</span></div>'}).join('');
  $('td-more').onclick=function(){openResult(n,-1,false)};
};

/* ---------- 紀錄 ---------- */
var KEY='gy_records';
function load(){var a;try{a=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){a=[]}
  var ch=false;a.forEach(function(r){if(!r.v){if(r.c===5)r.c=11;r.v=2;ch=true}});if(ch)store(a);return a}
function store(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}
function saveRecord(n,ci,si){var a=load();a.unshift({id:Date.now()+''+rnd(1000),ts:Date.now(),n:n,c:ci,s:(si>=0?si:-1),v:2});store(a)}
var sel={};
function renderRec(){
  var a=load(),L=$('rec-list');var ids={};a.forEach(function(r){ids[r.id]=1});Object.keys(sel).forEach(function(k){if(!ids[k])delete sel[k]});
  if(!a.length){L.innerHTML='<div class="empty">還沒有抽籤紀錄<br>求籤之後會自動記在這裡</div>'}
  else{var h='';a.forEach(function(r){var q=Q[r.n-1];var on=sel[r.id];
    h+='<div class="rec" data-id="'+r.id+'"><div class="rec-ck'+(on?' on':'')+'" data-ck="'+r.id+'">'+(on?'✓':'')+'</div><div class="rec-main" data-open="'+r.id+'"><div class="rec-l1">'+fmtDate(new Date(r.ts))+'<span class="chip g-'+q.g+'">'+q.g+'</span></div><div class="rec-l2 serif">第'+cnum(r.n)+'籤</div><div class="rec-l3">'+askLabel(r.c,r.s>=0?r.s:-1)+'</div></div><div class="rec-go" data-open="'+r.id+'">›</div></div>'});
    L.innerHTML=h}
  var k=Object.keys(sel).filter(function(x){return sel[x]}).length;
  $('rec-count').textContent=k?('已選 '+k+' 筆'):('共 '+a.length+' 筆');
  $('rec-del').disabled=!k;$('rec-all').disabled=!a.length;
  $('rec-all').textContent=(a.length&&k===a.length)?'取消全選':'全選';
}
onShow.records=function(){renderRec()};
$('rec-list').onclick=function(e){
  var t=e.target.closest('[data-ck]');if(t){var id=t.getAttribute('data-ck');sel[id]=!sel[id];renderRec();return}
  var o=e.target.closest('[data-open]');if(o){var id2=o.getAttribute('data-open');var r=load().filter(function(x){return x.id===id2})[0];if(r)openResult(r.n,r.c,false,r.s)}
};
$('rec-all').onclick=function(){var a=load();var all=a.every(function(r){return sel[r.id]});sel={};if(!all)a.forEach(function(r){sel[r.id]=true});renderRec()};
$('rec-del').onclick=function(){var k=Object.keys(sel).filter(function(x){return sel[x]});if(!k.length)return;
  openModal('確定刪除選取的 '+k.length+' 筆紀錄？<br>刪除後無法復原。',function(){store(load().filter(function(r){return !sel[r.id]}));sel={};renderRec()})};
var modalCb=null;
var modalNo=null;
function openModal(t,cb,yes,no,noCb){$('modal-text').innerHTML=t;modalCb=cb;modalNo=noCb||null;$('modal-yes').textContent=yes||'確定刪除';$('modal-no').textContent=no||'取消';$('modal').classList.add('show')}
function closeModal(){$('modal').classList.remove('show');modalCb=null;modalNo=null}
$('modal-no').onclick=function(){var cb=modalNo;closeModal();if(cb)cb()};
$('modal-yes').onclick=function(){var cb=modalCb;closeModal();if(cb)cb()};



/* ---------- 弟子資料 ---------- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function getUser(){try{var o=JSON.parse(localStorage.getItem('gy_user')||'{}');return o&&typeof o==='object'?o:{}}catch(e){return {}}}
function putUser(o){try{localStorage.setItem('gy_user',JSON.stringify(o))}catch(e){}}
function zodiacOf(u){if(!u||!u.y)return null;try{var l=Solar.fromYmd(u.y,u.m,u.d).getLunar();return {gz:l.getYearInGanZhi(),sx:(ALMD.S2T[l.getYearShengXiao()]||l.getYearShengXiao())}}catch(e){return null}}
var meIds=['me-name','me-y','me-m','me-d'];
function meValidate(){
  var y=$('me-y').value.trim(),m=$('me-m').value.trim(),d=$('me-d').value.trim(),err='';
  ['me-y','me-m','me-d'].forEach(function(id){$(id).classList.remove('bad')});
  var u=getUser();u.name=$('me-name').value.trim();
  if(!y&&!m&&!d){delete u.y;delete u.m;delete u.d;putUser(u);showZod(null);$('me-err').textContent='';return}
  var ny=+y,nm=+m,nd=+d,now=new Date().getFullYear();
  if(y.length===4&&(ny<1900||ny>now)){$('me-y').classList.add('bad');err='年份請填 1900～'+now+' 的西元年'}
  if(m&&(nm<1||nm>12)){$('me-m').classList.add('bad');err=err||'月份請填 1～12'}
  if(d&&y.length===4&&m&&!err){var dim=new Date(ny,nm,0).getDate();if(nd<1||nd>dim){$('me-d').classList.add('bad');err='這個月只有 '+dim+' 天'}}
  else if(d&&(nd<1||nd>31)){$('me-d').classList.add('bad');err=err||'日期請填 1～31'}
  $('me-err').textContent=err;
  if(err||y.length!==4||!m||!d){putUser(u);showZod(null);return}
  u.y=ny;u.m=nm;u.d=nd;putUser(u);showZod(u);
}
function showZod(u){var z=zodiacOf(u);$('me-zod').textContent=z?'農曆'+z.gz+'年　屬'+z.sx:''}
onShow.me=function(){var u=getUser();$('me-name').value=u.name||'';$('me-y').value=u.y||'';$('me-m').value=u.m||'';$('me-d').value=u.d||'';
  ['me-y','me-m','me-d'].forEach(function(id){$(id).classList.remove('bad')});$('me-err').textContent='';showZod(u)};
meIds.forEach(function(id,i){var el=$(id);
  el.addEventListener('input',function(){if(id!=='me-name')el.value=el.value.replace(/[^0-9]/g,'');meValidate()});
  el.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();if(i<meIds.length-1)$(meIds[i+1]).focus();else el.blur()}})});
/* 首頁：沖生肖提醒 */
function userSx(){var z=zodiacOf(getUser());return z?z.sx:''}
onShow.home=function(){var t=$('chong-tip'),sx=userSx();t.classList.remove('on');if(!sx)return;
  try{var d=new Date(),I=ALM.info(d.getFullYear(),d.getMonth()+1,d.getDate());if(I.chongSx===sx){t.textContent='今日沖屬'+sx+'，凡事低調為宜';t.classList.add('on')}}catch(e){}};

/* ---------- 農民曆 ---------- */
var almDate=null,calYm=null,calReturn=null;
function openAlm(y,m,d){almDate=[y,m,d];show('alm')}
onShow.alm=function(){var b=$('alm-body');window.USER_SX=userSx();try{b.innerHTML=ALM.render(almDate[0],almDate[1],almDate[2])}catch(e){b.innerHTML='<p class="para">農民曆資料讀取失敗</p>'}b.scrollTop=0};
function stepDay(n){var t=new Date(almDate[0],almDate[1]-1,almDate[2]+n);almDate=[t.getFullYear(),t.getMonth()+1,t.getDate()];onShow.alm()}
$('alm-prev').onclick=function(){stepDay(-1)};
$('alm-next').onclick=function(){stepDay(1)};
$('alm-cal').onclick=function(){calReturn=almDate.slice();calYm=ALM.lunarYm(new Date(almDate[0],almDate[1]-1,almDate[2]));show('cal')};
onShow.cal=function(){var g=ALM.monthGrid(calYm[0],calYm[1],new Date());$('cal-title').textContent=g.title;$('cal-sub').textContent=g.sub;$('cal-grid').innerHTML=g.cells};
$('cal-prev').onclick=function(){calYm=ALM.shiftMonth(calYm[0],calYm[1],-1);onShow.cal()};
$('cal-next').onclick=function(){calYm=ALM.shiftMonth(calYm[0],calYm[1],1);onShow.cal()};
$('cal-today').onclick=function(){calYm=ALM.lunarYm(new Date());onShow.cal()};
$('cal-grid').onclick=function(e){var c=e.target.closest('[data-ymd]');if(!c)return;var p=c.getAttribute('data-ymd').split('-').map(Number);openAlm(p[0],p[1],p[2])};

/* ---------- 搖晃 ---------- */
window.onShake=function(){if(cur==='shake')doShake();else if(cur==='jiao'&&$('btn-jiao').textContent==='擲筊')doJiao()};
if(!N&&window.DeviceMotionEvent){var lt=0;window.addEventListener('devicemotion',function(e){var a=e.accelerationIncludingGravity;if(!a)return;var m=Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z);var t=Date.now();if(m>22&&t-lt>1500){lt=t;window.onShake()}})}
document.addEventListener('touchstart',function(){ac()},{once:true});
})();
