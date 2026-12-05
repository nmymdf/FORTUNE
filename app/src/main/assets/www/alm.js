/* 農民曆計算與排版（作者：ArchieKUO）
   曆法計算：lunar-javascript（MIT 授權，見 LICENSE-lunar-javascript.txt） */
(function(){
'use strict';
var T=window.ALMT,D=window.ALMD;
var MN=['正','二','三','四','五','六','七','八','九','十','十一','十二'];
var DN=['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
var WK='日一二三四五六';
function s2t(x){return (D.S2T[x]!==undefined)?D.S2T[x]:x}
function pad(n){return (n<10?'0':'')+n}
function esc(s){return String(s).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}

function monthName(m){return (m<0?'閏':'')+MN[Math.abs(m)-1]+'月'}
function dayName(d){return DN[d-1]}
function lunarOf(y,m,d){return Solar.fromYmd(y,m,d).getLunar()}

/* 該農曆日是否為某月最後一天 */
function isLastDay(l){var lm=LunarMonth.fromYm(l.getYear(),l.getMonth());return l.getDay()===lm.getDayCount()}

/* 台灣常見節日（依農曆）＋節氣 */
function festivals(l){
  var out=[],m=l.getMonth(),d=l.getDay();
  if(m>0){var f=T.FEST[m+'-'+d];if(f)out.push(f)}
  if(m===12&&isLastDay(l))out.push(T.CHUXI);
  if(m===7&&isLastDay(l))out.push(T.GUANMEN);
  return out;
}
function shortMark(l){
  var jq=l.getJieQi();if(jq)return s2t(jq);
  var f=festivals(l);if(f.length)return f[0][2]||f[0][0];
  return '';
}
function isRed(l){return !!(l.getJieQi()||festivals(l).length||l.getDay()===1||l.getDay()===15)}

function yjList(arr){return arr.map(function(s){var e=D.YJ[s];return e?{t:e[0],e:e[1]}:{t:s2t(s),e:''}})}

/* 胎神白話 */
function taiText(s){
  var parts=s.split(' '),place=parts[0],pos=parts[1]||'';
  var keys=Object.keys(T.TAI).sort(function(a,b){return b.length-a.length});
  var names=[],rest=place;
  while(rest.length){var hit=false;for(var i=0;i<keys.length;i++){if(rest.indexOf(keys[i])===0){names.push(T.TAI[keys[i]]);rest=rest.slice(keys[i].length);hit=true;break}}if(!hit){rest=rest.slice(1)}}
  var where=pos.replace('房内','房內').replace('外','屋外').replace('东','東').replace('西','西').replace('南','南').replace('北','北');
  where=where.replace(/东/g,'東');
  return {raw:place.replace('占','占')+' '+where,names:names.join('、'),where:where};
}

function info(y,m,d){
  var sol=Solar.fromYmd(y,m,d),l=sol.getLunar();
  var ts=T.TS[l.getDayTianShen()]||[l.getDayTianShen(),'',''];
  var zx=T.ZX[l.getZhiXing()]||[l.getZhiXing(),''];
  var xiu=T.XIU[l.getXiu()]||[l.getXiu(),'','',''];
  var pg=T.PZ[l.getDayGan()],pz=T.PZ[l.getDayZhi()];
  var chong=l.getDayChongDesc().replace(/[()（）]/g,' ').trim().split(/\s+/);
  var prev=l.getPrevJieQi(true),next=l.getNextJieQi(true);
  var times=l.getTimes();
  var shi=T.SHI.map(function(s,i){var t=(i===0)?times[0]:times[i];return {z:s[0],a:s[1],b:s[2],luck:t.getTianShenLuck()==='吉'?'吉':'凶'}});
  return {
    y:y,m:m,d:d,wk:WK[sol.getWeek()],
    lm:monthName(l.getMonth()),ld:dayName(l.getDay()),
    gzY:l.getYearInGanZhi(),gzM:l.getMonthInGanZhi(),gzD:l.getDayInGanZhi(),
    zodiac:s2t(l.getYearShengXiao()),
    jq:l.getJieQi()?s2t(l.getJieQi()):'',
    jqTime:l.getJieQi()?l.getJieQiTable()[l.getJieQi()].toYmdHms().slice(11,16):'',
    prev:{n:s2t(prev.getName()),t:prev.getSolar()},next:{n:s2t(next.getName()),t:next.getSolar()},
    fest:festivals(l),shuo:l.getDay()===1,wang:l.getDay()===15,
    yi:yjList(l.getDayYi()),ji:yjList(l.getDayJi()),
    ts:ts,zx:zx,xiu:xiu,pg:pg,pz:pz,
    chongGz:chong[0]||'',chongSx:s2t(chong[1]||''),sha:s2t(l.getDaySha()),
    tai:taiText(l.getDayPositionTai()),
    cai:s2t(l.getDayPositionCaiDesc()),xi:s2t(l.getDayPositionXiDesc()),fu:s2t(l.getDayPositionFuDesc()),
    nayin:s2t(l.getDayNaYin()),yearNayin:s2t(l.getYearNaYin()),
    jishen:l.getDayJiShen().map(s2t),xiongsha:l.getDayXiongSha().map(s2t),
    shi:shi,lunar:l
  };
}

function fmtSolar(s){return s.getMonth()+'/'+s.getDay()+' '+pad(s.getHour())+':'+pad(s.getMinute())}

/* 接下來的節日（含節氣），往後找 60 天 */
function upcoming(y,m,d,max){
  var out=[],s=Solar.fromYmd(y,m,d);
  for(var i=1;i<=60&&out.length<max;i++){var x=s.next(i),l=x.getLunar();var f=festivals(l);var jq=l.getJieQi();
    if(jq)out.push({d:x.getMonth()+'/'+x.getDay(),n:s2t(jq),k:'節氣'});
    f.forEach(function(ff){if(out.length<max)out.push({d:x.getMonth()+'/'+x.getDay(),n:ff[0],k:'節日'})});}
  return out.slice(0,max);
}

function summary(I){
  var good=I.ts[1]==='黃道';
  var s=(good?'黃道吉日':'黑道日')+'（'+I.ts[0]+'），值「'+I.zx[0]+'」日。';
  s+=I.zx[1];
  return s;
}

function termRows(list,cls){
  if(!list.length)return '<div class="term"><b class="'+cls+'">—</b><span>無</span></div>';
  return list.map(function(x){return '<div class="term"><b class="'+cls+'">'+esc(x.t)+'</b><span>'+esc(x.e)+'</span></div>'}).join('');
}

function render(y,m,d){
  var I=info(y,m,d),h='';
  h+='<div class="big-date"><div class="bd1">'+y+'/'+m+'/'+d+'　星期'+I.wk+'</div>';
  h+='<div class="bd2 serif">農曆'+I.lm+I.ld+'</div>';
  h+='<div class="bd3">'+I.gzY+'年（屬'+I.zodiac+'）</div><div class="bd3">'+I.gzM+'月　'+I.gzD+'日</div>';
  var tags=[];if(I.jq)tags.push(I.jq+(I.jqTime?'（'+I.jqTime+'）':''));I.fest.forEach(function(f){tags.push(f[0])});if(!I.fest.length&&I.shuo)tags.push('初一');if(!I.fest.length&&I.wang)tags.push('十五');
  if(tags.length)h+='<div class="bd-tag">'+tags.join('　')+'</div>';
  h+='</div>';
  h+='<div class="box"><h4 class="serif">今日總評</h4><p class="para">'+esc(summary(I))+'</p></div>';
  h+='<div class="box"><h4 class="serif c-yi">宜</h4><div class="tgrid">'+termRows(I.yi,'c-yi')+'</div></div>';
  h+='<div class="box"><h4 class="serif c-ji">忌</h4><div class="tgrid">'+termRows(I.ji,'c-ji')+'</div></div>';
  h+='<div class="box"><h4 class="serif">沖煞</h4><div class="kv"><b>沖'+I.chongSx+'</b><span>'+I.chongGz+'年出生、屬'+I.chongSx+'的人，今天做事宜低調，避免爭執、冒險，重要的事可以改天。</span></div>'+
     '<div class="kv"><b>煞'+I.sha+'</b><span>今天重要的事，避免往'+I.sha+'方進行。</span></div>'+(window.USER_SX&&window.USER_SX===I.chongSx?'<div class="kv me-chong"><b>提醒</b><span>你屬'+I.chongSx+'，今天正好被沖，凡事多留意、低調行事。</span></div>':'')+'</div>';
  var good=I.shi.filter(function(s){return s.luck==='吉'}).map(function(s){return s.z}).join('、');
  h+='<div class="box"><h4 class="serif">時辰吉凶</h4><p class="para small">吉時：'+good+'。重要的事，可以挑吉時進行。</p><div class="shi">';
  I.shi.forEach(function(s){h+='<div class="shi-r"><b>'+s.z+'時</b><span>'+s.a+'–'+s.b+'</span><i class="'+(s.luck==='吉'?'c-yi':'c-ji')+'">'+s.luck+'</i></div>'});
  h+='</div></div>';
  h+='<div class="box"><h4 class="serif">節氣</h4>';
  if(I.jq){h+='<div class="kv"><b>'+I.jq+'</b><span>今天'+I.jqTime+'交節。'+esc(T.JQ[I.jq]||'')+'</span></div>'}
  else{h+='<div class="kv"><b>'+I.prev.n+'</b><span>目前節氣（'+fmtSolar(I.prev.t)+' 交節）。'+esc(T.JQ[I.prev.n]||'')+'</span></div>'}
  h+='<div class="kv"><b>'+I.next.n+'</b><span>下一個節氣：'+fmtSolar(I.next.t)+'。</span></div></div>';
  if(I.fest.length||I.shuo||I.wang){h+='<div class="box"><h4 class="serif">今日節日</h4>';
    I.fest.forEach(function(f){h+='<div class="kv"><b>'+f[0]+'</b><span>'+esc(f[1])+'</span></div>'});
    if(!I.fest.length&&I.shuo)h+='<div class="kv"><b>初一</b><span>'+T.SHUO[1]+'</span></div>';
    if(!I.fest.length&&I.wang)h+='<div class="kv"><b>十五</b><span>'+T.WANG[1]+'</span></div>';
    h+='</div>'}
  var up=upcoming(y,m,d,4);
  if(up.length){h+='<div class="box"><h4 class="serif">近期節日</h4>';up.forEach(function(u){h+='<div class="kv"><b>'+u.d+'</b><span>'+u.n+'</span></div>'});h+='</div>'}
  h+='<div class="box"><h4 class="serif">胎神</h4><div class="kv"><b>'+esc(I.tai.where)+'</b><span>胎神今天在：'+esc(I.tai.names)+'。家中有孕婦的話，這些地方今天避免搬動、敲打、修理。</span></div></div>';
  h+='<div class="box"><h4 class="serif">吉神方位</h4><div class="kv"><b>財神</b><span>'+I.cai+'</span></div><div class="kv"><b>喜神</b><span>'+I.xi+'</span></div><div class="kv"><b>福神</b><span>'+I.fu+'</span></div>'+
     '<p class="para small">出門、談生意，可以朝財神方向；辦喜事可以朝喜神方向。</p></div>';
  h+='<div class="box"><h4 class="serif">二十八宿</h4><div class="kv"><b>'+I.xiu[0]+'宿</b><span>屬'+I.xiu[1]+'，'+(I.xiu[2]==='吉'?'吉星':'凶星')+'。'+I.xiu[3]+'</span></div></div>';
  h+='<div class="box"><h4 class="serif">彭祖百忌</h4>';
  [I.pg,I.pz].forEach(function(p){if(p)h+='<div class="kv"><b class="pz">'+p[0]+'</b><span>'+p[1]+'</span></div>'});
  h+='</div>';
  h+='<div class="box"><h4 class="serif">其他</h4><div class="kv"><b>納音</b><span>今日'+I.nayin+'，今年'+I.yearNayin+'。</span></div>'+
     '<div class="kv"><b>吉神</b><span>'+I.jishen.join('、')+'（吉神宜趨：遇到吉神的事可以多做）</span></div>'+
     '<div class="kv"><b>凶神</b><span>'+I.xiongsha.join('、')+'（凶神宜忌：凶神相關的事宜避開）</span></div></div>';
  h+='<p class="note">農曆、干支、節氣依天文曆法精確計算。<br>宜忌、吉時依傳統擇日規則推算，<br>各家農民曆可能略有不同，僅供參考。</p>';
  return h;
}

/* 農曆月曆：一頁一個農曆月 */
function monthGrid(ly,lm,today){
  var M=LunarMonth.fromYm(ly,lm);
  var first=Solar.fromJulianDay(M.getFirstJulianDay()),cnt=M.getDayCount();
  var last=first.next(cnt-1);
  var gz=Lunar.fromYmd(ly,lm,1).getYearInGanZhi();
  var h={title:gz+'年　農曆'+monthName(lm),sub:'國曆 '+first.getYear()+'/'+first.getMonth()+'/'+first.getDay()+' ～ '+(last.getYear()!==first.getYear()?last.getYear()+'/':'')+last.getMonth()+'/'+last.getDay(),cells:''};
  var c='';'日一二三四五六'.split('').forEach(function(w){c+='<div class="wd">'+w+'</div>'});
  for(var i=0;i<first.getWeek();i++)c+='<div class="d e"></div>';
  for(var k=0;k<cnt;k++){var s=first.next(k),l=s.getLunar();
    var mark=shortMark(l);var sub=mark||((s.getDay()===1||k===0)?s.getMonth()+'/'+s.getDay():String(s.getDay()));
    var red=isRed(l),isT=(s.getYear()===today.getFullYear()&&s.getMonth()===today.getMonth()+1&&s.getDay()===today.getDate());
    c+='<div class="d'+(red?' r':'')+(isT?' today':'')+'" data-ymd="'+s.getYear()+'-'+s.getMonth()+'-'+s.getDay()+'"><div class="n serif">'+dayName(l.getDay())+'</div><div class="l">'+sub+'</div></div>'}
  h.cells=c;
  return h;
}
function lunarYm(dt){var l=lunarOf(dt.getFullYear(),dt.getMonth()+1,dt.getDate());return [l.getYear(),l.getMonth()]}
function shiftMonth(ly,lm,n){var M=LunarMonth.fromYm(ly,lm).next(n);return [M.getYear(),M.getMonth()]}

window.ALM={render:render,monthGrid:monthGrid,lunarYm:lunarYm,shiftMonth:shiftMonth,info:info};
})();
