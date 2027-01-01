
/* 按钮兜底：主脚本任何一步没跑完，这里把导航/头像/书签/结局返回重新绑好；
   主脚本正常时只检查书签排是否齐全，缺了就补生成。 */
(function(){
"use strict";
function $(s){return document.querySelector(s)}
function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
var BM=[["minjae","민재 방","民宰的房间"],["classboard","반 게시판","班级布告栏"],["daeunphone","다은이 휴대폰","多恩的手机"],["momnotes","엄마 쪽지","妈妈的便签"],["library","도서관","图书馆"],["stickershop","스티커사진 가게","大头贴店"],["bus","버스 노선","公交路线"],["bunsik","분식집","小吃店"],["karaoke","노래방","KTV"],["playlist","MP3 목록","MP3歌单"],["lunch","급식표","食堂菜单"],["teacher","선생님 메모","老师备忘录"],["weather","그날 날씨","那天的天气"],["lostfound","분실물 센터","失物招领处"],["photostudio","사진관","照相馆"],["store","편의점","便利店"],["vending","학원 자판기","补习班自动售货机"],["lastbus","막차 기록","末班车记录"]];
function fallbackStage(){
  function has(k){try{return sessionStorage.getItem(k)==="1"}catch(e){return false}}
  if(has("j1won-daeun-diary-unlocked"))return 4;
  if(has("j1won-nateon-unlocked"))return 3;
  if(has("j1won-phone-unlocked"))return 2;
  if(has("j1won-diary-unlocked"))return 1;
  return 0;
}
function fallbackDiscovered(){
  var d={school:1,academy:1,store:1};
  try{JSON.parse(localStorage.getItem("j1won-bookmarks-v1")||"[]").forEach(function(id){d[id]=1})}catch(e){}
  return d;
}
function fallbackGoto(tab){
  /* 兜底也走同一道门：没确认名字前不跳页，确认后送过去；
     分层锁同样生效，后期页回到可达层，不凭存档直达 */
  if(window.__gate&&!window.__gate.isConfirmed()){window.__gate.setPending(tab);return}
  var req={sms:1,messages:2,nateon:2,search:3,daeun:3,cafe:4,find:4,archive:4,
    decoder:4,hidden:4,daeunphone:4,teacher:4,photostudio:4,lastbus:4,
    lostfound:1,vending:2,weather:2,minjae:2}[tab]||0;
  if(fallbackStage()<req){
    tab=req>=4?(fallbackStage()>=3?"daeun":"home")
      :req===3?(fallbackStage()>=2?"nateon":"home")
      :req===2?(fallbackStage()>=1?"mine":"diary"):"diary";
  }
  if(!document.getElementById("page-"+tab))tab="home";
  if(window.__PAGE_FILES&&__PAGE_FILES[tab]&&tab!==window.__START_PAGE){
    location.href=__PAGE_FILES[tab];return}
  $$(".page").forEach(function(p){p.classList.toggle("active",p.id==="page-"+tab)});
  $$(".tabs a").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-tab")===tab)});
  window.scrollTo(0,0);
}
function ensureBookmarks(bindFallback){
  var bm=$("#bookmarks");if(!bm)return;
  var disc=fallbackDiscovered(),count=0;
  BM.forEach(function(it){
    var b=document.querySelector('[data-bookmark="'+it[0]+'"]');
    if(!b){b=document.createElement("a");b.href=(window.__PAGE_FILES&&__PAGE_FILES[it[0]])||(it[0]+".html");
      b.setAttribute("data-bookmark",it[0]);
      b.innerHTML=it[1]+'<span class="tr">'+it[2]+"</span>";bm.appendChild(b)}
    /* 只补按钮，不放开未发现的书签；存档书签保留显示 */
    if(it[0]!=="store"){b.hidden=!disc[it[0]];if(disc[it[0]])count++}
    if(bindFallback&&!b.getAttribute("data-bound")){
      b.setAttribute("data-bound","1");
      (function(id){b.addEventListener("click",function(e){e.preventDefault();fallbackGoto(id)})})(it[0]);
    }
  });
  bm.hidden=count===0;
  var tools=$("#bookmark-tools"),dec=$("#decoder-bookmark"),tg=$("#bookmarks-toggle");
  if(dec)dec.hidden=!disc.decoder;
  if(tools)tools.hidden=!(count||disc.decoder);
  if(tg){tg.hidden=count===0;
    var open=!bm.classList.contains("collapsed");
    tg.innerHTML=(open?"즐겨찾기 접기":"즐겨찾기 더보기 ("+count+")")
      +'<span class="tr">'+(open?"收起书签":"展开书签")+"</span>";
    tg.setAttribute("aria-expanded",open?"true":"false")}
  /* 主站/标签同样只显示已发现的，锁着的带锁图标 */
  var reqMap={sms:1,messages:2,nateon:2,search:3,daeun:3,cafe:4,find:4,archive:4,decoder:4};
  $$("#sites a[data-site]").forEach(function(b){
    var id=b.getAttribute("data-site");
    b.hidden=!(id==="home"||disc[id])});
  $$(".tabs a[data-tab]").forEach(function(b){
    var id=b.getAttribute("data-tab");
    if(id==="cafe"||id==="messages"||id==="find")b.hidden=!disc[id];
    if(id==="guestbook")b.hidden=false});
  $$("#sites a[data-site],.tabs a[data-tab],#bookmarks a[data-bookmark],#decoder-bookmark")
    .forEach(function(b){
      var id=b.getAttribute("data-site")||b.getAttribute("data-tab")
        ||b.getAttribute("data-bookmark")||(b.id==="decoder-bookmark"?"decoder":"");
      var locked=(reqMap[id]||0)>fallbackStage();
      var ico=b.querySelector(".lock-ico");
      if(locked&&!ico){ico=document.createElement("span");ico.className="lock-ico";
        ico.textContent="🔒";b.appendChild(ico)}
      if(!locked&&ico)ico.remove();
    });
}
function fallbackNameOK(){
  var nick=$("#setup-nick"),v=nick?nick.value.trim():"";
  var norm=v.replace(/\s+/g,"").toLowerCase();
  return !!v&&["방문자","访客","visitor","익명","匿名","guest"].indexOf(norm)<0;
}
function syncFallbackSetup(){
  var ok=fallbackNameOK(),nick=$("#setup-nick"),v=nick?nick.value.trim():"";
  var enterBtn=$("#setup-enter");
  if(enterBtn){enterBtn.disabled=!ok;
    enterBtn.setAttribute("aria-disabled",ok?"false":"true")}
  $$(".ava-btn").forEach(function(b){b.disabled=!ok});
  var avaStep=$("#setup-ava-step");
  if(avaStep){avaStep.classList.toggle("locked",!ok);
    avaStep.setAttribute("aria-disabled",ok?"false":"true")}
  if(nick)nick.classList.toggle("bad",!!v&&!ok);
  var msg=$("#setup-msg");
  if(msg)msg.innerHTML=ok?"":((v?"그건 이름이 아니야. 네 이름을 써줘.":"이름을 먼저 써줘야 들어갈 수 있어ㅠㅠ")
    +'<span class="tr">'+(v?"那不是名字。写你自己的名字。":"先写名字才能进去ㅠㅠ")+"</span>");
  return ok;
}
function ensureAvatars(){
  var row=$("#ava-row");if(!row)return;
  for(var i=0;i<4;i++){
    if(!row.querySelector('[data-ava="'+i+'"]')){
      var b=document.createElement("button");b.type="button";b.className="ava-btn";
      b.setAttribute("data-ava",i);b.setAttribute("aria-pressed",i===0?"true":"false");
      b.setAttribute("aria-label","头像"+(i+1));b.disabled=!fallbackNameOK();
      b.textContent=(i+1);row.appendChild(b);
    }
  }
}
var booted=!!(window.__j1won&&window.__j1won.booted);
ensureBookmarks(!booted);ensureAvatars();
/* 主脚本没跑完也一样：门先锁上，门外内容不可见不可操作 */
if(window.__gate&&!window.__gate.isConfirmed())window.__gate.lock();
if(!booted){
  var nick0=$("#setup-nick");
  if(nick0)nick0.addEventListener("input",syncFallbackSetup);
  window.addEventListener("pageshow",syncFallbackSetup);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)syncFallbackSetup()});
  /* 预填上次的名字和头像，只预填，必须本人点确认 */
  try{
    var savedName=localStorage.getItem("j1won-name");
    var savedAva=parseInt(localStorage.getItem("j1won-ava"),10);
    if(savedName&&nick0)nick0.value=savedName.slice(0,10);
    if(savedAva>=0&&savedAva<4)$$(".ava-btn").forEach(function(x,j){
      x.setAttribute("aria-pressed",j===savedAva?"true":"false");
      x.classList.toggle("on",j===savedAva)});
  }catch(e){}
  var deepTab=(location.hash||"").replace(/^#\/?/,"").replace(/^page-/,"");
  if(deepTab&&document.getElementById("page-"+deepTab)&&window.__gate)
    window.__gate.setPending(deepTab);
  syncFallbackSetup();
  var row=$("#ava-row");
  if(row)row.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest(".ava-btn"):null;if(!b)return;
    if(!fallbackNameOK()){syncFallbackSetup();if(nick0)nick0.focus();return}
    $$(".ava-btn").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");
      x.classList.toggle("on",x===b)});
  });
  var enterBtn=$("#setup-enter");
  if(enterBtn)enterBtn.addEventListener("click",function(){
    var nick=$("#setup-nick");
    if(!syncFallbackSetup()){
      if(nick){nick.classList.add("bad");nick.focus()}
      return;
    }
    try{
      localStorage.setItem("j1won-name",nick.value.trim());
      var sel=$(".ava-btn.on");
      localStorage.setItem("j1won-ava",sel?sel.getAttribute("data-ava"):"0");
    }catch(e){}
    if(window.__gate){
      window.__gate.unlock();
      var pending=window.__gate.takePending();
      if(pending&&pending!=="home")fallbackGoto(pending);
    }else{
      var su=$("#setup");if(su)su.hidden=true;
      document.documentElement.classList.remove("gate-locked");
    }
  });
  $$(".tabs a").forEach(function(b){
    b.addEventListener("click",function(e){e.preventDefault();
      var tab=b.getAttribute("data-tab"),dp=$("#page-daeun");
      /* 多恩房间里点「日记」去多恩自己的日记，不跳回智媛的 */
      if(tab==="diary"&&dp&&dp.classList.contains("active")){
        var t=$("#daeun-diary-title")||$("#daeun-lock");
        if(t)t.scrollIntoView({block:"start"});
        return;
      }
      fallbackGoto(tab)})});
  $$("#sites a").forEach(function(b){
    b.addEventListener("click",function(e){e.preventDefault();fallbackGoto(b.getAttribute("data-site"))})});
  $$("[data-goto]").forEach(function(b){
    b.addEventListener("click",function(){fallbackGoto(b.getAttribute("data-goto"))})});
  var dec=$("#decoder-bookmark");
  if(dec)dec.addEventListener("click",function(){fallbackGoto("decoder")});
  var tg=$("#bookmarks-toggle"),bm=$("#bookmarks");
  if(tg&&bm)tg.addEventListener("click",function(){
    bm.classList.toggle("collapsed");ensureBookmarks(false);
  });
  $$(".tr-toggle").forEach(function(b){
    if(b.id==="snd-toggle")return;
    b.addEventListener("click",function(){
    var on=document.body.classList.toggle("show-tr");
    $$(".tr-toggle").forEach(function(x){
      if(x.id!=="snd-toggle")x.setAttribute("aria-pressed",on?"true":"false")});
  })});
  var ec=$("#ending-choices");
  if(ec)ec.addEventListener("click",function(){
    var en=$("#ending");if(en)en.classList.remove("show");
    var f=$("#finale");if(f)f.classList.add("show");
    fallbackGoto("guestbook");
  });
  var eb=$("#ending-back");
  if(eb)eb.addEventListener("click",function(){
    var en=$("#ending");if(en)en.classList.remove("show");fallbackGoto("mine");
  });
  var er=$("#ending-restart");
  if(er)er.addEventListener("click",function(){
    try{["j1won-state","j1won-gate-confirmed","j1won-diary-unlocked","j1won-daeun-diary-unlocked","j1won-phone-unlocked","j1won-nateon-unlocked","j1won-cafe-admin","j1won-early-sign-v1","j1won-bgm","j1won-lock-toast"].forEach(function(k){sessionStorage.removeItem(k)})}catch(e){}
    try{["j1won-state","j1won-name","j1won-ava","j1won-bookmarks-v1"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}
    location.href="index.html"});
  ["choice-out","choice-red"].forEach(function(id){
    var b=document.getElementById(id);
    if(b)b.addEventListener("click",function(){
      var en=$("#ending");if(en)en.classList.add("show");
    });
  });
  var cn=$("#choice-name");
  if(cn)cn.addEventListener("click",function(){
    var nr=$("#name-row");if(nr)nr.hidden=false;
    var inp=$("#name-input");if(inp)inp.focus();
  });
}
setTimeout(function(){
  ensureBookmarks(!(window.__j1won&&window.__j1won.booted));ensureAvatars();
},2000);
})();
