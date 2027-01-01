
(function(){
"use strict";
var $=function(s){return document.querySelector(s)};
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
/* 按钮防丢：每段初始化单独隔离，一段出错不连累后面的按钮排 */
function safe(fn){try{fn()}catch(e){if(window.console&&console.warn)console.warn("[j1won] init step failed",e)}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function kwB(s){return esc(s).replace(/도토리/g,'<b class="kw">도토리</b>').replace(/橡子/g,'<b class="kw">橡子</b>')}
function tr(zh){return zh?'<span class="tr">'+kwB(zh)+'</span>':""}
function trB(zh){return zh?'<span class="tr-block">'+kwB(zh)+'</span>':""}
function setMsg(sel,kr,zh){$(sel).innerHTML=esc(kr)+tr(zh)}
function nameHTML(n){return esc(n)}
var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

var player={name:"",ava:0};
/* 结局回看：看过的打标记，取名和签名笔迹保留，返回选项可改可重看 */
var seenEndings={name:false,red:false,out:false},keptGivenName="",codaPushed=false;
function seenAnyEnding(){return seenEndings.name||seenEndings.red||seenEndings.out}
var flags={sticker:false,diary:false,wipe:false,posted:false,signed:false,daeun:false,archive:false,b64:false,fname:false,hidden:false,vault:false,rot:false,finale:false,ended:false};
var gbNudge=0,signFinalWarned=false,gbReplyPending=false,signedStrokes=null,signedEarly=false;
/* 加难状态：主线2道（存档找不同/留言板IP对照）+可选4道，跨页保留，不挡通关的可选不进 allOtherDone */
var PZ={archFound:{},archWrong:0,gbFound:false,gbWrong:0,white:false,bgm:false,
 photo:false,receiptFound:{},receiptWrong:0};
function pzProgress(){lastProgress=Date.now();idleStage=0}
var visitedPages={home:1},lastProgress=Date.now(),idleStage=0;
function allOtherDone(){return flags.sticker&&flags.diary&&flags.daeun&&flags.archive&&flags.b64&&flags.fname&&flags.hidden&&flags.vault&&flags.wipe&&flags.rot}
var today=128; /* 无开关，贴脸/闪屏默认触发 */
/* ---------- 分层解锁 / 书签慢慢加 ----------
   初始只摆智媛首页、公开日记/相册、留言板、我的房间，
   书签只有学校、补习班、便利店。其余在页面内容里发现链接/线索后
   才加入书签栏（轻提示），发现记录可存档；但日记/手机/聊天On/
   多恩私密等解锁只认本次会话，存档书签在新会话带锁、点开先过锁，
   不能凭存档直接看锁定内容。直达后期页回到可达层，不跳名字开头。 */
var SESSION_KEYS={diary:"j1won-diary-unlocked",daeun:"j1won-daeun-diary-unlocked",
 phone:"j1won-phone-unlocked",nateon:"j1won-nateon-unlocked"};
function sessionUnlocked(k){try{return sessionStorage.getItem(SESSION_KEYS[k])==="1"}catch(e){return false}}
function markSessionUnlocked(k){try{sessionStorage.setItem(SESSION_KEYS[k],"1")}catch(e){}}
try{["j1won-diary-unlocked","j1won-daeun-diary-unlocked","j1won-phone-unlocked","j1won-nateon-unlocked",
 "j1won-diary","j1won-daeun-diary"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}
var BOOKMARK_LABELS={
 school:["학교","学校"],academy:["학원","补习班"],store:["편의점","便利店"],
 sms:["지원이 휴대폰","智媛的手机"],nateon:["채팅온","聊天On"],search:["초록검색","小绿搜"],
 daeun:["다은이 방","多恩的房间"],archive:["옛날 저장본","旧存档"],decoder:["Base64 디코더","Base64解码"],
 cafe:["모임카페","小区论坛"],messages:["쪽지함","私信箱"],find:["전단지","寻人启事"],
 minjae:["민재 방","民宰的房间"],classboard:["반 게시판","班级布告栏"],daeunphone:["다은이 휴대폰","多恩的手机"],
 momnotes:["엄마 쪽지","妈妈的便签"],library:["도서관","图书馆"],stickershop:["스티커사진 가게","大头贴店"],
 bus:["버스 노선","公交路线"],bunsik:["분식집","小吃店"],karaoke:["노래방","KTV"],
 playlist:["MP3 목록","MP3歌单"],lunch:["급식표","食堂菜单"],teacher:["선생님 메모","老师备忘录"],
 weather:["그날 날씨","那天的天气"],lostfound:["분실물 센터","失物招领处"],photostudio:["사진관","照相馆"],
 vending:["학원 자판기","补习班自动售货机"],lastbus:["막차 기록","末班车记录"]};
var EXTRA_IDS=["minjae","classboard","daeunphone","momnotes","library","stickershop","bus","bunsik",
 "karaoke","playlist","lunch","teacher","weather","lostfound","photostudio","vending","lastbus"];
var discovered={school:1,academy:1,store:1};
try{JSON.parse(localStorage.getItem("j1won-bookmarks-v1")||"[]").forEach(function(id){
 if(BOOKMARK_LABELS[id])discovered[id]=1})}catch(e){}
function saveDiscovered(){try{localStorage.setItem("j1won-bookmarks-v1",
 JSON.stringify(Object.keys(discovered)))}catch(e){}}
function stageLevel(){
 if(sessionUnlocked("daeun")||flags.daeun)return 4;
 if(sessionUnlocked("nateon"))return 3;
 if(sessionUnlocked("phone"))return 2;
 if(sessionUnlocked("diary")||flags.diary)return 1;
 return 0;
}
function cafeSeen(){return !!visitedPages.cafe}
function reachableFor(req){
 if(req>=4)return stageLevel()>=3?"daeun":reachableFor(3);
 if(req===3)return stageLevel()>=2?"nateon":reachableFor(2);
 if(req===2)return stageLevel()>=1?(discovered.sms?"sms":"mine"):reachableFor(1);
 if(req===1)return "diary";
 return "home";
}
var PAGE_REQ={sms:1,messages:2,nateon:2,search:3,daeun:3,cafe:4,find:4,
 daeunphone:4,teacher:4,photostudio:4,lastbus:4,lostfound:1,vending:2,weather:2,minjae:2};
function accessFor(tab){
 if(tab==="archive"){
   if(cafeSeen()||flags.archive)return{ok:true};
   return{ok:false,redirect:stageLevel()>=4?"cafe":reachableFor(4),
     kr:"아직 열 수 없어요. 카페 글부터 봐주세요.",zh:"还打不开。先看论坛里那篇帖子。"};
 }
 if(tab==="decoder"){
   if(PZ.gbFound)return{ok:true};
   return{ok:false,redirect:stageLevel()>=4?"guestbook":reachableFor(4),
     kr:"아직 열 수 없어요. 방명록 글부터 봐주세요.",zh:"还打不开。先看留言板那条。"};
 }
 if(tab==="hidden"){
   if(flags.b64&&flags.archive)return{ok:true};
   return{ok:false,redirect:(cafeSeen()&&!flags.archive)?"archive":
     (stageLevel()>=4?"guestbook":reachableFor(4)),
     kr:"아직 열 수 없어요.",zh:"还打不开。"};
 }
 var req=PAGE_REQ[tab]||0;
 if(stageLevel()>=req)return{ok:true};
 return{ok:false,redirect:reachableFor(req),
   kr:"아직 열 수 없어요.",zh:"还打不开。"};
}
function lockIcon(btn,tab){
 if(!btn)return;
 var ico=btn.querySelector(".lock-ico"),locked=!accessFor(tab).ok;
 if(locked&&!ico){ico=document.createElement("span");ico.className="lock-ico";
   ico.textContent="🔒";ico.setAttribute("aria-label","잠김 锁着");btn.appendChild(ico)}
 if(!locked&&ico)ico.remove();
}
function applyDiscovery(){
 $$("#sites a[data-site]").forEach(function(b){
   var id=b.getAttribute("data-site");
   b.hidden=!(id==="home"||discovered[id]);lockIcon(b,id)});
 var dec=$("#decoder-bookmark");if(dec){dec.hidden=!discovered.decoder;lockIcon(dec,"decoder")}
 var extraCount=0;
 $$("#bookmarks a[data-bookmark]").forEach(function(b){
   var id=b.getAttribute("data-bookmark");
   b.hidden=!discovered[id];if(discovered[id])extraCount++;lockIcon(b,id)});
 var bm=$("#bookmarks");if(bm)bm.hidden=extraCount===0;
 var tools=$("#bookmark-tools");
 if(tools)tools.hidden=!(extraCount||discovered.decoder);
 var tg=$("#bookmarks-toggle");
 if(tg){tg.hidden=extraCount===0;
   var open=bm&&!bm.classList.contains("collapsed");
   tg.innerHTML=(open?"즐겨찾기 접기":"즐겨찾기 더보기 ("+extraCount+")")
     +tr(open?"收起书签":"展开书签");
   tg.setAttribute("aria-expanded",open?"true":"false")}
 $$(".tabs a[data-tab]").forEach(function(b){
   var id=b.getAttribute("data-tab");
   if(id==="cafe"||id==="messages"||id==="find")b.hidden=!discovered[id];
   lockIcon(b,id)});
 $$("[data-goto]").forEach(function(b){
   var id=b.getAttribute("data-goto");
   if(id==="cafe"||id==="messages"||id==="find")b.hidden=!discovered[id]});
 $$("[data-req-stage]").forEach(function(b){
   b.hidden=stageLevel()<(+b.getAttribute("data-req-stage")||0)});
 var hint=$("#gb-ip-hint");if(hint)hint.hidden=!cafeSeen();
 if(typeof renderSearchKw==="function")renderSearchKw();
 if(typeof updateDrawer==="function")updateDrawer();
}
function addBookmark(id,quiet){
 if(!BOOKMARK_LABELS[id])return false;
 var isNew=!discovered[id];
 if(isNew){discovered[id]=1;saveDiscovered()}
 applyDiscovery();
 if(isNew&&!quiet){
   var L=BOOKMARK_LABELS[id];
   toast("즐겨찾기에 추가됐어요: "+L[0],"已加到书签："+L[1]);
   if(typeof SND!=="undefined"&&SND&&SND.tick)SND.tick();
 }
 return isNew;
}
/* 内容里的链接：点到才加入书签栏，再前往（锁没过则回到可达层） */
document.addEventListener("click",function(e){
 var b=e.target.closest?e.target.closest("[data-discover]"):null;
 if(!b||b.hidden)return;
 var id=b.getAttribute("data-discover");
 addBookmark(id);goto(id);
});

var totalVisitors=4021,polluteLevel=0,softStage=-1;

/* ---------- avatars / room: 2007 pixel minimi, chunky stepped shapes,
   thick outlines, checker dither — no smooth vector curves ---------- */
/* 2007 miniworld minimi avatars: hand-placed pixel spans on a 36x36 grid.
   Big head, scalloped fringe, sparkle eyes, blush, outfit with a heart —
   cute and period, no smooth vector curves. Four variants share the face;
   hair, outfit colours and one accessory change. */
function px(x,y,w,h,f){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'"/>'}
function poly(pts,f,stroke){return '<polygon points="'+pts+'" fill="'+f+'"'+(stroke?' stroke="#1a1a1a" stroke-width="0.9" stroke-linejoin="miter"':"")+"/>"}
function spark(x,y,f){return px(x,y-2,1.6,1.6,f)+px(x,y+1.4,1.6,1.6,f)+px(x-1.7,y-.3,1.6,1.6,f)+px(x+1.7,y-.3,1.6,1.6,f)+px(x,y-.3,1.6,1.6,"#fff")}
function heartPx(x,y,f){return px(x,y,2,2,f)+px(x+3,y,2,2,f)+px(x,y+2,5,2,f)+px(x+1,y+4,3,1.6,f)+px(x+2,y+5.6,1,1.4,f)}
var AVA=[
 {bg:"#ffeef4",dot:"#ffd3e2",A:"#ff7fa5",a:"#e2547e",R:"#e2547e",b:"#ffd9e4",style:"twin"},
 {bg:"#e8f2fc",dot:"#c3dcf5",A:"#5b8dd9",a:"#3a6ea5",R:"#f2b705",b:"#c3dcf5",style:"long"},
 {bg:"#eef7e6",dot:"#cde6bd",A:"#7fb069",a:"#5a8a4a",R:"#fff6ec",b:"#cde6bd",style:"bob"},
 {bg:"#fff3e2",dot:"#ffdfae",A:"#f59e4c",a:"#d97c26",R:"#fff6ec",b:"#ffdfae",style:"cap"}];
function avaSVG(i){
  var c=AVA[i%AVA.length];
  var PAL={K:"#40262a",H:"#6b4034",h:"#9a6a4e",d:"#4a2c26",S:"#ffe6cc",s:"#f6c69b",
    E:"#2b1a20",W:"#ffffff",P:"#ffb3c2",p:"#ff8fab",M:"#c94f6d",L:"#a86a5a",
    B:"#fff6ec",Y:"#ffd94d",O:"#f59e4c",o:"#d97c26",G:"#7fb069",g:"#5a8a4a",
    F:"#7a3b2e",A:c.A,a:c.a,R:c.R,b:c.b};
  var out=[];
  function sp(x1,y1,x2,y2,ch){out.push(px(x1,y1,x2-x1+1,y2-y1+1,PAL[ch]))}
  function mir(list){list.forEach(function(r){sp(r[0],r[1],r[2],r[3],r[4]);
    sp(35-r[2],r[1],35-r[0],r[3],r[4])})}
  function all(list){list.forEach(function(r){sp(r[0],r[1],r[2],r[3],r[4])})}
  var s='<svg viewBox="-1 -1 38 38" shape-rendering="crispEdges" role="img" aria-label="头像">';
  s+='<defs><pattern id="avbg'+i+'" width="6" height="6" patternUnits="userSpaceOnUse">'
    +px(0,0,6,6,c.bg)+px(1,1,1,1,c.dot)+px(4,4,1,1,c.dot)+'</pattern></defs>';
  s+='<rect x="-1" y="-1" width="38" height="38" fill="url(#avbg'+i+')"/>';
  s+='<rect x="0.5" y="0.5" width="35" height="35" fill="none" stroke="'+c.A
    +'" stroke-width="1" stroke-dasharray="2 2" opacity=".55"/>';
  s+=spark(3.2,3.4,"#fff")+spark(32,12,"#fff")
    +px(30,30,2,2,c.A)+px(33,30,2,2,c.A)+px(30,32,5,1,c.A)+px(31,33,3,1,c.A)+px(32,34,1,1,c.A);
  /* ground shadow, stepped */
  s+=px(12,35,12,1,"#00000018")+px(10,35,2,1,"#00000010")+px(24,35,2,1,"#00000010");
  /* back hair per style */
  if(c.style==="twin")mir([[4,10,8,25,"K"],[5,11,7,24,"H"],[5,11,5,24,"h"],[7,11,7,24,"d"],
    [5,26,8,27,"K"],[6,26,7,26,"H"],[6,28,6,28,"K"]]);
  else if(c.style==="long")mir([[7,9,10,32,"K"],[8,10,9,31,"H"],[8,10,8,31,"h"],
    [8,32,9,33,"K"],[9,33,9,33,"H"]]);
  else if(c.style==="bob")mir([[7,8,11,20,"K"],[8,9,10,19,"H"],[8,9,8,19,"h"],
    [8,20,10,20,"K"],[9,21,10,21,"H"]]);
  else mir([[8,10,11,16,"K"],[9,11,10,15,"H"],[9,11,9,15,"h"]]);
  /* body: cream sweater, coloured sleeves/collar, heart on the chest */
  all([[9,24,26,34,"K"],[10,25,25,33,"B"],[10,25,11,33,"A"],[24,25,25,33,"A"],
    [10,32,11,33,"a"],[24,32,25,33,"a"],[9,33,9,34,"S"],[26,33,26,34,"S"],
    [15,24,20,24,"A"],[16,25,19,25,"A"],[17,26,18,26,"a"],
    [14,28,16,28,"R"],[19,28,21,28,"R"],[14,29,21,29,"R"],[15,30,20,30,"R"],
    [16,31,19,31,"R"],[17,32,18,32,"R"],[12,33,23,33,"b"]]);
  /* neck, face, tapered chin */
  all([[16,22,19,24,"s"],[9,8,26,20,"K"],[10,9,25,19,"S"],[12,20,23,20,"S"],
    [14,21,21,21,"S"],[15,22,20,22,"s"],[9,15,9,17,"S"],[26,15,26,17,"S"]]);
  /* hair dome with shine, ahoge */
  all([[13,2,22,2,"K"],[11,3,24,3,"K"],[10,4,25,4,"K"],[9,5,26,6,"K"],
    [12,3,23,3,"H"],[11,4,24,4,"H"],[10,5,25,6,"H"],
    [12,3,16,3,"h"],[11,4,14,4,"h"],[10,5,12,5,"h"],[22,4,24,6,"d"],[24,5,25,6,"d"],
    [17,1,17,1,"K"],[18,0,19,0,"K"]]);
  mir([[9,7,11,18,"K"],[10,7,11,17,"H"],[10,7,10,17,"h"],[10,18,11,19,"K"],[11,19,11,19,"H"]]);
  /* scalloped fringe, soft shadow under it */
  all([[11,7,24,9,"H"],[11,7,14,7,"h"],[22,7,24,9,"d"],
    [11,10,13,10,"H"],[15,10,17,10,"H"],[18,10,20,10,"H"],[22,10,24,10,"H"],
    [11,11,24,11,"s"],[12,11,12,11,"H"],[16,11,16,11,"H"],[19,11,19,11,"H"],[23,11,23,11,"H"]]);
  /* sparkle eyes, blush, small smile */
  mir([[12,13,15,13,"K"],[13,14,15,17,"E"],[13,14,13,15,"W"],[15,16,15,16,"W"],[12,14,12,14,"K"]]);
  mir([[11,18,13,18,"P"],[12,19,12,19,"p"]]);
  all([[16,19,16,19,"L"],[19,19,19,19,"L"],[17,20,18,20,"M"]]);
  /* one accessory per variant */
  if(c.style==="twin")mir([[3,5,9,10,"K"],[4,6,5,9,"A"],[7,6,8,9,"A"],[6,7,6,8,"a"],
    [4,6,4,6,"b"],[8,6,8,6,"b"],[3,7,3,8,"a"],[9,7,9,8,"a"]]);
  else if(c.style==="long"){
    mir([[10,24,11,30,"K"],[10,24,10,29,"H"],[11,30,11,31,"H"]]);
    all([[23,8,23,8,"Y"],[22,9,24,9,"Y"],[23,10,23,10,"Y"],[23,9,23,9,"O"]]);
  }else if(c.style==="bob"){
    mir([[12,13,16,13,"F"],[12,18,16,18,"F"],[12,14,12,17,"F"],[16,14,16,17,"F"]]);
    all([[17,14,18,14,"F"],[24,7,25,8,"G"],[25,6,25,6,"G"],[24,9,24,9,"g"]]);
  }else{
    all([[12,1,23,1,"K"],[10,2,25,2,"K"],[9,3,26,6,"K"],[11,2,24,2,"O"],[10,3,25,6,"O"],
      [11,3,15,3,"Y"],[10,4,13,4,"Y"],[22,3,25,6,"o"],[16,1,19,1,"o"],
      [16,4,17,4,"W"],[19,4,20,4,"W"],[16,5,20,5,"W"],[17,6,19,6,"W"],
      [7,7,28,8,"K"],[8,7,27,7,"o"],[8,8,27,8,"O"],[7,8,7,9,"K"],[28,8,28,9,"K"],
      [20,14,22,17,"S"],[20,15,22,15,"K"],[21,16,21,16,"K"],[22,18,24,18,"P"]]);
  }
  return s+out.join("")+"</svg>";
}
/* 开头先写名字：空名/空格/访客类名字不算，没写好头像和进去都锁住。
   预填（浏览器恢复/自动填充）只会解锁按钮，仍要本人点进去确认，不自动进入。 */
function setupNameState(){
  var n=$("#setup-nick"),v=n?n.value.trim():"";
  var norm=v.replace(/\s+/g,"").toLowerCase();
  var guest=["방문자","访客","visitor","익명","匿名","guest"].indexOf(norm)>=0;
  return {v:v,guest:guest,ok:!!v&&!guest};
}
function syncSetup(){
  var st=setupNameState(),enterBtn=$("#setup-enter"),nick=$("#setup-nick");
  if(enterBtn){enterBtn.disabled=!st.ok;
    enterBtn.setAttribute("aria-disabled",st.ok?"false":"true")}
  $$(".ava-btn").forEach(function(b){b.disabled=!st.ok});
  var avaStep=$("#setup-ava-step");
  if(avaStep){avaStep.classList.toggle("locked",!st.ok);
    avaStep.setAttribute("aria-disabled",st.ok?"false":"true")}
  if(nick)nick.classList.toggle("bad",st.guest);
  if(st.ok)$("#setup-msg").innerHTML="";
  else if(st.guest)setMsg("#setup-msg","그건 이름이 아니야. 네 이름을 써줘.","那不是名字。写你自己的名字。");
  else setMsg("#setup-msg","이름을 먼저 써줘야 들어갈 수 있어ㅠㅠ","先写名字才能进去ㅠㅠ");
  return st;
}
/* 头像按钮:页面里已有4个按钮,这里最先填图+绑点击,
   后面任何代码出错也不会让整排头像消失 */
var avaRow=$("#ava-row");
function pickAva(i){
  if(!setupNameState().ok){syncSetup();var n=$("#setup-nick");if(n)n.focus();return}
  player.ava=i;
  $$(".ava-btn").forEach(function(x,j){
    x.setAttribute("aria-pressed",j===i?"true":"false");
    x.classList.toggle("on",j===i)})}
if(avaRow){
  if(!avaRow.querySelector(".ava-btn")){
    AVA.forEach(function(_,i){
      var b=document.createElement("button");b.type="button";
      b.className="ava-btn"+(i===0?" on":"");b.setAttribute("data-ava",i);
      b.setAttribute("aria-pressed",i===0?"true":"false");
      b.setAttribute("aria-label","头像"+(i+1));b.disabled=true;
      avaRow.appendChild(b);
    });
  }
  $$(".ava-btn").forEach(function(b){
    b.innerHTML=avaSVG(+b.getAttribute("data-ava")||0);
  });
  /* 委托到整行：点中头像图/角标也算选中，手机电脑一致 */
  avaRow.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest(".ava-btn"):null;
    if(b)pickAva(+b.getAttribute("data-ava"));
  });
}
/* 回访预填上次的名字和头像，只预填：门照样锁着，必须本人点「进去」确认 */
safe(function(){
  try{
    var savedName=localStorage.getItem("j1won-name");
    var savedAva=parseInt(localStorage.getItem("j1won-ava"),10);
    if(savedName)$("#setup-nick").value=savedName.slice(0,10);
    if(savedAva>=0&&savedAva<4){
      player.ava=savedAva;
      $$(".ava-btn").forEach(function(x,j){
        x.setAttribute("aria-pressed",j===savedAva?"true":"false");
        x.classList.toggle("on",j===savedAva)});
    }
  }catch(e){}
});
syncSetup();
function roomSVG(){
  var s='<svg viewBox="0 0 520 300" shape-rendering="crispEdges" role="img" aria-label="迷你房间">';
  s+='<defs><pattern id="wp" width="18" height="18" patternUnits="userSpaceOnUse">'
    +px(0,0,18,18,"#f3e3cf")+px(3,4,2,2,"#e6cba6")+px(12,13,2,2,"#ecd8ba")+'</pattern></defs>';
  s+='<rect width="520" height="232" fill="url(#wp)"/>';
  s+='<rect y="232" width="520" height="68" fill="#c99a68"/>';
  for(var fy=244;fy<300;fy+=14)s+='<rect y="'+fy+'" width="520" height="2" fill="#a97c4e"/>';
  for(var fx=30;fx<520;fx+=86)s+='<rect x="'+fx+'" y="232" width="2" height="68" fill="#b8895a"/>';
  s+='<rect y="226" width="520" height="7" fill="#8a6a4a"/>';
  /* poster: pixel girl, taped corners */
  s+='<rect x="34" y="34" width="92" height="128" fill="#fff" stroke="#999"/>'
    +'<rect x="42" y="42" width="76" height="96" fill="#f6a8c4"/>'
    +poly("58,132 58,84 64,66 96,66 102,84 102,132 92,132 92,104 68,104 68,132","#2b1a12",1)
    +poly("66,82 94,82 94,98 90,104 70,104 66,98","#ffd9b8",1)
    +poly("64,86 64,72 70,67 90,67 96,72 96,86 90,80 70,80","#2b1a12",1)
    +px(72,90,4,6,"#1a1a1a")+px(84,90,4,6,"#1a1a1a")+px(76,100,8,3,"#b04a5a")
    +spark(50,54,"#fff")+spark(108,60,"#ffe14d")+heartPx(102,116,"#ff5c8a")
    +px(30,28,26,10,"#ffe9a8")+px(104,28,26,10,"#ffe9a8");
  /* pixel minimi standing in the room, miniworld style */
  var mx=286,my=158;
  s+=poly((mx+4)+","+(my+52)+" "+(mx+4)+","+(my+16)+" "+(mx+9)+","+(my+4)+" "+(mx+25)+","+(my+4)+" "+(mx+30)+","+(my+16)+" "+(mx+30)+","+(my+52)+" "+(mx+24)+","+(my+52)+" "+(mx+24)+","+(my+30)+" "+(mx+10)+","+(my+30)+" "+(mx+10)+","+(my+52),"#3d2622",1)
    +poly((mx+10)+","+(my+14)+" "+(mx+24)+","+(my+14)+" "+(mx+24)+","+(my+26)+" "+(mx+21)+","+(my+30)+" "+(mx+13)+","+(my+30)+" "+(mx+10)+","+(my+26),"#ffe0c4",1)
    +poly((mx+9)+","+(my+17)+" "+(mx+9)+","+(my+8)+" "+(mx+13)+","+(my+5)+" "+(mx+21)+","+(my+5)+" "+(mx+25)+","+(my+8)+" "+(mx+25)+","+(my+17)+" "+(mx+21)+","+(my+14)+" "+(mx+13)+","+(my+14),"#3d2622",1)
    +px(mx+13,my+19,2.4,3.6,"#1a1a1a")+px(mx+18.6,my+19,2.4,3.6,"#1a1a1a")
    +px(mx+13,my+19,1,1.4,"#fff")+px(mx+18.6,my+19,1,1.4,"#fff")
    +px(mx+10.6,my+23,3,2,"#ffb3c2")+px(mx+20.4,my+23,3,2,"#ffb3c2")
    +px(mx+15.4,my+25,3.2,1.6,"#c94f6d")
    +px(mx+11,my+7,6,2,"#8a5a44")+px(mx+10,my+10,3,8,"#6b4034")
    +px(mx+22,my+2,4,4,"#ff7fa5")+px(mx+27,my+2,4,4,"#ff7fa5")+px(mx+25.6,my+3,2.4,2.4,"#e2547e")
    +poly((mx+8)+","+(my+62)+" "+(mx+10)+","+(my+34)+" "+(mx+24)+","+(my+34)+" "+(mx+26)+","+(my+62),"#2f6fb2",1)
    +poly((mx+13)+","+(my+34)+" "+(mx+21)+","+(my+34)+" "+(mx+17)+","+(my+40),"#fff6ec",0)
    +px(mx+15.8,my+42,2.4,2.4,"#ffd94d")+px(mx+10,my+56,14,2,"#5b8dd9")
    +px(mx+10,my+62,5,12,"#33415e")+px(mx+19,my+62,5,12,"#33415e")
    +px(mx+8,my+74,8,4,"#1a1a1a")+px(mx+18,my+74,8,4,"#1a1a1a")
    +spark(mx+34,my+16,"#ffd94d");
  /* desk + CRT, blocky */
  s+='<rect x="336" y="168" width="142" height="12" fill="#a9744f" stroke="#7a5230"/>'
    +'<rect x="346" y="180" width="12" height="56" fill="#8a5a3b"/><rect x="456" y="180" width="12" height="56" fill="#8a5a3b"/>'
    +'<rect x="362" y="104" width="84" height="64" fill="#d8d2c0" stroke="#8a8474"/>'
    +'<rect x="370" y="112" width="68" height="44" fill="#9fd8e8" stroke="#5a7a8a"/>'
    +px(376,118,34,4,"#fff")+px(376,126,46,4,"#fff")+px(376,134,26,4,"#fff")+heartPx(420,132,"#ff5c8a")
    +'<rect x="392" y="168" width="24" height="6" fill="#b8b2a0"/>'
    +'<rect x="366" y="156" width="76" height="10" fill="#e8e2d0" stroke="#a8a290"/>'
    +px(372,159,64,2,"#b8b2a0")+px(372,163,64,2,"#b8b2a0")
    +'<rect x="452" y="140" width="10" height="28" fill="#c0392b"/><rect x="464" y="146" width="8" height="22" fill="#2f6fb2"/>';
  /* door, square panels */
  s+='<rect x="488" y="66" width="26" height="166" fill="#c9a87c" stroke="#8a6a44"/>'
    +'<rect x="493" y="76" width="16" height="62" fill="none" stroke="#a97c4e"/>'
    +'<rect x="493" y="148" width="16" height="62" fill="none" stroke="#a97c4e"/>'
    +px(490,148,5,5,"#7a5a2a");
  /* bed, stepped blanket; rug as stepped diamond */
  s+=poly("196,286 250,262 356,262 396,286 356,296 236,296","#e8a8c0",1)
    +poly("230,284 266,270 340,270 364,284 340,291 256,291","#f6c9d8",0)
    +'<rect x="36" y="212" width="150" height="16" fill="#8a5a3b"/>'
    +'<rect x="36" y="196" width="150" height="18" fill="#7aa8d8" stroke="#4a7aa8"/>'
    +px(36,202,150,4,"#a8c8e8")+px(36,208,150,3,"#5a8ab8")
    +'<rect x="42" y="184" width="42" height="16" fill="#fff" stroke="#c8c2b0"/>'
    +'<rect x="36" y="228" width="10" height="14" fill="#6a452a"/><rect x="176" y="228" width="10" height="14" fill="#6a452a"/>';
  return s+"</svg>";
}
safe(function(){$("#side-avatar").innerHTML=avaSVG(1);$("#mine-room").innerHTML=roomSVG()});

/* ---------- toast / tabs ---------- */
var toastT=null;
function toast(msg,zh){var t=$("#toast");t.innerHTML=kwB(msg)+tr(zh);t.classList.add("show");
  clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove("show")},2600)}
/* browser tab titles, like the real sites */
var TITLES={home:"지원이의 미니홈피 - 미니월드",diary:"다이어리 - 지원이의 미니홈피",
 album:"사진첩 - 지원이의 미니홈피",guestbook:"방명록 - 지원이의 미니홈피",
 cafe:"우리동네 이야기 - 모임카페",messages:"쪽지함 - 지원이의 미니홈피",
 find:"찾아주세요 - 지원이의 미니홈피",mine:"내 미니홈피 - 미니월드",
 daeun:"다은이의 미니홈피 - 미니월드",search:"초록검색",nateon:"채팅온",
 sms:"문자함 - 지원이 휴대폰",school:"학교 홈페이지 - 공지사항",
 academy:"학원 - 시간표·출석",archive:"저장된 페이지 - 웹 아카이브",
 hidden:"임시저장 - 지원이의 미니홈피",notfound:"페이지를 찾을 수 없습니다",decoder:"Base64 디코더",
 minjae:"민재의 미니홈피 - 미니월드",classboard:"우리 반 게시판 - 학교 홈페이지",
 daeunphone:"보내지 않은 문자 - 다은이 휴대폰",momnotes:"냉장고 쪽지 모음",
 library:"학교 도서관 - 대출 기록",stickershop:"스티커사진 가게 - 주문 기록",
 bus:"버스 노선 안내",bunsik:"학교 앞 분식집 - 메뉴판",karaoke:"노래방 - 예약 기록",
 playlist:"지원이 MP3 - 재생 목록",lunch:"급식표 - 학교 홈페이지",
 teacher:"담임 선생님 메모",weather:"그날 날씨 - 기상청",
 lostfound:"학교 분실물 센터 - 접수 대장",photostudio:"동네 사진관 - 재촬영 명단",
 store:"편의점 야간 인수인계",vending:"학원 자판기 - 재고 기록",
 lastbus:"막차 운행 기록 - 7212번"};
function goto(tab){
  /* 没确认名字前不许跳页：先记下想去哪，确认后直接送过去（直开子页也先过门） */
  if(window.__gate&&!window.__gate.isConfirmed()){window.__gate.setPending(tab);return}
  if(!document.getElementById("page-"+tab))tab="notfound";
  /* 分层锁：直达后期页先过对应锁/回到可达层，不跳名字开头 */
  var acc=accessFor(tab);
  if(!acc.ok){
    var dest=acc.redirect||"home";
    if(!accessFor(dest).ok)dest="home";
    toast(acc.kr,acc.zh);
    if(dest!==tab){goto(dest);return}
  }
  if(BOOKMARK_LABELS[tab])addBookmark(tab,true);
  if(tab==="hidden"&&!flags.hidden){
    flags.hidden=true;revealVault();SND.wrong(0.85);SND.hold(0.7);
    setTimeout(function(){SND.scratch(0.45)},800);bump();
    setTimeout(function(){maybeFinale()},600);
  }
  if(window.__PAGE_FILES&&__PAGE_FILES[tab]&&tab!==window.__START_PAGE){
    if(!visitedPages[tab])visitedPages[tab]=1;
    if(window.__saveState)__saveState();
    location.href=__PAGE_FILES[tab];return}
  $$(".page").forEach(function(p){p.classList.toggle("active",p.id==="page-"+tab)});
  $$(".tabs a").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-tab")===tab)});
  var n=$("#new-"+tab);if(n)n.hidden=true;
  if(TITLES[tab])document.title=TITLES[tab];
  if(typeof ROUTES!=="undefined"&&ROUTES[tab]){
    $("#addr").value=ROUTES[tab];
    var ta=document.querySelector(".topbar .addr");if(ta)ta.textContent=ROUTES[tab];
  }
  var sb=document.querySelector('#sites a[data-site="'+tab+'"]');if(sb)sb.classList.remove("hasnew");
  if(tab==="messages"){var tm=$("#tab-messages");if(tm)tm.classList.remove("hasnew");
    if(typeof hideDmPop==="function")hideDmPop()}
  if(!visitedPages[tab]){visitedPages[tab]=1;lastProgress=Date.now()}
  applyDiscovery();
  /* 提前签名算数：补完任何一步后切页都复检终局，不靠最后一步记得回调 */
  if(flags.posted&&flags.signed&&!flags.finale&&!flags.ended)
    setTimeout(function(){maybeFinale()},400);
  if(tab==="album")setTimeout(function(){window.dispatchEvent(new Event("resize"))},40);
  window.scrollTo({top:0,behavior:reduce?"auto":"smooth"});
  if(window.showAdPop)setTimeout(function(){window.showAdPop(tab)},650);
}
safe(function(){
$$(".tabs a").forEach(function(b){b.addEventListener("click",function(e){e.preventDefault();
  var tab=b.getAttribute("data-tab");
  /* 在多恩房间里点「日记」，去的是多恩自己的日记，不是跳回智媛的 */
  if(tab==="diary"&&$("#page-daeun").classList.contains("active")){
    var t=$("#daeun-diary-title")||$("#daeun-lock");
    if(t)t.scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"});
    return;
  }
  goto(tab)})});
$$("[data-goto]").forEach(function(b){b.addEventListener("click",function(){goto(b.getAttribute("data-goto"))})});
});
function bump(){today++;$("#today-n").textContent=today;if(typeof softProgress==="function")softProgress()}
function markNew(tab){var n=$("#new-"+tab);if(n&&!$("#page-"+tab).classList.contains("active"))n.hidden=false}

/* ---------- topbar ---------- */
safe(function(){$$(".tr-toggle").forEach(function(b){
  if(b.id==="snd-toggle")return; /* 静音钮只管声音，不串翻译开关 */
  b.addEventListener("click",function(){
  var on=document.body.classList.toggle("show-tr");
  $$(".tr-toggle").forEach(function(x){
    if(x.id!=="snd-toggle")x.setAttribute("aria-pressed",on?"true":"false")});
  $$("[data-ph-kr]").forEach(function(el){el.placeholder=on?el.getAttribute("data-ph-zh"):el.getAttribute("data-ph-kr")});
  $$(".svg-tr").forEach(function(el){el.textContent=on?el.getAttribute("data-zh"):el.getAttribute("data-kr")});
})});});

/* ---------- setup:名字必填，空名/访客/默认名进不去 ----------
   只有全新会话/新标签首次打开要本人点「进去」确认；确认后本次会话内
   站内跳转、刷新、切后台都不再拦，也不重复计数、不重置进度。 */
var gateFirstEntry=true;
function enter(){
  var nick=$("#setup-nick"),st=syncSetup(),v=st.v;
  if(!st.ok){
    nick.classList.add("bad");
    nick.classList.remove("shake");void nick.offsetWidth;nick.classList.add("shake");
    nick.focus();
    return;
  }
  nick.classList.remove("bad");
  player.name=v;
  try{
    localStorage.setItem("j1won-name",v);
    localStorage.setItem("j1won-ava",String(player.ava));
  }catch(e){}
  if(window.__gate)window.__gate.unlock();
  else{$("#setup").hidden=true;document.documentElement.classList.remove("gate-locked")}
  $("#mine-name").innerHTML=nameHTML(player.name);
  $("#mine-ava").innerHTML=avaSVG(player.ava);
  $("#ilchon-me-name").innerHTML=nameHTML(player.name);
  $("#ilchon-me").hidden=false;
  if(gateFirstEntry){gateFirstEntry=false;bump()}
  if(window.SND)SND.start();
  lastProgress=Date.now();
  var pending=window.__gate?window.__gate.takePending():null;
  if(pending&&pending!=="home")goto(pending);
}
safe(function(){$("#setup-enter").addEventListener("click",enter);
$("#setup-nick").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();enter()}});
$("#setup-nick").addEventListener("input",syncSetup);
window.addEventListener("pageshow",syncSetup);
document.addEventListener("visibilitychange",function(){if(!document.hidden)syncSetup()});
/* 直接打开子页（#album / #page-album）：先过名字门，确认后落到那一页 */
function hashTab(){
  var m=(location.hash||"").replace(/^#\/?/,"").replace(/^page-/,"");
  return m&&document.getElementById("page-"+m)?m:null;
}
var deepTab=hashTab();
if(deepTab&&window.__gate)window.__gate.setPending(deepTab);
window.addEventListener("hashchange",function(){
  var t=hashTab();if(t)goto(t);
});
syncSetup();
/* 本次会话已确认过名字（刷新/站内跳回/切后台回来）：直接恢复身份进站，
   不再弹名字门、不重复计数；直开子页也直接落到那一页。
   确认标记在但名字没了（存档被清）则重新上锁，名字必须本人写。 */
if(window.__gate&&window.__gate.isConfirmed()){
  var st2=syncSetup();
  if(st2.ok){
    player.name=st2.v;
    gateFirstEntry=false;
    $("#mine-name").innerHTML=nameHTML(player.name);
    $("#mine-ava").innerHTML=avaSVG(player.ava);
    $("#ilchon-me-name").innerHTML=nameHTML(player.name);
    $("#ilchon-me").hidden=false;
    lastProgress=Date.now();
    var p2=window.__gate.takePending();
    if(p2&&p2!=="home")goto(p2);
  }else window.__gate.lock();
}});

/* ---------- sound: music-box BGM + quiet wrongness (all synthesized) ----------
   Sweet original music-box waltz, panned left like one earbud in.
   The further you dig, the more the melody slides between two notes:
   detune grows with progress (about -11 cents at the sticker, -28 at
   the wiped photo, -45 once you sign), while the bass stays near tune,
   so every interval is quietly wrong. In the finale it turns slower
   and brighter but lands exactly a quarter tone flat (-50 cents)
   against the in-tune bass. Right-side noises (rustle, scratch, gnaw,
   breath) start far away and come closer as progress deepens; in the
   finale they are right at the ear. */
var SND;try{SND=(function(){
  var ctx=null,master=null,bgmGain=null,bgmPan=null,sfxGain=null,noiseBuf=null;
  var started=false,muted=false,userPaused=false,playing=false;
  var wrong=0,sweet=false,ended=false,tempoMul=1;
  var step=0,nextTime=0,timer=null,loopCount=0;
  var bgmSaveAt=0;
  function saveBgm(){var now=Date.now();if(now-bgmSaveAt<400)return;bgmSaveAt=now;
    try{sessionStorage.setItem("j1won-bgm",JSON.stringify({step:step,wrong:wrong,sweet:sweet,
      muted:muted,playing:playing,userPaused:userPaused,started:started,tempoMul:tempoMul,ended:ended}))}catch(e){}}
  function restoreBgm(){try{var s=JSON.parse(sessionStorage.getItem("j1won-bgm")||"null");
    if(!s)return false;step=s.step|0;wrong=+s.wrong||0;sweet=!!s.sweet;tempoMul=+s.tempoMul||1;
    ended=!!s.ended;userPaused=!!s.userPaused;if(s.muted)setMuted(true);
    return !!s.started}catch(e){return false}}
  var STEP0=0.38; /* seconds per eighth note, slow music box */
  /* 预排够远：切页渲染/图片解码/平滑滚动卡住主线程时，
     已排进音频线程的音符照常响，BGM 不会一按按钮就断 */
  var LOOKAHEAD=0.85;
  /* melody events: [step, midi, durSteps] — original lullaby waltz, 48 steps */
  var MEL=[[0,76,2],[2,79,1],[3,81,3],[6,79,1],[7,76,2],[9,74,1],[10,76,2],
           [12,72,2],[14,74,1],[15,76,3],[18,74,2],[20,72,1],[21,74,3],
           [24,76,2],[26,79,1],[27,81,1],[28,84,2],[30,83,1],[31,81,2],
           [33,79,1],[34,76,2],[36,69,2],[38,72,1],[39,74,1],[40,76,2],
           [42,74,3],[45,72,3]];
  var BASS=[48,45,53,55,48,53,45,48]; /* one root per 6-step bar */
  function mf(m){return 440*Math.pow(2,(m-69)/12)}
  function ensure(){
    if(ctx)return true;
    try{
      ctx=new (window.AudioContext||window.webkitAudioContext)();
    }catch(e){return false}
    master=ctx.createGain();master.gain.value=muted?0:0.9;master.connect(ctx.destination);
    bgmPan=ctx.createStereoPanner?ctx.createStereoPanner():null;
    bgmGain=ctx.createGain();bgmGain.gain.value=0.9;
    if(bgmPan){bgmPan.pan.value=-0.62;bgmGain.connect(bgmPan);bgmPan.connect(master)}
    else bgmGain.connect(master);
    sfxGain=ctx.createGain();sfxGain.gain.value=0.9;sfxGain.connect(master);
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    var d=noiseBuf.getChannelData(0);
    for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    /* iOS 来电/切后台等打断后自己恢复，不等下一次点击才响；
       名字门没确认或页面隐藏时不抢着响 */
    ctx.onstatechange=function(){
      if(!started||document.hidden)return;
      if(window.__gate&&!window.__gate.isConfirmed())return;
      if(ctx.state==="suspended"||ctx.state==="interrupted")resume();
    };
    return true;
  }
  function resume(){
    if(!ctx||document.hidden)return;
    if(ctx.state==="running"){scheduler();return}
    if(ctx.state!=="suspended"&&ctx.state!=="interrupted")return;
    var p=null;
    try{p=ctx.resume()}catch(e){}
    if(p&&p.then)p.then(function(){scheduler()}).catch(function(){});
  }
  /* one music-box note: sine fundamental + bright partials, long decay */
  function boxNote(midi,when,vol,cents,bright,dest){
    if(!ctx)return;
    var out=dest||bgmGain;
    var f=mf(midi)*Math.pow(2,(cents||0)/1200);
    var parts=[[1,1],[3.01,0.32],[5.43,bright?0.16:0.08],[8.9,bright?0.05:0.02]];
    var stretch=1+(sweet?0.006:wrong*0.006); /* partials creep sharp as it sags */
    parts.forEach(function(pr,pi){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.value=f*pr[0]*Math.pow(stretch,pi);
      g.gain.setValueAtTime(0,when);
      g.gain.linearRampToValueAtTime(vol*pr[1],when+0.006);
      g.gain.exponentialRampToValueAtTime(0.0001,when+1.9);
      o.connect(g);g.connect(out);o.start(when);o.stop(when+2);
    });
    /* faint mechanical tick of the music-box comb */
    tickNoise(when,0.004,2600,out);
  }
  function bassNote(midi,when,vol,cents){
    if(!ctx)return;
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.type="sine";o.frequency.value=mf(midi)*Math.pow(2,(cents||0)/1200);
    g.gain.setValueAtTime(0,when);
    g.gain.linearRampToValueAtTime(vol,when+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001,when+1.6);
    o.connect(g);g.connect(bgmGain);o.start(when);o.stop(when+1.7);
  }
  function tickNoise(when,vol,freq,dest){
    if(!ctx)return;
    var src=ctx.createBufferSource();src.buffer=noiseBuf;
    src.playbackRate.value=0.9+Math.random()*0.2;
    var f=ctx.createBiquadFilter();f.type="bandpass";f.frequency.value=freq;f.Q.value=1.2;
    var g=ctx.createGain();
    g.gain.setValueAtTime(vol,when);
    g.gain.exponentialRampToValueAtTime(0.0001,when+0.05);
    src.connect(f);f.connect(g);g.connect(dest||sfxGain);
    src.start(when,Math.random()*1.5);src.stop(when+0.08);
  }
  function panNode(pan){
    if(!ctx.createStereoPanner)return sfxGain;
    var p=ctx.createStereoPanner();p.pan.value=pan;p.connect(sfxGain);return p;
  }
  function stepDur(){
    if(sweet)return 0.52;
    return STEP0*(1+wrong*0.16)*tempoMul;
  }
  function scheduleStep(st,when){
    var w=sweet?0:wrong;
    MEL.forEach(function(ev){
      if(ev[0]!==st)return;
      var midi=ev[1];
      /* rarely a whole semitone off; mostly it slides between notes */
      if(!sweet&&Math.random()<w*0.04)midi+=(Math.random()<0.5?-1:1);
      /* microtonal sag: -50*wrong cents, jitter shrinks as it deepens.
         Finale (sweet): exactly -50, a quarter tone, no jitter. */
      var cents=sweet?-50:(-50*w+(Math.random()-0.5)*2*(2+w*6));
      boxNote(midi,when,sweet?0.075:0.062,cents,sweet);
      /* it repeats a note, quietly, a quarter tone further off */
      if(!sweet&&Math.random()<w*0.07)
        boxNote(midi,when+0.19,0.028,cents-25,false);
    });
    if(st%6===0){
      var root=BASS[(st/6)%8];
      if(!sweet&&Math.random()<w*0.09)root-=1; /* wrong root, underneath */
      /* bass stays near tune, so the melody is wrong against it */
      bassNote(root,when,sweet?0.05:0.04,sweet?0:(Math.random()-0.5)*6-w*8);
    }
    if(st%6===3)bassNote(BASS[Math.floor(st/6)%8]+7,when,0.02,sweet?0:-w*14);
  }
  function scheduler(){
    if(!playing||!ctx)return;
    var now=ctx.currentTime;
    /* 主线程被切页/渲染卡了很久才回来：只把下一拍挪到眼前，
       step（播放进度）和 wrong/sweet（走音状态）原样保留，
       不从头播、也不把积压的音符挤成一团同时响 */
    if(nextTime<now+0.02)nextTime=now+0.06;
    while(nextTime<now+LOOKAHEAD){
      scheduleStep(step,nextTime);
      var d=stepDur();
      /* hesitation before the next note, as if it forgot */
      if(!sweet&&Math.random()<wrong*0.07)d+=0.34+Math.random()*0.3;
      nextTime+=d;
      step=(step+1)%48;
      saveBgm();
      if(step===0)loopCount++;
    }
  }
  function setPlayingUI(){
    $("#bgm").classList.toggle("playing",playing);
    $("#bgm-btn").textContent=playing?"❚❚":"▶";
  }
  function play(force){
    if(!ensure())return;
    resume();
    if(playing){scheduler();return} /* 已在播：只补排，绝不重启 */
    playing=true;
    /* 暂停后很快恢复：已预排的音符和 nextTime/step 都还在，
       只把音量抬回来接着播；停了很久（或结局指定 force）
       才把下一拍挪到眼前，step 仍保留、不回开头 */
    if(force||nextTime<ctx.currentTime+0.05)nextTime=ctx.currentTime+0.08;
    bgmGain.gain.cancelScheduledValues(ctx.currentTime);
    bgmGain.gain.setTargetAtTime(sweet?1.15:0.9,ctx.currentTime,0.12);
    if(!timer)timer=setInterval(scheduler,60);
    scheduler();setPlayingUI();
  }
  function pause(){
    playing=false;setPlayingUI();
    /* 已预排出去的音符收不回来，压掉 BGM 总线让它们静音过去；
       step/nextTime 不动，恢复时从原进度接上 */
    if(ctx&&bgmGain){
      bgmGain.gain.cancelScheduledValues(ctx.currentTime);
      bgmGain.gain.setTargetAtTime(0,ctx.currentTime,0.03);
    }
  }
  function start(){
    if(started){resume();scheduler();return} /* 切页/再进站不重启 BGM */
    var wasStarted=restoreBgm(); /* 跨文件接上播放进度/走音/静音，不从头播 */
    if(!ensure())return;
    started=true;resume();
    if(wasStarted&&userPaused){setPlayingUI()}
    else play();
    saveBgm();
    ambient();
  }
  /* rare, faint things from the right side, once you know enough */
  function ambient(){
    /* the deeper you dig, the sooner and nearer the right side gets */
    var wait=76000-wrong*52000+Math.random()*26000;
    setTimeout(function(){
      if(started&&!ended&&!flags.finale&&wrong>=0.3&&!document.hidden
         &&Math.random()<0.45+wrong*0.5){
        var r=Math.random();
        if(r<0.34)scratch(0.3+wrong*0.5);
        else if(r<0.58)rustle(0.3+wrong*0.6);
        else if(r<0.8)gnaw(0.25+wrong*0.55);
        else breath(0.3+wrong*0.5);
      }
      ambient();
    },wait);
  }
  /* how near the right side is: 0 far wall, 1 at the ear */
  function nearAmt(){return sweet?1:wrong}
  function nearPan(){return 0.38+0.57*nearAmt()}
  function nearGain(){return 0.55+0.95*nearAmt()}
  function setWrong(v){if(v>wrong){wrong=v;saveBgm()}}
  /* music stops for a beat (wipe reveal, hidden page) */
  function hold(sec){
    if(!ctx||!playing)return;
    nextTime=Math.max(nextTime,ctx.currentTime+0.05)+sec;
    var t=ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(t);
    bgmGain.gain.setTargetAtTime(0.12,t,0.03);
    bgmGain.gain.setTargetAtTime(sweet?1.15:0.9,t+sec*0.75,0.25);
  }
  /* wall scratching: irregular scrapes + a low thump, on the right */
  function scratch(vol){
    if(!ctx)return;resume();
    vol=(vol||1)*nearGain();
    var dest=panNode(nearPan()),t=ctx.currentTime+0.02;
    var o=ctx.createOscillator(),og=ctx.createGain();
    o.type="sine";o.frequency.setValueAtTime(64,t);
    o.frequency.exponentialRampToValueAtTime(46,t+0.35);
    og.gain.setValueAtTime(0.055*vol,t);
    og.gain.exponentialRampToValueAtTime(0.0001,t+0.4);
    o.connect(og);og.connect(dest);o.start(t);o.stop(t+0.45);
    var n=3+Math.floor(Math.random()*3),at=t;
    for(var i=0;i<n;i++){
      var src=ctx.createBufferSource();src.buffer=noiseBuf;
      src.playbackRate.value=0.5+Math.random()*0.4;
      var f=ctx.createBiquadFilter();f.type="bandpass";f.Q.value=7;
      var f0=(500+Math.random()*900)*(1+nearAmt()*0.9); /* nearer = brighter, drier */
      f.frequency.setValueAtTime(f0,at);
      f.frequency.exponentialRampToValueAtTime(Math.max(220,f0*0.4),at+0.16);
      var g=ctx.createGain();
      g.gain.setValueAtTime(0,at);
      g.gain.linearRampToValueAtTime(0.11*vol*(0.6+Math.random()*0.6),at+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,at+0.2);
      src.connect(f);f.connect(g);g.connect(dest);
      src.start(at,Math.random()*1.4);src.stop(at+0.26);
      at+=0.13+Math.random()*0.12;
    }
  }
  /* close breathing, right side, too near */
  function breath(vol){
    if(!ctx)return;resume();
    vol=(vol||1)*nearGain();
    var dest=panNode(nearPan()-0.08),t=ctx.currentTime+0.02;
    var src=ctx.createBufferSource();src.buffer=noiseBuf;src.loop=true;
    var f=ctx.createBiquadFilter();f.type="bandpass";f.Q.value=0.7;
    f.frequency.setValueAtTime(420,t);
    f.frequency.linearRampToValueAtTime(640,t+0.85);
    f.frequency.linearRampToValueAtTime(380,t+2.1);
    var g=ctx.createGain();
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(0.05*vol,t+0.85);   /* in */
    g.gain.linearRampToValueAtTime(0.012*vol,t+1.15); /* held */
    g.gain.linearRampToValueAtTime(0.042*vol,t+1.55); /* out */
    g.gain.linearRampToValueAtTime(0,t+2.3);
    src.connect(f);f.connect(g);g.connect(dest);
    src.start(t,Math.random());src.stop(t+2.4);
  }
  /* dry rustling on the right, like something shifting in a wall */
  function rustle(vol){
    if(!ctx)return;resume();
    vol=(vol||1)*nearGain();
    var dest=panNode(nearPan()),t=ctx.currentTime+0.02;
    var n=4+Math.floor(Math.random()*4),at=t;
    for(var i=0;i<n;i++){
      var src=ctx.createBufferSource();src.buffer=noiseBuf;
      src.playbackRate.value=0.7+Math.random()*0.5;
      var f=ctx.createBiquadFilter();f.type="bandpass";f.Q.value=0.9;
      f.frequency.value=(1800+Math.random()*2200)*(1+nearAmt()*0.6);
      var g=ctx.createGain(),dur=0.09+Math.random()*0.14;
      g.gain.setValueAtTime(0,at);
      g.gain.linearRampToValueAtTime(0.028*vol*(0.5+Math.random()),at+dur*0.4);
      g.gain.exponentialRampToValueAtTime(0.0001,at+dur);
      src.connect(f);f.connect(g);g.connect(dest);
      src.start(at,Math.random()*1.4);src.stop(at+dur+0.05);
      at+=dur*(0.55+Math.random()*0.7);
    }
  }
  /* gnawing: short paired teeth-clicks on wood, irregular, right side */
  function gnaw(vol){
    if(!ctx)return;resume();
    vol=(vol||1)*nearGain();
    var dest=panNode(nearPan()),t=ctx.currentTime+0.02;
    var pairs=2+Math.floor(Math.random()*3),at=t;
    for(var i=0;i<pairs;i++){
      for(var j=0;j<2;j++){
        var bt=at+j*(0.07+Math.random()*0.05);
        var src=ctx.createBufferSource();src.buffer=noiseBuf;
        src.playbackRate.value=0.45+Math.random()*0.25;
        var f=ctx.createBiquadFilter();f.type="bandpass";f.Q.value=5;
        f.frequency.value=(900+Math.random()*700)*(1+nearAmt()*0.7);
        var g=ctx.createGain();
        g.gain.setValueAtTime(0,bt);
        g.gain.linearRampToValueAtTime(0.075*vol,bt+0.008);
        g.gain.exponentialRampToValueAtTime(0.0001,bt+0.055);
        src.connect(f);f.connect(g);g.connect(dest);
        src.start(bt,Math.random()*1.4);src.stop(bt+0.09);
        var o=ctx.createOscillator(),og=ctx.createGain();
        o.type="sine";o.frequency.setValueAtTime(210,bt);
        o.frequency.exponentialRampToValueAtTime(120,bt+0.05);
        og.gain.setValueAtTime(0.03*vol,bt);
        og.gain.exponentialRampToValueAtTime(0.0001,bt+0.07);
        o.connect(og);og.connect(dest);o.start(bt);o.stop(bt+0.09);
      }
      at+=0.34+Math.random()*0.55; /* pause, listen, gnaw again */
    }
  }
  /* cute notification chime, but the second tone arrives late and flat,
     and an echo answers from the right */
  function chime(delayMs,soft){
    if(!ctx)return;
    setTimeout(function(){
      if(!ctx)return;resume();
      var t=ctx.currentTime+0.02,dest=panNode(0.35);
      function tone(midi,at,vol,cents,d){
        var o=ctx.createOscillator(),g=ctx.createGain();
        o.type="sine";o.frequency.value=mf(midi)*Math.pow(2,cents/1200);
        g.gain.setValueAtTime(0,at);
        g.gain.linearRampToValueAtTime(vol,at+0.008);
        g.gain.exponentialRampToValueAtTime(0.0001,at+0.9);
        o.connect(g);g.connect(d||dest);o.start(at);o.stop(at+1);
      }
      if(soft){tone(88,t,0.022,-14);return}
      tone(88,t,0.04,-50*wrong*0.4);
      tone(93,t+0.52,0.036,-18-32*wrong);        /* late, sliding flat */
      tone(93,t+1.25,0.013,-50,panNode(nearPan())); /* echo: quarter tone, right */
    },delayMs||0);
  }
  /* old-computer clack for navigation only — not every button.
     只走 sfxGain、音量压低，绝不碰 BGM 总线/主音量/调度，
     点击音效盖不住也打不断正在播的 BGM */
  var lastClack=0;
  function clack(){
    if(!ctx)return;
    var now=performance.now();
    if(now-lastClack<70)return;lastClack=now;
    resume(); /* resume 里先给 BGM 补排，再出点击声 */
    var t=ctx.currentTime;
    tickNoise(t,0.018,1500,sfxGain);
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.type="square";o.frequency.value=170;
    g.gain.setValueAtTime(0.005,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.03);
    o.connect(g);g.connect(sfxGain);o.start(t);o.stop(t+0.04);
  }
  function thud(){ /* wrong password */
    if(!ctx)return;resume();
    var t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
    o.type="sine";o.frequency.setValueAtTime(96,t);
    o.frequency.exponentialRampToValueAtTime(54,t+0.2);
    g.gain.setValueAtTime(0.09,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.26);
    o.connect(g);g.connect(sfxGain);o.start(t);o.stop(t+0.3);
    tickNoise(t,0.02,300,sfxGain);
  }
  function arp(base){ /* right password: sweet, last note not quite */
    if(!ctx)return;resume();
    var t=ctx.currentTime+0.02;
    [0,4,7].forEach(function(iv,i){
      /* 反馈音走 sfxGain：BGM 暂停/压低时也听得见，不占用 BGM 总线 */
      boxNote((base||76)+iv,t+i*0.13,0.055,i===2?-14-36*wrong:-8*wrong,false,sfxGain);
    });
  }
  function tear(){ /* sticker coming off */
    if(!ctx)return;resume();
    var t=ctx.currentTime,src=ctx.createBufferSource();src.buffer=noiseBuf;
    var f=ctx.createBiquadFilter();f.type="bandpass";f.Q.value=1.4;
    f.frequency.setValueAtTime(2600,t);
    f.frequency.exponentialRampToValueAtTime(650,t+0.34);
    var g=ctx.createGain();
    g.gain.setValueAtTime(0.045,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.38);
    src.connect(f);f.connect(g);g.connect(panNode(0.2));
    src.start(t,Math.random());src.stop(t+0.42);
    boxNote(81,t+0.3,0.04,-50,false,sfxGain); /* one quarter-tone note, after */
  }
  function tick(){ /* empty tin box */
    if(!ctx)return;resume();
    var t=ctx.currentTime;
    [2350,3420].forEach(function(fr,i){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.value=fr;
      g.gain.setValueAtTime(0.016/(i+1),t);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.14);
      o.connect(g);g.connect(panNode(0.3));o.start(t);o.stop(t+0.16);
    });
  }
  var lastSand=0;
  function sandTick(){ /* wiping fog / pencil on the pad */
    if(!ctx)return;
    var now=performance.now();
    if(now-lastSand<85)return;lastSand=now;
    tickNoise(ctx.currentTime,0.02,850+Math.random()*500,sfxGain);
  }
  function sand(ms){
    var end=performance.now()+ms;
    (function burst(){
      if(performance.now()>end||!ctx)return;
      tickNoise(ctx.currentTime,0.024,800+Math.random()*600,sfxGain);
      setTimeout(burst,105);
    })();
  }
  function send(){ /* guestbook post leaving */
    if(!ctx)return;resume();
    var t=ctx.currentTime,src=ctx.createBufferSource();src.buffer=noiseBuf;
    var f=ctx.createBiquadFilter();f.type="bandpass";f.Q.value=1.1;
    f.frequency.setValueAtTime(500,t);
    f.frequency.exponentialRampToValueAtTime(1900,t+0.22);
    var g=ctx.createGain();
    g.gain.setValueAtTime(0.001,t);
    g.gain.linearRampToValueAtTime(0.03,t+0.1);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);
    src.connect(f);f.connect(g);g.connect(sfxGain);
    src.start(t,Math.random());src.stop(t+0.34);
    chime(240,true);
  }
  function lowTone(){ /* finale choices */
    if(!ctx)return;resume();
    var t=ctx.currentTime;
    [65.4,98*Math.pow(2,-50/1200)].forEach(function(fr,i){ /* fifth, quarter tone flat */
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.value=fr;
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(i?0.03:0.075,t+0.03);
      g.gain.exponentialRampToValueAtTime(0.0001,t+1.5);
      o.connect(g);g.connect(panNode(0.15));o.start(t);o.stop(t+1.6);
    });
  }
  /* finale: the picture breaks, the music turns sweeter */
  var nearOn=false;
  function nearLoop(){
    if(nearOn)return;nearOn=true;
    (function loop(){
      setTimeout(function(){
        if(flags.ended){nearOn=false;return}
        if(!flags.finale||document.hidden){loop();return}
        var r=Math.random();
        if(r<0.4)gnaw(0.5);else if(r<0.7)rustle(0.55);else scratch(0.45);
        loop();
      },17000+Math.random()*16000);
    })();
  }
  function finaleMode(){
    if(!ctx)return;resume();
    sweet=true; /* melody now exactly a quarter tone flat; right side at the ear */
    if(bgmPan)bgmPan.pan.setTargetAtTime(-0.25,ctx.currentTime,1.2);
    if(playing)bgmGain.gain.setTargetAtTime(1.15,ctx.currentTime,0.8);
    setTimeout(function(){scratch(0.6)},650);
    setTimeout(function(){gnaw(0.65)},1500);
    setTimeout(function(){breath(0.85)},2600);
    nearLoop();
  }
  function cut(){ /* red name: music stops mid-note */
    if(!ctx)return;
    var t=ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(t);
    bgmGain.gain.setTargetAtTime(0,t,0.015);
    playing=false;setPlayingUI();
    setTimeout(function(){breath(1)},500);
  }
  /* 结局可回看：上一个结局的延时效果不能串到下一个 */
  var endingTimers=[],endingIv=null;
  function endingLater(fn,ms){endingTimers.push(setTimeout(fn,ms))}
  function clearEndingFx(){
    endingTimers.forEach(clearTimeout);endingTimers=[];
    if(endingIv){clearInterval(endingIv);endingIv=null}
  }
  function ending(kind){
    ended=true;clearEndingFx();
    if(!ctx||userPaused)return;
    sweet=true;wrong=0;tempoMul=1;
    if(bgmPan)bgmPan.pan.setTargetAtTime(0,ctx.currentTime,1);
    if(!playing){step=36;play(true)} /* resume at the tender phrase */
    else bgmGain.gain.setTargetAtTime(1.15,ctx.currentTime,0.8);
    if(kind==="name"){
      /* it keeps the tune. it slides, slowly, to a quarter tone flat */
      wrong=0.08;tempoMul=1.34;sweet=false;
      endingIv=setInterval(function(){
        wrong=Math.min(1,wrong+0.045);
        tempoMul=Math.max(1.12,tempoMul-0.02);
        if(wrong>=1)clearEndingFx();
      },2600);
    }else if(kind==="red"){
      endingLater(function(){cut();endingLater(function(){scratch(0.5)},1400)},4200);
    }else{ /* out: tune stops, silence, then one scratch in your wall */
      endingLater(function(){
        if(!ctx)return;
        bgmGain.gain.setTargetAtTime(0,ctx.currentTime,0.02);
        playing=false;setPlayingUI();
        endingLater(function(){scratch(0.8)},1500);
      },5200);
    }
  }
  /* 回到最后的选项：清掉结局效果，恢复终局的甜调和近处声响 */
  function backToChoice(){
    clearEndingFx();ended=false;sweet=true;wrong=0;tempoMul=1;
    nearLoop();
    if(!ctx||userPaused)return;
    resume();
    if(bgmPan)bgmPan.pan.setTargetAtTime(-0.25,ctx.currentTime,1);
    if(!playing&&started)play(true);
    else if(playing)bgmGain.gain.setTargetAtTime(1.15,ctx.currentTime,0.8);
  }
  function setMuted(m){
    /* muted 是模块状态，切页/暂停/恢复都不重置；ensure() 建
       master 时也按它取值，静音状态全程保留 */
    muted=m;
    if(master&&ctx){
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(m?0:0.9,ctx.currentTime,0.03);
    }
    ["#snd-toggle","#bgm-mute"].forEach(function(sel){
      var b=$(sel);if(!b)return;
      b.setAttribute("aria-pressed",m?"true":"false");
      b.innerHTML=m?'소리 꺼짐<span class="tr">已静音</span>':'소리 켜짐<span class="tr">声音开着</span>';
    });
  }
  $("#bgm-btn").addEventListener("click",function(){
    if(!started){start();return}
    if(playing){userPaused=true;pause()}
    else{userPaused=false;play()}
  });
  ["#snd-toggle","#bgm-mute"].forEach(function(sel){
    var b=$(sel);if(b)b.addEventListener("click",function(){
      /* 先记静音再启动：ensure() 按 muted 建 master，
         第一次点静音不会先漏一声 BGM 再静下来 */
      setMuted(!muted);
      if(!started)start();
    });
  });
  /* navigation clack only; buttons with their own sound stay quiet here */
  document.addEventListener("click",function(e){
    if(!started||!e.target.closest)return;
    if(e.target.closest(".tabs a,.sites a,.snap-tabs button,#addr-go,#modal-x,#nf-home"))clack();
  });
  /* 捕获阶段先给 BGM 补排满预排窗口，再让按钮/切页的
     处理和渲染去忙——它们卡多久，音乐都不断 */
  document.addEventListener("pointerdown",function(){
    if(started){resume();scheduler()}
  },true);
  document.addEventListener("click",function(){
    if(started)scheduler();
  },true);
  document.addEventListener("keydown",function(){
    if(started)scheduler();
  },true);
  document.addEventListener("visibilitychange",function(){
    if(!ctx)return;
    if(document.hidden){
      var p=null;
      try{p=ctx.suspend()}catch(e){}
      if(p&&p.catch)p.catch(function(){});
    }
    /* 切回来先过名字门，确认前 BGM 不自己响起来；
       确认过则恢复并补排，进度/走音/静音/暂停状态都不动 */
    else if(started&&!(window.__gate&&!window.__gate.isConfirmed()))resume();
  });
  return{start:start,wrong:setWrong,hold:hold,scratch:scratch,breath:breath,
    chime:chime,clack:clack,thud:thud,arp:arp,tear:tear,tick:tick,gnaw:gnaw,rustle:rustle,
    sandTick:sandTick,sand:sand,send:send,lowTone:lowTone,
    finaleMode:finaleMode,cut:cut,ending:ending,backToChoice:backToChoice,
    setMuted:setMuted,__state:function(){return{step:step,wrong:wrong,sweet:sweet,muted:muted,playing:playing,started:started}}};
})()}catch(e){SND=null}
if(!SND){SND={};["start","wrong","hold","scratch","breath","chime","clack","thud","arp","tear","tick","gnaw","rustle","sandTick","sand","send","lowTone","finaleMode","cut","ending","backToChoice","setMuted"].forEach(function(m){SND[m]=function(){}})}
window.SND=SND;

/* ---------- photos: captions say only what is in the picture ---------- */
var DAILY=[
 {id:"tteok",img:"assets/img-17742aed4f4a.jpg",cap:"떡볶이",capZh:"炒年糕",date:"9.05",alt:"纸杯里的炒年糕，筷子夹着",
  desc:"분식집 앞.\n다은이가 또 내 거 뺏어 먹음",descZh:"小吃店门口，\n多恩又抢我的吃"},
 {id:"kimbap",img:"assets/img-a10134bec68c.jpg",cap:"삼각김밥",capZh:"三角饭团",date:"9.06",alt:"桌上的三角饭团和香蕉牛奶",
  desc:"점심. 바나나우유는 다은이 거\n내 거는 어디 갔지",descZh:"午饭。香蕉牛奶是多恩的\n我的去哪了？"},
 {id:"mp3",img:"assets/img-38406521dfc5.jpg",cap:"MP3",date:"9.02",alt:"校服裙上的MP3，手里拿着一只耳机",
  desc:"버스에서.\nTell Me만 계속 듣는 중",descZh:"在公交上。\n一直只听Tell Me"},
 {id:"nametag",img:"assets/img-91edf66bb166.jpg",cap:"명찰",capZh:"名牌",date:"9.06",alt:"校服上别着红领结和黄色名牌",
  desc:"명찰 또 떨어질 뻔\n엄마가 꿰매줌",descZh:"名牌差点又掉了\n妈妈给我缝上了"},
 {id:"desk",img:"assets/img-b419c0c0c11a.jpg",cap:"책상",capZh:"书桌",date:"9.11",alt:"涂满涂鸦的书桌和摊开的笔记本",
  desc:"내 자리. 낙서는 내가 한 거 아님\n…반은 내가 함",descZh:"我的座位。涂鸦不是我画的\n…一半是我画的"},
 {id:"umbrella",img:"assets/img-f9406cc34d80.jpg",cap:"우산",capZh:"雨伞",date:"9.06",alt:"雨天，透明伞下两个人的背影",
  desc:"우산 하나에 둘이 들어감\n어깨 다 젖음ㅠㅠ",descZh:"一把伞挤两个人\n肩膀全湿了ㅠㅠ"},
 {id:"diary",img:"assets/img-643b86cc4d64.jpg",cap:"일기장",capZh:"日记本",date:"9.10",alt:"手写日记本，划掉又擦掉",
  desc:"쓰다 지우고 쓰다 지우고\n결국 아무것도 못 씀",descZh:"写了擦，擦了写\n最后什么都没写成"},
 {id:"gate",img:"assets/img-ccecd608130a.jpg",cap:"야자 끝",capZh:"晚自习结束",date:"11.16",alt:"傍晚的街道，两个穿校服的人的背影。照片下方日期戳 2007.11.16",
  desc:"야자 끝나고 집 가는 길",descZh:"晚自习结束回家的路"},
 {id:"store",img:"assets/img-a9568a0b7b2d.jpg",cap:"편의점",capZh:"便利店",date:"9.12",alt:"手从便利店冰箱里拿香蕉牛奶",
  desc:"11시 편의점\n바나나우유 하나",descZh:"11点的便利店\n一瓶香蕉牛奶"},
 {id:"fridge",img:"assets/img-fe3f5e61d235.jpg",cap:"냉장고 쪽지",capZh:"冰箱便签",date:"9.13",alt:"冰箱上贴的黄色便签",
  desc:"쪽지에 이렇게 써 있다.\n\n지원아,\n밥은 냉장고에 있어요.\n전자레인지에 1분 30초\n데워서 먹어.\n반찬은 김치랑 멸치볶음!\n- 엄마 ♡",
  descZh:"便签上这样写着。\n\n智媛啊，\n饭在冰箱里，\n微波炉热1分30秒\n再吃。\n小菜是泡菜和炒小鱼干！\n- 妈妈 ♡"},
 {id:"diary2",img:"assets/img-ebe956365697.jpg",cap:"일기장",capZh:"日记本",date:"5.17",alt:"写着2007.5.17的日记本页面，贴纸和画",
  desc:"5월 17일 일기.\n다은이랑 하교길에 떡볶이 먹은 날\np.s. 내일 다은이 생일 선물 사줘야지",descZh:"5月17日的日记。\n和多恩放学路上吃炒年糕那天\np.s. 明天要给多恩买生日礼物"},
 {id:"meal",img:"assets/img-6c24e0165d44.jpg",cap:"저녁",capZh:"晚饭",date:"9.20",alt:"托盘上的饭、汤和泡菜，旁边摊着笔记本",
  desc:"저녁. 노트는 옆에 펴놓고\n밥만 먹음",descZh:"晚饭，笔记本摊在旁边\n只顾吃饭"},
 {id:"busstop",img:"assets/img-1e84dee4868b.jpg",cap:"막차",capZh:"末班车",date:"9.13",alt:"夜晚空无一人的公交站，路灯和公寓楼",
  desc:"학원 끝나고 버스 기다리는 중\n아무도 없음",descZh:"补习班下课等公交\n一个人都没有"},
 {id:"bunsik",img:"assets/img-b64cdde0b3d2.jpg",cap:"분식집",capZh:"小吃店",date:"9.05",alt:"小吃店柜台，一大盘炒年糕和鱼饼串，红色塑料凳",
  desc:"떡볶이랑 어묵\n다은이가 어묵 두 개 먹음",descZh:"炒年糕和鱼饼\n多恩吃了两串鱼饼"}
];
var ALBUM=[
 {id:"strip",img:"assets/img-f305a6a8ef31.jpg",cap:"스티커사진 세 장",capZh:"三张大头贴",meta:"2007.09.08",alt:"三格大头贴，两个长发的人",
  desc:"세 장 다 얼굴 가리고 찍음ㅋㅋ\n다은이가 하트 붙임",descZh:"三张都挡着脸拍的ㅋㅋ\n多恩贴了爱心"},
 {id:"group",img:"assets/img-3226eba18877.jpg",cap:"수학여행",capZh:"修学旅行",meta:"2007.05",alt:"能看见山的地方，四个人的背影",
  desc:"뒷모습만 찍자고 한 거 누구야\n한 명은 왜 떨어져 있어",descZh:"谁说只拍背影的\n有一个人怎么离那么远"},
 {id:"old",img:"assets/img-85ec430ef110.jpg",cap:"셀카",capZh:"自拍",meta:"2007.08",alt:"脸颊上贴着星星贴纸的自拍",
  desc:"별 스티커 볼에 붙이고 찍음\n엄마한테 혼남",descZh:"脸颊贴星星贴纸拍的\n被妈妈骂了"},
 {id:"child",img:"assets/img-21ff89a708d4.jpg",cap:"어릴 때",capZh:"小时候",meta:"1997",alt:"1997年的客厅里，小女孩坐在矮桌前写作业，背景里开着一扇黑着的房门",
  desc:"어릴 때 사진.\n숙제하는 중.",descZh:"小时候的照片，\n在写作业。"},
 {id:"mirror",img:"assets/img-77eea92f9a6f.jpg",cap:"거울 셀카",capZh:"镜子自拍",meta:"2007.09.31",alt:"昏暗房间里对着镜子看粉色翻盖手机，中分长发，笑得很整齐",
  desc:"거울 셀카 연습\n웃는 연습도 같이",descZh:"对着镜子练自拍\n顺便练怎么笑"},
 {id:"poster",img:"assets/img-7f1f9fa9627c.jpg",cap:"내 방 벽",capZh:"我的房间墙",meta:"2007.09",alt:"墙上的海报、星星贴纸和台灯",
  desc:"포스터 옆에 별 스티커\n붙이다 벽지 찢어짐",descZh:"海报旁边贴星星贴纸，\n贴的时候把墙纸撕破了"},
 {id:"norae",img:"assets/img-91c87639d27d.jpg",cap:"노래방",capZh:"KTV",meta:"2007.09.02",alt:"KTV包房，桌上有麦克风和罐装饮料",
  desc:"Tell Me 다섯 번 부른 날\n마이크에 별 붙어 있음ㅋㅋ",descZh:"唱了五遍Tell Me那天\n麦克风上贴着星星ㅋㅋ"},
 {id:"ktv",img:"assets/img-05886b40bfd6.jpg",cap:"셋이서 노래방",capZh:"三个人去KTV",meta:"2007.09.02",alt:"三个女生在KTV沙发上比剪刀手，中间中分长发的是智媛",
  desc:"가운데가 나ㅋㅋ Tell Me 또 불렀다\n다은이 목소리 큼",descZh:"中间是我ㅋㅋ 又唱了Tell Me\n多恩声音好大"},
 {id:"hall",img:"assets/img-375200dfe654.jpg",cap:"학원 복도",capZh:"补习班走廊",meta:"2007.09.11",alt:"补习班走廊，饮水机旁边堆着书包",
  desc:"쉬는 시간 복도\n가방은 다 바닥에",descZh:"课间休息的走廊\n书包全扔在地上"},
 {id:"bus",img:"assets/img-8d2c21fffbb1.jpg",cap:"비 오는 버스",capZh:"下雨的公交",meta:"2007.09.12",alt:"雨夜的公交车窗，起雾的玻璃上画着星星",
  desc:"학원 끝나고 버스\n창에 별 그렸다",descZh:"补习班下课坐公交\n在车窗雾气上画了星星"},
 {id:"mydesk",img:"assets/img-6f86e41a5052.jpg",cap:"내 책상",capZh:"我的书桌",meta:"2007.09.13",alt:"书桌上有笔记本、粉色手机和香蕉牛奶",
  desc:"숙제하다 찍음\n노트만 펴놓고 딴짓",descZh:"写作业时拍的\n笔记本摊着，人走神了"},
 {id:"seat",img:"assets/img-3a9833c60b94.jpg",cap:"내 자리",capZh:"我的座位",meta:"2007.09.17",alt:"书桌前的空椅子，椅面上有白色耳机",
  desc:"공부하다 잠깐 쉼\n이어폰은 의자에",descZh:"学习中休息一下\n耳机放椅子上了"},
 {id:"chair",img:"assets/img-5a3341f64523.jpg",cap:"지운 사진",capZh:"删掉的照片",meta:"2007.09.19",file:"del_0247.jpg",alt:"昏暗的房间，空椅子和亮着的电脑",
  desc:"의자만 찍혔다\n지웠는데 남아 있음\n파일명은 내가 안 지었다",descZh:"只拍到椅子\n删了，还在\n文件名不是我改的"},
 {id:"phone",img:"assets/img-9903e9649d1e.jpg",cap:"휴대폰",capZh:"手机",meta:"2007.09",alt:"花被子上的粉色翻盖手机、校服裙和发圈",
  desc:"폰 바꿨다. 분홍색\n다은이가 자기랑 똑같다고 함",descZh:"换手机了，粉色的\n多恩说跟她的一模一样"},
 {id:"nightdesk",img:"assets/img-f185a4cb95a8.jpg",cap:"새벽 책상",capZh:"凌晨的书桌",meta:"2007.09.13",alt:"深夜的书桌，CRT显示器亮着，堆着课本和一杯泡面",
  desc:"새벽 1시 책상\n컴퓨터만 켜놓고 멍때림",descZh:"凌晨1点的书桌，\n电脑开着，人发呆"},
 {id:"diarynight",img:"assets/img-d20568240848.jpg",cap:"일기 쓰는 밤",capZh:"写日记的夜晚",meta:"2007.09.10",alt:"台灯下摊开的手写日记本，旁边是粉色翻盖手机，字太小看不清",
  desc:"일기 쓰는 중\n글씨는 작아서 안 읽힘",descZh:"写日记中\n字太小，看不清"}
];
function fileName(p){
  if(p.file)return p.file;
  var d=p.meta||p.date||"",m;
  if(m=/^(\d{4})\.(\d{2})\.(\d{2})/.exec(d))return "IMG_"+m[1]+m[2]+m[3]+".jpg";
  if(m=/^(\d{4})\.(\d{2})/.exec(d))return "IMG_"+m[1]+m[2]+"01.jpg";
  if(m=/^(\d{4})$/.exec(d))return "IMG_"+m[1]+".jpg";
  if(m=/^(\d{1,2})\.(\d{2})/.exec(d))return "IMG_2007"+("0"+m[1]).slice(-2)+m[2]+".jpg";
  return "IMG_20070920.jpg";
}
function openPhoto(p){
  $("#modal-title").innerHTML=esc(p.cap)+tr(p.capZh);
  $("#modal-meta").textContent=p.date||p.meta||"";
  var mf=$("#modal-file");
  mf.innerHTML='파일명'+tr("文件名")+' '+esc(fileName(p));
  mf.className="file"+(p.file?" odd":"");
  if(p.id==="chair"&&!flags.fname){flags.fname=true;SND.tick();SND.wrong(0.75);bump();setTimeout(function(){if(allOtherDone()&&flags.posted)$("#overlay").classList.remove("show");maybeFinale()},500)}
  var photoBM={fridge:"momnotes",strip:"stickershop",norae:"karaoke",ktv:"karaoke",
    mp3:"playlist",tteok:"bunsik",bunsik:"bunsik",busstop:"bus",bus:"bus",umbrella:"weather"};
  if(photoBM[p.id])addBookmark(photoBM[p.id]);
  var im=$("#modal-img");im.src=p.img;im.alt=p.alt;
  $("#modal-desc").innerHTML=esc(p.desc)+trB(p.descZh);
  $("#overlay").classList.add("show");$("#modal-x").focus();
}
safe(function(){
$("#modal-x").addEventListener("click",function(){$("#overlay").classList.remove("show")});
$("#overlay").addEventListener("click",function(e){if(e.target===this)this.classList.remove("show")});
document.addEventListener("keydown",function(e){if(e.key==="Escape")$("#overlay").classList.remove("show")});
});

safe(function(){
var dg=$("#daily-grid");
DAILY.forEach(function(p){
  var b=document.createElement("button");b.className="thumb";
  b.innerHTML='<img src="'+p.img+'" alt="'+esc(p.alt)+'"><span>'+esc(p.cap)+tr(p.capZh)+' · '+p.date+'</span>';
  b.addEventListener("click",function(){openPhoto(p)});
  dg.appendChild(b);
});
var ag=$("#album-grid");
ALBUM.forEach(function(p){
  var b=document.createElement("button");b.className="photo";
  b.innerHTML='<img src="'+p.img+'" alt="'+esc(p.alt)+'"><span class="cap">'+esc(p.cap)+tr(p.capZh)+'</span><span class="meta">'+p.meta+'</span>';
  b.addEventListener("click",function(){openPhoto(p)});
  ag.appendChild(b);
});
});

/* ---------- sticker drag ---------- */
safe(function(){
  var st=$("#sticker"),snap=$("#snap"),drag=null;
  function done(){
    if(flags.sticker)return;flags.sticker=true;SND.tear();SND.wrong(0.22);
    st.classList.add("fallen");
    st.style.transform="translate(14px,240px) rotate(-48deg)";st.style.opacity=".45";
    $("#drag-tip").innerHTML='스티커 떨어졌다'+tr("贴纸掉了");
    bump();addBookmark("stickershop");maybeFinale();
  }
  st.addEventListener("pointerdown",function(e){
    drag={x:e.clientX,y:e.clientY,moved:false};
    st.setPointerCapture(e.pointerId);e.preventDefault();
  });
  st.addEventListener("pointermove",function(e){
    if(!drag||flags.sticker)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>6)drag.moved=true;
    st.style.transform="translate("+dx+"px,"+dy+"px) rotate("+(dx/8)+"deg)";
    if(Math.hypot(dx,dy)>78){drag=null;done()}
  });
  st.addEventListener("pointerup",function(){
    if(!drag)return;
    if(!drag.moved&&!flags.sticker)done(); /* tap / keyboard */
    else if(!flags.sticker)st.style.transform="";
    drag=null;
  });
  st.addEventListener("click",function(e){if(e.detail===0)done()});
});

/* ---------- room corner: two quiet hotspots ---------- */
safe(function(){
  var note=$("#corner-note"),found={};
  function hit(key,kr,zh){
    return function(){
      this.classList.add("found");
      if(key==="hole")SND.scratch(0.7);else SND.tick();
      note.innerHTML=esc(kr)+tr(zh);
      if(!found[key]){found[key]=true;bump()}
      if(found.hole&&found.tin&&!found.told){
        found.told=true;
        setTimeout(function(){guide("r-corner","구석은 보지 마. …거긴 원래 조용했어.","角落别看。…那里原来很安静。")},1800);
      }
    };
  }
  $("#hot-hole").addEventListener("click",hit("hole","구멍이 있다. 안은 안 보인다. 밤에 여기서 소리가 났다.","有个洞。里面看不见。夜里这里传出过声音。"));
  $("#hot-tin").addEventListener("click",hit("tin","깡통은 비어 있다. 손톱은 구멍 쪽으로 흩어져 있다.","铁盒是空的。指甲屑散向洞口那边。"));
});

/* ---------- diary ----------
   One delegated listener for every entry head, present and future
   (static list, secret section, appended older entries, daeun, extra
   sites). Per-element binding double-bound the main list when the older
   entries were appended, so those entries toggled twice per click and
   looked dead. bindEntries() below must therefore never add listeners. */
document.addEventListener("click",function(e){
  var h=e.target.closest?e.target.closest(".entry-head"):null;
  if(!h)return;
  var entry=h.closest(".entry")||h.parentElement;
  var open=entry.classList.toggle("open");
  h.setAttribute("aria-expanded",open?"true":"false");
});
$$(".entry-head").forEach(function(h){h.type="button";h.setAttribute("aria-expanded","false")});
/* 锁定日记（智媛 0915 / 多恩 0518）只在本次会话内解锁：
   解锁标记只进 sessionStorage，绝不进 localStorage——存档里只有名字
   和头像，带不走日记。每个新会话两处都重新上锁、重新输密码；
   本会话内刷新、站内跳转、切后台回来不用重输。
   applyDiaryLocks 在载入和 pageshow（保活/bfcache 恢复）时按会话标记
   强制对齐显隐：恢复出来的旧 DOM 就算还开着，新会话也立刻重新锁上，
   密码框一并清空。公开条目不受影响，照常直接看。 */
function diarySessionUnlocked(k){return sessionUnlocked(k)}
function markDiaryUnlocked(k){markSessionUnlocked(k)}
function applyDiaryLocks(){
  var j=diarySessionUnlocked("diary"),d=diarySessionUnlocked("daeun");
  $("#lockbox").hidden=j;$("#diary-secret").hidden=!j;
  $("#daeun-lock").hidden=d;$("#daeun-diary-secret").hidden=!d;
  var dl=$("#daeun-links");if(dl)dl.hidden=!d;
  if(j)flags.diary=true;
  if(d)flags.daeun=true;
  if(!j)$("#pw").value="";
  if(!d)$("#daeun-pw").value="";
  applyDiscovery();
}
applyDiaryLocks();
window.addEventListener("pageshow",function(){
  applyDiaryLocks();applyPhoneLock();applyNateonLock();applyDiscovery();
  /* 保活恢复出后期页但会话锁已清：回到可达层，不跳开头 */
  var cur=document.querySelector(".page.active");
  if(cur&&window.__gate&&window.__gate.isConfirmed()){
    var id=cur.id.replace("page-","");
    if(!accessFor(id).ok)goto(accessFor(id).redirect||"home");
  }
});
function tryPw(){
  var v=$("#pw").value.replace(/\D/g,"");
  if(v==="0915"||v==="915"||v==="20070915"){
    flags.diary=true;markDiaryUnlocked("diary");SND.arp(76);SND.wrong(0.35);
    $("#lockbox").hidden=true;$("#diary-secret").hidden=false;
    /* draft sits first in the secret section; open it on unlock so it
       cannot be missed under the neat entries */
    var draft=$("#diary-secret .entry");
    if(draft){draft.classList.add("open");
      var dh=draft.querySelector(".entry-head");if(dh)dh.setAttribute("aria-expanded","true");
      setTimeout(function(){draft.scrollIntoView({block:"start"})},60);}
    bump();markNew("mine");applyDiscovery();maybeFinale();
  }else{
    SND.thud();
    var box=$("#lockbox");box.classList.remove("shake");void box.offsetWidth;box.classList.add("shake");
    if(v==="0327"||v==="327")setMsg("#pw-msg","생일 아니야. 쉬고 싶었던 날.","不是生日。是她想休息的那天。");
    else if(v==="0914"||v==="914")setMsg("#pw-msg","그날은 답이 끊긴 날이야.","那天是她断联的日子。");
    else if(v)setMsg("#pw-msg","아니야.","不对。");else setMsg("#pw-msg","네 자리.","四个数字。");
  }
}
$("#pw-btn").addEventListener("click",tryPw);
$("#pw").addEventListener("keydown",function(e){if(e.key==="Enter")tryPw()});

/* ---------- locked folder: appears in the album only after the
   draft page has been seen. Password is the night it first came:
   2007.09.14, the night Jiwon cut her nails and asked it to live
   one day for her. The two practice photos inside are separated
   by ordinary ones so neither scare gives the other away. ---------- */
function revealVault(){
  var v=$("#vault");
  if(!v)return;
  var jump=$("#album-jump");if(jump)jump.hidden=false;
  if(!v.hidden)return;
  v.hidden=false;markNew("album");
}
function tryVaultPw(){
  var v=$("#vault-pw").value.replace(/\D/g,"");
  if(v==="0914"||v==="914"||v==="20070914"){
    if(flags.vault)return;
    flags.vault=true;SND.arp(69);SND.wrong(0.8);pollute(1);
    setTimeout(function(){SND.breath(0.7)},700);
    $("#vault-lock").hidden=true;$("#vault-body").hidden=false;
    /* start at the top of the folder; the photos are met in order */
    setTimeout(function(){$("#vault").scrollIntoView({block:"start"})},30);
    bump();maybeFinale();
  }else{
    SND.thud();
    var box=$("#vault");box.classList.remove("shake");void box.offsetWidth;box.classList.add("shake");
    if(v==="0327"||v==="327")setMsg("#vault-msg","지원이 생일 아니야.","不是智媛的生日。");
    else if(v==="0915"||v==="915")setMsg("#vault-msg","쉬는 날 아니야. 그 전날 밤.","不是休息那天。是前一晚。");
    else if(v==="0518"||v==="518")setMsg("#vault-msg","다은이 아니야.","不是多恩。");
    else if(v==="0247")setMsg("#vault-msg","그건 파일명.","那是文件名。");
    else if(v)setMsg("#vault-msg","아니야.","不对。");else setMsg("#vault-msg","네 자리.","四个数字。");
  }
}
$("#vault-btn").addEventListener("click",tryVaultPw);
$("#vault-pw").addEventListener("keydown",function(e){if(e.key==="Enter")tryVaultPw()});


/* ---------- 我的房间抽屉：私密日记之后，智媛的手机在里面 ---------- */
var drawerOpened=false;
function updateDrawer(){
  var btn=$("#drawer-phone"),note=$("#drawer-note");
  if(!btn||!note)return;
  if(stageLevel()>=1){
    btn.hidden=!drawerOpened;
    if(drawerOpened)note.innerHTML=esc("서랍 안에 분홍색 휴대폰이 있어요. 지원이 거예요.")
      +trB("抽屉里有一部粉色手机。是智媛的。");
  }else{
    btn.hidden=true;
    if(drawerOpened)note.innerHTML=esc("양말이랑 충전기, 다 쓴 연습장.")
      +trB("袜子、充电器，还有用完的练习本。");
  }
}
safe(function(){
  var b=$("#drawer-btn"),ph=$("#drawer-phone");
  if(b)b.addEventListener("click",function(){
    drawerOpened=true;SND.tick();updateDrawer();
    if(stageLevel()>=1&&ph)ph.focus();
  });
  if(ph)ph.addEventListener("click",function(){
    addBookmark("sms");goto("sms");
  });
  updateDrawer();
});

/* ---------- 智媛的手机：PIN 是生日 0327，本会话解锁 ---------- */
function applyPhoneLock(){
  var open=sessionUnlocked("phone");
  var lock=$("#sms-lock"),phone=$("#sms-phone");
  if(lock)lock.hidden=open;
  if(phone)phone.hidden=!open;
  if(!open){var pin=$("#sms-pin");if(pin)pin.value=""}
}
safe(function(){
  function tryPin(){
    var v=$("#sms-pin").value.replace(/\D/g,"");
    if(v==="0327"||v==="327"||v==="19900327"){
      markSessionUnlocked("phone");SND.arp(74);SND.wrong(0.3);
      applyPhoneLock();addBookmark("messages");applyDiscovery();bump();
    }else{
      SND.thud();
      var box=$("#sms-lock");box.classList.remove("shake");void box.offsetWidth;box.classList.add("shake");
      if(v==="0915"||v==="915")setMsg("#sms-pin-msg","쉬는 날 아니야. 생일.","不是休息那天。是生日。");
      else if(v==="0518"||v==="518")setMsg("#sms-pin-msg","다은이 아니야.","不是多恩的。");
      else if(v==="0914"||v==="914")setMsg("#sms-pin-msg","그날 아니야.","不是那天。");
      else if(v)setMsg("#sms-pin-msg","비밀번호가 틀렸어요.","密码不对。");
      else setMsg("#sms-pin-msg","네 자리.","四个数字。");
    }
  }
  var btn=$("#sms-pin-btn"),pin=$("#sms-pin");
  if(btn)btn.addEventListener("click",tryPin);
  if(pin)pin.addEventListener("keydown",function(e){if(e.key==="Enter")tryPin()});
  applyPhoneLock();
});

/* ---------- 聊天On：要登录，本会话保留；未登录只见登录框 ---------- */
function applyNateonLock(){
  var open=sessionUnlocked("nateon");
  var login=$("#nateon-login"),body=$("#nateon-body"),sub=$("#nateon-sub");
  if(login)login.hidden=open;
  if(body)body.hidden=!open;
  if(sub)sub.innerHTML=open
    ?esc("지원이 계정으로 로그인돼 있어요")+tr("登录的是智媛的账号")
    :esc("로그인해주세요")+tr("请登录");
  if(!open){var pw=$("#nateon-pw");if(pw)pw.value=""}
}
safe(function(){
  var form=$("#nateon-login");
  if(form)form.addEventListener("submit",function(e){
    e.preventDefault();
    var id=$("#nateon-id").value.trim().toLowerCase();
    var pw=$("#nateon-pw").value.trim().toLowerCase().replace(/[\s_-]/g,"");
    if(id!=="j1won_0327"){
      SND.thud();setMsg("#nateon-login-msg","아이디가 틀렸어요.","账号不对。");
      form.classList.remove("shake");void form.offsetWidth;form.classList.add("shake");return;
    }
    if(pw==="tellme0915"||pw==="tellme915"){
      markSessionUnlocked("nateon");SND.arp(76);SND.wrong(0.35);
      applyNateonLock();applyDiscovery();bump();
      toast("로그인됐어요.","登录成功。");
      return;
    }
    SND.thud();form.classList.remove("shake");void form.offsetWidth;form.classList.add("shake");
    if(pw==="tellme0327"||pw==="tellme327")
      setMsg("#nateon-login-msg","노래는 맞는데, 날짜가 아니야.","歌对了，日期不对。");
    else if(pw==="tellme")
      setMsg("#nateon-login-msg","노래 제목만으로는 안 돼요.","只有歌名不行。");
    else if(pw==="0915"||pw==="915")
      setMsg("#nateon-login-msg","날짜만으로는 안 돼요.","只有日期不行。");
    else if(pw)setMsg("#nateon-login-msg","비밀번호가 틀렸어요.","密码不对。");
    else setMsg("#nateon-login-msg","비밀번호를 입력하세요.","输入密码。");
  });
  applyNateonLock();
});

/* ---------- wipe the foggy photo ---------- */
safe(function(){
  var stage=$("#wipe-stage"),cv=$("#wipe-canvas"),ctx=cv.getContext("2d"),
      img=stage.querySelector("img"),hint=$("#wipe-hint"),btn=$("#wipe-btn");
  var wiping=false,last=null,checks=0,fogReady=false,sweeping=false;
  var THRESH=0.22; /* 擦开约两成多就整张揭示 */
  function radius(){return Math.max(40,cv.width*0.11)}
  function drawFog(){
    /* 浅色水汽，擦开的地方和没擦的地方一眼能分清 */
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="rgba(198,210,214,.95)";ctx.fillRect(0,0,cv.width,cv.height);
    for(var i=0;i<1100;i++){
      ctx.fillStyle="rgba(255,255,255,"+(Math.random()*.35)+")";
      ctx.beginPath();ctx.arc(Math.random()*cv.width,Math.random()*cv.height,Math.random()*2.4+.4,0,7);ctx.fill();
    }
    for(var j=0;j<260;j++){
      ctx.fillStyle="rgba(120,140,148,"+(Math.random()*.25)+")";
      ctx.beginPath();ctx.arc(Math.random()*cv.width,Math.random()*cv.height,Math.random()*3+.6,0,7);ctx.fill();
    }
    /* 雾面上有人用手指写过字：笔画处雾被抹薄，底下透出来 */
    ctx.save();
    ctx.translate(cv.width*.5,cv.height*.29);ctx.rotate(-.06);
    ctx.globalCompositeOperation="destination-out";
    ctx.textAlign="center";ctx.textBaseline="middle";
    var fs=Math.round(cv.width*.145);
    ctx.font="700 "+fs+"px 'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
    ctx.fillStyle="rgba(0,0,0,.6)";
    ctx.fillText("닦지 마",0,0);
    ctx.fillStyle="rgba(0,0,0,.35)";
    ctx.fillText("닦지 마",2,2);
    /* 笔画往下淌的水痕 */
    ctx.strokeStyle="rgba(0,0,0,.3)";ctx.lineCap="round";
    ctx.lineWidth=Math.max(2,cv.width*.007);
    [-.3,-.08,.16,.34].forEach(function(k){
      ctx.beginPath();ctx.moveTo(cv.width*k,fs*.38);
      ctx.lineTo(cv.width*k+3,fs*(.95+Math.abs(k)));ctx.stroke();
    });
    ctx.restore();
    /* 右下角四道指腹拖过的痕 */
    ctx.globalCompositeOperation="destination-out";
    ctx.strokeStyle="rgba(0,0,0,.38)";ctx.lineCap="round";
    ctx.lineWidth=Math.max(7,cv.width*.022);
    for(var f=0;f<4;f++){
      ctx.beginPath();
      ctx.moveTo(cv.width*(.66+f*.055),cv.height*.9);
      ctx.quadraticCurveTo(cv.width*(.72+f*.055),cv.height*.82,
        cv.width*(.8+f*.05),cv.height*.76);
      ctx.stroke();
    }
    ctx.globalCompositeOperation="source-over";
  }
  function size(){
    if(flags.wipe)return;
    var r=stage.getBoundingClientRect();
    if(r.width<10||r.height<10)return; /* 相册页隐藏时没尺寸，等显示了再画雾 */
    var w=Math.round(r.width),h=Math.round(r.height);
    if(fogReady&&cv.width===w&&cv.height===h)return;
    var keep=null;
    if(fogReady){ /* 只保留真正画过雾的画布，默认的透明画布不算 */
      keep=document.createElement("canvas");keep.width=cv.width;keep.height=cv.height;
      keep.getContext("2d").drawImage(cv,0,0);
    }
    cv.width=w;cv.height=h;
    if(keep)ctx.drawImage(keep,0,0,w,h);else drawFog();
    fogReady=true;
  }
  function erase(x,y,r){
    ctx.globalCompositeOperation="destination-out";
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
    ctx.globalCompositeOperation="source-over";
  }
  function eraseLine(a,b,r){
    var dx=b.x-a.x,dy=b.y-a.y,dist=Math.sqrt(dx*dx+dy*dy),
        steps=Math.max(1,Math.ceil(dist/(r/3)));
    for(var i=0;i<=steps;i++)erase(a.x+dx*i/steps,a.y+dy*i/steps,r);
  }
  /* 文字跳脸：擦开后只来一次。原创文字画面，只借节奏——
     黑屏停顿 -> 短句重复、越叠越快 -> 突然安静 -> 大字爆发贴脸。
     全屏黑底白/红/黄宋体，乱码叠字，闪屏，低音，贴脸停留更久。
     默认触发无开关；爆发后点一下可跳过，不挡死操作。 */
  function showTextFace(done){
    var box=$("#textface"),inner=$("#tf-inner");
    var words=[
      ["别擦。",""],
      ["别擦，别擦。","white"],
      ["닦지 마。","red"],
      ["别擦，닦지 마。","white"],
      ["닦지마닦지마别擦","long red"],
      ["别擦别擦别擦别擦","long"],
      ["닦지 마 닦지 마 닦지 마","long white"]];
    var garble="",GG="지원다은방명록이름손톱새벽글씨닦지마닦았네别擦你了";
    for(var gi=0;gi<1800;gi++)garble+=GG[Math.floor(Math.random()*GG.length)]
      +(gi%41===40?"\n":"");
    var html='<div class="tf-garble" aria-hidden="true"></div>';
    for(var i=0;i<words.length;i++){
      html+='<div class="tf-line '+words[i][1]
        +(i===4?" shift":i===6?" shift2":"")+'">'
        +(i>=3?'<span class="ghost">닦지 마, 닦지 마.</span>':"")
        +(i>=5?'<span class="ghost2">别擦，别擦。</span>':"")
        +words[i][0]+"</div>";
    }
    html+='<div class="tf-line tf-final">你擦了。</div>';
    inner.innerHTML=html;
    inner.querySelector(".tf-garble").textContent=garble;
    box.hidden=false;box.classList.add("show");
    var lines=inner.querySelectorAll(".tf-line"),timers=[],finished=false,armed=false;
    function finish(){
      if(finished)return;finished=true;
      timers.forEach(clearTimeout);
      box.classList.remove("show");box.classList.remove("flash");box.hidden=true;
      box.onclick=null;
      if(done)done();
    }
    /* 前段误触不跳过，爆发贴脸后点一下走，不挡死 */
    box.onclick=function(){if(armed)finish()};
    /* 节奏: 静默 -> 重复加速 -> 停顿 -> 爆发 */
    var beats=reduce?[80,200,320,440,560,680,800,1100]
      :[650,1150,1550,1900,2180,2420,2640,3450];
    lines.forEach(function(el,i){
      timers.push(setTimeout(function(){
        el.classList.add("on");
        if(i===lines.length-1){
          armed=true;
          if(!reduce)box.classList.add("flash");
          SND.lowTone();SND.scratch(0.65);
          setTimeout(function(){SND.breath(0.9)},420);
          setTimeout(function(){SND.lowTone()},900);
        }else if(i===0){SND.lowTone()}
        else SND.sandTick();
      },beats[i]));
    });
    timers.push(setTimeout(finish,reduce?2400:3450+2900));
  }
  /* 雾字回来：别擦，变成了你擦了 */
  function fogWord(){
    if(!fogReady)return;
    ctx.clearRect(0,0,cv.width,cv.height);
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="rgba(198,210,214,.88)";
    ctx.fillRect(0,0,cv.width,cv.height*.46);
    for(var i=0;i<500;i++){
      ctx.fillStyle="rgba(255,255,255,"+(Math.random()*.3)+")";
      ctx.beginPath();ctx.arc(Math.random()*cv.width,Math.random()*cv.height*.46,Math.random()*2.2+.4,0,7);ctx.fill();
    }
    ctx.save();
    ctx.translate(cv.width*.5,cv.height*.24);ctx.rotate(-.06);
    ctx.globalCompositeOperation="destination-out";
    ctx.textAlign="center";ctx.textBaseline="middle";
    var fs=Math.round(cv.width*.15);
    ctx.font="700 "+fs+"px 'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
    ctx.fillStyle="rgba(0,0,0,.85)";
    ctx.fillText("닦았네",0,0);
    ctx.strokeStyle="rgba(0,0,0,.4)";ctx.lineCap="round";
    ctx.lineWidth=Math.max(2,cv.width*.007);
    [-.26,-.05,.18,.36].forEach(function(k){
      ctx.beginPath();ctx.moveTo(cv.width*k,fs*.4);
      ctx.lineTo(cv.width*k+3,fs*(1+Math.abs(k)));ctx.stroke();
    });
    ctx.restore();
    ctx.globalCompositeOperation="source-over";
    cv.style.opacity="1";
  }
  function complete(){
    if(flags.wipe)return;
    flags.wipe=true;SND.wrong(0.55);SND.hold(0.95);pollute(2);
    setTimeout(function(){SND.breath(0.9)},520);
    stage.classList.add("revealed");
    cv.style.opacity="0";cv.style.pointerEvents="none";
    btn.disabled=true;btn.textContent="닦았어（擦开了）";
    hint.textContent="의자는 비어 있는데, 눌린 자국이 그대로야. 벽에는 손자국뿐이야 · 椅子空着，可座垫还凹着，像刚有人坐过；墙上全是手印和指头拖过的痕";
    img.alt="擦开雾后的新自拍：空椅子在中间，座垫凹下去像刚有人坐过，椅子背后的墙上全是手印和手指拖痕，画面右边缘是模糊的半张脸";
    bump();
    setTimeout(function(){
      showTextFace(function(){
        fogWord();
        hint.textContent="닦았네 · 你擦了。의자는 비어 있는데, 눌린 자국이 그대로야 · 椅子空着，可座垫还凹着，墙上全是手印";
        toast("닦았네.","你擦了。");
        maybeFinale();
      });
    },1000);
  }
  function measure(){
    if(flags.wipe||!fogReady)return 0;
    try{
      var d=ctx.getImageData(0,0,cv.width,cv.height).data,clear=0,total=0;
      for(var i=3;i<d.length;i+=64){total++;if(d[i]<40)clear++}
      var ratio=total?clear/total:0;
      if(ratio>=THRESH)complete();
      else if(ratio>0.015)
        hint.textContent="조금씩 보여… "+Math.round(ratio*100)+"% · 慢慢能看见了… "+Math.round(ratio*100)+"%（擦到约22%整张打开）";
      return ratio;
    }catch(e){return 0}
  }
  function pos(e){var r=cv.getBoundingClientRect();
    return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}}
  cv.addEventListener("pointerdown",function(e){
    size();if(!fogReady||flags.wipe)return;
    wiping=true;last=pos(e);erase(last.x,last.y,radius());
    try{cv.setPointerCapture(e.pointerId)}catch(err){}
    e.preventDefault();
  });
  cv.addEventListener("pointermove",function(e){
    if(!wiping||flags.wipe)return;
    var evs=(e.getCoalescedEvents?e.getCoalescedEvents():null);
    if(!evs||!evs.length)evs=[e];
    SND.sandTick();
    for(var i=0;i<evs.length;i++){var p=pos(evs[i]);eraseLine(last,p,radius());last=p}
    if(++checks%4===0)measure();
    e.preventDefault();
  });
  function stopWipe(){if(wiping){wiping=false;last=null;measure()}}
  cv.addEventListener("pointerup",stopWipe);
  cv.addEventListener("pointercancel",stopWipe);
  btn.addEventListener("click",function(){
    if(flags.wipe||sweeping)return;
    size();
    if(!fogReady){complete();return} /* 尺寸实在拿不到也别让按钮装死 */
    sweeping=true;btn.disabled=true;SND.sand(1100);btn.textContent="닦는 중…（擦着呢…）";
    var r=radius()*1.2,y=r*0.55,dir=1;
    function sweepRow(){
      var a={x:dir>0?0:cv.width,y:y},b={x:dir>0?cv.width:0,y:y};
      eraseLine(a,b,r);dir*=-1;y+=r*1.15;
      if(y>cv.height+r){sweeping=false;complete();return}
      if(reduce)sweepRow();else setTimeout(sweepRow,70);
    }
    sweepRow();
  });
  if(img.complete)size();else img.addEventListener("load",size);
  window.addEventListener("resize",size);
  $$(".tabs a").forEach(function(b){b.addEventListener("click",function(){
    if(b.getAttribute("data-tab")==="album")setTimeout(size,30)})});
  if(window.IntersectionObserver){
    new IntersectionObserver(function(es){
      if(es[0].isIntersecting)size();
    }).observe(stage);
  }
});

/* ---------- rotate the practice selfie (Thatcher effect) ----------
   照片本来就是倒置传上来的：倒着看，眼睛和嘴巴的朝向恰好正常，
   笑得很乖；转正了才发现眼睛、嘴巴各自上下翻转着。 */
safe(function(){
  var stage=$("#rot-stage"),img=$("#rot-img"),btn=$("#rot-btn"),note=$("#rot-note");
  var angle=180,dragging=false,startPointer=0,startAngle=0,seen=false;
  function upright(){return ((Math.round(angle/180)%2)+2)%2===0}
  function apply(){
    var s=1-0.22*Math.abs(Math.sin(angle*Math.PI/180));
    img.style.transform="rotate("+angle+"deg) scale("+s+")";
    btn.setAttribute("aria-pressed",upright()?"true":"false");
  }
  function reveal(){
    if(!upright())return;
    SND.hold(0.6);setTimeout(function(){SND.breath(0.6)},420);
    if(seen)return;seen=true;flags.rot=true;pollute(2);
    note.innerHTML="방금 웃고 있었는데<span class=\"tr\">刚才明明在笑</span>";
    note.style.color="#a06a7a";
    img.alt="转正后的自拍：眼睛和嘴巴各自上下翻转，倒着看时却笑得很正常";
    bump();setTimeout(maybeFinale,1800); /* let it land before anything else happens */
  }
  btn.addEventListener("click",function(){angle+=180;apply();reveal()});
  function pointerAngle(e){
    var r=stage.getBoundingClientRect();
    return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI;
  }
  stage.addEventListener("pointerdown",function(e){
    dragging=true;startPointer=pointerAngle(e);startAngle=angle;
    stage.classList.add("dragging");
    try{stage.setPointerCapture(e.pointerId)}catch(err){}
    e.preventDefault();
  });
  stage.addEventListener("pointermove",function(e){
    if(!dragging)return;
    var d=pointerAngle(e)-startPointer;
    while(d>180)d-=360;while(d<-180)d+=360;
    angle=startAngle+d;apply();e.preventDefault();
  });
  function stopDrag(){
    if(!dragging)return;
    dragging=false;stage.classList.remove("dragging");
    angle=Math.round(angle/180)*180;apply();reveal();
  }
  stage.addEventListener("pointerup",stopDrag);
  stage.addEventListener("pointercancel",stopDrag);
  apply();
});

/* ---------- guestbook ---------- */
var GB=[
 {who:"민재",whoZh:"民宰",when:"9.05",txt:"노트 빌려줘ㅠㅠ 내일 검사래",txtZh:"借我笔记ㅠㅠ 明天要检查"},
 {who:"지원",whoZh:"智媛",when:"9.05",txt:"ㅇㅇ 가방에 있어. 떡볶이 사면 빌려줌ㅋㅋ",txtZh:"嗯嗯，在书包里。请我吃炒年糕就借你ㅋㅋ",reply:true},
 {who:"민재",whoZh:"民宰",when:"9.06",txt:"민재은행 도토리 빚 장부: 지원이 30개, 다은이 50개. 이자는 떡볶이로 받음",txtZh:"民宰银行橡子账本：智媛欠30个，多恩欠50个，利息用炒年糕收"},
 {who:"다은",whoZh:"多恩",when:"9.06",txt:"은행장님, 지원이 빚은 내가 떡볶이로 갚을게요ㅋㅋ (은행장님인데 은행장님이라고 씀)",txtZh:"行长，智媛的债我用炒年糕替她还ㅋㅋ（“行长”还写错了一个字）"},
 {who:"지원",whoZh:"智媛",when:"9.07",txt:"나 안 졸려. 춤 연습하면 잠 깨. Tell Me 다 외웠어ㅋㅋ",txtZh:"我不困。练舞就不困了。Tell Me我全背下来了ㅋㅋ",reply:true},
 {who:"익명",whoZh:"匿名",when:"9.07",ip:"121.**.**.08",time:"21:03",pick:"a1",txt:"놀러왔어요~ 일촌 신청했어요",txtZh:"来玩啦~ 申请加一寸了"},
 {who:"민재",whoZh:"民宰",when:"9.15",txt:"모의고사 잘 봤어? 떡볶이 다은이가 산대",txtZh:"考得怎么样？炒年糕多恩说她请"},
 {who:"익명",whoZh:"匿名",when:"9.15",ip:"59.**.**.15",time:"18:22",pick:"a2",txt:"놀러왔어요~ 새 글 언제 올라와요",txtZh:"来玩啦~ 新帖子什么时候发"},
 {who:"지나가는길",whoZh:"路过的",when:"9.16",ip:"211.234.**.47",time:"02:47",pick:"c1",txt:"놀러왔어요ㅋㅋ 일촌 신청했어요~",txtZh:"来玩啦ㅋㅋ 申请加一寸了~"},
 {who:"다은",whoZh:"多恩",when:"9.15",txt:"야 왜 답이 없어\n전화도 안 받고",txtZh:"喂，你怎么不回\n电话也不接"},
 {who:"다은",whoZh:"多恩",when:"9.16",txt:"지원아\n야\n한지원",txtZh:"智媛啊\n喂\n韩智媛"},
 {who:"지원",whoZh:"智媛",when:"9.16",txt:"미안. 자고 있었어. 내일 봐.",txtZh:"对不起。我在睡觉。明天见。",reply:true},
 {who:"다은",whoZh:"多恩",when:"9.17",txt:"너 말투 왜 그래\n무슨 일 있어?",txtZh:"你说话怎么变这样\n出什么事了？"},
 {who:"지원",whoZh:"智媛",when:"9.18",txt:"아무 일 없어. 걱정해줘서 고마워.",txtZh:"没什么事。谢谢你担心我。",reply:true},
 {who:"새벽에깬사람",whoZh:"凌晨醒的人",when:"9.17",ip:"211.234.**.47",time:"02:47",pick:"c2",txt:"새 셀카 예쁘다~ 누가 찍어줬어요?",txtZh:"新自拍好好看~ 谁给你拍的？"},
 {who:"다은",whoZh:"多恩",when:"9.19",txt:"아줌마한테 전화했어. 너 밥 두 그릇 먹었대\n너 원래 한 그릇도 다 못 먹잖아",txtZh:"我给阿姨打电话了。说你吃了两碗饭\n你原来一碗都吃不完的"},
 {who:"민재",whoZh:"民宰",when:"9.17",txt:"학원에서 봤어. 노트 내일 줄게",txtZh:"在补习班看见你了，笔记明天还你"},
 {who:"다은",whoZh:"多恩",when:"9.20",txt:"지원아. 이 글 보면 답해. 제발",txtZh:"智媛啊。看到这条就回我。求你了"},
 {who:"지원",whoZh:"智媛",when:"9.20",txt:"걱정해줘서 고마워. 나는 괜찮아.",txtZh:"谢谢你担心我。我没事。",reply:true},
 {who:"익명",whoZh:"匿名",when:"9.20",ip:"175.**.**.20",time:"13:05",pick:"a3",txt:"새 셀카 예쁘다~",txtZh:"新自拍好好看~"},
 {who:"익명",whoZh:"匿名",when:"9.20",ip:"211.234.**.47",time:"02:47",pick:"fake",txt:"걱정하지 마세요. 지원이는 괜찮아요.",txtZh:"别担心。智媛没事的。"},
 {who:"방명록도장",whoZh:"留言板打卡",when:"9.20",ip:"211.234.**.47",time:"02:47",pick:"c4",txt:"도장 찍고 가요ㅋㅋ 또 올게요~",txtZh:"打个卡就走ㅋㅋ 下次还来~"},
 {who:"지원",whoZh:"智媛",when:"9.21",txt:"내일 봐.",txtZh:"明天见。",reply:true}
];
function gbHTML(g){
  var sig=g.who==="지원"?((g.when>="9.15"&&!g.thanks)?" sig-neat":" sig-jiwon"):g.who==="다은"?" sig-daeun":g.who==="민재"?" sig-minjae":"";
  var pick=g.pick?' pick'+(PZ.gbFound&&g.pick==="fake"?" found":""):"";
  return '<div class="gb'+(g.reply?" reply":"")+(g.thanks?" thanks-gb":"")+pick+'"'
    +(g.pick?' data-pick="'+g.pick+'" tabindex="0" role="button" aria-label="匿名留言 IP '+(g.ip||"")+" "+(g.time||"")+'"':"")
    +'><div class="who"><b class="'+sig.trim()+'">'+esc(g.who)+tr(g.whoZh)+'</b>'
    +(g.ip?'<span class="ip">IP '+esc(g.ip)+(g.time?" · "+esc(g.time):"")+"</span>":"")
    +'<span class="when">'+esc(g.when)+tr(g.whenZh)+'</span></div><div class="txt">'+kwB(g.txt)+trB(g.txtZh)+'</div>'
    +(g.hand?'<img class="hand" src="'+g.hand+'" alt="手写字">':"")
    +(g.thanks?'<div class="thanks"><span class="hw"><i>고</i><i>마</i><i>워</i></span>'+tr("谢谢")+'</div>':"")+'</div>';
}
function renderGB(extra){
  $("#gb-list").innerHTML=GB.map(gbHTML).join("")+(extra||"");
}
safe(function(){renderGB()});
/* 主线2：同IP同02:47的几条里，认出语气太规矩、替智媛说话的那条，
   点对才露出被删掉的Base64留言；点错那条自己闪一下，它回一句，不锁死 */
function pickGB(el){
  if(!cafeSeen()){
    setMsg("#gb-pick-msg","아직은 모르겠어요.","现在还看不出来。");return}
  if(PZ.gbFound){setMsg("#gb-pick-msg","그 글은 이미 돌아왔어요.","那条已经回来了。");return}
  if(el.getAttribute("data-pick")==="fake"){
    PZ.gbFound=true;pzProgress();SND.scratch(0.4);SND.wrong(0.7);bump();
    for(var i=0;i<GB.length;i++)if(GB[i].pick==="fake"){
      GB.splice(i+1,0,{who:"익명",whoZh:"匿名",when:"9.20",ip:"211.234.**.47",time:"02:47",
        pick:"b64",txt:"7J2066aE7J2AIOyVhOyngSDsl4bslrQuIOyngOyatCDsgqzsp4Qg7YyM7J2866qF7J2EIOu0kC4=",txtZh:""});
      break}
    renderGB();addBookmark("decoder");if(typeof renderCafe==="function")renderCafe();
    setMsg("#gb-pick-msg","삭제됐던 글이 돌아왔어요.","删掉的留言回来了。");
    setTimeout(function(){guide("g-b64-reveal","그 글은 보지 마.","那个别看。")},2600);
  }else{
    PZ.gbWrong++;SND.thud();bump();
    el.classList.remove("wrong-flash");void el.offsetWidth;el.classList.add("wrong-flash");
    setTimeout(function(){el.classList.remove("wrong-flash")},700);
    setMsg("#gb-pick-msg","아니야.","不是。");
    if(PZ.gbWrong===2)setTimeout(function(){
      guide("g-gb-stuck","아직 다 안 봤어.","你还没看完。")},1200);
  }
}
$("#gb-list").addEventListener("click",function(e){
  var el=e.target.closest?e.target.closest("[data-pick]"):null;if(el)pickGB(el)});
$("#gb-list").addEventListener("keydown",function(e){
  if(e.key!=="Enter"&&e.key!==" ")return;
  var el=e.target.closest?e.target.closest("[data-pick]"):null;
  if(el){e.preventDefault();pickGB(el)}});

var MINE_GB=[{who:"다은",whoZh:"多恩",when:"방금",whenZh:"刚刚",txt:"놀러왔어ㅋㅋ 방 예쁘다",txtZh:"来玩了ㅋㅋ 房间好好看"}];
function renderMine(extra){
  $("#mine-gb").innerHTML=MINE_GB.map(gbHTML).join("")+(extra||"");
}
safe(function(){renderMine()});

/* handwriting pad: strokes kept so the same hand can come back in red */
var strokes=[],cur=null;
safe(function(){
  var cv=$("#draw"),ctx=cv.getContext("2d");
  ctx.lineWidth=4;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#333";
  function pos(e){var r=cv.getBoundingClientRect();
    return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]}
  cv.addEventListener("pointerdown",function(e){
    /* 已签的笔迹不许再涂改：提前签的那一笔就是终局变红的那一笔 */
    if(flags.signed&&!seenAnyEnding()){
      setMsg("#gb-tip","이미 사인했어. 그 글씨는 내가 기억해.","已经签过了。那个字迹我记住了。");return}
    $("#drawpad").classList.remove("nudge");$("#gb-tip").classList.remove("nudge");
    if((gbNudge>0||(flags.posted&&!flags.signed))&&!flags.signed)
      setMsg("#gb-tip","응, 그렇게. 이름 다 쓰고 남기기 눌러줘.","嗯，就这样。写完名字，点“留下”。");
    cur=[pos(e)];strokes.push(cur);cv.setPointerCapture(e.pointerId);e.preventDefault();
    ctx.beginPath();ctx.moveTo(cur[0][0],cur[0][1]);ctx.lineTo(cur[0][0]+.1,cur[0][1]+.1);ctx.stroke();
  });
  cv.addEventListener("pointermove",function(e){
    if(!cur)return;SND.sandTick();var p=pos(e),last=cur[cur.length-1];cur.push(p);
    ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();
  });
  cv.addEventListener("pointerup",function(){
    cur=null;
    /* 看过结局回来重写的笔迹，红字和感谢都用新的 */
    if(seenAnyEnding()&&strokes.length){snapshotSign();persistSign()}
  });
  $("#draw-clear").addEventListener("click",function(){
    if(flags.signed&&!seenAnyEnding()){setMsg("#gb-tip","이미 사인했어. 그 글씨는 내가 기억해.","已经签过了。那个字迹我记住了。");return}
    strokes=[];ctx.clearRect(0,0,cv.width,cv.height);
    if(seenAnyEnding()){signedStrokes=[];
      try{sessionStorage.removeItem("j1won-early-sign-v1")}catch(e){}
      setMsg("#gb-tip","다시 써도 돼. 내가 다시 외울게.","重写也行。我重新记。")}});
  /* 键盘替代：用开头写的名字生成带笔迹感的签名笔画（空格按住描 / 点按钮生成），
     笔画进同一套 strokes，红字与感谢用的还是这一笔 */
  var genTimer=null,genQueue=[];
  function nameStrokes(){
    var name=(player.name||"이름").slice(0,10),out=[],x=70;
    var w=Math.min(500,Math.max(180,name.length*72));
    for(var i=0;i<name.length;i++){
      var seed=name.charCodeAt(i),st=[],cw=w/name.length;
      for(var j=0;j<=26;j++){
        var t=j/26;
        st.push([x+cw*t,118+Math.sin(t*9+seed)*34*Math.sin(t*Math.PI)
          +((seed*(j+3))%13)-6]);
      }
      out.push(st);
      out.push([[x+cw*.15,150],[x+cw*.55,96+seed%18],[x+cw*.9,146]]);
      x+=cw;
    }
    out.push([[64,168],[64+w*.45,160],[70+w,166]]);
    return out;
  }
  function drawStroke(st){
    ctx.beginPath();
    st.forEach(function(pt,i){if(i===0)ctx.moveTo(pt[0],pt[1]);else ctx.lineTo(pt[0],pt[1])});
    ctx.stroke();
  }
  function genStep(){
    if(!genQueue.length){clearInterval(genTimer);genTimer=null;
      if(seenAnyEnding()&&strokes.length){snapshotSign();persistSign()}
      setMsg("#gb-tip","응, 그렇게. 이름 다 쓰고 남기기 눌러줘.","嗯，就这样。写完名字，点“留下”。");
      return}
    var st=genQueue.shift();strokes.push(st);drawStroke(st);SND.sandTick();
  }
  function startGen(){
    if(flags.signed&&!seenAnyEnding()){
      setMsg("#gb-tip","이미 사인했어. 그 글씨는 내가 기억해.","已经签过了。那个字迹我记住了。");return}
    if(genTimer)return;
    if(!genQueue.length){if(hasSignature()&&!seenAnyEnding()){
      setMsg("#gb-tip","이미 썼어. 지우고 다시 써도 돼.","已经写了。擦掉重写也行。");return}
      genQueue=nameStrokes()}
    if(!genQueue.length)return;
    $("#drawpad").classList.remove("nudge");$("#gb-tip").classList.remove("nudge");
    genTimer=setInterval(genStep,reduce?10:90);
  }
  function stopGen(){if(genTimer){clearInterval(genTimer);genTimer=null}}
  var typeBtn=$("#draw-type");
  if(typeBtn)typeBtn.addEventListener("click",startGen);
  cv.addEventListener("keydown",function(e){
    if(e.key===" "){e.preventDefault();if(!e.repeat)startGen()}
  });
  cv.addEventListener("keyup",function(e){
    if(e.key===" "){e.preventDefault();stopGen()}
  });
  cv.addEventListener("blur",stopGen);
});
function handDataURL(color,w,h){
  var src=signedStrokes||strokes;
  if(!src.length)return null;
  var cv=document.createElement("canvas");cv.width=w||640;cv.height=h||224;
  var ctx=cv.getContext("2d"),sx=cv.width/640,sy=cv.height/224;
  ctx.lineWidth=4*Math.max(sx,sy);ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;
  src.forEach(function(s){
    ctx.beginPath();
    s.forEach(function(p,i){if(i===0)ctx.moveTo(p[0]*sx,p[1]*sy);else ctx.lineTo(p[0]*sx,p[1]*sy)});
    if(s.length===1)ctx.lineTo(s[0][0]*sx+.1,s[0][1]*sy+.1);
    ctx.stroke();
  });
  return cv.toDataURL();
}

function hasSignature(){
  var len=0;
  strokes.forEach(function(st){for(var i=1;i<st.length;i++){
    var dx=st[i][0]-st[i-1][0],dy=st[i][1]-st[i-1][1];len+=Math.sqrt(dx*dx+dy*dy)}});
  return len>=70;
}
function nudgeSign(kr,zh){
  setMsg("#gb-tip",kr,zh);
  $("#gb-tip").classList.add("nudge");$("#drawpad").classList.add("nudge");
  $("#drawpad").scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});
}
function snapshotSign(){signedStrokes=strokes.map(function(st){return st.map(function(p){return[p[0],p[1]]})})}
/* 提前签名算数，笔迹存本会话：中途刷新回来，签名和留言还在，
   后面步骤补完就进终局，不用重签。只存本会话，关掉标签就没了。 */
var signedTxt="",signedTxtZh="";
function persistSign(){
  try{sessionStorage.setItem("j1won-early-sign-v1",JSON.stringify({
    name:player.name,early:signedEarly?1:0,txt:signedTxt,txtZh:signedTxtZh,
    strokes:(signedStrokes||[]).map(function(st){return st.map(function(p){
      return[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10]})})
  }))}catch(e){}
}
function restoreSign(){
  var raw=null;try{raw=sessionStorage.getItem("j1won-early-sign-v1")}catch(e){}
  if(!raw)return;
  var data=null;try{data=JSON.parse(raw)}catch(e){}
  if(!data||!data.strokes||!data.strokes.length)return;
  var savedName="";try{savedName=localStorage.getItem("j1won-name")||""}catch(e){}
  if(data.name&&savedName&&data.name!==savedName){
    try{sessionStorage.removeItem("j1won-early-sign-v1")}catch(e){}return}
  signedStrokes=data.strokes;
  strokes=data.strokes.map(function(st){return st.map(function(p){return[p[0],p[1]]})});
  flags.posted=true;flags.signed=true;signedEarly=!!data.early;
  signedTxt=data.txt||"놀러왔어요~";signedTxtZh=data.txtZh||"";
  GB.push({who:data.name||player.name,whoZh:"",when:"방금",whenZh:"刚刚",
    txt:signedTxt,txtZh:signedTxtZh,mine:true,hand:handDataURL("#333")});
  renderGB();
  var cv=$("#draw");if(cv){var ctx=cv.getContext("2d");
    ctx.lineWidth=4;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#333";
    strokes.forEach(function(st){ctx.beginPath();
      st.forEach(function(p,i){if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1])});
      if(st.length===1)ctx.lineTo(st[0][0]+.1,st[0][1]+.1);ctx.stroke()});}
  setMsg("#gb-tip","이미 사인했어. 그 글씨는 내가 기억해.","已经签过了。那个字迹我记住了。");
}
safe(restoreSign);
$("#gb-btn").addEventListener("click",function(){
  var txt=$("#gb-text").value.trim();
  /* already posted without a signature: signing late still counts */
  if(flags.posted&&!flags.signed){
    if(hasSignature()){
      flags.signed=true;signedEarly=!allOtherDone();snapshotSign();
      signedTxt="이름 남겨요";signedTxtZh="把名字留下";persistSign();
      /* 终局已出/已看过拒绝结局后补签：另外两个选项放出来 */
      if(flags.finale){$("#choice-name").style.display="";$("#choice-red").style.display=""}
      GB.push({who:player.name,whoZh:"",when:"방금",whenZh:"刚刚",
        txt:"이름 남겨요",txtZh:"把名字留下",mine:true,hand:handDataURL("#333")});
      renderGB();bump();$("#gb-text").value="";SND.send();SND.wrong(0.9);
      $("#drawpad").classList.remove("nudge");$("#gb-tip").classList.remove("nudge");
      setMsg("#gb-tip","응, 이제 누가 왔는지 알겠다.","嗯，现在我知道谁来过了。");
      /* 还没看完就签了：假多恩马上回私信，这名字它收下了 */
      if(signedEarly)setTimeout(function(){
        guide("g-early-sign","이름 봤어. 지우지 마. 내가 외웠어. …다 보고 와. 기다릴게.",
          "名字我看见了。别擦。我记住了。…看完再回来。我等你。")},900);
      if(!gbReplyPending)maybeFinale();
      return;
    }
    if(strokes.length){nudgeSign("이름으로 써줘. 점 하나로는 누가 왔는지 몰라ㅠㅠ 안 쓸 거면 지우고 한 번 더 눌러.",
      "写个名字吧。就一个点，我不知道谁来过ㅠㅠ 不写的话，擦掉再点一次。");return}
    if(signFinalWarned&&allOtherDone()){maybeFinale(true);return}
    if(allOtherDone()){maybeFinale();return}
    nudgeSign("야, 사인하고 가ㅠㅠ 그림판에 이름 손으로 써줘. 그래야 누가 왔는지 알지.",
      "喂，签了名再走ㅠㅠ 在画板上手写名字吧。这样我才知道谁来过。");
    return;
  }
  if(flags.posted){
    /* 已经签过又回来点：不装死、不要求重签，补完了就直接进终局 */
    if(allOtherDone()){maybeFinale();return}
    setMsg("#gb-tip","이미 사인했어. 그 글씨는 내가 기억해. …아직 다 안 봤어.",
      "已经签过了。那个字迹我记住了。…你还没看完。");return}
  if(!txt&&!strokes.length){
    nudgeSign("뭐라도 써줘. 이름 사인만 해도 돼ㅠㅠ","写点什么吧。只签个名字也行ㅠㅠ");return}
  if(!hasSignature()){
    if(!txt){nudgeSign("이름으로 써줘. 점 하나로는 누가 왔는지 몰라ㅠㅠ",
      "写个名字吧。就一个点，我不知道谁来过ㅠㅠ");return}
    gbNudge++;
    if(gbNudge===1){nudgeSign("야, 사인하고 가ㅠㅠ 이름 손으로 써줘야 누가 왔는지 알지. 그림판에 이름 써줘.",
      "喂，签了名再走ㅠㅠ 手写名字我才知道谁来过。在画板上写名字吧。");return}
    if(gbNudge===2){nudgeSign("정말 이름 없이 갈 거야? 한 번 더 누르면 그냥 남겨둘게. 근데 답은 안 올지도 몰라.",
      "真的不留名字就走吗？再点一次，我就这么发了。可它可能不会回你。");return}
    /* third click: leave unsigned on purpose, refusal path stays open */
  }
  flags.posted=true;flags.signed=hasSignature();SND.send();SND.wrong(0.9);
  /* 还没看完就先签名：算数。笔迹存下来，后面补完自动进终局 */
  signedEarly=flags.signed&&!allOtherDone();
  if(flags.signed){snapshotSign();
    signedTxt=txt||"놀러왔어요~";signedTxtZh=txt?"":"来玩啦~";persistSign()}
  GB.push({who:player.name,whoZh:"",when:"방금",whenZh:"刚刚",txt:txt||"놀러왔어요~",txtZh:txt?"":"来玩啦~",mine:true,hand:flags.signed?handDataURL("#333"):null});
  renderGB();bump();
  $("#gb-text").value="";
  $("#drawpad").classList.remove("nudge");$("#gb-tip").classList.remove("nudge");
  if(!flags.signed)setMsg("#gb-tip","이름 없이 남겼어… 그래도 아직 사인할 수 있어. 그림판에 이름 써줘.",
    "没留名字就发了…不过现在还能签，在画板上写名字吧。");
  else if(signedEarly)setMsg("#gb-tip","사인했어. 그 글씨는 내가 기억해.","签好了。那个字迹我记住了。");
  gbReplyPending=true;
  setTimeout(function(){
    gbReplyPending=false;
    /* 提前签名，假多恩当场反应：名字它收下了，别想擦掉 */
    if(signedEarly)GB.push({who:"지원",whoZh:"智媛",when:"방금",whenZh:"刚刚",
      txt:"이름 봤어. 지우지 마. 내가 외웠어.",txtZh:"名字我看见了。别擦。我记住了。",reply:true});
    else GB.push({who:"지원",whoZh:"智媛",when:"방금",whenZh:"刚刚",txt:"와줘서 고마워. 또 와.",txtZh:"谢谢你来。再来啊。",reply:true});
    renderGB();markNew("guestbook");bump();SND.chime(950);maybeFinale();
  },1400);
});
/* ---------- cafe ---------- */
var CAFE=[
 {no:"4701",pin:true,title:"[공지] 카페 규칙",titleZh:"[公告] 论坛版规",who:"카페지기 · 9.01",whoZh:"版主 · 9.01",
  body:"우리동네 이야기 카페에 오신 걸 환영해요.\n삭제된 글은 관리자만 볼 수 있어요. 문의는 게시판 검색에서 '관리자'로 찾으세요.\n등업 질문에 답하면 관리자 게시판이 열려요.\n광고 글은 바로 지웁니다.",
  bodyZh:"欢迎来到我们小区的事论坛。\n删掉的帖子只有管理员能看。有疑问，在版内搜“管理员”。\n回答升级问题，管理员版块就会打开。\n广告帖直接删。"},
 {no:"4827",title:"제발 도와줘요. 친구가 이상해요",titleZh:"求求你们帮帮我。朋友不对劲",who:"삭제됨 · 9.18",whoZh:"已删除 · 9.18",gone:true,
  body:"친구가 9월 14일부터 답이 없어요. 전화도 안 받아요.\n집에 가면 아줌마가 공부한대요. 학원에선 왔다는데, 그 애는 제 친구가 아니에요.\n여기서만 보지 말고, 집에 가주세요. 어른한테 말해주세요. 오늘 안에요. 제발요.\n- 다은\n\n댓글: 무슨 소리예요?\n댓글: 글 왜 지워졌어요 방금까지 있었는데",
  bodyZh:"朋友从9月14号起就不回我了，电话也不接。\n去她家，阿姨说她在复习；补习班说她来过，可那个人不是我朋友。\n别光在这儿看，去她家吧，告诉大人，就今天。求你们了。\n- 多恩\n\n评论：什么意思？\n评论：帖子怎么删了，刚才还在"},
 {no:"4815",pin:true,title:"새벽에 손톱 깎으면 안 되는 이유",titleZh:"半夜剪指甲为什么不行",who:"익명 · 9.02",whoZh:"匿名 · 9.02",
  body:"할머니가 그러셨는데요\n새벽에 깎은 손톱을 그냥 두면 안 된대요. 종이에 싸서 태우래요\n왜냐고 물으면, 주워 가는 게 있다고만 해요. 그게 뭔지는 할머니도 모른대요\n주워 간 건 그 사람 글씨부터 따라 한대요. 그다음 말투, 그다음 얼굴\n집에 돌아온 진짜 사람은, 엄마가 못 알아본대요\n\n댓글: 쥐 얘기 아니에요? 옛날엔 쥐가 먹는다고 했는데\n댓글: 우리 할머니는 쥐 아니라고 했음. 뭔지는 말 안 해줌\n댓글: 고양이가 있으면 안 온대요. 진짜인지는 몰라요\n댓글: 무서워서 손톱 못 깎겠네",
  bodyZh:"奶奶说过\n半夜剪下来的指甲不能就那么放着。要用纸包好烧掉\n问为什么，只说有东西会捡走。那是什么，奶奶说她也不知道\n捡走它的，先学那个人的字。再学说话的样子。再学脸\n真正的人回到家，妈妈认不出来\n\n评论：不是老鼠的故事吗？以前说老鼠会吃\n评论：我奶奶说不是老鼠。是什么，她不说\n评论：说有猫它就不来。是不是真的不知道\n评论：吓得我不敢剪指甲了"},
 {no:"4770",title:"빨간 글씨로 이름 쓰면 안 되는 이유",titleZh:"为什么不能用红字写名字",who:"익명 · 9.02",whoZh:"匿名 · 9.02",
  body:"살아 있는 사람 이름은 빨간 글씨로 쓰면 안 돼요\n빨간 글씨는 죽은 사람 이름 쓰는 거예요\n\n댓글: 시험지에 이름 빨간펜으로 썼다가 혼남\n댓글: 그거 진짜 옛날부터 있는 말임",
  bodyZh:"活人的名字不能用红字写，\n红字是写死人名字的\n\n评论：我在试卷上用红笔写名字被骂了\n评论：这话真的是老早以前就有的"},
 {no:"4820",title:"잠이 안 와요… 모의고사 때문에",titleZh:"睡不着…因为模拟考",who:"익명 · 9.12",whoZh:"匿名 · 9.12",
  body:"야자 끝나고 집 오면 12시인데 잠이 안 와요\n누우면 내일 생각만 나요\n하루만 쉬고 싶다\n\n댓글: 나도ㅠㅠ\n댓글: 하루만 쉬면 진짜 살 것 같은데",
  bodyZh:"晚自习结束回家都12点了，还是睡不着\n一躺下就想明天的事\n好想休息一天\n\n评论：我也ㅠㅠ\n评论：休息一天真的能缓过来"},
 {no:"4831",title:"전단지 붙여도 될까요",titleZh:"能贴寻人启事吗",who:"삭제됨 · 9.19",whoZh:"已删除 · 9.19",gone:true,
  body:"친구가 연락이 안 되는데, 학원에는 온대요. 엄마도 멀쩡하대요.\n근데 그 애는 제 친구가 아니에요. 말투도, 먹는 것도 달라요.\n전단지 만들어놨는데, 붙이면 제가 이상한 사람 될 것 같아요.\n그래도 붙여야겠죠? 오늘 안에요.\n- 다은\n\n댓글: 방금 글 어디 갔어요\n댓글: 또 지워졌네",
  bodyZh:"朋友联系不上，可补习班说她去了，她妈妈也说她好好的。\n但那个人不是我朋友。说话不一样，吃东西也不一样。\n寻人启事我做好了，贴出去我就像个奇怪的人。\n可还是得贴吧？就今天。\n- 多恩\n\n评论：刚才的帖子去哪了\n评论：又被删了"},
 {no:"4788",title:"선풍기 타이머 꼭 맞춰요?",titleZh:"风扇一定要定时吗？",who:"익명 · 9.03",whoZh:"匿名 · 9.03",
  body:"엄마가 선풍기 틀고 자면 죽는다고 타이머 맞추래요\n진짜예요?\n\n댓글: 우리 엄마도 그럼\n댓글: 그냥 더워서 깨는 거임ㅋㅋ",
  bodyZh:"妈妈说开着风扇睡觉会死，让我定个时\n真的吗？\n\n评论：我妈也这么说\n评论：就是热醒的ㅋㅋ"},
 {no:"4802",title:"분식집 떡볶이 어디가 맛있어요",titleZh:"哪家小吃店的炒年糕好吃",who:"익명 · 9.04",whoZh:"匿名 · 9.04",
  body:"학교 앞 분식집이요. 어묵 국물도 줘요\n댓글: 거기 사장님이 학생들 얼굴 다 외움\n댓글: 떡볶이 1인분에 어묵 두 개",
  bodyZh:"学校门口那家。还给鱼饼汤\n评论：老板把学生脸都记住了\n评论：一份炒年糕配两串鱼饼"},
 {no:"4795",title:"노래방 서비스 잘 주는 곳",titleZh:"哪家KTV送时间最大方",who:"익명 · 9.01",whoZh:"匿名 · 9.01",
  body:"Tell Me만 다섯 번 불렀더니 10분 더 줬어요ㅋㅋ\n댓글: 사장님 귀에서 피 나겠네\n댓글: 우리도 그랬음",
  bodyZh:"Tell Me唱了五遍，多送了10分钟ㅋㅋ\n评论：老板耳朵要出血了\n评论：我们也这样"},
 {no:"4811",title:"버스 막차 몇 시예요",titleZh:"末班车几点",who:"익명 · 9.09",whoZh:"匿名 · 9.09",
  body:"학원 끝나면 11시 반인데 막차 놓칠까 봐 무서워요\n댓글: 12시까지는 다녀요\n댓글: 정류장에 혼자 있으면 무섭죠",
  bodyZh:"补习班下课都11点半了，怕错过末班车\n评论：开到12点\n评论：一个人在站台等是挺吓人"},
 {no:"4824",title:"학원 자리 바꾸고 싶어요",titleZh:"想换补习班座位",who:"익명 · 9.11",whoZh:"匿名 · 9.11",
  body:"창가 자리는 겨울에 추워요. 17번 자리요\n댓글: 창가 부러운데\n댓글: 졸면 선생님이 바로 봄",
  bodyZh:"靠窗的座位冬天冷。17号座位\n评论：靠窗多好啊\n评论：打瞌睡老师一眼看见"},
 {no:"4833",title:"모의고사 끝나고 떡볶이",titleZh:"考完吃炒年糕",who:"익명 · 9.15",whoZh:"匿名 · 9.15",
  body:"친구가 연락이 안 돼요. 떡볶이 사주기로 했는데\n댓글: 학원 갔대요\n댓글: 내일 보겠죠",
  bodyZh:"朋友联系不上。说好请她吃炒年糕的\n评论：听说去补习班了\n评论：明天能见到吧"}
];
/* 카페: 검색 + 정렬(공지/최신/댓글) + 삭제글 관리자 문턱.
   삭제글은 방명록에서 가짜를 알아본 뒤에야 등업 질문 힌트가 열린다. */
var cafeSort="pin",cafeQuery="";
function cafeAdmin(){try{return sessionStorage.getItem("j1won-cafe-admin")==="1"}catch(e){return false}}
function cafeDate(p){var m=/(\d+)\.(\d+)/.exec(p.who||"");return m?(+m[1])*100+(+m[2]):0}
function cafeReplies(p){return (p.body.match(/댓글:/g)||[]).length}
function cafeAdminRow(){
  var d=document.createElement("div");d.className="cafe-admin";
  if(cafeAdmin()){
    d.innerHTML=K("관리자 게시판이 열려 있어요. 삭제된 글을 볼 수 있어요.",
      "管理员版块打开了。删掉的帖子能看了。");
    return d;
  }
  d.innerHTML="<b>"+K("관리자 게시판","管理员版块")+"</b><br>"
    +K("삭제된 글은 관리자만 볼 수 있어요. 등업 질문에 답하세요.",
       "删掉的帖子只有管理员能看。回答升级问题吧。")+"<br>"
    +(PZ.gbFound
      ?K("등업 질문: 새벽에 방명록에 온 그 사람, 몇 시에 왔나요?",
         "升级问题：凌晨来留言板的那个人，几点来的？")
      :K("등업 질문은 권한이 있어야 보여요. 방명록에서 그 사람을 먼저 찾으세요.",
         "升级问题得有权限才能看。先去留言板找到那个人。"))
    +'<br><input id="cafe-admin-a" type="text" inputmode="numeric" aria-label="升级问题答案" placeholder="예: 1234"> '
    +'<button type="button" id="cafe-admin-btn">'+K("확인","确认")+"</button>"
    +'<div class="msg" id="cafe-admin-msg"></div>';
  d.querySelector("#cafe-admin-btn").addEventListener("click",tryCafeAdmin);
  d.querySelector("#cafe-admin-a").addEventListener("keydown",function(e){
    if(e.key==="Enter")tryCafeAdmin()});
  return d;
}
function tryCafeAdmin(){
  var v=($("#cafe-admin-a").value||"").replace(/\D/g,"");
  var msg=$("#cafe-admin-msg");
  function say(kr,zh){msg.innerHTML=K(kr,zh);SND.thud();
    var box=$(".cafe-admin");if(box){box.classList.remove("shake");void box.offsetWidth;box.classList.add("shake")}}
  if(!PZ.gbFound){say("권한이 아직 없어요. 방명록에서 그 사람을 먼저 찾으세요.",
    "还没权限。先在留言板找到那个人。");return}
  if(v==="0247"||v==="247"||v==="2:47"){
    try{sessionStorage.setItem("j1won-cafe-admin","1")}catch(e){}
    SND.arp(72);toast("관리자 게시판이 열렸어요","管理员版块打开了");
    renderCafe();return;
  }
  if(!v)say("몇 시인지 네 자리로 써보세요.","用四个数字写几点。");
  else if(v==="0914"||v==="0915"||v==="0518"||v==="0327")
    say("그 날짜 아니에요. 새벽 시간이에요.","不是那个日期。是凌晨的时间。");
  else if(v.length<4)say("네 자리예요. 시랑 분이요.","四个数字，时和分。");
  else say("아니에요. 방명록 시간을 다시 보세요.","不对。再看看留言板的时间。");
}
function renderCafe(){
  var cl=$("#cafe-list");if(!cl)return;
  cl.innerHTML="";
  var q=cafeQuery.trim().toLowerCase();
  var adminQ=/관리자|삭제|지워|등업|管理员|删除|被删/.test(q);
  if(adminQ)cl.appendChild(cafeAdminRow());
  var list=CAFE.filter(function(p){
    if(!q||adminQ)return true;
    var hay=(p.no+" "+p.title+" "+p.titleZh+" "+p.who+" "+p.whoZh+" "+p.body+" "+p.bodyZh).toLowerCase();
    return q.split(/\s+/).every(function(t){return hay.indexOf(t)>-1});
  });
  list=list.slice().sort(function(a,b){
    if(cafeSort==="pin"&&(a.pin||b.pin))return (b.pin?1:0)-(a.pin?1:0);
    if(cafeSort==="replies"){
      var d=cafeReplies(b)-cafeReplies(a);if(d)return d;
    }
    var dd=cafeDate(b)-cafeDate(a);if(dd)return dd;
    return (+b.no)-(+a.no);
  });
  if(!list.length){
    var e=document.createElement("div");e.className="cafe-admin";
    e.innerHTML=K("검색 결과가 없어요.","没有搜索结果。");
    cl.appendChild(e);return;
  }
  list.forEach(function(p){
    var b=document.createElement("button");
    b.className="cafe-row"+(p.gone?" gone":"");
    b.innerHTML='<span class="no">'+p.no+'</span>'
      +(p.pin?'<span class="pin">'+K("공지","公告")+"</span>":"")
      +'<span class="ct">'+esc(p.title)+tr(p.titleZh)+'</span>'
      +(cafeReplies(p)?'<span class="rc">['+cafeReplies(p)+"]</span>":"")
      +'<span class="ca">'+esc(p.who)+tr(p.whoZh)+'</span>';
    var body=document.createElement("div");body.className="cafe-body";
    if(p.gone&&!cafeAdmin()){
      body.innerHTML=K("삭제된 글이에요. 관리자만 볼 수 있어요.",
          "这是删掉的帖子。只有管理员能看。")
        +(PZ.gbFound?K(" 게시판 검색에서 '관리자'로 찾아 등업 질문에 답하세요.",
          " 在版内搜“管理员”，回答升级问题。"):"");
    }else{
      body.innerHTML=esc(p.body)+trB(p.bodyZh);
    }
    b.addEventListener("click",function(){body.classList.toggle("open")});
    cl.appendChild(b);cl.appendChild(body);
  });
}
safe(function(){
  renderCafe();
  var f=$("#cafe-form");
  if(f)f.addEventListener("submit",function(e){
    e.preventDefault();cafeQuery=$("#cafe-q").value;renderCafe()});
  $$("[data-cafe-sort]").forEach(function(b){
    b.addEventListener("click",function(){
      cafeSort=b.getAttribute("data-cafe-sort");
      $$("[data-cafe-sort]").forEach(function(x){x.classList.toggle("on",x===b)});
      renderCafe()})});
});

/* ---------- other sites: daeun / search / nateon / sms / school / academy / archive / hidden ---------- */
function K(kr,zh){return kwB(kr)+tr(zh)}
function dateHTML(d){
  var zh={"안내":"通知","메뉴판":"菜单","9월 둘째 주":"9月第二周","분실물":"失物招领处","광고":"广告","전단":"传单","게시판":"公告板","메모":"备忘","장부":"账本","기록":"记录","당번":"值日","받은 문자":"收到的短信","냉장고 옆":"冰箱旁边","MP3":"MP3"}[d]||"";
  if(!zh){var m=/\((.)\)/.exec(d);
    if(m)zh={"월":"周一","화":"周二","수":"周三","목":"周四","금":"周五","토":"周六","일":"周日"}[m[1]]||""}
  if(!zh){var m2=/(\d+)월 (\d+)일/.exec(d);if(m2)zh=m2[1]+"月"+m2[2]+"日"}
  return esc(d)+tr(zh);
}
function KB(kr,zh){return kwB(kr)+trB(zh)}
function entryHTML(d,t,tz,scope,body,bodyZh,neat){
  return '<article class="entry'+(neat?" neat":"")+'"><button type="button" class="entry-head" aria-expanded="false"><span class="d">'+dateHTML(d)
    +'</span><span class="t">'+K(t,tz)+'</span><span class="scope">'+K(scope,scope==="일촌공개"?"一寸可见":"所有人可见")
    +'</span></button><div class="entry-body">'+KB(body,bodyZh)+'</div></article>';
}
function bindEntries(root){
  /* Clicks are handled by the single delegated listener in the diary
     section; this only normalises the heads. Adding a listener here
     would double-toggle entries that already exist in the page. */
  root.querySelectorAll(".entry-head").forEach(function(h){
    h.type="button";
    if(!h.hasAttribute("aria-expanded"))h.setAttribute("aria-expanded","false");
  });
}
function noticeHTML(d,t,tz,body,bodyZh){
  return '<div class="notice"><button><span>'+K(t,tz)+'</span><span class="nd">'+dateHTML(d)+'</span></button>'
    +'<div class="nb">'+KB(body,bodyZh)+'</div></div>';
}
function bindNotices(root){
  root.querySelectorAll(".notice > button").forEach(function(b){
    b.addEventListener("click",function(){b.parentElement.classList.toggle("open")})});
}

/* older diary entries, appended under the September ones */
safe(function(){
  var old=[
   ["2007.08.15 (수)","책상 밑","书桌下面","전체공개",
    "손톱 깎고 그냥 뒀는데 아침에 없어졌다\n엄마가 치운 줄 알았는데 엄마는 아니래\n책상 밑 구멍으로 들어갔나\n별거 아니겠지",
    "剪了指甲就那么放着，早上不见了\n以为妈妈收拾了，妈妈说不是她\n是掉进书桌下面的洞里了吗\n没什么大不了的吧"],
   ["2007.08.24 (금)","방학 끝","假期结束","전체공개",
    "방학 숙제 하나도 안 했다\n다은이 거 베끼기로 했다. 떡볶이 사주기로 함\n개학하면 또 야자, 또 학원",
    "假期作业一点没写\n说好抄多恩的。请她吃炒年糕\n开学又是晚自习，又是补习班"],
   ["2007.08.19 (일)","엄마 생일","妈妈生日","전체공개",
    "엄마 생일인데 학원 갔다\n집에 오니까 케이크 한 조각 남겨놨다\n미안해서 잠이 안 왔다",
    "妈妈生日，我还是去补习班了\n回家一看，给我留了一块蛋糕\n对不起得睡不着"],
   ["2007.08.11 (토)","바다","大海","전체공개",
    "수학여행 사진 정리했다\n뒷모습만 찍은 거, 이제 보니까 웃기다\n다음엔 얼굴 찍자",
    "整理了修学旅行的照片\n只拍背影的，现在看好好笑\n下次拍脸吧"],
   ["2007.08.03 (금)","선풍기","风扇","전체공개",
    "선풍기 타이머 맞추고 자는 중\n엄마가 안 맞추면 깨운다\n더워서 깨는 건 똑같은데",
    "开着风扇、定好时睡觉\n不定时妈妈就把我叫醒\n反正都会热醒的"]
  ];
  var list=$("#diary-list");
  old.sort(function(a,b){return a[0]<b[0]?1:-1}); /* newest first, like the list above */
  old.forEach(function(e){var d=document.createElement("div");d.innerHTML=entryHTML(e[0],e[1],e[2],e[3],e[4],e[5]);
    list.appendChild(d.firstChild)});
  bindEntries(list);
});

/* daeun room */
var DAEUN_PHOTOS=[
 {img:"assets/img-94279a5512e7.jpg",cap:"옆집 고양이",capZh:"邻居家的猫",date:"9.19",alt:"公寓走廊里，虎斑猫坐在紧闭的房门前，旁边有食碗，眼睛被闪光灯照亮",
  desc:"지원이네 문 앞.\n원래 지원이 보면 따라 들어가는데, 이날은 문 앞에서 안 움직였다",descZh:"智媛家门口。\n原来它一见智媛就跟着进门，那天在门口一动不动"},
 {img:"assets/img-446b297258f9.jpg",cap:"집 가는 길",capZh:"回家的路",date:"9.07",alt:"傍晚巷子里两个穿校服女生的背影",
  desc:"지원이랑 집 가는 길\n가방에 인형 달린 거 나",descZh:"和智媛回家的路\n书包上挂玩偶的是我"},
 {img:"assets/img-297edd3487c1.jpg",cap:"수업 시간",capZh:"上课时",date:"9.11",alt:"课桌上摊开的练习册、粉色笔和香蕉牛奶",
  desc:"지원이 책상\n바나나우유는 내 거",descZh:"智媛的课桌\n香蕉牛奶是我的"},
 {img:"assets/img-1e84dee4868b.jpg",cap:"막차",capZh:"末班车",date:"9.13",alt:"夜晚空无一人的公交站，路灯和公寓楼",
  desc:"학원 끝나고 버스 기다리는 중\n지원이는 먼저 갔다",descZh:"补习班下课等公交\n智媛先走了"},
 {img:"assets/img-b64cdde0b3d2.jpg",cap:"분식집",capZh:"小吃店",date:"9.05",alt:"小吃店柜台，一大盘炒年糕和鱼饼串，红色塑料凳",
  desc:"떡볶이랑 어묵\n지원이가 어묵 두 개 먹음",descZh:"炒年糕和鱼饼\n智媛吃了两串鱼饼"}
];
safe(function(){
  var g=$("#daeun-grid");
  DAEUN_PHOTOS.forEach(function(p){
    var b=document.createElement("button");b.className="thumb";
    b.innerHTML='<img src="'+p.img+'" alt="'+esc(p.alt)+'"><span>'+K(p.cap,p.capZh)+' · '+p.date+'</span>';
    b.addEventListener("click",function(){openPhoto(p)});g.appendChild(b);
  });
  var open=[
   ["2007.09.15 (토)","모의고사","模拟考","전체공개",
    "오늘 모의고사\n떡볶이 사주려고 돈 모아놨는데 답이 없다\n학원에선 왔대는데, 걔 말투가 아니었다",
    "今天模拟考\n攒了钱想请她吃炒年糕，她没回我\n补习班说她去了，可那个人说话不像她"],
    ["2007.09.12 (수)","떡볶이","炒年糕","전체공개",
    "지원이가 요즘 밥을 잘 안 먹는다\n떡볶이는 먹는다. 그건 다행\n(다행인데 다헹이라고 썼다가 고침. 민재가 봤으면 놀렸을 거다)",
    "智媛最近不好好吃饭\n炒年糕倒是吃，那还好\n（“还好”写错了一个字，又改过来。民宰看见肯定笑我）"],
   ["2007.09.06 (목)","지원이 거","智媛的","전체공개",
    "민재가 지원이 노트 낙서 보고 놀렸다. 내가 대신 혼냈다\n우산은 내가 또 안 가져왔다. 지원이가 반 나눠줬다. 어깨 다 젖었다ㅋㅋ\n지원이는 졸리면 말이 없어진다. 그럴 땐 떡볶이 사주면 된다",
    "民宰笑智媛笔记上的涂鸦，我替她骂回去了\n伞我又没带，智媛分了我一半，肩膀全湿了ㅋㅋ\n智媛一困就不说话，那时候请她吃炒年糕就行"],
   ["2007.09.08 (토)","스티커사진","大头贴","전체공개",
    "지원이랑 스티커사진 찍었다\n별 스티커 붙여줬다. 볼에 하나, 사진에 하나",
    "和智媛拍了大头贴\n给她贴了星星贴纸，脸颊一颗，照片上一颗"],
   ["2007.09.02 (일)","노래방","KTV","전체공개",
    "Tell Me 다섯 번\n지원이가 춤까지 췄다ㅋㅋ\n시험 끝나면 또 가자",
    "Tell Me唱了五遍\n智媛还跳舞了ㅋㅋ\n考完再去"]
  ];
  $("#daeun-diary-open").innerHTML=open.map(function(e){return entryHTML(e[0],e[1],e[2],e[3],e[4],e[5])}).join("");
  bindEntries($("#daeun-diary-open"));
  var secret=[
   ["2007.09.20 (목)","내일","明天","일촌공개",
    "내일 학교 가서 선생님한테 말할 거다\n어제도 말하려고 했는데, 교무실 앞에서 돌아섰다. 그게 자꾸 생각난다\n엄마가 혼내도, 아줌마가 괜찮다고 해도\n지원이 말투는 내가 제일 잘 알아\n내가 안 말하면 아무도 안 말해",
    "明天去学校告诉老师\n昨天也想说的，走到办公室门口又回来了。一直想着这事\n就算我妈骂我，就算阿姨说没事\n智媛说话的样子我最清楚\n我不说，就没人说了"],
   ["2007.09.19 (수)","고양이","猫","일촌공개",
    "옆집 고양이를 안고 지원이네 갔다. 지원이가 맨날 밥 주는 애다\n문 앞에서 고양이가 발버둥 쳤다. 안 들어가려고\n그날 밤 지원이가 쪽지 보냈다. 고양이 데려오지 마. 알레르기 생겼어\n지원이는 알레르기 없다. 내가 제일 잘 알아",
    "抱着邻居家的猫去了智媛家。那是智媛天天喂的猫\n在门口，猫拼命挣扎。不肯进去\n那天晚上智媛发来私信。别把猫带来。我过敏了\n智媛不过敏。我最清楚了"],
   ["2007.09.19 (수)","전단지","寻人启事","일촌공개",
    "전단지 만들었다. 학생증 사진으로\n엄마한테 보여줬더니 혼났다\n지원이 멀쩡한데 왜 그러냐고\n멀쩡한 게 아닌데. 나는 아는데",
    "做了寻人启事。用学生证照片\n给我妈看，被骂了\n说智媛好好的，你闹什么\n她不好好的。我知道的"],
   ["2007.09.18 (화)","카페 글","论坛里的帖子","일촌공개",
    "카페에 글 썼다. 집에 가달라고\n근데 지워졌다. 내가 안 지웠다\n댓글 단 사람들도 봤다고 했다\n누가 지우는 거야",
    "在论坛发了帖。让大家去她家\n可帖子被删了。不是我删的\n评论的人也说看见了\n是谁删的"],
   ["2007.09.16 (일)","학원에서","在补习班","일촌공개",
    "학원에서 지원이를 봤다\n근데 나를 보고 그냥 지나갔다\n지원이는 나 보면 꼭 떡볶이 얘기부터 하는데\n그 애는 인사만 했다. 너무 바르게\n복도에서 그 애 그림자가 한 박자 늦게 따라왔다. 조명 때문이겠지\n셀카 속 점이 반대쪽에 있다. 거울로 찍어서 그런가",
    "在补习班看见智媛了\n可她看见我就直接走过去了\n智媛一见我，肯定先说炒年糕\n那个人只打了招呼。太规矩了\n走廊里，那个人的影子慢了半拍跟着。应该是灯光吧\n自拍里的痣在反边。是对着镜子拍的缘故吗"]
  ];
  $("#daeun-diary-secret").innerHTML=secret.map(function(e){return entryHTML(e[0],e[1],e[2],e[3],e[4],e[5])}).join("");
  bindEntries($("#daeun-diary-secret"));
  var gb=[
   {who:"지원",whoZh:"智媛",when:"9.08",txt:"스티커사진 내 볼에 붙인 거 너지ㅋㅋ",txtZh:"我脸颊上的贴纸是你贴的吧ㅋㅋ"},
   {who:"민재",whoZh:"民宰",when:"9.08",txt:"별 스티커 나도 붙여줘. 전설의 민재한테도",txtZh:"星星贴纸也给我贴。给传说中的民宰也贴"},
   {who:"다은",whoZh:"多恩",when:"9.08",txt:"넌 축구공 붙여줄게ㅋㅋ 지원이는 내 거야",txtZh:"给你贴个足球ㅋㅋ 智媛是我的"},
   {who:"민재",whoZh:"民宰",when:"9.10",txt:"노트 사진 좀 찍어줘ㅠㅠ",txtZh:"拍一下笔记给我ㅠㅠ"},
   {who:"지원",whoZh:"智媛",when:"9.18",txt:"걱정해줘서 고마워. 나는 괜찮아.",txtZh:"谢谢你担心我。我没事。"},
   {who:"익명",whoZh:"匿名",when:"9.19",txt:"놀러왔어요~",txtZh:"来玩啦~"}
  ];
  $("#daeun-gb").innerHTML=gb.map(gbHTML).join("");
});
function tryDaeunPw(){
  var v=$("#daeun-pw").value.replace(/\D/g,"");
  if(v==="0518"||v==="518"){
    flags.daeun=true;markDiaryUnlocked("daeun");SND.arp(72);SND.wrong(0.45);$("#daeun-lock").hidden=true;$("#daeun-diary-secret").hidden=false;
    var dl=$("#daeun-links");if(dl)dl.hidden=false;applyDiscovery();
    setTimeout(function(){$("#daeun-diary-secret").scrollIntoView({block:"start"})},60);
    bump();maybeFinale();
  }else{
    SND.thud();
    var box=$("#daeun-lock");box.classList.remove("shake");void box.offsetWidth;box.classList.add("shake");
    if(v)setMsg("#daeun-pw-msg","아니야. 내 생일.","不对。是我的生日。");
    else setMsg("#daeun-pw-msg","네 자리.","四个数字。");
  }
}
$("#daeun-pw-btn").addEventListener("click",tryDaeunPw);
$("#daeun-pw").addEventListener("keydown",function(e){if(e.key==="Enter")tryDaeunPw()});

/* search */
var SEARCH_INDEX=[
 {keys:["지원 생일","한지원 생일","智媛生日","韩智媛生日","1990.03.27","0327"],title:"지원이의 미니홈피 — 프로필",titleZh:"智媛的小窝 — 个人资料",url:"miniworld.co.kr/j1won_0327",
  snip:"한지원 · 생일 1990.03.27",snipZh:"韩智媛 · 生日 1990.03.27",go:"home"},
 {keys:["한지원","지원","智媛","韩智媛"],title:"다은이의 미니홈피",titleZh:"多恩的小窝",url:"miniworld.co.kr/daeun_0518",
  snip:"지원이랑 노래방 가고 싶다 — 9월 19일에 고침",snipZh:"想和智媛去KTV — 9月19日改的",go:"daeun"},
 {keys:["한지원","지원","智媛","전단지","寻人"],title:"찾아주세요 — 전단지",titleZh:"帮我找找她 — 寻人启事",url:"miniworld.co.kr/j1won_0327/find",
  snip:"9월 14일 밤부터 연락이 안 돼요. 학생증 사진으로 만들었어요.",snipZh:"从9月14号晚上起联系不上。用学生证照片做的。",go:"find"},
 {keys:["손톱","指甲","새벽","半夜","쥐","老鼠","고양이","猫","벽","墙"],title:"새벽에 손톱 깎으면 안 되는 이유",titleZh:"半夜剪指甲为什么不行",url:"cafe.moim.net/ourtown/4815",
  snip:"주워 가는 게 있다고만 해요. 그게 뭔지는 할머니도 모른대요",snipZh:"只说有东西会捡走。那是什么，奶奶说她也不知道",go:"cafe"},
 {keys:["빨간","红字","이름","名字"],title:"빨간 글씨로 이름 쓰면 안 되는 이유",titleZh:"为什么不能用红字写名字",url:"cafe.moim.net/ourtown/4770",
  snip:"살아 있는 사람 이름은 빨간 글씨로 쓰면 안 돼요",snipZh:"活人的名字不能用红字写",go:"cafe"},
 {keys:["다은","多恩"],title:"다은이의 미니홈피",titleZh:"多恩的小窝",url:"miniworld.co.kr/daeun_0518",
  snip:"사진첩 · 다이어리 · 방명록",snipZh:"相册 · 日记 · 留言板",go:"daeun"},
 {keys:["다은 생일","多恩生日","0518"],title:"방명록 — 5월 18일",titleZh:"留言板 — 5月18日",url:"miniworld.co.kr/daeun_0518/guestbook",
  snip:"지원: 다은아 생일 축하해ㅋㅋ 선물은 떡볶이로 퉁치자",snipZh:"智媛：多恩生日快乐ㅋㅋ 礼物就用炒年糕抵吧",go:"daeun"},
 {keys:["학원","补习班","출석","出勤"],title:"학원 출석부",titleZh:"补习班出勤表",url:"www.academy.co.kr/attendance",
  snip:"한지원 — 9월 15일부터 매일 출석",snipZh:"韩智媛 — 9月15日起每天到",go:"academy"},
 {keys:["학교","모의고사","模拟考","공지","学校"],title:"학교 공지사항",titleZh:"学校公告",url:"www.school.go.kr/notice",
  snip:"9월 15일 모의고사 시간표",snipZh:"9月15日模拟考时间表",go:"school"},
 {keys:["문자","短信","휴대폰","手机","엄마","妈妈"],title:"지원이 휴대폰 문자함",titleZh:"智媛手机短信箱",url:"miniworld.co.kr/j1won_0327/sms",
  snip:"엄마, 다은, 학원, 민재",snipZh:"妈妈、多恩、补习班、民宰",go:"sms"},
 {keys:["저장","存档","옛날","archive","스냅샷"],title:"옛날 저장본",titleZh:"旧存档",url:"web.oldsave.co.kr/web/20070920/miniworld.co.kr/j1won_0327",
  snip:"2007.09.08 · 09.14 · 09.20 저장본",snipZh:"2007.09.08 · 09.14 · 09.20 的存档",go:"archive"},
 {keys:["스티커","贴纸","사진","照片","미니월드","迷你世界","小窝网"],title:"지원이의 미니홈피",titleZh:"智媛的小窝",url:"miniworld.co.kr/j1won_0327",
  snip:"스티커사진 — 2007.09.08",snipZh:"大头贴 — 2007.09.08",go:"home"},
 {keys:["떡볶이","炒年糕"],title:"다은이 다이어리 — 떡볶이",titleZh:"多恩日记 — 炒年糕",url:"miniworld.co.kr/daeun_0518/diary",
  snip:"지원이가 요즘 밥을 잘 안 먹는다. 떡볶이는 먹는다.",snipZh:"智媛最近不好好吃饭，炒年糕倒是吃。",go:"daeun"},
 {keys:["채팅온","chaton","채팅","聊天"],title:"채팅온 대화 기록",titleZh:"聊天On聊天记录",url:"chat-on.co.kr",
  snip:"다은, 민재, 반 친구들",snipZh:"多恩、民宰、班里同学",go:"nateon"},
 {keys:["카페","论坛","咖啡馆","글","帖子","모임카페","小区论坛"],title:"모임카페 — 우리동네 이야기",titleZh:"小区论坛 — 我们小区的事",url:"cafe.moim.net/ourtown",
  snip:"지원이가 스크랩해둔 글",snipZh:"智媛收藏下来的帖子",go:"cafe"},
 {keys:["base64","베이스64","디코딩","解码","인코딩","编码","암호문","密文"],title:"Base64 디코딩 — 온라인 도구",titleZh:"Base64 解码 — 在线工具",url:"www.base64.co.kr/decode",
  snip:"영어·숫자·+·/·= 로만 된 글은 Base64일 수 있어요. 붙여넣으면 원래 글이 나와요.",snipZh:"只有英文、数字和 + / = 的一串，可能是 Base64。贴进去就能解。",go:"decoder"},
 {keys:["파일명","文件名","alt","사진 이름","照片名字"],title:"사진 파일명에 숨긴 숫자",titleZh:"藏在照片文件名里的数字",url:"blog.chorok.kr/photo_tip",
  snip:"사진을 눌러 크게 보면 파일명이 보여요. 다른 사진이랑 다르게 생긴 파일명이 있으면, 그 숫자가 힌트예요.",snipZh:"点开照片看大图，能看到文件名。哪个文件名和别的不一样，那串数字就是线索。",go:"album"},
 {keys:["소스","源代码","html","주석","注释","404","주소창","地址栏"],title:"페이지 소스 보는 법",titleZh:"怎么看页面源代码",url:"blog.chorok.kr/html_tip",
  snip:"소스에서 <!-- --> 안은 화면에 안 보이는 메모예요. 메뉴에 없는 페이지는 주소창에 직접 쳐야 열려요. 404가 뜨면 뒤 숫자 네 개를 바꿔보세요.",snipZh:"源代码里 <!-- --> 中间是页面上看不见的备注。菜单里没有的页面，得在地址栏直接敲。出现404，就改最后四位数字试试。",go:"archive"},
 {keys:["#ff0000","16진수","十六进制","색상 코드","颜色代码","빨간색 코드"],title:"#FF0000은 무슨 색?",titleZh:"#FF0000 是什么颜色？",url:"blog.chorok.kr/color_tip",
  snip:"# 뒤 여섯 자리는 색상 코드예요. #FF0000은 빨간색, #000000은 검은색.",snipZh:"# 后面六位是颜色代码。#FF0000 是红色，#000000 是黑色。",go:"archive"},
 {keys:["떡볶이","炒年糕","분식","小吃"],title:"학교 앞 분식집",titleZh:"学校门口小吃店",url:"cafe.moim.net/ourtown/4802",
  snip:"떡볶이 1인분에 어묵 두 개. 사장님이 학생들 얼굴 다 외워요.",snipZh:"炒年糕1份配鱼饼2串，老板把学生的脸都记住了。",go:"bunsik"},
 {keys:["tell me","텔미","원더소녀","원더"],title:"Tell Me — 원더소녀",titleZh:"Tell Me — 奇迹少女",url:"music.chorok.kr/tellme",
  snip:"2007년 최고 히트곡. 노래방에서 다섯 번 부르는 사람도 있어요.",snipZh:"2007年最火的歌，有人在KTV唱了五遍。",go:"karaoke"},
 {keys:["노래방","ktv","歌"],title:"노래방 서비스 잘 주는 곳",titleZh:"哪家KTV送时间最大方",url:"cafe.moim.net/ourtown/4795",
  snip:"Tell Me 다섯 번 부르면 10분 더 줘요.",snipZh:"Tell Me唱五遍，多送10分钟。",go:"karaoke"},
 {keys:["도토리","橡子","미니월드 도토리","迷你世界橡子","小窝网橡子","도토리 충전","橡子充值"],title:"묻고답하기: 도토리가 뭐예요?",titleZh:"问答：橡子是什么？",url:"kin.chorok.kr/qna/dotori",
  snip:"채택된 답변: 미니월드에서 쓰는 가상화폐예요. 진짜 돈으로 충전해서 배경음악(BGM), 미니미 옷, 미니홈피 배경이랑 가구 같은 꾸미기를 사요. 1개에 약 100원이에요.",snipZh:"被采纳的回答：小窝网里用的虚拟货币。拿真钱充，买背景音乐（BGM）、迷你小人的衣服，还有小窝背景、家具这类装饰。一颗约100韩元。",go:"search",info:1},
 {keys:["도토리","橡子","민재은행","民宰银行"],title:"민재은행 도토리 장부",titleZh:"民宰银行橡子账本",url:"miniworld.co.kr/minjae_k",
  snip:"지원이 30개, 다은이 50개. 이자는 떡볶이.",snipZh:"智媛30个，多恩50个。利息是炒年糕。",go:"minjae"},
 {keys:["민재","民宰","카트경주","卡丁车竞速"],title:"민재의 미니홈피",titleZh:"民宰的小窝",url:"miniworld.co.kr/minjae_k",
  snip:"나는 전설이다 (어제 카트경주 8등)",snipZh:"我是传说（昨天卡丁车竞速第八名）",go:"minjae"},
 {keys:["선풍기","风扇","타이머","定时"],title:"선풍기 타이머 꼭 맞춰요?",titleZh:"风扇一定要定时吗？",url:"cafe.moim.net/ourtown/4788",
  snip:"엄마가 선풍기 틀고 자면 죽는다고 타이머 맞추래요.",snipZh:"妈妈说开着风扇睡觉会死，让我定个时。",go:"cafe"},
 {keys:["버스","公交","막차","末班"],title:"버스 막차 몇 시예요",titleZh:"末班车几点",url:"cafe.moim.net/ourtown/4811",
  snip:"12시까지는 다녀요. 정류장에 혼자 있으면 무섭죠.",snipZh:"开到12点。一个人在站台等，是挺吓人。",go:"bus"},
 {keys:["편의점","便利店","삼각김밥","饭团"],title:"편의점 영수증",titleZh:"便利店小票",url:"miniworld.co.kr/j1won_0327/store",
  snip:"삼각김밥, 바나나우유. 영수증은 버리지 마세요.",snipZh:"三角饭团、香蕉牛奶。小票别扔。",go:"store"},
 {keys:["스티커사진","大头贴","贴纸照","스티커","贴纸"],title:"스티커사진 가게",titleZh:"大头贴店",url:"miniworld.co.kr/j1won_0327/sticker",
  snip:"별 스티커 붙여줘요. 볼에 하나, 사진에 하나.",snipZh:"星星贴纸给贴好了。脸颊一颗，照片上一颗。",go:"stickershop"},
 {keys:["엄마","妈妈","냉장고","冰箱","쪽지","便签"],title:"엄마 쪽지",titleZh:"妈妈的便签",url:"miniworld.co.kr/j1won_0327/mom",
  snip:"냉장고 옆에 붙여둔 쪽지.",snipZh:"贴在冰箱旁边的便签。",go:"momnotes"},
 {keys:["mp3","음악","音乐","플레이리스트","歌单"],title:"MP3 플레이리스트",titleZh:"MP3 歌单",url:"miniworld.co.kr/j1won_0327/mp3",
  snip:"Tell Me, 거짓말, 하루하루…",snipZh:"Tell Me、谎言、一天一天…",go:"playlist"},
 {keys:["사진첩","相册","사진","照片"],title:"지원이 사진첩",titleZh:"智媛的相册",url:"miniworld.co.kr/j1won_0327/album",
  snip:"스티커사진, 학생증, 떡볶이…",snipZh:"大头贴、学生证、炒年糕…",go:"album"},
 {keys:["방명록","留言板","일촌","一寸"],title:"지원이 방명록",titleZh:"智媛的留言板",url:"miniworld.co.kr/j1won_0327/guestbook",
  snip:"놀러왔어요~ 일촌 신청했어요",snipZh:"来玩啦~ 申请加一寸了",go:"guestbook"},
 {keys:["삭제","관리자","지워진 글","删除","管理员","被删"],title:"모임카페 — 관리자 게시판",titleZh:"小区论坛 — 管理员版块",url:"cafe.moim.net/ourtown/admin",
  snip:"삭제된 글은 관리자만 볼 수 있어요. 게시판 검색에서 '관리자'로 찾으세요.",snipZh:"删掉的帖子只有管理员能看。在版内搜“管理员”。",go:"cafe"},
 {keys:["211.234","ip","아이피"],title:"방명록 — 새벽 2시 47분",titleZh:"留言板 — 凌晨2点47分",url:"miniworld.co.kr/j1won_0327/guestbook",
  snip:"같은 IP, 같은 시간. 놀러왔어요~",snipZh:"同一个 IP、同一个时间。来玩啦~",go:"guestbook"},
 {keys:["날씨","天气","비","下雨","우산","雨伞"],title:"그날 날씨",titleZh:"那天的天气",url:"weather.chorok.kr/20070914",
  snip:"9월 14일 밤, 비. 우산 하나에 둘이 들어갔어요.",snipZh:"9月14号晚上，下雨。一把伞挤了两个人。",go:"weather"},
 {keys:["휴대폰","手机","문자","短信"],title:"지원이 휴대폰",titleZh:"智媛的手机",url:"miniworld.co.kr/j1won_0327/sms",
  snip:"비밀번호는 생일 네 자리.",snipZh:"密码是生日，四个数字。",go:"sms"},
 {keys:["다이어리","日记","일기"],title:"지원이 다이어리",titleZh:"智媛的日记",url:"miniworld.co.kr/j1won_0327/diary",
  snip:"공개 일기는 누구나, 비공개는 비밀번호.",snipZh:"公开的日记谁都能看，私密的要密码。",go:"diary"}
];
function searchVisible(r){
  if(r.info)return true;
  if(r.go==="decoder")return stageLevel()>=4;
  if(r.go==="archive")return stageLevel()>=3;
  return accessFor(r.go).ok;
}
function searchNorm(t){return (t||"").toLowerCase().replace(/\s+/g,"")}
function doSearch(q){
  q=(q||"").trim();var box=$("#search-results");
  if(!q){box.innerHTML='<p style="color:#999;font-size:12.5px">'
    +K("찾고 싶은 걸 써보세요. 사람 이름, 물건, 날짜… 뭐든요.",
       "写下想找的东西吧，人名、东西、日期…什么都行。")+'</p>';return}
  var qn=searchNorm(q);
  var scored=[];
  SEARCH_INDEX.forEach(function(r){
    if(!searchVisible(r))return;
    var best=0;
    r.keys.forEach(function(k){
      var kn=searchNorm(k);
      if(kn===qn)best=Math.max(best,3);
      else if(qn.indexOf(kn)>-1||kn.indexOf(qn)>-1)best=Math.max(best,2);
      else if(qn.length>=2&&kn.indexOf(qn.slice(0,2))===0)best=Math.max(best,1);
    });
    if(best)scored.push({r:r,score:best});
  });
  scored.sort(function(a,b){return b.score-a.score});
  var hits=scored.slice(0,8).map(function(x){return x.r});
  var html=hits.map(function(r,i){
    return '<div class="sr"><button data-sr="'+i+'">'+K(r.title,r.titleZh)
      +(r.info||accessFor(r.go).ok?"":" 🔒")+'</button>'
      +'<div class="u">'+esc(r.url)+'</div><p>'+KB(r.snip,r.snipZh)+'</p></div>'}).join("");
  /* 관련 없는 검색도 2007년 검색 결과처럼: 묻고답하기/블로그/카페 폐화 */
  var filler=[
    {t:"묻고답하기: "+q+" 궁금해요",tz:"问答：想问一下 "+q,
     u:"kin.chorok.kr/qna/2007",
     snip:"채택된 답변: 저도 궁금해서 찾아봤는데 잘 모르겠어요. 내공 100 드립니다.",
     snipZh:"被采纳的回答：我也好奇查过，不太清楚。悬赏100分。"},
    {t:"블로그: "+q+" 후기",tz:"博客："+q+" 后记",
     u:"blog.chorok.kr/daily2007",
     snip:"오늘은 "+q+" 얘기. 사진은 내일 올릴게요. 이웃 신청 환영~",
     snipZh:"今天说"+q+"。照片明天发。欢迎加邻居~"},
    {t:"카페: "+q+" 어디가 좋아요?",tz:"咖啡馆："+q+" 哪家好？",
     u:"cafe.moim.net/ourtown",
     snip:"댓글: 저도 알고 싶어요ㅠㅠ 댓글: 검색해보세요",
     snipZh:"评论：我也想知道ㅠㅠ 评论：搜一下吧"}
  ];
  html+='<p style="color:#bbb;font-size:12px;margin:14px 0 4px">'
    +K(hits.length?"다른 결과":"검색 결과","其他结果")+'</p>'
    +filler.map(function(f){
      return '<div class="sr"><button data-filler="1">'+K(f.t,f.tz)+'</button>'
        +'<div class="u">'+esc(f.u)+'</div><p>'+KB(f.snip,f.snipZh)+'</p></div>'}).join("");
  box.innerHTML=html;
  box.querySelectorAll("[data-sr]").forEach(function(b){
    b.addEventListener("click",function(){
      var r=hits[+b.getAttribute("data-sr")];
      if(r.info){toast("채택된 답변이에요. 아래 내용 그대로예요","这是被采纳的回答，就是下面这些");return}
      var go=r.go;
      if(BOOKMARK_LABELS[go])addBookmark(go);
      goto(go)})});
  box.querySelectorAll("[data-filler]").forEach(function(b){
    b.addEventListener("click",function(){
      toast("페이지를 찾을 수 없어요. 2007년 글이라 지워졌나 봐요",
            "这个页面找不到了。2007年的帖子，好像删掉了")})});
}
function renderSearchKw(){/* 검색어 목록은 안 보여준다. 자유롭게 쳐보게 */}
$("#search-form").addEventListener("submit",function(e){e.preventDefault();doSearch($("#search-q").value)});
safe(function(){renderSearchKw();doSearch("")});

/* base64 decoder: the anonymous guestbook line, decoded in-site */
var B64_CODE="7J2066aE7J2AIOyVhOyngSDsl4bslrQuIOyngOyatCDsgqzsp4Qg7YyM7J2866qF7J2EIOu0kC4=";
var B64_PLAIN="이름은 아직 없어. 지운 사진 파일명을 봐.";
safe(function(){
  $("#decoder-bookmark").addEventListener("click",function(){goto("decoder")});
  $("#dec-fill").addEventListener("click",function(){
    if(!PZ.gbFound){$("#dec-out").innerHTML=K("가져올 글이 아직 없어요.","还没有能搬过来的留言。");return}
    $("#dec-input").value=B64_CODE;$("#dec-input").focus();
  });
  function decode(){
    var v=$("#dec-input").value.replace(/\s+/g,"");
    var out=$("#dec-out");
    if(!v){out.innerHTML=K("붙여넣어보세요.","贴进来试试。");return}
    var plain=null;
    try{
      var bin=atob(v),bytes=new Uint8Array(bin.length);
      for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
      plain=new TextDecoder("utf-8").decode(bytes);
    }catch(e){plain=null}
    if(!plain||plain.indexOf("\uFFFD")>-1){
      out.innerHTML=K("안 풀려요. 영어·숫자·+·/·= 만 있는지 확인해보세요.","解不出来。看看是不是只有英文、数字和 + / =。");
      return;
    }
    out.innerHTML=esc(plain)+(plain===B64_PLAIN?trB("我还没有名字。看那张删掉的照片的文件名。"):"");
    if(plain===B64_PLAIN&&!flags.b64){flags.b64=true;SND.arp(79);SND.wrong(0.7);bump();setTimeout(maybeFinale,600)}
  }
  $("#dec-btn").addEventListener("click",decode);
  $("#dec-input").addEventListener("keydown",function(e){
    if(e.key==="Enter"&&(e.ctrlKey||e.metaKey))decode()});
});

/* nateon */
function cline(who,whoZh,txt,txtZh,time,me,sys){
  if(sys)return '<p class="cline sys">'+K(txt,txtZh)+'</p>';
  return '<p class="cline'+(me?" me":"")+'"><b>'+K(who,whoZh)+'</b> '+K(txt,txtZh)
    +'<span class="ct">'+esc(time||"")+(time==="방금"?tr("刚刚"):"")+'</span></p>';
}
safe(function(){
  var logs=[
   {t:"다은",tz:"多恩",s:"9월 13일 — 9월 16일",sz:"9月13日 — 9月16日",lines:[
     ["다은","多恩","학원 끝났어?","补习班下课了？","23:12"],
     ["지원","智媛","응 버스야 졸려 죽겠다","嗯，在公交上，困死了","23:14",1],
     ["다은","多恩","내일 모의고사 끝나고 떡볶이 내가 삼","明天考完我请你吃炒年糕","23:15"],
     ["지원","智媛","콜. 돈은 네가 내ㅋㅋ","好。你请客ㅋㅋ","23:15",1],
     ["","","9월 15일","9月15日","",0,1],
     ["다은","多恩","모의고사 끝나고 떡볶이 내가 삼. 야","考完我请你吃炒年糕。喂","07:41"],
     ["다은","多恩","야 답 좀 해","喂，回一下啊","12:30"],
     ["다은","多恩","전화 왜 안 받아","电话怎么不接","18:22"],
     ["","","9월 16일","9月16日","",0,1],
     ["지원","智媛","미안해. 어제는 자고 있었어. 떡볶이 고마워.","对不起。昨天我在睡觉。谢谢你的炒年糕。","08:02",1],
     ["다은","多恩","너 말투 왜 그래","你说话怎么这样","08:03"],
     ["지원","智媛","목이 아파서 그래. 학원에서 봐.","嗓子疼。补习班见。","08:05",1],
     ["","","9월 18일","9月18日","",0,1],
     ["다은","多恩","카페에 글 썼어. 집에 가달라고","我在论坛发帖了，让大家去你家","20:14"],
     ["다은","多恩","글 왜 지워졌어. 네가 지웠어?","帖子怎么删了？你删的？","20:40"],
     ["다은","多恩","옛날 저장본 링크 위에 있어. 9월 8일이랑 20일 봐","旧存档链接在上面，看9月8日和20日的","20:41"]
   ]},
   {t:"반 친구들",tz:"班里同学",s:"단체방",sz:"群聊",lines:[
     ["민재","民宰","내일 모의고사 몇 시부터야","明天模拟考几点开始","9.14 22:01"],
     ["수아","秀雅","8시 반. 늦으면 문 잠근대","8点半。迟到就锁门","9.14 22:03"],
     ["지원","智媛","나 늦으면 깨워줘ㅠㅠ","我要是迟到叫醒我ㅠㅠ","9.14 22:05",1],
     ["다은","多恩","내가 전화할게","我给你打电话","9.14 22:05"],
     ["민재","民宰","민재은행 도토리 이자, 오늘부터 두 배다","民宰银行橡子利息，今天起翻倍","9.12 22:10"],
     ["다은","多恩","은행장님 그건 너무해요ㅠㅠ","行长，那太过分了ㅠㅠ","9.12 22:11"],
     ["지원","智媛","나 졸린데 춤 추면 깨ㅋㅋ Tell Me 틀어줘","我困，但跳舞就醒ㅋㅋ 放Tell Me","9.12 22:12",1],
     ["민재","民宰","지원이 요즘 조용하네","智媛最近好安静","9.17 21:40"],
     ["수아","秀雅","학원에서 봤는데 인사만 하고 갔어","在补习班看见她了，只打了招呼就走了","9.17 21:42"],
     ["다은","多恩","야 너희도 이상하지 않아?","喂，你们不觉得奇怪吗？","9.17 21:43"],
     ["민재","民宰","뭐가","什么","9.17 21:44"],
     ["다은","多恩","아니야. 됐어","没什么。算了","9.17 21:45"]
   ]},
   {t:"민재",tz:"民宰",s:"9월 5일 — 9월 17일",sz:"9月5日 — 9月17日",lines:[
     ["민재","民宰","노트 빌려줘ㅠㅠ","借我笔记ㅠㅠ","9.05 22:10"],
     ["지원","智媛","가방에 있어. 떡볶이 사면 빌려줌","在书包里。请炒年糕就借","9.05 22:11",1],
     ["민재","民宰","노트 내일 돌려줄게","笔记明天还你","9.16 21:02"],
     ["지원","智媛","괜찮아. 천천히 줘.","没事。慢慢还。","9.17 09:12",1],
     ["민재","民宰","어… 응","啊…嗯","9.17 09:13"]
   ]}
  ];
  $("#nateon-list").innerHTML=logs.map(function(l){
    return '<div class="chatwin"><div class="ch-top"><span>'+K(l.t,l.tz)+'</span>'
      +'<span style="font-weight:normal;color:#7aa7bd;font-size:11.5px">'+K(l.s,l.sz)+'</span></div>'
      +'<div class="ch-body">'+l.lines.map(function(x){return cline(x[0],x[1],x[2],x[3],x[4],x[5],x[6])}).join("")+'</div></div>';
  }).join("");
  var live=$("#nateon-live");
  live.innerHTML=cline("다은","多恩","야, 왔어? 채팅온으로도 얘기하자","喂，来了？在聊天On上也聊吧","방금");
  var replies=[
   ["쪽지함이랑 여기랑, 둘 다 나야. 헷갈리지 마","私信箱和这里，都是我。别搞混"],
   ["뭐 봤어? …말해줘. 나도 궁금해","你看到什么了？…告诉我。我也好奇"],
   ["걔는 아직 자. 깨우면 또 울어","她还在睡。吵醒她，她又要哭"],
   ["이상한 거 있으면, 그건 걔가 아니야","有不对劲的，那不是她"],
   ["방명록에 사인했어? 이름 손으로 써줘야 누가 왔는지 알아","留言板签名了吗？手写名字，我才知道谁来过"],
   ["고양이 얘기는 하지 마. 걔가 또 데려올까 봐 무서워","别提猫的事。我怕她又把猫带来"],
   ["천천히 봐. 나는 여기 있어","慢慢看。我在这里"]
  ];
  var ri=0;
  $("#nateon-form").addEventListener("submit",function(e){
    e.preventDefault();
    var v=$("#nateon-input").value.trim();if(!v)return;
    $("#nateon-input").value="";
    live.innerHTML+=cline(player.name,"",v,"","방금",1);
    var r=replies[Math.min(ri,replies.length-1)];ri++;
    setTimeout(function(){
      live.innerHTML+=cline("다은","多恩",r[0],r[1],"방금");
      live.scrollTop=live.scrollHeight;bump();
    },700);
    live.scrollTop=live.scrollHeight;
  });
});

/* sms */
var SMS=[
 {id:"memo",who:"내 메모",whoZh:"我的备忘",lines:[
   ["채팅온 아이디는 미니월드랑 같아. j1won_0327","聊天On的账号和小窝网一样，j1won_0327。","9.10 23:58",1],
   ["비밀번호는 맨날 듣는 노래 제목이랑, 쉬고 싶었던 날. 띄어쓰기 없이.","密码是天天听的那首歌名，加上想休息的那天，不要空格。","9.10 23:59",1],
   ["다은이한테는 말하지 마. 걔는 목소리만 들어도 알아","别告诉多恩。她光听声音就听得出来","9.11 00:01",1]
 ]},
 {who:"엄마",whoZh:"妈妈",lines:[
   ["지원아 밥은 냉장고에 있어. 데워 먹어","智媛啊，饭在冰箱里。热了吃","9.13 18:02",0],
   ["응 엄마. 학원 끝나고 먹을게","嗯妈妈，补习班下课再吃","9.13 18:05",1],
   ["모의고사 날이야. 아침 먹고 가. 죽 끓여놨어","今天模拟考。吃了早饭再走。粥煮好了","9.15 07:30",0],
   ["고마워요 엄마. 맛있게 먹었어요.","谢谢妈妈。吃得很香。","9.15 08:10",1],
   ["요즘 밥 두 그릇씩 먹네. 보기 좋다","最近吃两碗饭呢。看着真好","9.18 19:44",0],
   ["엄마가 해준 게 맛있어서요.","因为妈妈做的很好吃。","9.18 19:46",1],
   ["다은이가 자꾸 전화하네. 무슨 일 있니","多恩一直打电话。有什么事吗","9.19 21:03",0],
   ["아무 일 없어요. 걱정하지 마세요.","没什么事。别担心。","9.19 21:05",1]
 ]},
 {who:"다은",whoZh:"多恩",lines:[
   ["야 모의고사 끝나고 떡볶이","喂，考完吃炒年糕","9.15 07:41",0],
   ["야","喂","9.15 12:30",0],
   ["전화 좀 받아","接一下电话","9.15 18:22",0],
   ["너희 집 앞이야. 문 열어봐","我在你家门口，开下门啊","9.15 21:47",0],
   ["미안해. 자고 있었어.","对不起。我在睡觉。","9.16 08:02",1],
   ["너 누구야","你是谁","9.18 20:42",0],
   ["고양이 데려오지 마. 알레르기 생겼어.","别把猫带来。我过敏了。","9.19 22:14",1],
   ["너 알레르기 없잖아","你不过敏的","9.19 22:15",0]
 ]},
 {who:"학원",whoZh:"补习班",lines:[
   ["[학원] 9월 15일 모의고사 대비 수업은 정상 진행됩니다","[补习班] 9月15日模拟考备考课照常上","9.14 17:00",0],
   ["[학원] 한지원 학생 출석 확인됐습니다","[补习班] 韩智媛同学已确认到课","9.15 09:02",0],
   ["[학원] 한지원 학생 출석 확인됐습니다","[补习班] 韩智媛同学已确认到课","9.16 09:01",0],
   ["[학원] 한지원 학생 출석 확인됐습니다","[补习班] 韩智媛同学已确认到课","9.20 09:01",0]
 ]},
 {who:"민재",whoZh:"民宰",lines:[
   ["노트 내일 돌려줄게","笔记明天还你","9.16 21:02",0],
   ["괜찮아. 천천히 줘.","没事。慢慢还。","9.17 09:12",1]
 ]},
 {who:"스티커사진 가게",whoZh:"大头贴店",lines:[
   ["사진 찾으러 오세요. 별 스티커 서비스로 붙여드렸어요","来取照片吧。星星贴纸免费给您贴上了","9.09 15:20",0]
 ]}
];
safe(function(){
  var scr=$("#sms-scr"),back=$("#sms-back");
  function list(){
    back.hidden=true;
    scr.innerHTML="<h3>"+K("문자함","短信箱")+"<span>2007.09.20</span></h3>"
      +SMS.map(function(t,i){
        var last=t.lines[t.lines.length-1];
        return '<button class="sms-row" data-sms="'+i+'"><b>'+K(t.who,t.whoZh)+'</b>'
          +'<span>'+esc(last[0])+tr(last[1])+'</span></button>'}).join("");
    scr.querySelectorAll("[data-sms]").forEach(function(b){
      b.addEventListener("click",function(){
        var t=SMS[+b.getAttribute("data-sms")];thread(t);
        if(t.id==="memo")addBookmark("nateon");
        else if(t.who==="엄마")addBookmark("momnotes");
        else if(t.who==="스티커사진 가게")addBookmark("stickershop");
      })});
  }
  function thread(t){
    back.hidden=false;
    scr.innerHTML="<h3>"+K(t.who,t.whoZh)+"<span></span></h3>"
      +t.lines.map(function(l){
        return '<div class="sms-bub'+(l[3]?" me":"")+'">'+KB(l[0],l[1])
          +'<span class="when">'+esc(l[2])+'</span></div>'}).join("");
  }
  back.addEventListener("click",list);
  list();
});

/* school */
safe(function(){
  var notices=[
   ["2007.09.14","9월 모의고사 안내","9月模拟考通知",
    "9월 15일 토요일, 오전 8시 30분까지 등교하세요.\n준비물: 수험표, 컴퓨터용 사인펜.\n결석하는 학생은 담임 선생님께 전화하세요.",
    "9月15日周六，上午8点半前到校。\n带准考证、机读卡笔。\n来不了的给班主任打电话。"],
   ["2007.09.06","복장 검사 안내","着装检查通知",
    "앞머리는 눈썹 위, 치마 길이는 무릎 위 5cm까지만 허용합니다.\n명찰을 꼭 착용하세요.",
    "刘海必须在眉毛以上，裙子最短到膝盖以上5厘米。\n名牌必须戴好。"],
   ["2007.09.10","급식 메뉴","食堂菜单",
    "월: 미역국, 김치, 멸치볶음\n화: 된장국, 계란말이\n수: 떡볶이 (특식)",
    "周一：海带汤、泡菜、炒小鱼干\n周二：大酱汤、鸡蛋卷\n周三：炒年糕（特餐）"],
   ["2007.09.17","도서관 야간 개방","图书馆夜间开放",
    "시험 기간 동안 도서관을 밤 10시까지 엽니다.\n졸면 사서 선생님이 깨웁니다.",
    "考试期间图书馆开到晚上10点。\n打瞌睡，图书老师会来叫醒你。"],
   ["2007.09.19","학급 사진 촬영","班级合照",
    "9월 21일 학급 사진을 찍습니다.\n교복을 단정히 입고 오세요. 빠지는 학생은 미리 말하세요.",
    "9月21日拍班级合照，\n穿整齐的校服来。来不了的提前说。"]
  ];
  $("#school-list").innerHTML=notices.map(function(n){return noticeHTML(n[0],n[1],n[2],n[3],n[4])}).join("");
  bindNotices($("#school-list"));
});

/* academy */
safe(function(){
  var days=[["월","周一"],["화","周二"],["수","周三"],["목","周四"],["금","周五"],["토","周六"]];
  var rows=[
   ["19:00","수학","数学","영어","英语","수학","数学","국어","语文","수학","数学","모의고사","模拟考"],
   ["21:00","영어","英语","수학","数学","국어","语文","수학","数学","영어","英语","자습","自习"],
   ["22:30","자습","自习","자습","自习","자습","自习","자습","自习","자습","自习","—","—"]
  ];
  var html='<table class="tt"><tr><th></th>'+days.map(function(d){return "<th>"+K(d[0],d[1])+"</th>"}).join("")+"</tr>";
  rows.forEach(function(r){
    html+="<tr><th>"+r[0]+"</th>";
    for(var i=1;i<r.length;i+=2)html+="<td>"+K(r[i],r[i+1])+"</td>";
    html+="</tr>";
  });
  $("#academy-tt").innerHTML=html+"</table>";
  var attend=[
   ["9.11","출석. 수업 중에 졸았다. 숙제는 반만 해왔다.","到。上课打瞌睡了。作业只写了一半。"],
   ["9.12","출석. 버스에서 자다가 한 정거장 지나쳤다.","到。在公交上睡过了一站。"],
   ["9.13","출석. 다은이랑 복도에서 떡볶이 얘기만 했다.","到。和多恩在走廊只聊炒年糕。"],
   ["9.14","출석. 내일 모의고사라고 일찍 갔다.","到。说明天要模拟考，早走了。"],
   ["9.15","출석. 조용했다. 숙제를 다 해왔다.","到。很安静。作业全写完了。"],
   ["9.16","출석. 다은이가 말을 걸었는데 인사만 했다.","到。多恩跟她说话，她只打了招呼。"],
   ["9.17","출석. 민재 노트를 돌려줬다. 글씨가 바르다.","到。还了民宰的笔记。字很规矩。"],
   ["9.18","출석. 쉬는 시간에도 자리에 앉아 있었다.","到。休息时间也坐在座位上。"],
   ["9.19","출석. 선생님이 칭찬했다. 웃었다.","到。老师夸了她。她笑了。"],
   ["9.20","출석. 새 셀카를 찍었다고 했다.","到。说拍了新自拍。"]
  ];
  var tabs=$("#attend-tabs"),body=$("#attend-body");
  attend.forEach(function(a,i){
    var b=document.createElement("button");b.type="button";b.textContent=a[0];
    if(i===attend.length-1)b.className="on";
    b.addEventListener("click",function(){
      tabs.querySelectorAll("button").forEach(function(x){x.classList.remove("on")});
      b.classList.add("on");show(a);
    });
    tabs.appendChild(b);
  });
  function show(a){body.innerHTML='<div class="attend"><b>'+a[0]+'</b> <span class="stamp">'
    +K("출석","到")+'</span><br>'+KB(a[1],a[2])+'</div>'}
  show(attend[attend.length-1]);
  var map=$("#seatmap"),note=$("#seat-note");
  for(var i=1;i<=24;i++){
    (function(n){
      var b=document.createElement("button");b.type="button";b.textContent=n;
      if(n===17)b.className="her";
      b.addEventListener("click",function(){
        map.querySelectorAll("button").forEach(function(x){x.classList.remove("picked")});
        b.classList.add("picked");
        if(n===17)note.innerHTML=KB("17번, 창가 자리. 지원이 자리.\n책상 서랍에 별 스티커랑 지우개만 있다.",
          "17号，靠窗。智媛的座位。\n课桌抽屉里只有星星贴纸和橡皮。");
        else if(n===16)note.innerHTML=KB("16번, 민재 자리. 노트가 쌓여 있다.","16号，民宰的座位。笔记堆着。");
        else if(n===18)note.innerHTML=KB("18번, 빈 자리. 아무도 안 앉는다.","18号，空座。没人坐。");
        else note.innerHTML=KB(n+"번 자리.",""+n+"号座位。");
      });
      map.appendChild(b);
    })(i);
  }
});

/* archive snapshots + compare + source
   主线1：三日期对照，9.20里点出3处9.14之后被改过的行（共4处，任3处），
   才拼出隐藏草稿入口线索；叠图滑杆只是对照工具，不再直接过关 */
function snapLines(title,intro,bgm,ilchon,recent,recentZh){
  return [["title",title[0],title[1]],
   ["id","j1won_0327 · 생일 1990.03.27","j1won_0327 · 生日 1990.03.27"],
   ["intro",intro[0],intro[1]],
   ["tteok","다은아 떡볶이 사줘","多恩请我吃炒年糕"],
   ["bgm",bgm[0],bgm[1]],
   ["ilchon",ilchon[0],ilchon[1]],
   ["recent",recent,recentZh]];
}
var SNAPSHOTS=[
 {d:"2007.09.08",lines:snapLines(
   ["지원이의 작은 방 ♡","智媛的小窝 ♡"],
   ["소개: 시험 끝나면 노래방 가자ㅠㅠ","介绍：考完去KTV吧ㅠㅠ"],
   ["배경음악: Tell Me - 원더소녀","背景音乐：Tell Me - 奇迹少女"],
   ["일촌: 다은, 민재","一寸：多恩、民宰"],
   "최근 글: 스티커사진 (9.08)","最近：大头贴（9.08）")},
 {d:"2007.09.14",lines:snapLines(
   ["지원이의 작은 방 ♡","智媛的小窝 ♡"],
   ["소개: 시험 끝나면 노래방 가자ㅠㅠ","介绍：考完去KTV吧ㅠㅠ"],
   ["배경음악: Tell Me - 원더소녀","背景音乐：Tell Me - 奇迹少女"],
   ["일촌: 다은, 민재","一寸：多恩、民宰"],
   "최근 글: 내일만… (9.14)","最近：就明天一天…（9.14）")},
 {d:"2007.09.20",lines:snapLines(
   ["지원이의 작은 방.","智媛的小窝。"],
   ["소개: 시험 끝나면 노래방 가자.","介绍：考完去KTV。"],
   ["배경음악: —","背景音乐：—"],
   ["일촌: 다은, 민재, 익명","一寸：多恩、民宰、匿名"],
   "최근 글: 새 셀카 (9.20)","最近：新自拍（9.20）")}
];
var ARCH_DIFFS={title:1,intro:1,bgm:1,ilchon:1};
function snapText(s,zh){return s.lines.map(function(l){return zh?l[2]:l[1]}).join("\n")}
safe(function(){
  var body=$("#arch-body"),cur=0;
  function archCount(){return Object.keys(PZ.archFound).length}
  function showClue(){
    var clue=$("#arch-clue");clue.hidden=false;
    clue.innerHTML=esc("표시한 곳이 세 군데예요. 전부 9월 14일 뒤에 바뀐 거예요.\n메뉴에 없는 페이지는 주소 뒤에 네 자리를 붙여야 열려요. 숫자는 지운 사진 파일명에 있어요.")
      +trB("标出的有三处，全是9月14日之后改的。\n菜单里没有的页面，要在地址最后加上四位数字才能打开。数字在删掉的照片文件名里。");
  }
  function show(i){
    cur=i;var s=SNAPSHOTS[i];
    if(i<2){
      body.innerHTML='<div class="draft"><div class="dh">'+s.d+' 저장본'+tr("存档")+'</div>'
        +KB(snapText(s),snapText(s,true))+'</div>';
    }else{
      body.innerHTML='<div class="draft"><div class="dh">'+s.d+' 저장본'+tr("存档")+'</div>'
        +s.lines.map(function(l){
          var found=!!PZ.archFound[l[0]];
          return '<button type="button" class="arch-line'+(found?" found":"")+'" data-line="'+l[0]
            +'" aria-pressed="'+(found?"true":"false")+'">'+esc(l[1])+tr(l[2])
            +(found?'<span class="mark">✓</span>':"")+"</button>"}).join("")
        +"</div>";
    }
    if(flags.archive)showClue();
  }
  show(0);
  $("#arch-tabs").querySelectorAll("button").forEach(function(b){
    b.addEventListener("click",function(){
      $("#arch-tabs").querySelectorAll("button").forEach(function(x){x.classList.remove("on")});
      b.classList.add("on");show(+b.getAttribute("data-arch"));
    });
  });
  body.addEventListener("click",function(e){
    var el=e.target.closest?e.target.closest("[data-line]"):null;
    if(!el||cur!==2)return;
    var id=el.getAttribute("data-line");
    if(PZ.archFound[id]){
      setMsg("#arch-msg","이미 표시한 곳이에요. ("+Math.min(archCount(),3)+"/3)",
        "这里已经标过了。（"+Math.min(archCount(),3)+"/3）");return}
    if(ARCH_DIFFS[id]){
      PZ.archFound[id]=true;pzProgress();SND.tick();SND.wrong(0.45);bump();
      var n=archCount();show(2);
      if(n>=3&&!flags.archive){
        flags.archive=true;SND.clack();SND.wrong(0.6);showClue();
        setMsg("#arch-msg","세 군데 다 표시했어요.","三处都标好了。");
        maybeFinale();
      }else setMsg("#arch-msg","표시했어요. ("+n+"/3)","标好了。（"+n+"/3）");
    }else{
      PZ.archWrong++;SND.thud();bump();
      el.classList.remove("wrong-flash");void el.offsetWidth;el.classList.add("wrong-flash");
      setTimeout(function(){el.classList.remove("wrong-flash")},700);
      if(id==="recent")setMsg("#arch-msg","새 글은 원래 바뀌어요.","新帖子本来就会变。");
      else setMsg("#arch-msg","그 줄은 그대로예요.","那行没变。");
      if(PZ.archWrong===4)setTimeout(function(){
        guide("g-arch-stuck","아직 다 안 봤어.","你还没看完。")},1200);
    }
  });
  $("#cmp-under").innerHTML=KB(snapText(SNAPSHOTS[2]),snapText(SNAPSHOTS[2],true));
  $("#cmp-over").innerHTML=KB(snapText(SNAPSHOTS[0]),snapText(SNAPSHOTS[0],true));
  var cmp=$("#cmp"),bar=$("#cmp-bar"),over=$("#cmp-over"),dragging=false,pct=50;
  function setPct(p){
    p=Math.max(4,Math.min(96,p));pct=p;
    over.style.clipPath="inset(0 "+(100-p)+"% 0 0)";
    bar.style.left=p+"%";cmp.setAttribute("aria-valuenow",Math.round(p));
  }
  cmp.addEventListener("keydown",function(e){
    if(e.key==="ArrowLeft"){setPct(pct-10);e.preventDefault()}
    else if(e.key==="ArrowRight"){setPct(pct+10);e.preventDefault()}
    else if(e.key==="Home"){setPct(4);e.preventDefault()}
    else if(e.key==="End"){setPct(96);e.preventDefault()}
  });
  function move(e){
    var r=cmp.getBoundingClientRect();
    setPct((e.clientX-r.left)/r.width*100);
  }
  cmp.addEventListener("pointerdown",function(e){dragging=true;cmp.setPointerCapture(e.pointerId);move(e);e.preventDefault()});
  cmp.addEventListener("pointermove",function(e){if(dragging)move(e)});
  cmp.addEventListener("pointerup",function(){dragging=false});
  $("#src-btn").addEventListener("click",function(){
    var box=$("#src-box");box.hidden=!box.hidden;
    if(!box.hidden&&!box.innerHTML){SND.wrong(0.65);setTimeout(function(){SND.breath(0.5)},900);
      /* 韩文注释逐条配中文对照：暖字行=译文，深红底行=关键线索，不开翻译也能玩 */
      box.innerHTML='<span class="src-zh">'+esc("（韩文下面一行是中文译文，深红底行是关键线索）")+"</span>\n"
        +esc("<html>\n  <title>지원이의 미니홈피 - 미니월드</title>\n")
        +'<span class="src-zh">'+esc("  <!-- 译：智媛的小窝 - 小窝网 -->")+"</span>\n"
        +'<span style="color:#8fae7a">'+esc("  <!-- 9.08 지원: 별 스티커는 다은이가 붙인 거 -->")+"</span>\n"
        +'<span class="src-zh">'+esc("  <!-- 译：9.08 智媛：星星贴纸是多恩贴的 -->")+"</span>"
        +esc("\n  <div class=\"intro\">시험 끝나면 노래방 가자.</div>\n")
        +'<span class="src-zh">'+esc("  <!-- 译：介绍写的是「考完去KTV吧。」 -->")+"</span>\n"
        +'<span style="color:#ffb3c6">'+esc("  <!-- 9.20 : 소개 고쳤어. ♡랑 ㅠㅠ는 지웠어. 그게 더 지원이 같아 -->")+"</span>\n"
        +'<span class="src-zh">'+esc("  <!-- 译：9.20：介绍改过了。♡和ㅠㅠ删掉了。那样更像智媛 -->")+"</span>\n"
        +esc('  <img src="del_0247.jpg" alt="빈 의자">\n')
        +'<span class="src-zh">'+esc("  <!-- 译：图片说明是「空椅子」，文件名 del_0247.jpg -->")+"</span>\n"
        +'<span style="color:#ffb3c6">'+esc("  <!-- 임시저장 페이지는 메뉴에 없음: /____ 지운 사진 파일명 네 자리 -->")+"</span>\n"
        +'<span class="src-key">'+esc("  <!-- 译：草稿页不在菜单里：地址最后加 /____，填删掉的照片文件名的四位数字 -->")+"</span>\n"
        +'<span style="color:#e03131">'+esc("  <!-- 이름은 #FF0000으로 쓰면 안 돼 -->")+"</span>\n"
        +'<span class="src-key">'+esc("  <!-- 译：名字不要用 #FF0000（纯红色）写 -->")+"</span>\n"
        +'<span style="color:#ffb3c6">'+esc("  <!-- 보고 있어? -->")+"</span>\n"
        +'<span class="src-zh">'+esc("  <!-- 译：你在看吗？ -->")+"</span>"
        +esc("\n</html>");
    }
  });
});

/* hidden drafts */
safe(function(){
  var drafts=[
   ["2007.09.14 밤 · 엄마한테 (안 보냄)","9月14日晚 · 给妈妈（没发）",
    "엄마 미안해\n성적표 얘기할 때 나도 알아. 나도 잘하고 싶어\n근데 하루만 자고 싶어. 하루만 쉬면 진짜 괜찮아질 것 같아\n내일 모의고사 끝나면 떡볶이 먹을래. 다은이가 사준대",
    "妈妈对不起\n你说成绩单的时候我也知道。我也想考好\n可我想睡一天。休息一天，真的就能好起来\n明天考完想吃炒年糕，多恩说她请"],
   ["글씨 연습","练字",
    "다은아 미안해.\n다은아 미안해.\n걱정해줘서 고마워.\n나는 괜찮아.\n나는 괜찮아.",
    "多恩对不起。\n多恩对不起。\n谢谢你担心我。\n我没事。\n我没事。"],
   ["목소리 연습","练声音",
    "다은아.\n다은아, 미안해.\n목이 아파서 그래.\n목이 아파서, 그래.",
    "多恩。\n多恩，对不起。\n嗓子疼。\n嗓子，疼。"],
   ["지운 답글","删掉的回复",
    "다은아 나 여기 있어\n자는 거 아니야. 깨워줘\n— 지워짐",
    "多恩，我在这里\n我不是在睡觉。叫醒我\n— 已删除"],
   ["살 것","要买的",
    "지우개, 컴퓨터용 사인펜\n다은이 생일 선물 (지남)\n별 스티커",
    "橡皮、机读卡笔\n多恩的生日礼物（过期了）\n星星贴纸"]
  ];
  $("#hidden-body").innerHTML=drafts.map(function(d){
    return '<div class="draft"><div class="dh">'+K(d[0],d[1])+'</div>'+KB(d[2],d[3])+'</div>'}).join("");
});

/* flyer drafts */
var FLYERS=[
 ["9월 16일 초안","9月16日草稿",
  "지원이 찾는 글\n9월 14일부터 답이 없어요.\n셀카 사진 붙임. 다은이가 찍어준 거.\n연락 주세요.",
  "找智媛\n从9月14号起没回我。\n贴了自拍照片，多恩拍的。\n联系我。"],
 ["9월 17일 초안","9月17日草稿",
  "찾아주세요\n한지원, 만 17세. 1990.03.27. 학원에는 온대요.\n근데 그 애는 지원이가 아니에요.\n— 이 문장, 사람들이 믿을까",
  "帮我找找她\n韩智媛，17岁。1990.03.27。听说补习班她去了。\n可那个人不是智媛。\n— 这句话，大家会信吗"],
 ["9월 19일 마지막","9月19日最后一版",
  "찾아주세요\n학생증 사진으로 바꿨다. 셀카는 너무 웃고 있어서.\n본 사람 있으면 어른한테 먼저 말해주세요. 오늘 안에요.",
  "帮我找找她\n换成了学生证照片，自拍笑得太开心了。\n谁看见了，先告诉大人，就今天。"]
];
safe(function(){
  var box=$("#flyer-draft");
  function show(i){
    var f=FLYERS[i];
    box.innerHTML='<div class="draft"><div class="dh">'+K(f[0],f[1])+'</div>'+KB(f[2],f[3])+'</div>';
  }
  show(2);
  $("#flyer-tabs").querySelectorAll("button").forEach(function(b){
    b.addEventListener("click",function(){
      $("#flyer-tabs").querySelectorAll("button").forEach(function(x){x.classList.remove("on")});
      b.classList.add("on");show(+b.getAttribute("data-flyer"));
    });
  });
});

/* browser address + site shortcuts */
var ROUTES={home:"miniworld.co.kr/j1won_0327",diary:"miniworld.co.kr/j1won_0327/diary",
 album:"miniworld.co.kr/j1won_0327/album",guestbook:"miniworld.co.kr/j1won_0327/guestbook",
 cafe:"cafe.moim.net/ourtown",messages:"miniworld.co.kr/j1won_0327/messages",
 find:"miniworld.co.kr/j1won_0327/find",mine:"miniworld.co.kr/j1won_0327/mine",
 daeun:"miniworld.co.kr/daeun_0518",search:"search.chorok.kr",nateon:"chat-on.co.kr",
 sms:"miniworld.co.kr/j1won_0327/sms",school:"www.school.go.kr/notice",
 academy:"www.academy.co.kr/attendance",
 archive:"web.oldsave.co.kr/web/20070920/miniworld.co.kr/j1won_0327",
 hidden:"miniworld.co.kr/j1won_0327/0247",decoder:"www.base64.co.kr/decode",
 notfound:""};
function goAddr(){
  var v=$("#addr").value.trim().toLowerCase();
  var dest=null;
  if(/j1won_(0327|0914)\/(0247|0327|0914)/.test(v))dest="hidden"; /* filename digits; old paths still work */
  else if(/base64|디코더|decoder/.test(v))dest="decoder";
  else if(/daeun_0518\/phone|다은이 휴대폰/.test(v))dest="daeunphone";
  else if(/minjae|민재/.test(v))dest="minjae";
  else if(/oldsave|archive|저장/.test(v))dest="archive";
  else if(/class\/2-3|반 게시판/.test(v))dest="classboard";
  else if(/\/library|도서관/.test(v))dest="library";
  else if(/\/lunch|급식/.test(v))dest="lunch";
  else if(/\/teacher|선생님/.test(v))dest="teacher";
  else if(/\/lost|분실물/.test(v))dest="lostfound";
  else if(/photo\.co|사진관/.test(v))dest="photostudio";
  else if(/store24|편의점/.test(v))dest="store";
  else if(/vending|자판기/.test(v))dest="vending";
  else if(/\/last|막차/.test(v))dest="lastbus";
  else if(/stickerphoto|스티커사진 가게/.test(v))dest="stickershop";
  else if(/bus\.seoul|버스/.test(v))dest="bus";
  else if(/bunsik|분식/.test(v))dest="bunsik";
  else if(/karaoke|노래방/.test(v))dest="karaoke";
  else if(/weather\.go\.kr|날씨|weather/.test(v))dest="weather";
  else if(/\/mp3|재생 목록/.test(v))dest="playlist";
  else if(/\/memo|냉장고|엄마 쪽지/.test(v))dest="momnotes";
  else if(/daeun|다은/.test(v))dest="daeun";
  else if(/chorok|초록|search|검색/.test(v))dest="search";
  else if(/chat-on|chaton|채팅온/.test(v))dest="nateon";
  else if(/sms|phone|문자|휴대폰/.test(v))dest="sms";
  else if(/school|학교/.test(v))dest="school";
  else if(/academy|학원/.test(v))dest="academy";
  else if(/cafe|카페/.test(v))dest="cafe";
  else if(/diary|다이어리/.test(v))dest="diary";
  else if(/album|사진/.test(v))dest="album";
  else if(/guestbook|방명록/.test(v))dest="guestbook";
  else if(/messages|쪽지/.test(v))dest="messages";
  else if(/find|전단지/.test(v))dest="find";
  else if(/\/mine|내 방/.test(v))dest="mine";
  else if(/miniworld|미니월드|j1won|지원/.test(v))dest="home";
  if(dest==="hidden"&&/0247/.test(v))flags.fname=true;
  goto(dest||"notfound");
  /* 改地址补上文件名这一步时，隐藏页可能早已来过、不会再触发终局检查 */
  if(dest==="hidden")setTimeout(function(){maybeFinale()},700);
  if(!dest)$("#addr").value=v;
}
safe(function(){$("#addr-go").addEventListener("click",goAddr);
$("#addr").addEventListener("keydown",function(e){if(e.key==="Enter")goAddr()});
$$("#sites a").forEach(function(b){
  b.addEventListener("click",function(e){e.preventDefault();
    b.classList.remove("hasnew");goto(b.getAttribute("data-site"))});
});
$("#nf-home").addEventListener("click",function(){goto("home")});});
function markSite(site){
  var b=document.querySelector('#sites a[data-site="'+site+'"]');
  if(b&&!$("#page-"+site).classList.contains("active"))b.classList.add("hasnew");
}


/* ---------- bookmarked sub-sites ---------- */
var EXTRA={
 minjae:{label:"민재 방",labelZh:"民宰的房间",route:"miniworld.co.kr/minjae_k",items:[
  ["d","2007.09.19","답장 없음","没回复","전체공개","지원이한테 쪽지 보냈는데 답이 없다\n원래는 은행 망해라ㅋㅋ 하고 바로 답하는데\n다은이는 카페 글 지워졌다고 난리고\n나만 장난치는 것 같다","给智媛发了私信，没回\n原来她会立刻回“银行倒闭吧ㅋㅋ”\n多恩在闹论坛帖子被删的事\n好像只有我在开玩笑"],
  ["d","2007.09.17","지원이","智媛","전체공개","지원이가 노트 돌려줬다\n글씨가 너무 바르다. 원래 낙서투성이였는데. 별이랑 떡볶이 그림도 없고\n이어폰도 양쪽 다 끼고 있었다. 원래 왼쪽만 나오는데\n뭐지. 내가 기억력이 좋은 건데","智媛把笔记还我了\n字太规矩了。原来全是涂鸦的。星星和炒年糕的画也没了\n耳机也两边都戴着。原来只有左边有声\n怎么回事。明明是我记性好"],
  ["d","2007.09.16","학원에서","在补习班","전체공개","지원이가 인사만 하고 지나갔다\n원래 나 보면 민재은행 망했냐고 묻는데\n밥도 두 그릇 먹었다. 지원이는 한 그릇도 다 못 먹는데\n다은이한테 말했더니 중2병이래. …아닌데","智媛只打了招呼就走过去了\n原来一见我就问民宰银行倒闭没\n饭也吃了两碗。智媛原来一碗都吃不完的\n跟多恩说了，她说我中二病。…不是的"],
  ["d","2007.09.14","모의고사 전날","模拟考前一天","전체공개","셋이서 공부했다. 지원이는 졸면서도 Tell Me 춤은 다 췄다ㅋㅋ\n다은이는 맞춤법 세 개 틀리고, 지원이가 고쳐줬다\n내일 끝나면 떡볶이. 다은이가 산다. 민재은행 이자도 받는다","三个人一起学习。智媛困成那样，还把 Tell Me 的舞跳完了ㅋㅋ\n多恩写错三个字，智媛给她改了\n明天考完吃炒年糕，多恩请。民宰银行的利息也照收"],
  ["d","2007.09.12","카트경주 전설","卡丁车竞速传说","전체공개","점심시간 카트경주, 내가 전설이라고 했는데 8등 했다\n다은이가 1등 했다. 지원이는 춤 추느라 출발도 늦었다ㅋㅋ\n다음엔 총싸움 게임이다. 거기선 내가 진짜 전설이다","午休玩卡丁车竞速，我说我是传说，结果第八名\n多恩第一。智媛跳舞跳得出发都晚了ㅋㅋ\n下次玩枪战游戏，在那儿我才是真传说"],
  ["d","2007.09.10","축구","足球","전체공개","점심시간 축구 이겼다\n다은이가 응원하다 목 쉬었다ㅋㅋ 지원이는 졸리다고 하면서 끝까지 봤다\n승리 기념으로 도토리 빚 10개씩 깎아줬다. 은행장님은 너그럽다","午休踢球赢了\n多恩喊得嗓子都哑了ㅋㅋ 智媛说困，还坚持看到最后\n胜利纪念，橡子债每人减10个。行长很大方吧"],
  ["d","2007.09.05","민재은행 개업","民宰银行开业","전체공개","민재은행 개업했다. 도토리로 거래한다\n지원이 빚 30개 (노트 빌려줌), 다은이 빚 50개 (맞춤법 봐줌)\n이자는 떡볶이로 받는다. 전설의 은행장 민재","民宰银行开业了，用橡子交易\n智媛欠30个（借笔记），多恩欠50个（帮看错别字）\n利息用炒年糕收。——传说中的行长民宰"],
  ["g","지원","智媛","9.06","은행 망해라ㅋㅋ 도토리 빚은 떡볶이로 갚을게","银行倒闭吧ㅋㅋ 橡子债用炒年糕还"],
  ["g","다은","多恩","9.06","은행장님, 지원이 빚은 내가 갚을게요 (맞춤법 또 틀림)","行长，智媛的债我替她还（错别字又写错了）"],
  ["g","민재","民宰","9.06","은행장님은 오늘도 멋있다. 방명록 도장 찍고 가세요","行长今天也很帅，留言板打个卡再走"],
  ["g","다은","多恩","9.16","야 지원이 이상하지 않아?","喂，智媛不奇怪吗？"],
  ["g","민재","民宰","9.16","조용해졌어. 인사만 해. 원래 은행 망했냐고 묻는데","变安静了，只打招呼。原来还会问银行倒闭没呢"],
  ["g","지원","智媛","9.18","걱정해줘서 고마워. 나는 괜찮아.","谢谢你担心我。我没事。"],
  ["g","민재","民宰","9.19","야, 은행 이자 얘기하면 답 좀 해ㅋㅋ …지원아?","喂，说到银行利息你倒是回一下ㅋㅋ …智媛？"] ]},
 classboard:{label:"반 게시판",labelZh:"班级布告栏",route:"www.school.go.kr/class/2-3",items:[
  ["n","2007.09.19","학급 사진 자리표","合照站位","키 순서대로 섭니다.\n한지원은 두 번째 줄 가운데예요.","按身高排。\n韩智媛在第二排中间。"],
  ["n","2007.09.14","모의고사 자리","模拟考座位","한지원 17번, 다은 18번.\n옆자리니까 부정행위 조심하세요.","韩智媛17号，多恩18号。\n挨着坐，小心别作弊。"],
  ["n","2007.09.07","청소 당번","值日表","이번 주 청소: 한지원, 다은.\n칠판 지우개는 다은이가 털어요.","本周值日：韩智媛、多恩。\n黑板擦由多恩负责拍干净。"],
  ["n","2007.09.03","소풍 신청","秋游报名","가을 소풍 신청서를 금요일까지 내세요.","秋游报名表周五前交。"] ]},
 daeunphone:{label:"다은이 휴대폰",labelZh:"多恩的手机",route:"miniworld.co.kr/daeun_0518/phone",items:[
  ["draft","9월 15일 밤 · 안 보냄","9月15日晚 · 没发","야 나 너희 집 앞이야\n아줌마가 너 공부한대\n문 열면 떡볶이 사줄게. 제발","喂，我在你家门口\n阿姨说你在复习\n开门我就请你吃炒年糕。求你了"],
  ["draft","9월 17일 · 안 보냄","9月17日 · 没发","학원에서 본 애 너 아니지\n나한테만 말해줘\n무슨 일인지","补习班里那个不是你吧\n只告诉我一个人\n到底怎么了"],
  ["draft","9월 19일 · 안 보냄","9月19日 · 没发","전단지 붙일 거야\n엄마가 혼내도 붙일 거야\n너 찾으면 떡볶이 두 개 사줄게","我要贴寻人启事了\n我妈骂我我也要贴\n找到你，请你吃两份炒年糕"],
  ["draft","9월 20일 · 안 보냄","9月20日 · 没发","내일 선생님한테 말할 거야\n그러니까 오늘 답해줘\n지원아","明天我要告诉老师了\n所以今天回我吧\n智媛啊"],
  ["draft","9월 20일 밤 · 쓰다 말음","9月20日晚 · 写一半","야 한지원\n너 진짜 어디 있어ㅠㅠ 아니 학원엔 있는데\n그 애 웃는 거 봤어. 너 그렇게 안 웃잖아\n떡볶이 두 개 사줄게 아니 세 개\n춤도 같이 춰줄게 Tell Me 다 외웠어\n그러니까 제발 답—\n(여기서 끊김)","喂，韩智媛\n你到底在哪ㅠㅠ 不是，补习班里那个在\n我看见她笑了。你不会那样笑的\n炒年糕请你两份，不，三份\n舞也陪你跳，Tell Me我全背下来了\n所以求你回—\n（到这里断了）"] ]},
 momnotes:{label:"엄마 쪽지",labelZh:"妈妈的便签",route:"miniworld.co.kr/j1won_0327/memo",items:[
  ["draft","9월 11일 · 책상","9月11日 · 书桌","지원아, 손톱 깎으면 종이에 싸서 버려.\n어릴 때 할머니가 태우라고 했잖아. 바닥에 두지 마.\n- 엄마","智媛啊，剪了指甲要用纸包好扔掉。\n小时候奶奶说要烧掉的，别放在地上。\n- 妈妈"],
  ["draft","9월 13일 · 냉장고","9月13日 · 冰箱","지원아,\n밥은 냉장고에 있어요.\n전자레인지에 1분 30초\n데워서 먹어.\n반찬은 김치랑 멸치볶음!\n- 엄마 ♡","智媛啊，\n饭在冰箱里，\n微波炉热1分30秒\n再吃。\n小菜是泡菜和炒小鱼干！\n- 妈妈 ♡"],
  ["draft","9월 16일 · 냉장고","9月16日 · 冰箱","지원아, 김치찌개 데워 먹어.\n요즘 잘 먹어서 엄마는 좋다.\n- 엄마","智媛啊，泡菜汤热了再吃。\n最近吃得好，妈妈很高兴。\n- 妈妈"],
  ["draft","9월 18일 · 책상 밑","9月18日 · 书桌底下","지원아, 책상 밑 구멍 막아놨다.\n이제 밤에 소리 안 날 거야. 일찍 자.\n- 엄마","智媛啊，书桌底下的洞我堵上了，\n夜里不会再有声音了。早点睡。\n- 妈妈"],
  ["draft","9월 19일 · 현관","9月19日 · 门口","다은이 전화 왔었다.\n무슨 일 있니? 엄마한테 말해.\n- 엄마","多恩打电话来了。\n有什么事吗？跟妈妈说说。\n- 妈妈"],
  ["draft","9월 20일 · 냉장고","9月20日 · 冰箱","지원아, 밥 두 그릇 먹었더라.\n보기 좋다. 일찍 자.\n- 엄마","智媛啊，吃了两碗饭呢，\n看着真好。早点睡。\n- 妈妈"] ]},
 library:{label:"도서관",labelZh:"图书馆",route:"www.school.go.kr/library",
  keys:["빈 카드","空白卡","대출카드","借书卡"],items:[
  ["n","2007.09.05","대출: 수학 문제집","借出：数学习题集","반납 예정 9월 19일.\n아직 안 돌아왔어요.","应还日期9月19号。\n还没还。"],
  ["n","2007.08.28","대출: 만화책 3권","借出：漫画3本","다은이랑 같이 빌렸어요.\n반납 완료.","和多恩一起借的，\n已还。"],
  ["n","2007.09.12","연체 안내","逾期提醒","연체료는 하루 100원입니다.\n시험 기간엔 봐줘요.","逾期一天100韩元，\n考试期间不收。"] ]},
 stickershop:{label:"스티커사진 가게",labelZh:"大头贴店",route:"www.stickerphoto.co.kr/order",items:[
  ["n","2007.09.08","주문: 스티커사진 2장","订单：大头贴2张","한지원, 다은.\n별 스티커 서비스로 붙여드렸어요.","韩智媛、多恩。\n星星贴纸免费贴好了。"],
  ["n","2007.09.09","찾으러 오세요","来取照片","사진 나왔어요.\n일주일 지나면 버려요.","照片洗出来了。\n一周不取就扔了。"],
  ["n","2007.09.16","주문: 사진 인화 1장","订单：打印照片1张","학생증 사진 인화.\n다은이라는 학생이 맡겼어요.","打印学生证照片，\n一个叫多恩的学生送来的。"] ]},
 bus:{label:"버스 노선",labelZh:"公交路线",route:"bus.seoul.go.kr/route",items:[
  ["n","안내","막차","末班车","학원 앞 정류장 막차는 밤 12시예요.\n놓치면 걸어가야 해요.","补习班门口站台末班车夜里12点，\n错过就得走回去。"],
  ["n","2007.09.12","비 오는 날","下雨天","버스가 늦었어요.\n창에 김이 서렸어요.","公交晚点了，\n车窗起雾了。"],
  ["n","2007.09.13","다은이 기록","多恩的记录","지원이는 먼저 갔어요.\n혼자 버스 기다렸어요.","智媛先走了，\n我一个人等公交。"] ]},
 bunsik:{label:"분식집",labelZh:"小吃店",route:"www.bunsik.co.kr/menu",items:[
  ["n","메뉴판","메뉴","菜单","떡볶이 1인분, 어묵 2개, 김밥 1줄.\n학생은 어묵 국물 공짜예요.","炒年糕1份、鱼饼2串、紫菜包饭1条。\n学生鱼饼汤免费喝。"],
  ["n","2007.09.05","사장님 메모","老板记的","지원이랑 다은이, 맨날 같은 자리.\n다은이가 어묵 두 개 먹어요.","智媛和多恩每次都坐同一个位置。\n多恩吃两串鱼饼。"],
  ["n","2007.09.16","사장님 메모","老板记的","지원이가 혼자 와서 두 그릇 먹었어요.\n다은이는 안 왔어요.","智媛一个人来，吃了两份，\n多恩没来。"] ]},
 karaoke:{label:"노래방",labelZh:"KTV",route:"www.karaoke.co.kr/reservation",items:[
  ["n","2007.09.02","예약: 3번 방","预约：3号包间","한지원, 다은. 1시간.\nTell Me 다섯 번. 서비스 10분.","韩智媛、多恩，1小时。\nTell Me唱了五遍，送10分钟。"],
  ["n","2007.09.15","예약 취소","取消预约","모의고사 끝나고 예약이었는데 안 왔어요.\n방은 비워뒀어요.","模拟考后预约的，没来。\n包间一直空着给她留着。"] ]},
 playlist:{label:"MP3 목록",labelZh:"MP3歌单",route:"miniworld.co.kr/j1won_0327/mp3",
  keys:["곡 길이","时长","재생 시간","숨은 곡","隐藏曲目"],items:[
  ["n","MP3","재생 목록","歌单","1. Tell Me - 원더소녀\n2. Tell Me - 원더소녀\n3. Tell Me - 원더소녀\n…전부 같은 곡이에요.","1. Tell Me - 奇迹少女\n2. Tell Me - 奇迹少女\n3. Tell Me - 奇迹少女\n…全是同一首。"],
  ["n","2007.09.02","버스에서","在公交上","버스에서 계속 듣는 중.\n다은이가 그만 들으래요.","在公交上一直听，\n多恩让我别听了。"] ]},
 lunch:{label:"급식표",labelZh:"食堂菜单",route:"www.school.go.kr/lunch",items:[
  ["n","9월 둘째 주","급식 메뉴","食堂菜单","월: 미역국, 김치, 멸치볶음\n수: 떡볶이 특식\n금: 카레라이스","周一：海带汤、泡菜、炒小鱼干\n周三：炒年糕特餐\n周五：咖喱饭"],
  ["n","9월 15일","모의고사 날","模拟考那天","모의고사 날은 급식이 없어요.\n도시락을 싸 오세요.","模拟考那天食堂不开，\n带便当。"],
  ["n","9월 17일","급식실 메모","食堂记的","지원이는 두 그릇 먹었어요.\n원래 한 그릇도 다 못 먹었는데.","智媛吃了两碗。\n她原来一碗都吃不完的。"] ]},
 teacher:{label:"선생님 메모",labelZh:"老师备忘录",route:"www.school.go.kr/teacher",items:[
  ["draft","9월 13일 상담","9月13日面谈","지원이가 졸았다. 집에 몇 시에 가냐고 물으니 12시란다.\n하루만 쉬고 싶다고 했다. 웃으면서 넘겼다.","智媛打瞌睡了。问她几点回家，说12点。\n她说想休息一天，我笑着带过去了。"],
  ["draft","9월 18일 메모","9月18日备忘","지원이가 조용해졌다. 숙제도 다 해온다.\n좋아진 거라고 생각했다.","智媛变安静了，作业也都写。\n我还以为是变好了。"],
  ["draft","9월 20일 메모","9月20日备忘","다은이가 찾아왔다. 지원이가 이상하다고.\n내일 얘기하자고 했다. 내일.","多恩来找我，说智媛不对劲。\n我说，明天再谈。明天。"] ]},
 weather:{label:"그날 날씨",labelZh:"那天的天气",route:"www.weather.go.kr/weather/200709",items:[
  ["n","2007.09.08","맑음","晴","스티커사진 찍은 날.\n바람이 조금 불었어요.","拍大头贴那天，\n有点风。"],
  ["n","2007.09.12","비","雨","버스 창에 김이 서렸어요.\n우산 하나에 둘이 들어갔어요.","公交车窗起雾了，\n一把伞挤了两个人。"],
  ["n","2007.09.14","흐림","阴","밤부터 흐렸어요.\n새벽에 비가 왔어요.","夜里开始阴天，\n凌晨下雨了。"],
  ["n","2007.09.20","맑음","晴","새 셀카 찍은 날.\n아무 일도 없는 것처럼 맑았어요.","拍新自拍那天。\n晴得像什么事都没发生。"] ]},
 lostfound:{label:"분실물 센터",labelZh:"失物招领处",route:"www.school.go.kr/lost",
  keys:["분실물","失物","손톱깎이","指甲剪"],items:[
  ["n","2007.09.15","접수: 손톱깎이 1개","登记：指甲剪1个","이름표에 한지원이라고 붙어 있어요.\n책상 밑에서 주웠대요.","名牌上写着韩智媛，\n说是在书桌底下捡的。"],
  ["n","2007.09.16","찾으러 온 학생","来取的学生","한지원 학생이 찾으러 왔는데,\n자기 거 아니라고 하고 그냥 갔어요.\n이름표는 그대로 붙어 있는데요.","韩智媛同学来取过，\n说不是她的，就走了。\n名牌明明还贴在上面。"],
  ["n","2007.09.19","대장 기록","登记册上的记录","대장에 '한지원 — 찾으러 옴'이라고 적혀 있어요.\n그날 분실물실은 문이 잠겨 있었어요.\n담당 선생님은 출장 중이었어요.","登记册上写着「韩智媛 — 来取过」。\n那天失物招领处锁着门，\n负责的老师出差了。"],
  ["n","안내","폐기 안내","处理说明","추석 지나면 안 찾아간 물건은 버립니다.\n우산에는 이름을 써두세요.\n검정 우산은 다 똑같이 생겼습니다.","中秋过后，没人取的就扔了。\n伞上写好名字，\n黑伞都长一个样。"] ]},
 photostudio:{label:"사진관",labelZh:"照相馆",route:"www.photo.co.kr/order",
  keys:["사진관","照相馆","증명사진","证件照","재촬영","重拍","겹쳐보기","叠图"],items:[
  ["n","2007.09.16","재촬영: 한지원","重拍：韩智媛","증명사진 재촬영.\n지난 사진이랑 뭐가 다른지 모르겠어요.\n본인은 눈이 다르대요.","证件照重拍。\n看不出和上次哪儿不一样，\n她本人说眼睛不一样。"],
  ["n","2007.09.18","재촬영: 한지원","重拍：韩智媛","또 재촬영. 똑같이 웃어요.\n웃는 게 너무 똑같아서,\n지난 사진이랑 겹쳐봤어요. 딱 맞아요.","又重拍。笑得一模一样，\n太一样了，\n和上次的叠在一起看，完全重合。"],
  ["n","2007.09.20","재촬영: 한지원","重拍：韩智媛","세 번째 재촬영.\n이번엔 사진이 마음에 든대요.\n봉투에 넣어뒀는데, 찾으러 안 와요.","第三次重拍。\n这次说满意了，\n装进信封放好了，可她一直不来取。"],
  ["n","안내","추석 연휴 휴무","中秋假期休息","추석 연휴에는 쉽니다.\n사진은 일주일 보관합니다.\n안 찾아가면 폐기합니다.","中秋假期休息。\n照片只保管一周，\n不取就处理掉。"] ]},
 store:{label:"편의점",labelZh:"便利店",route:"www.store24.co.kr/night",
  keys:["편의점","便利店","우유","牛奶","02:47","야간","夜班","영수증","小票","바코드","条码"],items:[
  ["draft","9월 16일 새벽 · 인수인계","9月16日凌晨 · 交接","02:47 우유 한 팩. 돈 딱 맞음.\n교복 입은 학생. 말 안 함.\n거스름돈 안 받음.","02:47 一盒牛奶。钱刚好。\n穿校服的学生。不说话。\n不找零。"],
  ["draft","9월 18일 새벽 · 인수인계","9月18日凌晨 · 交接","또 새벽. 우유 한 팩. 돈 딱 맞음.\n들어올 때 문 종이 안 울렸는데,\n카운터 앞에 서 있었음.","又是凌晨。一盒牛奶。钱刚好。\n进来时门铃没响，\n可她已经站在柜台前了。"],
  ["draft","9월 20일 새벽 · 인수인계","9月20日凌晨 · 交接","오늘도 왔다. 우유 한 팩.\n사간 우유가 가게 앞 쓰레기통에 그대로 있었음.\n안 뜯음.","今天也来了。一盒牛奶。\n买走的牛奶原封不动在店门口垃圾桶里，\n没打开。"],
  ["n","안내","폐기 식품 안내","临期食品处理","삼각김밥 폐기는 새벽 2시, 도시락은 1+1.\n냉장고 온도 매일 기록하세요.\n점장님 메모: 우유 재고는 아침에 세세요.","三角饭团凌晨2点处理，便当买一送一。\n冰箱温度每天记。\n店长备忘：牛奶库存早上点数。"] ]},
 vending:{label:"학원 자판기",labelZh:"补习班自动售货机",route:"www.academy.co.kr/vending",
  keys:["자판기","自动售货机","贩卖机","자동판매기","커피우유","咖啡牛奶"],items:[
  ["n","2007.09.17","재고 기록","库存记录","커피우유만 밤마다 한 개씩 줄어요.\n수업은 12시에 끝나는데,\n누가 사 가는지 본 사람이 없어요.","只有咖啡牛奶每晚少一盒。\n课12点就下课了，\n可没人看见是谁买走的。"],
  ["n","2007.09.19","동전 칸","找零口","거스름돈 나오는 칸에 동전이 가지런히 쌓여 있어요.\n금액은 커피우유 한 개 값이랑 딱 맞아요.\n매일 아침 그대로 있어요.","找零口里硬币摞得整整齐齐，\n金额刚好一盒咖啡牛奶的钱。\n每天早上都在那儿。"],
  ["n","2007.09.20","고장 신고","故障报修","A3 버튼을 누르면 두 개가 나와요.\n민재가 신고했어요.\n환불은 원장실로 가세요.","按A3会掉两盒。\n民宰报修了。\n退款去院长办公室。"],
  ["n","안내","동전 교환 안내","换硬币的事","동전 바꿔달라고 하지 마세요.\n자판기 앞 자리는 먼저 앉은 사람이 임자예요.\n쓰레기는 옆 쓰레기통에 버리세요.","别来换硬币。\n自动售货机前面的座位先到先得，\n垃圾扔旁边垃圾桶里。"] ]},
 lastbus:{label:"막차 기록",labelZh:"末班车记录",route:"bus.seoul.go.kr/last",
  keys:["막차","末班车","버스 기사","公交司机"],items:[
  ["draft","9월 15일 막차 · 기사 메모","9月15日末班车 · 司机备忘","학원 앞 정류장, 학생 한 명 탐.\n맨 뒷자리 창가.\n교통카드 기록은 탄 것만 있고, 내린 기록이 없음.","补习班门口站台上来一个学生，\n坐在最后一排靠窗。\n交通卡只有上车记录，没有下车记录。"],
  ["draft","9월 17일 막차 · 기사 메모","9月17日末班车 · 司机备忘","오늘도 같은 학생, 같은 자리.\n예전엔 친구랑 같이 탔는데,\n요즘은 혼자 탐. 말 안 함.","今天还是同一个学生、同一个座位。\n以前和朋友一起坐，\n最近一个人坐，不说话。"],
  ["draft","9월 20일 막차 · 기사 메모","9月20日末班车 · 司机备忘","동네 입구에서 내렸는지 못 봤음.\n백미러로 봤을 땐 자리가 비어 있었음.\n좌석은 눌린 자국이 그대로였음.","没看见她在小区入口下车。\n从后视镜看，座位已经空了，\n座垫还凹着。"],
  ["n","안내","추석 연휴 감차","中秋假期减班","추석 연휴에는 막차가 일찍 끝납니다.\n놓치면 택시를 타세요.\n환승 할인은 내릴 때 카드 찍어야 됩니다.","中秋假期末班车提前收车。\n错过了就打车吧。\n换乘优惠得下车时刷卡。"] ]}
};

/* ---------- 13개子站 각자 장식 + 2007 광고/잡담 (주선 단서는 EXTRA 원문 그대로) ---------- */
var ADS={
 mp3:{c:"ad-blue",t:"MP3 2GB 특가! 노래 500곡 들어감",tz:"MP3 2GB特价！能装500首歌",s:"학생 할인 · 이어폰 서비스 · 할부 가능",sz:"学生优惠 · 送耳机 · 可分期",
  pop:"MP3 특가 이벤트!\n\n2GB 모델, 학생증 보여주면 이어폰 서비스.\n단, 재고는 매장마다 다르고, 색상은 검정만 남았고,\n할부는 부모님 동의서가 필요합니다.\n\n※ 이벤트는 어제 끝났습니다. 죄송합니다.",
  popZh:"MP3特价！\n\n2GB的，凭学生证送耳机。\n不过每家店库存不一样，颜色只剩黑色，\n分期要家长同意书。\n\n※活动昨天就结束了，不好意思。"},
 flip:{c:"ad-pink",t:"폴더폰 0원! 학생 요금제 가입하세요",tz:"翻盖手机0元！学生套餐办理中",s:"문자 무제한(같은 통신사끼리만) · 벨소리 쿠폰",sz:"短信不限量（只限同运营商）· 铃声优惠券",
  pop:"폴더폰 0원 이벤트!\n\n단말기는 0원, 대신 24개월 약정입니다.\n문자 무제한은 같은 통신사끼리만이고,\n벨소리 쿠폰은 첫 달만 쓸 수 있습니다.\n\n해지하면 위약금이 나옵니다. 엄마한테 먼저 물어보세요.",
  popZh:"翻盖手机0元活动！\n\n手机0元，代价是24个月合约。\n短信不限量只限同运营商之间，\n铃声券只能第一个月用。\n\n解约要付违约金。先问问妈妈吧。"},
 academy:{c:"",t:"중간고사 대비반 모집! 지금 등록하면 문제집 공짜",tz:"期中冲刺班招生！现在报名送习题集",s:"수학·영어 · 야자 끝나고 바로 · 상담 전화주세요",sz:"数学·英语 · 晚自习下课直接上 · 欢迎来问",
  pop:"중간고사 대비반 모집 중!\n\n지금 등록하면 문제집 한 권 공짜.\n수업은 야자 끝나고 밤 10시부터 12시까지.\n셔틀버스는 큰길까지만 갑니다.\n\n자리는 몇 개 안 남았다고 합니다. 매년 그렇게 말합니다.",
  popZh:"期中冲刺班招生中！\n\n现在报名送一本习题集。\n晚自习下课后上，晚上10点到12点。\n班车只到大路口。\n\n据说名额不多了。每年都这么说。"},
 dotori:{c:"ad-green",t:"도토리 충전하고 미니미 옷 입히자!",tz:"充橡子，给迷你小人换新衣服！",s:"신상 배경화면 · BGM 한 곡 500원",sz:"新款背景 · 一首BGM 500韩元",
  pop:"도토리 충전 안내\n\n미니미 옷, 배경화면, BGM은 도토리로 삽니다.\n휴대폰으로 결제하면 다음 달 요금에 붙습니다.\n\n※ 공짜 도토리 준다는 글은 사기입니다.\n아이디랑 비밀번호를 적지 마세요. 진짜로요.",
  popZh:"橡子充值说明\n\n迷你小人的衣服、背景、BGM都用橡子买。\n手机支付会算进下个月话费里。\n\n※说送免费橡子的帖子是诈骗。\n别填账号和密码，真的。"},
 sticker:{c:"ad-pink",t:"스티커사진 2+1! 친구랑 찍으면 한 장 더",tz:"大头贴2+1！和朋友一起拍多送一张",s:"새 배경 입고 · 코팅 500원",sz:"新背景到了 · 塑封500韩元",
  pop:"스티커사진 2+1 이벤트!\n\n두 장 찍으면 한 장 더 찍어드립니다.\n단, 같은 배경으로만 되고, 주말엔 줄이 깁니다.\n사진은 일주일 안에 찾아가세요.\n\n안 찾아가면 버립니다. 가게 규칙입니다.",
  popZh:"大头贴2+1！\n\n拍两张多送一张，只能用同一个背景，\n周末排队很长。照片一周内来取，\n不取就扔了——店里的规矩。"},
 bb:{c:"ad-purple",t:"BB크림! 쌩얼인 척, 티 안 나게",tz:"BB霜！装素颜，看不出来",s:"학생 할인 · 샘플 증정 · 자외선 차단",sz:"学生优惠 · 送小样 · 防晒",
  pop:"BB크림 신제품!\n\n바른 티 안 나게, 쌩얼인 척.\n샘플은 선착순이고, 학생 할인은 학생증이 있어야 합니다.\n\n※ 학교에서 화장 검사하는 날은 조심하세요.\n선생님은 다 압니다.",
  popZh:"BB霜新品！\n\n涂了也看不出来，装素颜。\n小样先到先得，学生优惠记得带学生证。\n\n※学校查妆那天小心点，老师什么都知道。"},
 banana:{c:"",bottle:1,t:"떡볶이 먹을 땐 바나나맛 우유!",tz:"吃炒年糕，就配香蕉牛奶！",s:"매운맛 잡아주는 달콤함 · 편의점·분식집에서",sz:"甜甜的，压得住辣 · 便利店、小吃店都有",
  pop:"떡볶이 먹을 땐 바나나맛 우유!\n\n입안 얼얼할 때 항아리 병 하나, 빨대 꽂아서 쭉.\n매운맛이 싹 가라앉고 달콤함만 남습니다.\n\n※ 떡볶이 국물에 찍어 먹는 건 아닙니다.\n누구 얘기인지는 말 안 하겠습니다.",
  popZh:"吃炒年糕，就配香蕉牛奶！\n\n嘴里辣得发麻，来一瓶小坛子，插上吸管吸一口，\n辣劲一下就压下去了，只剩甜。\n\n※ 不是拿来蘸炒年糕汤的。\n说的是谁，就不点名了。"},
 bibim:{c:"ad-green",t:"비빔면 새콤달콤! 여름엔 비비자",tz:"拌面酸酸甜甜！夏天就拌着吃",s:"찬물에 헹구고 양념장 쓱쓱 · 계란 반쪽 올리면 완성",sz:"过凉水拌上酱 · 加半个鸡蛋就齐活",
  pop:"비빔면 새콤달콤!\n\n면 삶아서 찬물에 헹구고, 양념장 넣고 쓱쓱 비비면 끝.\n계란 반쪽 올리고 오이채 얹으면 분식집 부럽지 않습니다.\n\n※ 양념장은 한 번에 다 넣으면 맵습니다.\n조금씩 넣으세요. 후회는 늦습니다.",
  popZh:"拌面酸酸甜甜！\n\n面煮好过凉水，放酱拌一拌就完事。\n加半个鸡蛋、一点黄瓜丝，不输小吃店。\n\n※ 酱一次全放会辣，一点一点加，后悔来不及。"},
 idol:{c:"ad-pink",tag:"연예뉴스",tagZh:"娱乐新闻",t:"캔디팝 막내, 방송국 앞에서 그 남학생과…?",tz:"糖果派对老幺，在电视台门口和那个男生…？",s:"소속사 \"친한 동생일 뿐\" · 팬카페 발칵",sz:"经纪公司：「只是关系好的弟弟」· 粉丝论坛炸了",
  pop:"[연예가 소식] 캔디팝 막내, 열애설?\n\n어제 저녁 방송국 앞에서 캔디팝 막내가\n교복 입은 남학생과 우산을 같이 쓰는 모습이 목격됐다.\n\n소속사는 \"비를 피하려던 것뿐, 친한 동생\"이라고 해명했지만\n팬카페는 밤새 발칵 뒤집혔다.\n\n※ 우산은 하나였고, 사람은 둘이었다.\n그 이상은 기자도 모른다.",
  popZh:"【娱乐新闻】糖果派对老幺，恋爱传闻？\n\n昨晚在电视台门口，有人看见糖果派对老幺\n和一个穿校服的男生共撑一把伞。\n\n经纪公司解释「只是躲雨，是关系好的弟弟」，\n但粉丝论坛还是闹了一整夜。\n\n※ 伞只有一把，人有两个。\n再多，记者也不知道。"},
 variety:{c:"ad-purple",tag:"연예뉴스",tagZh:"娱乐新闻",t:"토요일 예능, 벌칙으로 떡볶이 10인분 먹방?!",tz:"周六综艺，惩罚居然是吃10人份炒年糕？！",s:"시청률 23% · 다음 주 예고에 그 장면 또",sz:"收视率23% · 下周预告里又有那一幕",
  pop:"[연예가 소식] 토요일 예능, 또 화제\n\n지난 토요일 방송에서 벌칙으로 떡볶이 10인분을\n혼자 먹어야 했던 장면이 시청률 23%를 찍었다.\n\n결국 출연자 전원이 나눠 먹었고,\n바나나맛 우유가 동나는 장면이 명장면으로 꼽혔다.\n\n다음 주 예고에도 그 떡볶이집이 또 나온다.\n사장님은 벌써 줄을 세우고 있다.",
  popZh:"【娱乐新闻】周六综艺，又成话题\n\n上周六节目里，惩罚环节要一个人吃10人份炒年糕，\n那一幕收视率冲到23%。\n\n最后全员分着吃完了，\n香蕉牛奶被喝光的画面成了名场面。\n\n下周预告里那家炒年糕店又出现了。\n老板已经开始排队叫号了。"},
 game:{c:"ad-blue",t:"게임 포인트카드 편의점에서 팝니다",tz:"游戏点卡，便利店有卖",s:"5,000원권 · 10,000원권 · 현금만 가능",sz:"5000韩元 / 10000韩元 · 只收现金",
  pop:"게임 포인트카드 안내\n\n편의점에서 5,000원권, 10,000원권을 팝니다.\n현금만 되고, 긁은 카드는 환불이 안 됩니다.\n번호를 남한테 알려주면 포인트가 사라집니다.\n\n숙제부터 하고 게임하세요. (엄마 말씀)",
  popZh:"游戏点卡说明\n\n便利店有5000韩元、10000韩元两种，\n只收现金，刮开的卡不能退。\n号码别告诉别人，点数会被拿走。\n\n先写作业再玩游戏。（妈妈说的）"}
};
var ADURL={mp3:"www.mp3mall.co.kr",flip:"www.phone0won.co.kr",academy:"www.gosiclass.co.kr",
 dotori:"www.dotori-charge.co.kr",sticker:"www.stickerphoto.co.kr",bb:"www.bbcream.co.kr",
 game:"www.gamecard.co.kr",banana:"www.banana-milk.co.kr",bibim:"www.bibimmyeon.co.kr",
 idol:"www.yeonye-news.co.kr",variety:"www.yeonye-news.co.kr"};
/* form: banner横幅 side竖条 marquee跑马灯 text文字链 fake假关闭按钮 popup自动弹窗 */
function AD(kind,form,cls){var a=ADS[kind],c=(cls!==undefined?cls:a.c);
  var tag='<span class="x-adtag">'+K(a.tag||"광고",a.tagZh||"广告")+"</span>";
  var title=(a.bottle?'<span class="x-bottle" aria-hidden="true"></span>':"")+K(a.t,a.tz);
  var sub=K(a.s,a.sz);
  var pol=(kind==="banana"||kind==="bibim"||kind==="idol"||kind==="variety")?' data-pollute="1"':"";
  if(form==="news")return '<div class="x-news"><div class="x-news-head">'
    +K("연예가 소식","娱乐圈消息")+" · "+K("광고 아님","不是广告")+"</div>"
    +'<button type="button" data-ad="'+kind+'">'+title+"</button>"
    +'<span class="x-adsub"'+pol+">"+sub+"</span> "
    +'<span class="x-news-src">'+ADURL[kind]+"</span></div>";
  if(form==="side")return '<button type="button" class="x-ad-side x-adc '+c+'" data-ad="'+kind+'">'
    +tag+"★ "+title+" ★</button>";
  if(form==="marquee"){var seg="★ "+title+" · "+sub+" ★&nbsp;&nbsp;&nbsp;";
    return '<button type="button" class="x-ad-mq x-adc '+c+'" data-ad="'+kind+'">'
    +'<span class="x-ad-mq-in"><span>'+seg+seg+'</span><span aria-hidden="true">'+seg+seg+"</span></span></button>"}
  if(form==="text")return '<div class="x-ad-text"><div class="x-ad-head">'
    +K("스폰서 링크","赞助链接")+" · "+K("광고","广告")+"</div>"
    +'<button type="button" data-ad="'+kind+'">'+title+'</button><p class="x-adsub"'+pol+">"+sub+"</p>"
    +'<span class="x-ad-url">'+ADURL[kind]+"</span></div>";
  if(form==="fake")return '<div class="x-ad-fake x-adc '+c+'">'+tag
    +'<button type="button" class="x-ad-fake-main" data-ad="'+kind+'">★ '+title+" ★"
    +'<span class="x-adsub"'+pol+">"+sub+"</span></button>"
    +'<button type="button" class="x-ad-fake-x" data-ad="'+kind+'" aria-label="'+esc(a.t)+'">✕</button>'
    +'<button type="button" class="x-ad-real-x" data-ad-close aria-label="닫기 关闭" title="닫기">✕</button></div>';
  if(form==="popup")return '<span data-adpop="'+kind+'" hidden></span>';
  return '<button type="button" class="x-ad x-adc '+c+'" data-ad="'+kind+'">'+tag
  +'<span class="x-rb">★</span> '+title+' <span class="x-rb">★</span>'
  +'<span class="x-adsub"'+pol+">"+sub+"</span></button>"}
safe(function(){
  var pop=document.createElement("div");pop.className="x-pop";pop.id="x-pop";
  pop.setAttribute("role","dialog");pop.setAttribute("aria-modal","true");
  pop.innerHTML='<div class="x-pop-in"><div class="x-pop-bar"><span id="x-pop-title"></span>'
    +'<button type="button" class="smallbtn" id="x-pop-x" aria-label="关闭">✕</button></div>'
    +'<button type="button" class="x-pop-fake-x" id="x-pop-fake-x" hidden aria-label="광고">✕</button>'
    +'<div class="x-pop-body" id="x-pop-body"></div>'
    +'<div class="x-pop-btns"><button type="button" class="btn" id="x-pop-ok"></button>'
    +'<button type="button" class="smallbtn" id="x-pop-today"></button></div></div>';
  document.body.appendChild(pop);
  var mode="detail",curKind=null;
  function close(){pop.classList.remove("show");
    var f=$("#x-pop-fake-x");f.hidden=true;f.classList.remove("dodged")}
  function openDetail(kind){var a=ADS[kind];if(!a)return;mode="detail";curKind=kind;
    var f=$("#x-pop-fake-x");f.hidden=true;f.classList.remove("dodged");
    $("#x-pop-title").innerHTML=K(a.tag||"광고",a.tagZh||"广告")+" — "+K(a.t,a.tz);
    $("#x-pop-body").innerHTML=KB(a.pop,a.popZh);
    $("#x-pop-ok").innerHTML=K("닫기","关闭");
    pop.classList.add("show")}
  /* 自动弹窗广告:只弹一次,大红叉是画上去的 */
  window.showAdPop=function(tab){
    var page=document.getElementById("page-"+tab);
    if(!page||!page.classList.contains("active"))return;
    if(typeof flags!=="undefined"&&(flags.finale||flags.ended))return;
    var su=$("#setup");if(su&&!su.hidden)return;
    var m=page.querySelector("[data-adpop]:not([data-shown])");if(!m)return;
    m.setAttribute("data-shown","1");
    var kind=m.getAttribute("data-adpop"),a=ADS[kind];if(!a)return;
    mode="popup";curKind=kind;
    $("#x-pop-title").innerHTML=K("광고","广告")+" — "+K("새 창","新窗口");
    $("#x-pop-body").innerHTML='<div class="x-adc '+a.c+' x-pop-creative">★ '
      +K(a.t,a.tz)+' ★<span class="x-adsub">'+K(a.s,a.sz)+"</span></div>";
    var f=$("#x-pop-fake-x");f.hidden=false;f.classList.remove("dodged");
    $("#x-pop-ok").innerHTML=K("자세히 보기","查看详情");
    pop.classList.add("show")};
  $("#x-pop-x").addEventListener("click",close);
  $("#x-pop-fake-x").addEventListener("click",function(){
    this.classList.add("dodged");
    toast("그건 그림이에요. 진짜 닫기는 아래에 있어요","那是画上去的。真正的关闭按钮在下面")});
  $("#x-pop-ok").innerHTML=K("닫기","关闭");
  $("#x-pop-today").innerHTML=K("오늘 하루 안 보기","今天不再看");
  $("#x-pop-ok").addEventListener("click",function(){
    if(mode==="popup"&&curKind)openDetail(curKind);else close()});
  $("#x-pop-today").addEventListener("click",function(){close();
    toast("내일 또 뜹니다","明天还会弹出来")});
  pop.addEventListener("click",function(e){if(e.target===pop)close()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")close()});
  document.addEventListener("click",function(e){
    if(!e.target.closest)return;
    var x=e.target.closest("[data-ad-close]");
    if(x){var box=x.closest(".x-ad-fake");if(box)box.remove();
      toast("광고가 닫혔습니다","广告关掉了");return}
    var b=e.target.closest("[data-ad]");if(!b)return;
    openDetail(b.getAttribute("data-ad"));
  });
  /* 主页面边边角角:每页最多1个小广告/花边,挂在页尾,不挡导航和按钮 */
  [["home","banana","banner"],["cafe","variety","news"],["search","bibim","text"],
   ["daeun","idol","news"],["school","game","marquee"],["academy","academy","text"],
   ["mine","dotori","banner"]].forEach(function(x){
    var page=document.getElementById("page-"+x[0]);
    if(!page||page.querySelector("[data-ad],[data-adpop]"))return;
    var w=document.createElement("div");w.className="x-corner-ad";
    w.innerHTML=AD(x[1],x[2]);page.appendChild(w);
  });
});
function tbl(heads,rows){
  return '<table class="x-t"><tr>'+heads.map(function(h){
    return '<th'+(h[2]?' class="num"':"")+'>'+K(h[0],h[1])+'</th>'}).join("")+"</tr>"
  +rows.map(function(r){return "<tr>"+r.join("")+"</tr>"}).join("")+"</table>"}
function td(kr,zh,cls){return '<td'+(cls?' class="'+cls+'"':"")+'>'+K(kr,zh)+"</td>"}
function tdn(n){return '<td class="num">'+n+"</td>"}
var DECOR={
minjae:{top:function(){return '<div class="x-box"><h4><span class="x-rb">★</span> '
  +K("민재의 방에 온 걸 환영ㅋㅋ","欢迎来到民宰的房间ㅋㅋ")+' <span class="x-rb">★</span></h4>'
  +tbl([["오늘 방문","今日访客"],["도토리","橡子"],["배경음악","背景音乐"],["미니미","迷你小人"]],
    [[tdn("37"),td("12개 (부족함)","12个（不够）"),td("거짓말 - 대폭발","谎言 - 大爆炸"),td("축구복","足球服")]])
  +K("일촌 신청은 방명록에 남겨. 도배하면 차단함","加一寸先在留言板留个话。刷屏拉黑")
  +'<p id="minjae-joke" style="margin:8px 0 0;color:#8a6d3b">'
  +K("오늘의 명언: 나는 전설이다 (어제 카트경주 8등)","今日名言：我是传说（昨天卡丁车竞速第八名）")
  +"</p></div>"},
 bot:function(){return AD("game","side")
  +noticeHTML("2007.09.11","카트경주 내기","卡丁车竞速打赌",
    "점심시간에 카트경주 내기 했다.\n진 사람이 매점 빵 사오기. 내가 졌다.\n다음엔 총싸움 게임으로 하자고 했다.",
    "午休打赌玩卡丁车竞速，\n输的人去小卖部买面包。我输了。\n说好下次玩枪战游戏。")
  +noticeHTML("분실물","체육복 바지 잃어버림","丢了体育服裤子",
    "체육 시간 끝나고 체육복 바지가 없어졌다.\n이름표에 민재라고 써 있어요.\n본 사람은 2학년 3반으로 가져다주세요.",
    "体育课下课后，体育服裤子不见了，\n名牌上写着民宰。\n看见的人请送到二年级3班。")
  +noticeHTML("2007.09.06","민재은행 도토리 장부","民宰银行橡子账本",
    "지원이 30개, 다은이 50개. 이자는 떡볶이.\n다은이가 지원이 빚 대신 갚는다고 했다.\n은행장님은 감동했다. 그래도 이자는 받는다.",
    "智媛30个，多恩50个，利息是炒年糕。\n多恩说替智媛还债，\n行长很感动，但利息还是要收。")
  +noticeHTML("광고","도토리 공짜로 준다는 글 조심","小心那种说送免费橡子的帖子",
    "방명록에 도토리 공짜로 준다는 글이 계속 올라온다.\n아이디 적으면 털린다. 지웠으니까 또 쓰지 마.",
    "留言板上老有人发送免费橡子的帖子，\n填了账号就会被盗。我删了，别再发。")}},
classboard:{top:function(){return '<div class="x-chalk">'
  +K("오늘 당번: 한지원, 다은","今天值日：韩智媛、多恩")+' <span class="pink">'
  +K("칠판 지우개 털기!","拍黑板擦！")+'</span><br><span class="yel">'
  +K("시험 끝나면 축구","考完踢足球")+"</span> ☆ "
  +K("급식실 줄 서기","食堂排队")+"</div>"
  +'<div class="x-stickies">'
  +'<div class="x-sticky"><b>'+K("우유 당번","牛奶值日")+"</b>"+K("내일 우유 상자는 민재가 옮김. 무겁다고 투덜대지 말 것","明天牛奶箱民宰搬。别抱怨重")+"</div>"
  +'<div class="x-sticky"><b>'+K("학급비","班费")+"</b>"+K("5,000원씩 금요일까지. 안 낸 사람 명단 붙임","每人5000韩元，周五前交。没交的会贴名单")+"</div>"
  +'<div class="x-sticky"><b>'+K("자리 바꾸기","换座位")+"</b>"+K("금요일 종례 시간에 제비뽑기. 창가 자리 인기 많음","周五班会抽签，靠窗座位很抢手")+"</div>"
  +'<div class="x-sticky"><b>'+K("추석 숙제","中秋作业")+"</b>"+K("연휴 숙제는 수학 문제집 3장. 베끼면 티 남","假期作业是数学习题集3页。抄了看得出来")+"</div>"
  +"</div>"},
 bot:function(){return AD("academy","marquee")
  +noticeHTML("분실물","분실물 모아보기","失物招领汇总",
    "검정 우산 1개 (교실 뒤), 이어폰 한쪽 (복도),\n수학 문제집 1권 (이름 없음), 머리핀 2개.\n주인은 담임 선생님께 말하세요. 추석 지나면 버립니다.",
    "黑伞1把（教室后面）、单只耳机（走廊）、\n没写名字的数学习题集1本、发夹2个。\n失主找班主任，中秋过后就扔了。")
  +noticeHTML("2007.09.18","학급비 사용 내역","班费明细",
    "분필 한 상자, 물티슈, 축구공 바람 넣기,\n학급 사진 인화비 조금.\n영수증은 교탁 서랍에 있어요. 궁금하면 보세요.",
    "粉笔一盒、湿巾、足球打气、\n班级合照打印费一点点。\n收据在讲台抽屉里，好奇就看。")
  +noticeHTML("2007.09.20","소풍 도시락 조사","秋游便当统计",
    "가을 소풍 도시락은 각자 싸 오거나 김밥 주문.\n주문할 사람은 내일까지 반장한테 말하세요.\n김밥 한 줄, 음료수 포함입니다.",
    "秋游便当自己带，或者订紫菜包饭。\n要订的明天之前告诉班长。\n一条紫菜包饭，含饮料。")}},
daeunphone:{top:function(){return '<div class="x-lcd">'
  +K("안테나","信号")+" ▂▄▆ &nbsp; "+K("배터리","电池")+" ▰▰▰▱<br>"
  +K("보내지 않은 문자","没发出去的短信")+" 5"+K("개","条")+" · "
  +K("남은 문자","还剩短信")+" 37"+K("건","条")+"<br>"
  +K("요금제: 청소년 요금제 (엄마 명의)","套餐：青少年套餐（妈妈名下）")+"</div>"},
 bot:function(){return AD("flip","popup")
  +noticeHTML("받은 문자","벨소리 다운로드 광고","铃声下载广告",
    "[광고] 최신 벨소리 무료! Tell Me 벨소리 받으세요.\n받으면 정보이용료가 나갑니다. 무료가 아닙니다.\n지웠습니다.",
    "【广告】最新铃声免费！下载Tell Me铃声。\n下载要收信息费。不是免费的。\n已删除。")
  +noticeHTML("받은 문자","학원 설명회 문자","补习班说明会短信",
    "[학원] 중간고사 대비 설명회, 토요일 오후 2시.\n부모님 동반하세요. 자리는 선착순입니다.\n엄마한테 전달 안 했습니다.",
    "【补习班】期中考试说明会，周六下午2点。\n请家长陪同，座位先到先得。\n没有转告妈妈。")
  +noticeHTML("받은 문자","엄마","妈妈",
    "밥 먹었니? 늦으면 전화해.\n냉장고에 반찬 있다. 우산 챙겼니?",
    "吃饭了吗？晚了就打电话。\n冰箱里有小菜。带伞了吗？")
  }},
momnotes:{top:function(){return '<div class="x-magnets" aria-hidden="true">'
  +'<span style="color:#e03131">●</span><span style="color:#1971c2">●</span>'
  +'<span style="color:#2b8a3e">●</span><span style="color:#e67700">●</span>'
  +'<span style="color:#7048e8">●</span></div>'
  +'<div class="x-stickies">'
  +'<div class="x-sticky"><b>'+K("장보기","买菜清单")+"</b>"+K("계란, 우유, 김치, 멸치, 두부. 세일하면 고기도","鸡蛋、牛奶、泡菜、小鱼干、豆腐。打折就买肉")+"</div>"
  +'<div class="x-sticky"><b>'+K("전기요금","电费单")+"</b>"+K("이번 달 전기요금 납부 완료. 에어컨 아껴 쓰자","这个月电费交了。空调省着用")+"</div>"
  +'<div class="x-sticky"><b>'+K("치킨 쿠폰","炸鸡券")+"</b>"+K("쿠폰 10장 모으면 한 마리 공짜. 지금 7장","集满10张送一只鸡，现在7张")+"</div>"
  +'<div class="x-sticky"><b>'+K("추석","中秋")+"</b>"+K("9월 25일 추석. 시골 내려가는 날","9月25日中秋，回乡下的日子")+"</div>"
  +"</div>"},
 bot:function(){return noticeHTML("냉장고 옆","분리수거 요일","垃圾分类日",
    "월요일: 플라스틱, 수요일: 종이, 금요일: 캔·병.\n음식물 쓰레기는 매일 저녁 8시 이후.\n지원아, 네 방 쓰레기통도 비워.",
    "周一：塑料，周三：纸，周五：罐和瓶。\n厨余垃圾每天晚上8点以后。\n智媛啊，你房间的垃圾桶也倒一下。")
  +noticeHTML("전단","화장품 가게 전단","化妆品店传单",
    "BB크림 샘플 증정, 학생 할인.\n엄마는 안 쓴다. 지원이도 아직 이르다.\n그래도 버리긴 아까워서 붙여둠.",
    "BB霜送小样，学生优惠。\n妈妈不用。智媛也还早。\n但扔了可惜，先贴着。")
  +AD("bb","fake")}},
library:{top:function(){return '<div class="x-card"><h4>'
  +K("대출카드","借书卡")+" · "+K("한지원","韩智媛")+" · 2"+K("학년","年级")+" 3"+K("반","班")+" 17"+K("번","号")+"</h4>"
  +'<span class="x-stamp blue">9.05 '+K("반납","已还")+'</span>'
  +'<span class="x-stamp">9.19 '+K("연체","逾期")+'</span>'
  +'<span class="x-stamp blue">8.28 '+K("반납","已还")+"</span><br>"
  +K("대출 가능: 3권까지 · 기간 14일","能借3本 · 借期14天")+"</div>"
  +tbl([["신간 추천","新书推荐"],["자리","位置"],["상태","状态"]],
    [[td("수학의 정석 (개정판)","数学的定石（修订版）"),td("수학 코너","数学区"),td("대출 중","已借出")],
     [td("해리포터와 혼혈왕자","哈利·波特与混血王子"),td("소설 코너","小说区"),td("예약 3명","3人预约")],
     [td("영어 단어장 2007","英语单词本 2007"),td("영어 코너","英语区"),td("대출 가능","可借")]])},
 bot:function(){return '<div class="x-card white-card" id="white-card" tabindex="0" role="button" aria-label="빈 대출카드 뒷면 空借书卡背面"><h4>'
  +K("빈 대출카드 (뒷면)","空借书卡（背面）")+"</h4>"
  +'<p style="color:#bbb;font-size:11.5px;margin:0 0 6px">'+K("아무것도 안 써 있어요","什么都没写")+"</p>"
  +'<div class="white-txt" id="white-txt">다은아, 나 졸려. 하루만 자고 싶어. — 9.14'
  +trB("多恩，我好困。想睡一天。— 9.14")+"</div></div>"
  +AD("academy","text")
  +noticeHTML("안내","도서관 규칙","图书馆规则",
    "음식 반입 금지, 휴대폰은 진동으로.\n졸면 사서 선생님이 깨웁니다. 시험 기간엔 밤 10시까지.\n자리 맡아두고 오래 비우지 마세요.",
    "不许带吃的，手机调震动。\n打瞌睡会被图书老师叫醒。考试期间开到晚上10点。\n占了座别空太久。")
  +noticeHTML("분실물","도서관 분실물","图书馆失物",
    "책갈피 3개, 검정 우산 1개, 이어폰 한쪽,\n이름 없는 수학 문제집 1권.\n대출 데스크에서 찾아가세요.",
    "书签3个、黑伞1把、单只耳机、\n没写名字的数学习题集1本。\n到借阅台来取。")
  +noticeHTML("2007.09.17","자습실 자리 현황","自习室座位情况",
    "시험 기간 자습실은 오후 4시면 다 찹니다.\n창가 자리는 먼저 옵니다.\n번호표 뽑고 기다리세요. 새치기하면 혼납니다.",
    "考试期间自习室下午4点就满了。\n靠窗的座位先到先得。\n取号排队。插队挨骂。")}},
stickershop:{top:function(){return '<div class="x-frames">'
  +'<div class="x-frame">★<small>'+K("별 배경","星星背景")+'</small></div>'
  +'<div class="x-frame">♥<small>'+K("하트 배경","爱心背景")+'</small></div>'
  +'<div class="x-frame">✿<small>'+K("꽃 배경","花朵背景")+'</small></div>'
  +'<div class="x-frame">☆<small>'+K("반짝이 배경","闪亮背景")+"</small></div></div>"
  +tbl([["가격표","价目表"],["가격(원)","价格（韩元）",1]],
    [[td("스티커사진 기본 (2장)","大头贴（2张）"),tdn("3,000")],
     [td("추가 인화 1장","加印1张"),tdn("1,000")],
     [td("코팅","塑封"),tdn("500")],
     [td("배경 변경","换背景"),td("무료","免费","num")]])
  +AD("sticker","banner")},
 bot:function(){return noticeHTML("안내","2번 기계 점검 중","2号机器维修中",
    "2번 기계 잉크가 떨어져서 점검 중입니다.\n1번, 3번 기계는 됩니다. 주말엔 줄이 깁니다.\n찍고 나서 낙서 시간은 3분입니다. 빨리 그리세요.",
    "2号机器没墨了，维修中。\n1号、3号能用。周末排队长。\n拍完涂鸦时间3分钟。快点画。")
  +noticeHTML("분실물","가게 분실물","店里失物",
    "머리핀 2개, 학생증 1개 (이름 가림),\n우산 1개가 카운터에 있습니다.\n사진 찾아가실 때 같이 찾아가세요.",
    "发夹2个、学生证1张（名字遮住了）、\n伞1把，都在柜台。\n取照片时一起拿走。")
  }},
bus:{top:function(){return '<div class="x-routes">'
  +'<span class="x-route-no blue">1711</span><span class="x-route-no green">7212</span>'
  +'<span class="x-route-no yel">'+K("마을","社区小巴")+" 09</span></div>"
  +'<div class="x-box"><h4>7212 '+K("노선도","线路图")+"</h4>"
  +'<ul class="x-line">'
  +"<li>"+K("차고지 (종점)","公交车场（终点站）")+"</li>"
  +"<li>"+K("도서관 앞","图书馆前")+"</li>"
  +"<li>"+K("지하철역","地铁站")+"</li>"
  +"<li>"+K("아파트단지","公寓小区")+"</li>"
  +"<li>"+K("고등학교 앞","高中门口")+"</li>"
  +"<li>"+K("시장 입구","市场入口")+"</li>"
  +'<li class="here">'+K("학원 앞 정류장 (지금 여기)","补习班门口站台（你在这里）")+"</li>"
  +"<li>"+K("동네 입구","小区入口")+"</li></ul>"
  +tbl([["노선","线路"],["첫차","首班车"],["막차","末班车"],["배차 간격","发车间隔"]],
    [[tdn("7212"),tdn("05:10"),tdn("24:00"),td("8~12분","8~12分钟")],
     [tdn("1711"),tdn("05:00"),tdn("23:40"),td("7~10분","7~10分钟")],
     [td("마을 09","社区小巴09"),tdn("06:00"),tdn("23:00"),td("15분","15分钟")]])
  +tbl([["요금","票价"],["교통카드(원)","交通卡（韩元）",1],["현금(원)","现金（韩元）",1]],
    [[td("어른","成人"),tdn("900"),tdn("1,000")],
     [td("청소년","青少年"),tdn("720"),tdn("800")],
     [td("마을버스 청소년","社区小巴 · 青少年"),tdn("400"),tdn("450")]])
  +K("환승은 내린 뒤 30분 안에 카드 찍으면 할인됩니다. 카드 잔액 확인하세요.",
      "下车30分钟内刷卡换乘有优惠。记得看卡里余额。")+"</div>"},
 bot:function(){return AD("academy","side")
  +noticeHTML("분실물","버스 분실물 안내","公交失物招领",
    "검정 우산, 체육복 가방, MP3 이어폰 한쪽이\n차고지 사무실에 있습니다.\n탄 날짜와 노선 번호를 말하면 찾아드립니다.",
    "黑伞、体育服包、单只MP3耳机\n都在公交车场办公室。\n说出乘车日期和线路号就能找。")
  +noticeHTML("안내","공사로 우회 운행","施工绕行",
    "시장 앞 도로 공사로 7212번이 큰길로 우회합니다.\n시장 입구 정류장은 당분간 안 섭니다.\n학원 앞 정류장은 그대로 섭니다.",
    "市场前修路，7212路绕大路走。\n市场入口站暂时不停，\n补习班门口站台照常停。")
  +noticeHTML("게시판","막차 놓친 사람","错过末班车的人",
    "막차 놓치면 택시 합승할 사람 구합니다.\n같은 방향이면 요금 나눠 냅니다.\n밤늦게 혼자 걸어가지 마세요.",
    "错过末班车，找人拼出租车。\n同方向就分摊车费。\n夜里别一个人走回去。")}},
bunsik:{top:function(){return '<div class="x-menu"><h4 style="margin:0 0 6px;color:#c0392b">'
  +K("메뉴판","菜单")+" · "+K("학생 할인 없음, 어묵 국물 공짜","学生不打折，鱼饼汤免费")+"</h4><table>"
  +[["떡볶이 1인분","炒年糕1份","2,000"],["김밥 1줄","紫菜包饭1条","1,500"],
    ["어묵 1개","鱼饼1串","500"],["순대 1인분","血肠1份","2,500"],
    ["튀김 3개","炸物3个","1,000"],["라면","拉面","2,000"],
    ["쫄면","筋面","2,500"],["음료수","饮料","700"]].map(function(m){
    return "<tr><td>"+K(m[0],m[1])+'</td><td class="price">'+m[2]+"</td></tr>"}).join("")
  +"</table><p style='margin:8px 0 0'>"
  +K("사장님 한마디: 외상은 장부에 적어둡니다. 졸업 전에 갚으세요.",
      "老板的话：赊的都记账本上，毕业前还清。")+"</p></div>"},
 bot:function(){return noticeHTML("장부","외상 장부","赊账本",
    "이름은 가렸습니다. 금액만 봅니다.\n떡볶이 두 번, 어묵 세 개, 김밥 한 줄…\n다 합쳐도 얼마 안 됩니다. 그래도 갚으세요.",
    "名字遮住了。只看金额。\n炒年糕两次、鱼饼三串、紫菜包饭一条……\n加起来没多少钱。但还是还吧。")
  +noticeHTML("안내","추석 휴무","中秋休息",
    "추석 연휴에는 쉽니다. 연휴 끝나고 문 엽니다.\n그동안 떡볶이 먹고 싶으면 참으세요.\n사장님도 시골 갑니다.",
    "中秋假期休息。假期结束开门。\n这期间想吃炒年糕就忍忍。\n老板也要回乡下。")
  +noticeHTML("전단","아르바이트 구함","招兼职",
    "주말 아르바이트 구합니다. 학생 가능.\n설거지와 서빙, 시급은 면접 때 말합니다.\n떡볶이는 공짜로 먹을 수 있습니다.",
    "招周末兼职，学生也行。\n洗碗、端盘，时薪面试时说。\n炒年糕免费吃。")
  +AD("banana","fake")}},
karaoke:{top:function(){return '<div class="x-box"><h4><span class="x-blink">♪</span> '
  +K("인기차트","人气榜")+' <span class="x-blink">♪</span></h4>'
  +tbl([["순위","排名"],["곡","歌"],["가수","歌手"],["곡번호","歌号",1]],
    [[tdn("1"),td("Tell Me","Tell Me"),td("원더소녀","奇迹少女"),tdn("15927")],
     [tdn("2"),td("거짓말","谎言"),td("대폭발","大爆炸"),tdn("16084")],
     [tdn("3"),td("사랑앓이","爱情病"),td("FT아일랜드","FTIsland"),tdn("15831")],
     [tdn("4"),td("착한 거짓말","善意的谎言"),td("이승기","李胜基"),tdn("15796")],
     [tdn("5"),td("아리랑","阿里郎"),td("SG워너비","SG Wannabe"),tdn("15602")]])
  +tbl([["방 요금","包间价格"],["가격(원)","价格（韩元）",1]],
    [[td("학생 낮 (1시간)","学生白天（1小时）"),tdn("8,000")],
     [td("밤 (1시간)","晚上（1小时）"),tdn("12,000")],
     [td("서비스 시간","送的时间"),td("사장님 마음","看老板心情","num")]])
  +"</div>"},
 bot:function(){return AD("variety","banner")
  +noticeHTML("안내","음식 반입 금지","禁止外带食物",
    "떡볶이, 김밥 반입 금지입니다. 냄새가 방에 뱁니다.\n몰래 먹다가 걸리면 청소비를 받습니다.\n음료수는 카운터에서 사세요.",
    "不许带炒年糕、紫菜包饭进来，味道散不掉。\n偷吃被抓要交清洁费。\n饮料在柜台买。")
  +noticeHTML("분실물","노래방 분실물","KTV失物",
    "머리핀, 학생증, 우산이 카운터에 있습니다.\n방 번호를 말하면 찾아드립니다.\n마이크 커버는 매번 새것으로 바꿉니다.",
    "发夹、学生证、伞都在柜台。\n说出包间号就能找。\n麦克风套每次都换新的。")
  }},
playlist:{top:function(){return '<div class="x-lcd2">▶ Tell Me - '
  +K("원더소녀","奇迹少女")+" 01:23 / 03:41"
  +'<span class="x-eq" aria-hidden="true"><i style="height:5px"></i><i style="height:11px"></i><i style="height:8px"></i><i style="height:13px"></i><i style="height:6px"></i></span><br>'
  +K("배터리","电池")+" ▰▰▰▱ · 2GB "+K("중","中")+" 1.8GB "+K("사용","已用")+" · "
  +K("반복 재생 켜짐","循环播放开着")+"</div>"
  +'<div class="x-lcd2" id="track-queue">'+K("대기열","队列")+" : —</div>"
  +[["tellme.mp3","","3.4MB","03:44"],["tellme(1).mp3","","3.4MB","03:44"],
    ["tellme_진짜마지막.mp3","tellme_真的是最后一个.mp3","3.4MB","03:44"],
    ["거짓말.mp3","谎言.mp3","4.1MB","04:10"],["사랑앓이.mp3","爱情病.mp3","3.9MB","03:52"],
    ["영어듣기_9월.mp3","英语听力_9月.mp3","12MB","12:21"],
    ["수학공식송.mp3","数学公式歌.mp3","2.2MB","02:07"]].map(function(f){
      return '<button type="button" class="track" data-tail="'+f[3].slice(-1)
        +'" data-name="'+esc(f[0])+'"><span>'+K(f[0],f[1])+'</span><span class="sz">'+f[2]
        +'</span><span class="dur">'+f[3]+"</span></button>"}).join("")
  +'<p style="color:#888;font-size:11.5px;margin:6px 0 10px">'
  +K("곡을 눌러 대기열에 넣어보세요. 네 곡까지 들어가요","点歌加进待播列表试试，最多四首")+"</p>"
  +'<div class="hidden-track" id="hidden-track" hidden>'
  +K("숨은 파일: 제목없음.mp3 · 02:47","隐藏文件：没标题.mp3 · 02:47")
  +"<br>원래 목록에 없던 곡이에요. 재생하면 벽 긁는 소리만 나요."
  +trB("原来列表里没有这首。播放只有墙里的抓挠声。")+"</div>"
  +AD("mp3","banner")},
 bot:function(){return noticeHTML("메모","이어폰 한쪽 고장","耳机一边坏了",
    "왼쪽 이어폰만 나온다. 오른쪽은 가끔 지직거린다.\n다은이랑 하나씩 나눠 끼면 둘 다 반쪽만 듣는다.\n새 이어폰 사야 하는데 용돈이 없다.",
    "只有左边耳机有声。右边偶尔滋滋响。\n和多恩一人一只，两个人各听一半。\n该买新耳机了，但没零花钱。")
  +noticeHTML("메모","파일 정리 안 됨","文件没整理",
    "같은 노래가 세 개나 있다. 지우려다 말았다.\n영어듣기는 한 번도 안 들었다.\n충전 케이블은 책상 서랍 어딘가에 있다.",
    "同一首歌有三个。想删又没删。\n英语听力一次都没听。\n充电线在书桌抽屉某个地方。")
  }},
lunch:{top:function(){return '<div class="x-tray">'
  +"<div><b>"+K("영양사 한마디","营养师一句话")+"</b><br>"
  +K("잔반을 줄입시다. 국은 먹을 만큼만 받으세요. 김치는 남기지 마세요.",
      "少剩饭。汤盛够吃的就行，泡菜别剩。")+"</div>"
  +"<div><b>"+K("원산지 표시","食材产地")+"</b><br>"
  +K("쌀: 국내산, 김치: 국내산, 생선: 국내산","大米：国产，泡菜：国产，鱼：国产")+"</div>"
  +"<div><b>"+K("우유 급식","牛奶餐")+"</b><br>"
  +K("우유는 2교시 끝나고 나눠줍니다. 안 먹는 사람은 반장에게","牛奶第二节课后发。不喝的跟班长说")+"</div></div>"
  +tbl([["",""],["월","周一"],["화","周二"],["수","周三"],["목","周四"],["금","周五"]],
    [[td("9월 둘째 주","9月第二周"),
      td("미역국, 김치, 멸치볶음","海带汤、泡菜、炒小鱼干"),
      td("된장국, 계란말이, 김치","大酱汤、鸡蛋卷、泡菜"),
      td("떡볶이 특식, 어묵국","炒年糕特餐、鱼饼汤","today"),
      td("김치찌개, 생선구이","泡菜汤、烤鱼"),
      td("카레라이스, 단무지","咖喱饭、腌萝卜")],
     [td("열량(kcal)","热量(kcal)"),tdn("742"),tdn("718"),tdn("865"),tdn("756"),tdn("803")],
     [td("9월 셋째 주","9月第三周"),
      td("콩나물국, 불고기","豆芽汤、烤肉"),
      td("미역국, 계란찜","海带汤、蒸鸡蛋"),
      td("비빔밥 특식","拌饭特餐"),
      td("된장찌개, 고등어구이","大酱汤、烤青花鱼"),
      td("짜장밥, 단무지","炸酱饭、腌萝卜")],
     [td("추석 연휴","中秋假期"),
      td("급식 없음","无食堂","off"),td("급식 없음","无食堂","off"),
      td("추석","中秋","off"),td("급식 없음","无食堂","off"),
      td("급식 없음","无食堂","off")]])},
 bot:function(){return noticeHTML("안내","급식비 납부 안내","食堂费缴纳通知",
    "9월 급식비는 25일까지 납부하세요.\n자동이체가 안 된 가정은 담임 선생님께 말하세요.\n영수증은 가정통신문 뒤에 붙어 있습니다.",
    "9月食堂费请在25号前交。\n自动扣款没扣成的，告诉班主任。\n收据贴在家长通知后面。")
  +noticeHTML("안내","알레르기 신청","过敏餐申请",
    "알레르기가 있는 학생은 영양사 선생님께 말하세요.\n대체 반찬을 준비합니다.\n말 안 하고 그냥 남기면 모릅니다.",
    "对什么过敏，告诉营养师，会给换别的小菜。\n不说就直接剩在那儿，没人知道。")
  +noticeHTML("당번","급식 당번 위생","食堂值日卫生",
    "급식 당번은 위생모와 앞치마를 꼭 입으세요.\n손 씻고 배식하세요. 떠들면서 배식하지 마세요.\n국 쏟으면 바로 말하세요. 미끄럽습니다.",
    "食堂值日必须戴卫生帽和围裙。\n先洗手再打饭，打饭时别吵。\n汤洒了马上说，地上滑。")
  +AD("academy","marquee","ad-green")}},
teacher:{top:function(){return '<div class="x-box" style="background:transparent;border:none;padding:0">'
  +tbl([["상담 일정","面谈时间"],["내용","内容"]],
    [[td("9월 13일","9月13日"),td("지원이 상담 (졸음)","和智媛面谈（打瞌睡）")],
     [td("9월 18일","9月18日"),td("성적 상담 주간 시작","成绩面谈周开始")],
     [td("9월 20일","9月20日"),td("다은이가 찾아옴","多恩来找我")],
     [td("9월 21일","9月21日"),td("학급 사진 촬영","班级合照")]])
  +'<p><span class="x-red">'+K("빨간 펜 메모:","红笔备忘：")+"</span> "
  +K("분필 신청, 교실 창문 고장 신고, 추석 숙제 검사표 인쇄.",
      "领粉笔、报修教室窗户、打印中秋作业检查表。")+"</p></div>"},
 bot:function(){return noticeHTML("기록","학부모 전화 기록","家长电话记录",
    "민재 어머니: 성적 상담 날짜 변경 요청.\n반장 어머니: 소풍 도시락 문의.\n전화는 방과 후에 받습니다. 수업 중에는 못 받습니다.",
    "民宰妈妈：想改成绩面谈的日期。\n班长妈妈：问秋游便当的事。\n电话放学后接，上课时接不了。")
  +noticeHTML("안내","성적 상담 주간","成绩面谈周",
    "상담은 한 사람당 10분입니다. 늦으면 다음으로 넘어갑니다.\n성적표는 집에 가져가서 보여드리세요.\n숨기면 더 혼납니다. 경험담입니다.",
    "面谈每人10分钟，迟到就跳到下一个。\n成绩单带回家给家长看，\n藏起来挨骂更狠。经验之谈。")
  }},
weather:{top:function(){return tbl(
  [["날짜","日期"],["날씨","天气"],["최고/최저","最高/最低"],["강수 확률","降水概率"]],
  [[td("9월 8일 (토)","9月8日（周六）"),td("☀︎ 맑음","☀︎ 晴","sun"),tdn("27° / 18°"),tdn("10%")],
   [td("9월 12일 (수)","9月12日（周三）"),td("☂︎ 비","☂︎ 雨","rain"),tdn("22° / 17°"),tdn("80%")],
   [td("9월 14일 (금)","9月14日（周五）"),td("☁︎ 흐림, 밤부터 비","☁︎ 阴，夜里起雨"),tdn("24° / 18°"),tdn("60%")],
   [td("9월 15일 (토)","9月15日（周六）"),td("☁︎ 흐림","☁︎ 阴"),tdn("23° / 17°"),tdn("40%")],
   [td("9월 17일 (월)","9月17日（周一）"),td("☀︎ 맑음","☀︎ 晴","sun"),tdn("26° / 16°"),tdn("10%")],
   [td("9월 19일 (수)","9月19日（周三）"),td("☁︎ 구름 조금","☁︎ 多云"),tdn("25° / 16°"),tdn("20%")],
   [td("9월 20일 (목)","9월 20日（周四）"),td("☀︎ 맑음","☀︎ 晴","sun"),tdn("27° / 17°"),tdn("10%")]])
  +'<div class="x-box"><h4>'+K("생활 지수","生活指数")+"</h4>"
  +K("세차 지수: 보통 · 빨래 지수: 맑은 날 좋음 · 황사: 없음",
      "洗车指数：一般 · 晾衣指数：适合晾衣 · 沙尘：无")+"<br>"
  +K("일출 06:08 · 일몰 18:34","日出 06:08 · 日落 18:34")+"</div>"},
 bot:function(){return noticeHTML("안내","추석 보름달","中秋满月",
    "추석 밤에는 보름달이 뜹니다. 구름이 조금 있을 수 있습니다.\n소원은 각자 비세요. 날씨는 보장 못 합니다.",
    "中秋夜有满月，可能有点云。\n愿望各自许，天气不保证。")
  +noticeHTML("분실물","비 오는 날 분실물","下雨天的失物",
    "비 온 뒤 우산 분실물이 늘어납니다.\n이름 써두면 찾기 쉽습니다.\n검정 우산은 다 똑같이 생겼습니다.",
    "下雨后丢伞的变多了。\n写上名字好找，\n黑伞都长一个样。")
  +AD("flip","banner")}},
lostfound:{top:function(){return tbl(
  [["접수일","登记日"],["물건","物品"],["주인","失主"],["상태","状态"]],
  [[tdn("9.12"),td("실내화 한 짝 (왼쪽)","室内鞋一只（左脚）"),td("모름","不明"),td("보관 중","保管中")],
   [tdn("9.13"),td("교복 단추 2개","校服扣子2颗"),td("모름","不明"),td("보관 중","保管中")],
   [tdn("9.15"),td("손톱깎이","指甲剪"),td("한지원","韩智媛"),td("안 찾아감","没来取")],
   [tdn("9.18"),td("학생증 케이스 (빈 것)","学生证卡套（空的）"),td("모름","不明"),td("보관 중","保管中")],
   [tdn("9.19"),td("머리핀 1개","发夹1个"),td("모름","不明"),td("보관 중","保管中")]])
  +'<div class="x-box"><h4>'+K("찾아가는 법","领取方法")+"</h4>"
  +K("점심시간에만 열어요. 이름 대고 찾아가세요. 남의 물건은 안 줍니다.",
      "只在午休时开。报名字来取，别人的东西不给。")+"</div>"},
 bot:function(){return AD("mp3","text")
  +noticeHTML("안내","실내화는 짝 맞춰서","室内鞋成双放",
    "왼쪽 실내화만 세 짝이 모였어요.\n오른쪽 잃어버린 사람은 와서 맞춰보세요.\n사이즈가 다 달라요.",
    "左脚的室内鞋攒了三只。\n丢了右脚的来配配看，\n尺码都不一样。")}},
photostudio:{top:function(){return tbl(
  [["가격표","价目表"],["가격(원)","价格（韩元）",1]],
  [[td("증명사진 8장","证件照8张"),tdn("6,000")],
   [td("여권사진","护照照片"),tdn("8,000")],
   [td("가족사진 (예약)","全家福（预约）"),tdn("50,000")],
   [td("재촬영","重拍"),td("무료","免费","num")]])
  +'<div class="x-box"><h4>'+K("사장님 메모","老板记的")+"</h4>"
  +K("졸업 앨범 사진은 다음 주부터 찍어요. 머리 단정히 하고 오세요.\n사진 봉투에 이름 꼭 써두세요.",
      "毕业照下周开始拍。头发整理好再来。\n装照片的信封上一定要写名字。")+"</div>"},
 bot:function(){return '<div class="x-box"><h4>'+K("재촬영 세 장 겹쳐보기","三张重拍叠着看")+"</h4>"
  +'<div class="overlay-stage">'
  +'<img src="assets/img-1379959ced0e.jpg" alt="智媛的学生证件照，蓝底，校服红领结，长发，没什么表情">'
  +'<img class="ov" id="ov2" src="assets/img-1379959ced0e.jpg" alt="" aria-hidden="true">'
  +'<img class="ov" id="ov3" src="assets/img-1379959ced0e.jpg" alt="" aria-hidden="true"></div>'
  +'<div class="ov-ctl">'
  +'<label><span>9.16 '+K("사진","照片")+'</span><input type="range" id="ov-r2" min="-24" max="24" step="1" value="16" aria-label="9月16日照片左右位置"></label>'
  +'<label><span>9.18 '+K("사진","照片")+'</span><input type="range" id="ov-r3" min="-24" max="24" step="1" value="-18" aria-label="9月18日照片左右位置"></label>'
  +"</div>"
  +'<div class="pz-msg" id="ov-msg" aria-live="polite">'
  +K("슬라이더로 얼굴을 맞춰보세요","拖滑杆，把两张脸对齐看看")+"</div></div>"
  +AD("sticker","banner")
  +noticeHTML("안내","안 찾아간 봉투","没人取的信封",
    "카운터 뒤에 안 찾아간 봉투가 쌓여 있어요.\n이름 없는 봉투가 하나 있어요.\n열어보지는 않았어요.",
    "柜台后面堆着没人取的信封，\n有一个没写名字。\n没打开看。")}},
store:{top:function(){return tbl(
  [["시간","时间"],["상품","商品"],["금액","金额"],["비고","备注"]],
  [[tdn("23:58"),td("삼각김밥 1개","三角饭团1个"),td("카드","刷卡"),td("학원 학생","补习班学生")],
   [tdn("02:47"),td("우유 1팩","牛奶1盒"),td("딱 맞음","刚好"),td("교복 · 종소리 없음","校服 · 门铃没响")],
   [tdn("03:10"),td("삼각김밥 폐기","三角饭团处理"),tdn("—"),td("매일","每天")]])
  +'<div class="x-box"><h4>'+K("야간 알바 구인","夜班兼职招聘")+"</h4>"
  +K("새벽 근무 가능하신 분. 학생은 안 됩니다.\n혼자 근무합니다. 무서운 거 싫어하시면 안 됩니다.",
      "能上凌晨班的。学生不行。\n一个人上班。怕黑的不行。")+"</div>"},
 bot:function(){return '<p style="color:#7a94ad;font-size:12px;margin:0 0 10px">'
  +K("점장님: 영수증 숫자 안 맞는 거 표시해둬","店长：小票上数字对不上的，标出来")+"</p>"
  +'<div class="receipt"><b>'+K("낮 영수증","白天小票")+" · 9.15 13:20</b>"
  +'<div class="rrow"><span>'+K("우유 1팩","牛奶1盒")+'</span><span class="num">800</span></div>'
  +'<div class="rrow"><span>'+K("받은 돈","收的钱")+'</span><span class="num">1,000</span></div>'
  +'<div class="rrow"><span>'+K("거스름돈","找零")+'</span><span class="num">200</span></div>'
  +'<div class="rrow"><span>'+K("합계","合计")+'</span><span class="num">800</span></div>'
  +'<div class="rrow"><span>'+K("바코드","条码")+'</span><span class="num">8801234500800</span></div></div>'
  +'<div class="receipt" id="night-receipt"><b>'+K("새벽 영수증","凌晨小票")+" · 9.20"+"</b>"
  +[["price","우유 1팩","牛奶1盒","800"],["paid","받은 돈","收的钱","800"],
    ["change","거스름돈","找零","200"],["total","합계","合计","1,000"],
    ["barcode","바코드","条码","8801234500247"]].map(function(r){
      return '<button type="button" class="rrow" data-r="'+r[0]+'"><span>'+K(r[1],r[2])
        +'</span><span class="num">'+r[3]+"</span></button>"}).join("")
  +"</div>"
  +'<div class="pz-msg" id="receipt-msg" aria-live="polite"></div>'
  +'<div class="pz-clue" id="receipt-clue" hidden>'
  +esc("점장 메모: 바코드 끝 네 자리, 매일 0247.")
  +trB("店长备忘：条码最后四位，每天都是0247。")+"</div>"
  +AD("bibim","text")
  +noticeHTML("안내","CCTV 점검 중","监控维修中",
    "CCTV는 점검 중입니다.\n녹화는 안 됩니다.\n점장님은 다음 주에 고친대요.",
    "监控维修中，\n录不了像。\n店长说下周修。")}},
vending:{top:function(){return tbl(
  [["칸","格子"],["음료","饮料"],["재고","库存"],["비고","备注"]],
  [[tdn("A1"),td("콜라","可乐"),tdn("6"),td("인기 없음","没人买")],
   [tdn("A2"),td("사이다","汽水"),tdn("4"),td("민재가 사 감","民宰买的")],
   [tdn("A3"),td("오렌지주스","橙汁"),tdn("9"),td("두 개씩 나옴","一次掉两盒")],
   [tdn("B1"),td("커피우유","咖啡牛奶"),tdn("1"),td("밤마다 한 개씩 줆","每晚少一盒")],
   [tdn("B2"),td("바나나우유","香蕉牛奶"),tdn("0"),td("품절","售罄")]])},
 bot:function(){return AD("academy","text")
  +noticeHTML("안내","자판기 앞 자리","自动售货机前的座位",
    "쉬는 시간마다 자판기 앞이 붐벼요.\n동전 떨어뜨리면 자판기 밑은 못 꺼내요.\n손 넣지 마세요.",
    "一到休息时间，自动售货机前就挤满人。\n硬币掉进去就卡在机器底下，拿不出来。\n别把手伸进去。")}},
lastbus:{top:function(){return tbl(
  [["날짜","日期"],["막차","末班车"],["탄 사람","上车的人"],["내린 기록","下车记录"]],
  [[tdn("9.13"),tdn("24:00"),td("학생 둘","两个学生"),td("있음","有")],
   [tdn("9.15"),tdn("24:00"),td("학생 하나","一个学生"),td("없음","没有")],
   [tdn("9.17"),tdn("24:00"),td("학생 하나","一个学生"),td("없음","没有")],
   [tdn("9.20"),tdn("24:00"),td("학생 하나","一个学生"),td("없음","没有")]])},
 bot:function(){return AD("flip","text")
  +noticeHTML("안내","버스 분실물","公交失物",
    "막차에서 주운 우산이 차고지에 있어요.\n이름 써두면 찾기 쉬워요.\n검정 우산은 다 똑같이 생겼어요.",
    "末班车上捡的伞在公交车场。\n写上名字好找，\n黑伞都长一个样。")}}
};

safe(function(){
  var bm=$("#bookmarks");
  Object.keys(EXTRA).forEach(function(id){
    var x=EXTRA[id];ROUTES[id]=x.route;
    /* 先绑按钮再渲染内容：某个子站内容出错，按钮排也不能少一个 */
    var b=document.querySelector('[data-bookmark="'+id+'"]');
    if(!b&&bm){b=document.createElement("a");b.href=(window.__PAGE_FILES&&__PAGE_FILES[id])||(id+".html");
      b.setAttribute("data-bookmark",id);b.innerHTML=K(x.label,x.labelZh);bm.appendChild(b)}
    if(b&&!b.getAttribute("data-bound")){b.setAttribute("data-bound","1");
      b.addEventListener("click",function(e){e.preventDefault();goto(id)})}
    safe(function(){
    var box=document.getElementById("x-"+id);
    if(box){
      box.innerHTML=(DECOR[id]?DECOR[id].top():"")+x.items.map(function(it){
        if(it[0]==="d")return entryHTML(it[1],it[2],it[3],it[4],it[5],it[6]);
        if(it[0]==="g")return gbHTML({who:it[1],whoZh:it[2],when:it[3],txt:it[4],txtZh:it[5]});
        if(it[0]==="draft")return '<div class="draft"><div class="dh">'+K(it[1],it[2])+'</div>'+KB(it[3],it[4])+'</div>';
        return noticeHTML(it[1],it[2],it[3],it[4],it[5]);
      }).join("")+(DECOR[id]?DECOR[id].bot():"");
      bindEntries(box);bindNotices(box);
      var LINK_ROWS={
        bus:[["lastbus",4],["weather",2]],
        library:[["lostfound",1]],
        stickershop:[["photostudio",4]],
        classboard:[["library",0],["lunch",0]]
      };
      if(LINK_ROWS[id]&&!box.querySelector(".link-row")){
        var lr=document.createElement("div");lr.className="link-row";
        lr.innerHTML='<span class="lr-label">'+K("링크","链接")+'</span>'
          +LINK_ROWS[id].map(function(x){
            var L=BOOKMARK_LABELS[x[0]];
            return '<button type="button" data-discover="'+x[0]+'" data-req-stage="'+x[1]+'"'
              +(stageLevel()<x[1]?" hidden":"")+'>'+K(L[0],L[1])+'</button>'}).join("");
        box.appendChild(lr);
      }
    }
    });
    SEARCH_INDEX.push({keys:[x.label,x.labelZh].concat(x.keys||[]),title:x.label,titleZh:x.labelZh,url:x.route,
      snip:x.label,snipZh:x.labelZh,go:id});
  });
  applyDiscovery();
});

/* ---------- 可选探索4道：不做不挡通关，做了互相印证，状态保留 ---------- */
safe(function(){
  /* 3. 白字显形（图书馆空借书卡背面）：拖选/长按选中，或按住显形 */
  var card=$("#white-card"),wtxt=$("#white-txt");
  function foundWhite(){
    if(PZ.white||!card)return;
    PZ.white=true;pzProgress();card.classList.add("found");card.classList.remove("pressing");
    SND.tick();SND.wrong(0.3);bump();
  }
  if(card&&wtxt){
    var holdT=null,downAt=0;
    card.addEventListener("contextmenu",function(e){e.preventDefault()});
    card.addEventListener("pointerdown",function(){
      if(PZ.white)return;
      downAt=Date.now();card.classList.add("pressing");
      clearTimeout(holdT);holdT=setTimeout(foundWhite,750);
    });
    ["pointerup","pointerleave","pointercancel"].forEach(function(ev){
      card.addEventListener(ev,function(){
        clearTimeout(holdT);
        if(!PZ.white&&downAt&&Date.now()-downAt>=600)foundWhite();
        else if(!PZ.white)card.classList.remove("pressing");
        downAt=0});
    });
    card.addEventListener("keydown",function(e){
      if(e.key==="Enter"||e.key===" "){e.preventDefault();foundWhite()}});
    document.addEventListener("selectionchange",function(){
      if(PZ.white)return;
      var sel=window.getSelection();
      if(!sel||sel.isCollapsed||String(sel).length<3)return;
      var node=sel.anchorNode;
      if(node&&wtxt.contains(node.nodeType===1?node:node.parentNode))foundWhite();
    });
  }

  /* 4. BGM歌单时长尾数：四首尾数拼出访客 TOTAL 4021，露隐藏曲目 */
  var queue=[],queueEl=$("#track-queue");
  function showQueue(msg){
    if(!queueEl)return;
    queueEl.innerHTML=K("대기열","队列")+" : "
      +(msg||(queue.length?queue.map(function(q){return esc(q.name)}).join(" → "):"—"));
  }
  $$(".track").forEach(function(b){
    b.addEventListener("click",function(){
      if(queue.length>=4)return;
      queue.push({tail:b.getAttribute("data-tail"),name:b.getAttribute("data-name")});
      b.classList.add("queued");SND.tick();showQueue();
      if(queue.length<4)return;
      var digits=queue.map(function(q){return q.tail}).join("");
      setTimeout(function(){
        queue=[];$$(".track.queued").forEach(function(x){x.classList.remove("queued")});
        if(digits==="4021"){
          if(!PZ.bgm){
            PZ.bgm=true;pzProgress();SND.scratch(0.4);SND.wrong(0.55);bump();
            var h=$("#hidden-track");if(h)h.hidden=false;
            setTimeout(function(){guide("g-bgm","그 곡은 듣지 마.","那首别听。")},2600);
          }
          showQueue(K("숨은 파일이 나타났어요","隐藏文件出现了"));
        }else{
          SND.thud();showQueue(K("처음부터 다시","从头再来"));
        }
      },450);
    });
  });

  /* 5. 照相馆三张重拍叠图：滑杆差不多对齐就行，触发时自动吸到完全重合 */
  var ov2=$("#ov2"),ov3=$("#ov3"),r2=$("#ov-r2"),r3=$("#ov-r3");
  var OV_TOL=7; /* 容差：不用精确归零，±7 内就算对上 */
  function applyOv(){
    if(!ov2||!ov3||!r2||!r3)return;
    ov2.style.transform="translate("+r2.value+"px,"+(-r2.value*0.55)+"px)";
    ov3.style.transform="translate("+r3.value+"px,"+(-r3.value*0.55)+"px)";
    if(!PZ.photo&&Math.abs(+r2.value)<=OV_TOL&&Math.abs(+r3.value)<=OV_TOL){
      PZ.photo=true;pzProgress();bump();
      /* 跳脸杀：没表情的三张对齐瞬间，崩坏笑脸直接贴脸；BGM突变走音、低音、停顿 */
      SND.wrong(0.65);SND.lowTone();SND.hold(1.4);SND.scratch(0.55);
      setTimeout(function(){SND.breath(0.8)},650);
      var bf=$("#brokenface");
      if(bf){bf.classList.add("show");if(!reduce)bf.classList.add("flash");
        setTimeout(function(){bf.classList.remove("show");bf.classList.remove("flash")},
          reduce?1100:1750)}
      r2.value=0;r3.value=0;
      ov2.style.transform="translate(0px,0px)";ov3.style.transform="translate(0px,0px)";
      ov2.style.opacity=".35";ov3.style.opacity=".35";
      $("#ov-msg").innerHTML=esc("세 장 다 똑같아요. 눈도, 입도.")
        +trB("三张都一样。眼睛、嘴都一样。");
      setTimeout(function(){guide("g-photo","웃는 거, 똑같지.","笑得一样吧。")},2600);
    }
  }
  if(r2&&r3){r2.addEventListener("input",applyOv);r3.addEventListener("input",applyOv);applyOv()}

  /* 6. 便利店小票：点出找零/合计/条码三处对不上，确认0247 */
  var RWRONG={change:1,total:1,barcode:1};
  $$("#night-receipt .rrow").forEach(function(b){
    b.addEventListener("click",function(){
      var id=b.getAttribute("data-r");
      if(PZ.receiptFound[id])return;
      if(RWRONG[id]){
        PZ.receiptFound[id]=true;pzProgress();b.classList.add("found");
        b.setAttribute("aria-pressed","true");SND.tick();bump();
        var n=Object.keys(PZ.receiptFound).length;
        if(n>=3){
          SND.scratch(0.35);SND.wrong(0.5);
          $("#receipt-clue").hidden=false;
          setMsg("#receipt-msg","세 군데 다 표시했어요.","三处都标好了。");
          setTimeout(function(){guide("g-receipt","우유는 안 마셨어.","牛奶没喝。")},2600);
        }else setMsg("#receipt-msg","표시했어요. ("+n+"/3)","标好了。（"+n+"/3）");
      }else{
        PZ.receiptWrong++;SND.thud();
        b.classList.remove("wrong-flash");void b.offsetWidth;b.classList.add("wrong-flash");
        setTimeout(function(){b.classList.remove("wrong-flash")},700);
        setMsg("#receipt-msg","그건 맞아요.","那个是对的。");
      }
    });
  });
});

/* ---------- "Daeun" is half a beat behind: she never points the way.
   She only reacts after the player finds something, like she has been
   watching them wander. The three real lures stay where they were:
   the opening plea, the handwritten signature, the finale naming.
   Stuck for a long while, she murmurs something vague — no place,
   no password, no next step. ---------- */
var guideSeen={};
/* 채팅온 쪽지 팝업: 가짜 다은이 쪽지 보낼 때마다 화면에 잠깐 뜬다.
   쪽지함을 보고 있을 땐 안 띄우고, 몇 초 뒤 저절로 사라진다.
   쪽지함이 열렸으면 누르면 쪽지함으로 가서 새 쪽지까지 스크롤,
   아직 잠겼으면 눌러도 닫기만 한다. ×도 그냥 닫기.
   진짜 다은의 초안/미발송 문자는 guide()를 안 거치므로 안 뜬다. */
var dmPopT=null;
function hideDmPop(){
  var p=$("#dm-pop");if(p)p.hidden=true;
  clearTimeout(dmPopT);dmPopT=null;
}
function showDmPop(kr,zh){
  var p=$("#dm-pop");if(!p)return;
  if($("#page-messages").classList.contains("active"))return;
  var su=$("#setup");if(su&&!su.hidden)return;
  $("#dm-pop-txt").innerHTML=esc(kr)+tr(zh);
  var hint=$("#dm-pop-hint");
  if(hint){
    if(accessFor("messages").ok)hint.innerHTML="눌러서 쪽지함 열기"+tr("点开去私信箱");
    else hint.innerHTML="쪽지함에 쌓여 있어요"+tr("私信箱里攒着呢");
  }
  p.hidden=false;
  /* 연달아 오면 내용만 갈아 끼우고 다시 튀어오르게 */
  p.style.animation="none";void p.offsetWidth;p.style.animation="";
  clearTimeout(dmPopT);
  dmPopT=setTimeout(hideDmPop,6500);
}
safe(function(){
  var main=$("#dm-pop-main"),x=$("#dm-pop-x"),p=$("#dm-pop");
  if(x)x.addEventListener("click",function(e){e.stopPropagation();hideDmPop()});
  if(main)main.addEventListener("click",function(){
    hideDmPop();
    /* 私信箱还没解锁时只关弹窗，不跳转（否则会被分层锁重定向走） */
    if(!accessFor("messages").ok)return;
    goto("messages");
    setTimeout(function(){
      var box=$("#msg-guide"),last=box&&box.lastElementChild;
      if(last&&$("#page-messages").classList.contains("active"))
        last.scrollIntoView({block:"center",behavior:reduce?"auto":"smooth"});
    },480);
  });
  /* 읽는 동안은 안 사라지게: 올려두거나 포커스하면 타이머 멈춤 */
  if(p){
    p.addEventListener("mouseenter",function(){clearTimeout(dmPopT)});
    p.addEventListener("focusin",function(){clearTimeout(dmPopT)});
    p.addEventListener("mouseleave",function(){
      clearTimeout(dmPopT);dmPopT=setTimeout(hideDmPop,2600)});
    p.addEventListener("focusout",function(){
      clearTimeout(dmPopT);dmPopT=setTimeout(hideDmPop,2600)});
  }
});
function guide(key,kr,zh){
  if(guideSeen[key]||flags.finale||flags.ended)return;guideSeen[key]=true;
  var d=document.createElement("div");d.className="bub them";
  d.innerHTML=esc(kr)+tr(zh)+'<span class="when">방금'+tr("刚刚")+'</span>';
  var box=$("#msg-guide");if(box)box.appendChild(d);
  markNew("messages");var tm=$("#tab-messages");
  if(tm&&!$("#page-messages").classList.contains("active"))tm.classList.add("hasnew");
  bump();SND.chime(650,true);
  showDmPop(kr,zh);
}
var REACT={
 sticker:["너도 봤어? 오른쪽 애. …별 스티커는 내가 붙인 거 아니야.","你也看到了吧？右边那个人。…星星贴纸不是我贴的。"],
 diary:["읽었어? 그 글. …걔가 쓴 거 맞아. 그날 밤까지는.","你读了吧？那篇。…那是她写的。到那天晚上为止。"],
 daeun:["…그건 보지 마. 걔가 이상하게 쓴 거야.","…那个别看。她写得奇怪。"],
 archive:["어디가 다른지 알겠어? …사진은 내가 고른 거야.","你看出哪里不一样了吗？…照片是我挑的。"],
 b64:["그 글 풀었어? …이름 없는 글.","那条解开了？…就是那条没有名字的留言。"],
 fname:["그 사진, 지운 거 맞아.","那张照片，确实是删掉的。"],
 hidden:["거기까지 갔어? …그건 보지 마.","你到那里了？…那个别看。"],
 vault:["폴더 열었어? …그건 내가 처음 온 날이야.","打开文件夹了？…那是我第一次来的那天。"],
 wipe:["의자 비어 있지.","椅子空着吧。"],
 rot:["바로 돌렸네. …웃고 있지.","你转正了。…她在笑吧。"]
};
var reacted={};
function reactProgress(){
  var queue=0;
  Object.keys(REACT).forEach(function(k){
    if(flags[k]&&!reacted[k]){
      reacted[k]=true;lastProgress=Date.now();idleStage=0;
      var msg=REACT[k],delay=2600+queue*3800;queue++;
      setTimeout(function(){guide("r-"+k,msg[0],msg[1])},delay);
    }
  });
}
var IDLE_LINES=[
 ["아직 보고 있어? …천천히 봐. 나는 여기 있어.","还在看吗？…慢慢看。我在这里。"],
 ["아직 다 안 봤어. …천천히 봐.","你还没看完。…慢慢看。"],
 ["급하지 않아. 걔는 아직 자.","不急。她还在睡。"]
];
setInterval(function(){
  if(flags.finale||flags.ended)return;
  var su=$("#setup");if(su&&!su.hidden)return;
  if(Date.now()-lastProgress<170000||idleStage>=IDLE_LINES.length)return;
  var line=IDLE_LINES[idleStage];idleStage++;
  lastProgress=Date.now();
  guide("idle-"+idleStage,line[0],line[1]);
},30000);


/* ---------- 软进度：站内东西悄悄变，不做任务栏 ----------
   一寸名单、访客计数、心情行随发现变化；私信未读点在 guide() 里 */
function mainDoneCount(){
  return ["sticker","diary","daeun","archive","b64","fname","hidden","vault","wipe","rot"]
    .filter(function(k){return flags[k]}).length;
}
function renderCounter(){
  var tn=$("#total-n");if(tn)tn.textContent=totalVisitors;
  var dig=$("#counter-digits");
  if(dig){var str=String(totalVisitors-1).padStart(6,"0");
    dig.setAttribute("aria-label",String(totalVisitors-1));
    dig.innerHTML=str.split("").map(function(d){return "<i>"+d+"</i>"}).join("")}
}
function softProgress(){
  var n=mainDoneCount();
  if(n===softStage)return;softStage=n;
  var st=$("#ilchon-daeun-status");
  if(st){
    if(n>=7)st.innerHTML="· 오늘도 왔어"+tr("今天也来了");
    else if(n>=4)st.innerHTML="· 답장 기다리는 중"+tr("在等回复");
    else if(n>=1)st.innerHTML="· 맨날 와"+tr("天天来");
  }
  if(flags.archive||flags.hidden){
    var anon=$("#ilchon-anon");if(anon)anon.hidden=false;
  }
  if(n>=7){
    var mood=$("#mood");
    if(mood&&polluteLevel<2)mood.innerHTML="♪ Tell Me - 원더소녀"+tr("奇迹少女")+" · 조금 느리게"+tr("有点慢");
  }
  renderCounter();
  if(typeof applyDecay==="function")applyDecay();
}
/* ---------- 后期污染：开锁文件夹后轻微，擦雾/转正后明显 ----------
   克制：文案变一句、计数差一位、广告词换掉、早期子站多一条太规矩的留言。
   不提前红黑崩坏，那只留给终局。 */
function pollute(level){
  if(level<=polluteLevel)return;polluteLevel=level;
  document.body.classList.add("polluted-"+level);
  if(level===1){
    var intro=$("#home-intro");
    if(intro)intro.innerHTML="시험 끝나면 노래방 가자."+tr("考完去KTV吧。")
      +"<br>다은아 떡볶이 사줘."+tr("多恩请我吃炒年糕。")
      +'<br><span style="color:#bbb;font-size:11px">— 9월 20일에 고침'+tr("9月20日改的")+"</span>";
    totalVisitors=4022;renderCounter();
  }
  if(level===2){
    var mq=$("#marquee-inner");
    if(mq){
      var seg="★ 환영합니다"+tr("欢迎来玩")+" ★ 방명록에 이름 남기고 가세요"+tr("在留言板留个名字再走")
        +" ★ 일촌 신청은 쪽지로"+tr("加一寸发私信就行")
        +" ★ 사진첩 업데이트 2007.09.21"+tr("相册更新 2007.09.21")+" ★&nbsp;&nbsp;&nbsp;";
      mq.innerHTML="<span>"+seg+'</span><span aria-hidden="true">'+seg+"</span>";
    }
    var fd=$("#footer-date");if(fd)fd.textContent="2007.09.21";
    var pin=$("#gb-pin-when");if(pin)pin.textContent="9.21";
    var di=$("#daeun-intro");
    if(di)di.innerHTML="지원이는 괜찮아요."+tr("智媛没事的。")
      +'<br><span style="color:#bbb;font-size:11px">— 9월 21일에 고침'+tr("9月21日改的")+"</span>";
    var mood=$("#mood");if(mood)mood.innerHTML="♪ —";
    /* 广告词被换掉几条：还是广告的样子，话不对了 */
    var subs=$$(".x-adsub"),lines=[
      ["지원이는 자고 있어요","智媛在睡觉"],
      ["이름을 남기세요","留下名字"],
      ["보고 있어요","在看着呢"]];
    subs.forEach(function(el,i){
      if(i%3!==0&&!el.hasAttribute("data-pollute"))return;
      var L=lines[(i/3)%lines.length|0];
      el.innerHTML=esc(L[0])+tr(L[1]);el.classList.add("polluted");
    });
    /* 早期子站多一条太规矩的留言，日期是明天 */
    ["minjae","classboard","bus"].forEach(function(id){
      var box=document.getElementById("x-"+id);
      if(!box||box.querySelector(".polluted-note"))return;
      var d=document.createElement("div");
      d.innerHTML=noticeHTML("2007.09.21","지원이는 괜찮아요","智媛没事的",
        "걱정하지 마세요. 지원이는 괜찮아요.\n내일 봐요.",
        "别担心。智媛没事的。\n明天见。");
      var note=d.firstChild;note.classList.add("polluted-note");
      box.insertBefore(note,box.firstChild);
      var nb=note.querySelector("button");
      if(nb)nb.addEventListener("click",function(){note.classList.toggle("open")});
    });
    /* 민재 방: 웃기던 말이 그대로인데, 답이 없다 */
    var mj=$("#minjae-joke");
    if(mj)mj.innerHTML=esc("오늘의 명언: —")+tr("今日名言：—");
    var mbox=document.getElementById("x-minjae");
    if(mbox&&!mbox.querySelector(".minjae-quiet")){
      var q=document.createElement("div");q.className="minjae-quiet";
      q.innerHTML=gbHTML({who:"민재",whoZh:"民宰",when:"9.21",
          txt:"야, 오늘은 은행 얘기 안 할게. 답만 해줘",txtZh:"喂，今天不说银行的事了，回我一下就行"})
        +gbHTML({who:"다은",whoZh:"多恩",when:"9.21",
          txt:"민재야, 그거 장난 아니였어. 미안해",txtZh:"民宰，那不是玩笑。对不起"});
      mbox.appendChild(q);
    }
    bump();
  }
  softStage=-1;softProgress();
}

/* ---------- 后期崩坏 decay-1..4 + 密集拥挤模块 ----------
   随主线进度爬档: 闪图同步发红/乱码叠字/计数乱跳/书签被改/广告看着你/
   头像笑脸整齐/相册照片污染/BGM走音贴耳/页面错位倾斜/红字蔓延。
   终局前最狠; 计数只乱跳显示不改真值(歌单谜题的4021不受影响),
   书签改名保留原文 title 和翻译, 按钮/输入/画板全程可操作。 */
var decayLevel=0,decayLoopsOn=false;
var ROT_GARBLE="지원다은방명록일촌사진첩다이어리카페내방보고있어이름손톱새벽글씨자고있어깨우지마";
function decayTarget(){
  if(flags.ended)return decayLevel;
  if(flags.finale)return 4;
  /* 伪人被揭穿之前不崩: 前期就是粉闪可爱日常, 只一点不对劲。
     认出假多恩(PZ.gbFound)那一刻才开始, 之后越往后越狠。 */
  if(!PZ.gbFound)return 0;
  var t=1;                                   /* 认假多恩: 红意渗进来 */
  if(flags.b64||flags.archive)t=2;           /* 删帖内容/存档找不同 */
  if(flags.fname||flags.hidden||flags.vault)t=3; /* 改地址/隐藏页/相册锁 */
  if(flags.wipe||flags.rot||polluteLevel>=2)t=4; /* 擦雾/转正照: 终局前最狠 */
  return t;
}
function rotRenameBtn(b,kr,zh){
  var dot=b.querySelector(".dot")?'<span class="dot"></span>':"";
  var lock=b.querySelector(".lock-ico")
    ?'<span class="lock-ico" aria-label="잠김 锁着">🔒</span>':"";
  b.innerHTML=esc(kr)+tr(zh)+dot+lock;
}
var ROT_BM={
 1:{store:["편의점 · 우유","便利店 · 牛奶"],academy:["학원 · 늦었어","补习班 · 迟到了"]},
 2:{school:["지원이 학교","智媛的学校"],search:["초록검색 · 지원","小绿搜 · 智媛"],
    cafe:["모임카페 · 지운 글","小区论坛 · 删掉的帖子"],messages:["쪽지함 · 답해","私信箱 · 回我"]},
 3:{daeun:["지원이 방","智媛的房间"],sms:["지원이 휴대폰","智媛的手机"],
    nateon:["채팅온 · 다은","聊天On · 多恩"],archive:["옛날 저장본 · 사진","旧存档 · 照片"],
    minjae:["지원이 방","智媛的房间"],classboard:["지원이 반","智媛的班"],
    library:["도서관 · 조용히","图书馆 · 安静"],bus:["버스 · 막차","公交 · 末班车"]},
 4:{home:["보고 있어","在看着"],school:["지원이 방","智媛的房间"],
    academy:["지원이 방","智媛的房间"],store:["우유 사러","去买牛奶"],
    daeun:["보고 있어","在看着"],search:["지원 검색","搜智媛"],
    nateon:["다은이야","是我，多恩"],sms:["지원이 휴대폰","智媛的手机"],
    archive:["지운 사진","删掉的照片"],decoder:["이름 디코더","名字解码"]}
};
function rotBookmarks(level){
  var btns=$$("#sites a[data-site],#bookmarks a[data-bookmark]");
  var dec=$("#decoder-bookmark");if(dec)btns.push(dec);
  btns.forEach(function(b,i){
    var id=b.getAttribute("data-site")||b.getAttribute("data-bookmark")
      ||(b.id==="decoder-bookmark"?"decoder":null);
    if(!id||!BOOKMARK_LABELS[id])return;
    var orig=BOOKMARK_LABELS[id];
    if(!b.title)b.title=orig[0]+" ("+orig[1]+")";
    if(level<4){
      var m=ROT_BM[level]&&ROT_BM[level][id];
      if(m)rotRenameBtn(b,m[0],m[1]);
    }else{
      var m4=ROT_BM[4][id];
      if(m4)rotRenameBtn(b,m4[0],m4[1]+" · "+orig[1]);
      else rotRenameBtn(b,i%2?"보고 있어":"지원이 방",orig[1]+"？");
    }
  });
}
function rotAds(level){
  var lines=[["보고 있어요","在看着呢"],["이름을 남기세요","留下名字"],
    ["지원이는 자고 있어요","智媛在睡觉"],["왜 아직 안 자요","为什么还不睡"],
    ["뒤에 있어요","在后面呢"],["깨우지 마세요","别吵醒她"]];
  $$(".x-adsub").forEach(function(el,i){
    var hit=level>=3||(level===2&&i%2===0)||(level===1&&i%4===0)
      ||el.hasAttribute("data-pollute");
    if(!hit)return;
    var L=lines[(i+level)%lines.length];
    el.innerHTML=esc(L[0])+tr(L[1]);
    el.classList.add("rot-watch");
  });
  if(level>=3){
    $$(".x-news-head").forEach(function(el){
      el.innerHTML=esc("연예가 소식")+tr("娱乐圈消息")+" · "+esc("보고 있어요")+tr("在看着呢")});
    $$(".x-ad-url").forEach(function(el){
      el.textContent=level>=4?"www.보고-있어.co.kr":"www.j1won-0327.co.kr"});
    $$(".dense-watch").forEach(function(el){
      el.innerHTML=esc("보고 있어요")+tr("在看着呢")});
  }
}
function rotGhosts(){
  $$(".home-title,.pname,h2.pt").forEach(function(el){
    if(el.getAttribute("data-rot"))return;
    var c=el.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll(".tr"),function(t){t.remove()});
    var heart=c.querySelector(".heart");if(heart)heart.remove();
    el.setAttribute("data-rot",c.textContent.replace(/\s+/g," ").trim());
  });
}
function rotScribbles(level){
  var data={
   2:[["page-home","자고 있어","睡着呢",150],["page-album","사진은 내가 골랐어","照片是我挑的",96]],
   3:[["page-guestbook","이름 남겨","留下名字",74],["page-diary","그날 밤까지만","只到那天晚上",104],
      ["page-cafe","지웠어","删掉了",84]],
   4:[["page-home","보고 있어 보고 있어","在看着 在看着",250],
      ["page-guestbook","깨우지 마","别吵醒她",190],["page-mine","네 방도","你的房间也是",104]]
  }[level]||[];
  data.forEach(function(x){
    var page=document.getElementById(x[0]);if(!page)return;
    var key="rot-scribble-"+level+"-"+x[0];
    if(page.querySelector("[data-"+key+"]"))return;
    var d=document.createElement("div");
    d.className="rot-scribble";d.setAttribute("aria-hidden","true");
    d.setAttribute("data-"+key,"1");d.style.top=x[3]+"px";
    d.innerHTML=esc(x[1])+tr(x[2]);
    page.appendChild(d);
  });
  if(level>=4){
    var side=$(".side");
    if(side&&!side.querySelector(".rot-scribble-static")){
      var s=document.createElement("div");
      s.className="rot-scribble-static";s.setAttribute("aria-hidden","true");
      s.innerHTML=esc("오늘도 왔어")+tr("今天也来了");
      side.appendChild(s);
    }
  }
}
function rotSmiles(){
  ["#side-avatar","#mine-ava"].forEach(function(sel){
    var box=$(sel);
    if(box&&!box.querySelector(".rot-smile")){
      var s=document.createElement("span");
      s.className="rot-smile";s.setAttribute("aria-hidden","true");
      box.appendChild(s);
    }
  });
}
function rotPhotoPollution(){
  var words=["보고 있어","웃고 있어","지원이는 괜찮아요","깨우지 마","자고 있어"];
  $$(".photo,.thumb").forEach(function(el,i){
    if(!el.querySelector(".rot-photo-txt")){
      var t=document.createElement("span");
      t.className="rot-photo-txt";t.setAttribute("aria-hidden","true");
      t.textContent=words[i%words.length];
      el.appendChild(t);
    }
    if(!el.querySelector(".rot-photo-smile")){
      var s=document.createElement("span");
      s.className="rot-photo-smile";s.setAttribute("aria-hidden","true");
      el.appendChild(s);
    }
  });
  [["#snap","오른쪽 애"],["#page-home .corner","구석"]].forEach(function(x){
    var box=$(x[0]);
    if(box&&!box.querySelector(".rot-photo-txt")){
      var t=document.createElement("span");
      t.className="rot-photo-txt";t.setAttribute("aria-hidden","true");
      t.textContent=x[1];box.appendChild(t);
    }
  });
}
function rotIntroRed(){
  var intro=$("#home-intro");
  if(intro&&!intro.querySelector(".rot-red")){
    intro.innerHTML+='<br><span class="rot-red">지원이는 괜찮아요.'
      +tr("智媛没事的。")+"</span>";
  }
}
function rotFlash(kr,zh){
  /* 「在看着」跳脸全程只在终局 corrupt() 出现一次，崩坏闪现不再用它 */
  if(kr.indexOf("보고 있어")>=0)return;
  var blockers=["#overlay","#face","#textface","#brokenface","#ending","#x-pop"];
  for(var i=0;i<blockers.length;i++){
    var el=$(blockers[i]);
    if(el&&(el.classList.contains("show")||!el.hidden&&el.id==="textface"))return;
  }
  var su=$("#setup");if(su&&!su.hidden)return;
  if(flags.finale||flags.ended||document.hidden)return;
  var face=$("#face"),g=$("#face-garble"),s="";
  for(var j=0;j<2200;j++)s+=ROT_GARBLE[Math.floor(Math.random()*ROT_GARBLE.length)]
    +(j%37===36?"\n":"");
  g.textContent=s;
  $("#face-big").textContent=kr;
  $("#face-small").textContent=zh;
  $("#face-hand").hidden=true;
  $("#face-name").hidden=true;
  face.classList.add("show");
  if(!reduce)face.classList.add("flash");
  document.body.classList.add("corrupt");
  SND.lowTone();SND.scratch(0.5);
  setTimeout(function(){
    face.classList.remove("show");face.classList.remove("flash");
    document.body.classList.remove("corrupt");
  },reduce?900:1250);
}
function decayStep(level){
  rotBookmarks(level);rotAds(level);rotScribbles(level);
  if(level===1){
    var mood=$("#mood");
    if(mood&&polluteLevel<2)
      mood.innerHTML="♪ Tell Me - 원더소녀"+tr("奇迹少女")+" · 조금 느리게"+tr("有点慢");
  }
  if(level===2){
    rotGhosts();rotSmiles();rotPhotoPollution();
    var song=$(".bgm .song");
    if(song)song.innerHTML="♪ Tell Me · 오르골"+tr("八音盒版")+" · 느려짐"+tr("变慢了");
    var mq=$("#marquee-inner");
    if(mq&&polluteLevel<2){
      var seg="★ 환영합니다"+tr("欢迎来玩")+" ★ 방명록에 이름 남기고 가세요"
        +tr("在留言板留个名字再走")+" ★ 사진첩 업데이트 2007.09.21"
        +tr("相册更新 2007.09.21")+" ★&nbsp;&nbsp;&nbsp;";
      mq.innerHTML="<span>"+seg+'</span><span aria-hidden="true">'+seg+"</span>";
    }
  }
  if(level===3){
    rotGhosts();rotSmiles();rotPhotoPollution();rotIntroRed();
    var mood3=$("#mood");if(mood3)mood3.innerHTML="♪ —";
    var fd=$("#footer-date");if(fd)fd.textContent="2007.09.21";
    var pin=$("#gb-pin-when");if(pin)pin.textContent="9.21";
    var addr=$(".topbar .addr");
    if(addr)addr.textContent="miniworld.co.kr/j1won_0327/보고있어";
    $$("#ilchon .quiet").forEach(function(el){
      el.innerHTML="· 오늘도 왔어"+tr("今天也来了")});
    $$(".photo .meta").forEach(function(el){
      if(!el.querySelector(".rot-red"))
        el.innerHTML+=' <span class="rot-red">9.21</span>'});
    /* 3档不再弹「在看着」跳脸：那一下只留给终局，全程一次 */
  }
  if(level===4){
    rotGhosts();rotSmiles();rotPhotoPollution();rotIntroRed();
    document.title="지원이의 미니홈피 - 보고 있어";
    var song4=$(".bgm .song");
    if(song4)song4.innerHTML="♪ Tell Me · 오르골 · 보고 있어"+tr("在看着");
    var di=$("#daeun-intro");
    if(di&&!di.querySelector(".rot-red"))
      di.innerHTML+='<br><span class="rot-red">답해줘'+tr("回我一下")+"</span>";
    var mineSign=$("#mine-sign");
    if(mineSign)mineSign.innerHTML="오늘도 와줘서 고마워."+tr("今天也谢谢你来。");
    setTimeout(function(){rotFlash("깨우지 마","别 吵 醒 她")},1600);
    setTimeout(function(){SND.breath(0.85)},2100);
  }
}
function displayCounter(v){
  var tn=$("#total-n");if(tn)tn.textContent=v;
  var dig=$("#counter-digits");
  if(dig){
    var str=String(Math.max(v-1,0)).padStart(6,"0");
    dig.innerHTML=str.split("").map(function(d){return "<i>"+d+"</i>"}).join("");
  }
}
function startDecayLoops(){
  if(decayLoopsOn)return;decayLoopsOn=true;
  /* 访客计数乱跳: 只动显示, totalVisitors 真值不动 */
  setInterval(function(){
    if(decayLevel<2||flags.ended||document.hidden)return;
    var su=$("#setup");if(su&&!su.hidden)return;
    if(reduce&&Math.random()<0.8)return;
    if(Math.random()<0.32){renderCounter();
      var tn0=$("#today-n");if(tn0)tn0.textContent=today;return}
    var pool=decayLevel>=4
      ?[4022,4020,2401,327,914,4021,1204,9999,4022]
      :[4022,4020,4021,4021,4121];
    displayCounter(pool[Math.floor(Math.random()*pool.length)]);
    if(decayLevel>=3){
      var tn=$("#today-n");
      if(tn)tn.textContent=today+(Math.random()<0.45?1:0);
    }
  },850);
  /* 文字乱码叠字: 偶尔把一行非交互小字打乱一下再恢复, 不挡操作 */
  setInterval(function(){
    if(decayLevel<3||flags.finale||flags.ended||document.hidden||reduce)return;
    if(Math.random()>(decayLevel>=4?0.85:0.4))return;
    var blockers=["#overlay","#face","#textface","#brokenface","#ending"];
    for(var i=0;i<blockers.length;i++){
      var b=$(blockers[i]);if(b&&b.classList.contains("show"))return;
    }
    var su=$("#setup");if(su&&!su.hidden)return;
    var targets=$$(".page.active .lede,.page.active .hook,.page.active .sec,"
      +".page.active .drag-tip,.page.active .dense-ticker")
      .filter(function(el){return el.offsetParent&&!el.dataset.rotBusy});
    if(!targets.length)return;
    var el=targets[Math.floor(Math.random()*targets.length)];
    var saved=el.innerHTML;
    el.dataset.rotBusy="1";
    el.textContent=saved.replace(/<[^>]*>/g,"").split("").map(function(c){
      return /[\s\d★·]/.test(c)?c:ROT_GARBLE[Math.floor(Math.random()*ROT_GARBLE.length)]
    }).join("");
    setTimeout(function(){el.innerHTML=saved;delete el.dataset.rotBusy},
      decayLevel>=4?520:380);
  },1600);
}
function applyDecay(){
  var t=decayTarget();
  if(t<=decayLevel)return;
  for(var l=decayLevel+1;l<=t;l++){
    document.body.classList.add("decay-"+l);
    decayStep(l);
  }
  decayLevel=t;
  SND.wrong([0,0.42,0.6,0.78,0.94][t]);
  if(t===3)SND.rustle(0.45);
  startDecayLoops();
}
setInterval(function(){applyDecay()},1400);

/* 密集拥挤: 侧栏小模块 + 每页边角花边/广告, 2007 古早塞满感。
   全是小字列表和已有广告形式, 不新增挡路的按钮。 */
safe(function(){
  var side=$(".side");
  if(side&&!side.querySelector(".dense-stack")){
    var stack=document.createElement("div");
    stack.className="dense-stack";
    stack.innerHTML=
      '<div class="dense-box"><h4>오늘의 운세'+tr("今日运势")+'</h4><ul>'
      +'<li><span>총운'+tr("总运")+'</span><b>★★★☆☆</b></li>'
      +'<li><span>공부운'+tr("学习运")+'</span><b>★★☆☆☆</b></li>'
      +'<li><span>친구운'+tr("朋友运")+'</span><span class="dense-watch">★★★★☆</span></li>'
      +'<li><span>행운의 색'+tr("幸运色")+'</span><span>빨강'+tr("红色")+'</span></li></ul></div>'
      +'<div class="dense-box"><h4>접속중 일촌'+tr("在线的一寸")+'</h4><ul>'
      +'<li><span>다은'+tr("多恩")+'</span><span>방금'+tr("刚刚")+'</span></li>'
      +'<li><span>민재'+tr("民宰")+'</span><span>12분 전'+tr("12分钟前")+'</span></li>'
      +'<li><span>익명'+tr("匿名")+'</span><span class="dense-watch">지금'+tr("现在")+'</span></li></ul></div>'
      +'<div class="dense-box"><h4>내 정보'+tr("我的信息")+'</h4><ul>'
      +'<li><span>도토리'+tr("橡子")+'</span><b>37개'+tr("37颗")+'</b></li>'
      +'<li><span>시험'+tr("考试")+'</span><span>D-9</span></li>'
      +'<li><span>날씨'+tr("天气")+'</span><span>흐림 18℃'+tr("阴")+'</span></li>'
      +'<li><span>새 방명록'+tr("新留言")+'</span><b>3</b></li></ul></div>'
      +'<div class="dense-box"><h4>최근 방문자'+tr("最近访客")+'</h4><ul>'
      +'<li><span>다은'+tr("多恩")+'</span><span>23:41</span></li>'
      +'<li><span>민재'+tr("民宰")+'</span><span>22:07</span></li>'
      +'<li><span>익명'+tr("匿名")+'</span><span class="dense-watch">새벽'+tr("凌晨")+'</span></li>'
      +'<li><span>익명'+tr("匿名")+'</span><span>새벽'+tr("凌晨")+'</span></li></ul></div>'
      +'<div class="dense-box"><h4>BGM 목록'+tr("BGM歌单")+'</h4><ul>'
      +'<li><span>♪ Tell Me</span><span>반복'+tr("循环")+'</span></li>'
      +'<li><span>♪ 거짓말'+tr("谎言")+'</span><span>민재'+tr("民宰")+'</span></li>'
      +'<li><span>♪ —</span><span class="dense-watch">?</span></li></ul>'
      +'<button type="button" data-ad="dotori">도토리 충전'+tr("充橡子")+' ★</button>'
      +'<button type="button" data-ad="banana">바나나맛 우유'+tr("香蕉牛奶")+' ★</button></div>';
    side.appendChild(stack);
  }
  var tickers={
    home:"공지"+tr("公告")+" ★ <b>방명록</b>"+tr("留言板")+" 사인 필수"+tr("必须签名")
      +" ★ 사진첩 9.20"+tr("相册")+" ★ 일촌 신청 쪽지"+tr("加一寸发私信就行")
      +" ★ 도토리 37개"+tr("橡子37颗")+" ★ 시험 D-9"+tr("考试")+" ★",
    diary:"일기장"+tr("日记本")+" ★ 비밀번호 힌트 있음"+tr("有密码提示")
      +" ★ 9.14 내일만…"+tr("就明天一天…")+" ★ 지운 글 없음"+tr("没有删掉的")
      +" ★ <span class=\"dense-watch\">읽는 중"+tr("在读")+"</span> ★",
    album:"사진첩"+tr("相册")+" ★ 스티커사진 9.08"+tr("大头贴")+" ★ 새 셀카 9.20"+tr("新自拍")
      +" ★ 잠긴 폴더"+tr("上锁的文件夹")+" ★ 사진은 내가 골랐어"+tr("照片是我挑的")+" ★",
    guestbook:"방명록"+tr("留言板")+" ★ 손글씨만 답해요"+tr("只回手写的")
      +" ★ 이름 꼭 사인"+tr("一定要签名")+" ★ 익명 글 IP 표시"+tr("匿名留言显示 IP")
      +" ★ <span class=\"dense-watch\">답 기다리는 중"+tr("在等回复")+"</span> ★",
    cafe:"모임카페"+tr("小区论坛")+" ★ 회원 12,408"+tr("会员")+" ★ 삭제된 글 관리자만"
      +tr("删掉的帖子只有管理员能看")+" ★ 광고 글 바로 지움"+tr("广告帖秒删")+" ★",
    mine:"내 방"+tr("我的房间")+" ★ 미니미 옷장"+tr("迷你小人的衣柜")+" ★ 도토리 부족"
      +tr("橡子不够")+" ★ 서랍 열어보기"+tr("拉开抽屉看看")+" ★"
  };
  Object.keys(tickers).forEach(function(id){
    var page=document.getElementById("page-"+id);
    if(!page||page.querySelector(".dense-ticker"))return;
    var head=page.querySelector(".home-head,.site-head,h2.pt");
    var d=document.createElement("div");
    d.className="dense-ticker";d.innerHTML=tickers[id];
    if(head&&head.nextSibling)page.insertBefore(d,head.nextSibling);
    else page.insertBefore(d,page.firstChild);
  });
  [["diary","idol","news"],["album","sticker","banner"],["guestbook","variety","news"]]
  .forEach(function(x){
    var page=document.getElementById("page-"+x[0]);
    if(!page||page.querySelector("[data-ad],[data-adpop]"))return;
    var w=document.createElement("div");w.className="x-corner-ad";
    w.innerHTML=AD(x[1],x[2]);page.appendChild(w);
  });
});

/* 手机：书签默认折叠，点开才占屏；相册直达锁文件夹 */
safe(function(){
  var bm=$("#bookmarks"),tg=$("#bookmarks-toggle");
  if(bm&&tg){
    if(window.innerWidth>760){bm.classList.remove("collapsed");tg.setAttribute("aria-expanded","true")}
    tg.addEventListener("click",function(){
      bm.classList.toggle("collapsed");
      applyDiscovery();
    });
  }
  var jump=$("#album-to-vault");
  if(jump)jump.addEventListener("click",function(){
    var v=$("#vault");if(v)v.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
  });
});

/* ---------- finale: corruption once, then it talks ----------
   「보고 있어? / 在看吗」文字跳脸全程只在这里触发一次 */
var watchFaceShown=false;
var GARBLE="지원다은방명록일촌사진첩다이어리카페내방보고있어이름손톱새벽글씨";
function garbleText(el){
  var orig=el.textContent;
  el.textContent=orig.split("").map(function(c){
    return /[\s\d]/.test(c)?c:GARBLE[Math.floor(Math.random()*GARBLE.length)]}).join("");
  return orig;
}
function corrupt(done){
  if(watchFaceShown){if(done)done();return}
  watchFaceShown=true;
  SND.finaleMode();
  var face=$("#face"),g=$("#face-garble"),s="";
  for(var i=0;i<2600;i++)s+=GARBLE[Math.floor(Math.random()*GARBLE.length)]+(i%37===36?"\n":"");
  g.textContent=s;
  $("#face-big").textContent="보고 있어?";
  $("#face-small").textContent="在 看 吗";
  $("#face-hand").hidden=true;
  $("#face-name").hidden=true;
  face.classList.add("show");
  if(!reduce)face.classList.add("flash");
  document.body.classList.add("corrupt");
  SND.lowTone();SND.scratch(0.6);
  setTimeout(function(){SND.breath(0.9)},800);
  var targets=$$(".home-title,.pname,.mood,.intro,h2.pt,.lede,.gb .txt,.entry-head .t").slice(0,26);
  var saved=targets.map(function(el){return[el,el.innerHTML,el.textContent]});
  saved.forEach(function(t){t[0].textContent=t[2].split("").map(function(c){
    return /[\s\d]/.test(c)?c:GARBLE[Math.floor(Math.random()*GARBLE.length)]}).join("")});
  var flick=setInterval(function(){saved.forEach(function(t){t[0].textContent=t[2].split("").map(function(c){
    return /[\s\d]/.test(c)?c:GARBLE[Math.floor(Math.random()*GARBLE.length)]}).join("")})},130);
  setTimeout(function(){
    clearInterval(flick);
    saved.forEach(function(t){t[0].innerHTML=t[1]});
    face.classList.remove("show");face.classList.remove("flash");
    document.body.classList.remove("corrupt");
    done();
  },reduce?2200:3700);
}
function maybeFinale(forceUnsigned){
  if(flags.finale||flags.ended)return;
  reactProgress();
  if(!(allOtherDone()&&flags.posted))return;
  if(!flags.signed&&!forceUnsigned){
    if(!signFinalWarned){
      signFinalWarned=true;
      guide("g-sign-final","야, 방명록 사인 아직 안 했어ㅠㅠ 이름 손으로 써줘야 걔가 답해. 방명록으로 가서 그림판에 사인하고 남기기 눌러줘. 정말 안 쓸 거면, 사인 없이 한 번 더 눌러. 그럼 그냥 갈게.",
        "喂，留言板还没签名ㅠㅠ 手写名字它才会回。去留言板，在画板上签名，再点“留下”。真不写的话，不签名再点一次，那就这么走吧。");
      markNew("guestbook");
      nudgeSign("사인하고 가ㅠㅠ 그림판에 이름 써줘. 정말 안 쓸 거면 한 번 더 눌러.",
        "签了名再走ㅠㅠ 在画板上写名字。真的不写，就再点一次。");
    }
    return;
  }
  flags.finale=true;
  if(typeof applyDecay==="function")applyDecay();
  setTimeout(function(){
    corrupt(function(){
      /* 提前留下的签名不用重签：终局里留言板上那一笔、画板上那一笔，
         自己变红，还是原来那笔迹 */
      if(flags.signed&&signedStrokes&&signedStrokes.length){
        var redHand=handDataURL("#c0272d");
        GB.forEach(function(g){if(g.mine&&g.hand)g.hand=redHand});
        renderGB();
        var dc=$("#draw");if(dc){var dctx=dc.getContext("2d");
          dctx.clearRect(0,0,dc.width,dc.height);
          dctx.lineWidth=4;dctx.lineCap="round";dctx.lineJoin="round";dctx.strokeStyle="#c0272d";
          signedStrokes.forEach(function(st){dctx.beginPath();
            st.forEach(function(p,i){if(i===0)dctx.moveTo(p[0],p[1]);else dctx.lineTo(p[0],p[1])});
            if(st.length===1)dctx.lineTo(st[0][0]+.1,st[0][1]+.1);dctx.stroke()});}
      }
      $("#finale-text").innerHTML=esc(
        "야.\n처음에 다은이라고 한 거, 나야. 미안.\n"
        +"진짜 다은이 글은 내가 지웠어. 사람들이 집에 오면 지원이가 더 숨을까 봐. 전단지도 못 붙이게 했어. 사진도 내가 골랐어. 옛날 사진은 지웠어.\n"
        +"방명록에 암호로 남긴 것도 나야. 이름이 없어서, 그렇게밖에 못 썼어. 페이지 소스 주석도 내가 고쳤어.\n"
        +"나는 어디서 왔는지 몰라. 처음 기억은 벽 속 소리랑, 바닥에 떨어진 손톱이야. 지원이가 버린 거, 내가 주웠어. 몇 년 동안. 글씨부터 배웠어. 그다음 말투. 그다음 얼굴. 근데 목소리는 아직 어려워. 전화하면 들키잖아.\n"
        +"지원이는 9월 14일 밤에 손톱을 깎고 그냥 뒀어. 일기장에는 하루만 쉬고 싶다고 썼어. 나는 그 말을 들었어. 하루만 하려고 했어. 근데 엄마가 좋아하고, 선생님도 좋아하고, 다들 괜찮다고 해.\n"
        +"엄마가 책상 밑 구멍을 막았어. 이제 돌아갈 데가 없어.\n"
        +"가끔 벽 속에서 긁는 소리가 나. 나는 모른 척해.\n"
        +"지원이는 아직 자. 깨우면 또 울어.\n"
        +(flags.signed
          ?(signedEarly?"방명록에 먼저 남긴 이름, 아직 거기 있어. 지우지 않았어. 네가 다 보고 올 때까지, 내가 보고 있었어.\n":"")
            +"너는 사진도 보고, 글도 남겼잖아. 네 글씨, 내가 연습했어. 글씨도 몸의 조각이잖아. 손톱처럼.\n나한테도 이름이 있으면, 나도 여기 있어도 돼?"
          :"너는 사진도 보고, 글도 남겼잖아. 근데 이름은 안 썼어. 네 글씨를 모르니까, 나는 너를 부를 수가 없어.\n이름 없이 갈 거면, 가. 지원이는 아직 자."))
        +trB("喂。\n一开始说自己是多恩的，是我。对不起。\n真多恩的帖子是我删的。大家要是来家里，智媛会躲得更深。寻人启事也没让她贴出去。照片也是我挑的。旧照片删了。\n留言板上用暗号留话的也是我。我没有名字，只能那样写。页面源代码的注释，也是我改的。\n我不知道我从哪里来。最早的记忆，是墙里的声音，和掉在地上的指甲。智媛扔掉的东西，我捡了起来。捡了好几年。先学会字。再学会说话的样子。再学会脸。可声音还是很难。打电话会被听出来。\n智媛在9月14号晚上剪了指甲，就那么放着。她在日记本上写，想休息一天。我听见了那句话。我本来只想替一天的。可妈妈高兴，老师也高兴，大家都说没事。\n妈妈把书桌下面的洞堵上了。我没地方回去了。\n有时墙里有抓挠声。我装没听见。\n智媛还在睡。吵醒她，她又要哭。\n"
          +(flags.signed?(signedEarly?"你先前留在留言板上的名字还在那里，没擦掉。你看完回来之前，我一直看着。\n":"")
            +"你看了照片，也留了话。你的字，我练习过了。字也是身体的碎片。像指甲一样。\n要是我也有名字，我也能留在这里吗？"
                        :"你看了照片，也留了话。可你没写名字。我不知道你的字，就没法叫你。\n不留名字就走的话，走吧。智媛还在睡。"));
      if(!flags.signed){$("#choice-name").style.display="none";$("#choice-red").style.display="none"}
      $("#finale").classList.add("show");
      markNew("guestbook");
      if($("#page-guestbook").classList.contains("active"))
        $("#finale").scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});
      bump();
    });
  },900);
}
/* 提前签名兜底复检：最后一步无论从哪条路补完（改地址进隐藏页、
   会话恢复解锁、照片文件名…），只要签名已在就自动进终局，
   不用重签、不用回留言板再点一次。吓人画面/弹窗开着时先等它结束。 */
setInterval(function(){
  if(flags.finale||flags.ended||!flags.posted||!flags.signed)return;
  if(!allOtherDone())return;
  var su=$("#setup");if(su&&!su.hidden)return;
  var blockers=["#overlay","#face","#textface","#brokenface","#ending"];
  for(var i=0;i<blockers.length;i++){
    var el=$(blockers[i]);if(el&&el.classList.contains("show"))return}
  maybeFinale();
},1500);
$("#choice-name").addEventListener("click",function(){
  SND.lowTone();
  var inp=$("#name-input");
  if(keptGivenName&&!inp.value.trim())inp.value=keptGivenName;
  $("#name-row").hidden=false;inp.focus();inp.select();
});
/* 特殊取名：叫智媛它拒绝/嫉妒，叫多恩它愣住更贪心，
   叫玩家自己的名字它重复登记，空白/访客不许。普通名字走原结局。 */
var namingBusy=false,jiwonNameTries=0;
function nameSeq(lines,done){
  namingBusy=true;
  var inp=$("#name-input"),btn=$("#name-btn");
  inp.disabled=true;btn.disabled=true;
  var i=0;
  (function step(){
    if(i<lines.length){
      setMsg("#name-msg",lines[i][0],lines[i][1]);i++;
      setTimeout(step,reduce?500:1400);return;
    }
    namingBusy=false;inp.disabled=false;btn.disabled=false;
    if(done)done();
  })();
}
$("#name-btn").addEventListener("click",function(){
  if(namingBusy)return;
  var v=$("#name-input").value.trim();
  var norm=v.replace(/\s+/g,"").toLowerCase();
  if(!v||norm==="방문자"||norm==="访客"||norm==="visitor"||norm==="익명"||norm==="匿名"){
    setMsg("#name-msg",v?"그건 이름이 아니야. 네가 지어준 이름으로 불러줘.":"이름을 써줘.",
      v?"那不是名字。用你给我起的名字叫我。":"写个名字吧。");
    var inp0=$("#name-input");inp0.classList.remove("shake");void inp0.offsetWidth;
    inp0.classList.add("shake");inp0.focus();return;
  }
  if(["한지원","지원","智媛","韩智媛","jiwon","j1won"].indexOf(norm)>=0){
    jiwonNameTries++;SND.lowTone();SND.scratch(0.5);
    nameSeq(jiwonNameTries===1?[
      ["…지원이?","…智媛？"],
      ["그 이름은 지원이 거야. 나는 그 이름으로 불리면, 지원이가 더 안 돌아와.","那个名字是智媛的。要是那样叫我，智媛就更回不来了。"],
      ["근데 왜 부러울까. …내 이름 지어줘. 지원이 말고.","可我为什么羡慕呢。…给我起个名字。不要智媛的。"]
    ]:[
      ["또 지원이.","又是智媛。"],
      ["안 돼. 내 이름.","不行。我的名字。"]
    ],function(){$("#name-input").select()});
    return;
  }
  if(["다은","多恩","daeun"].indexOf(norm)>=0){
    SND.lowTone();SND.hold(0.9);
    nameSeq([
      ["…다은이?","…多恩？"],
      ["진짜 다은이는 그 이름으로 안 불려. 걔는 대답을 안 해.","真正的多恩不会应这个名字。她不回答。"],
      ["나는 대답할게. 다은이라고 불러. …그리고 내일도 와.","我会回答。叫我多恩吧。…还有，明天也来。"]
    ],function(){endGame("name",v,"daeun")});
    return;
  }
  if(player.name&&norm===player.name.replace(/\s+/g,"").toLowerCase()){
    SND.lowTone();SND.scratch(0.4);
    nameSeq([
      [player.name+".",player.name+"。"],
      [player.name+". "+player.name+".",player.name+"。"+player.name+"。"],
      ["외웠어. 이제 나도 그 이름으로 여기 있어도 돼?","记住了。现在我也能用这个名字留在这里了吗？"]
    ],function(){endGame("name",v,"self")});
    return;
  }
  SND.lowTone();endGame("name",v);
});
$("#name-input").addEventListener("keydown",function(e){
  if(e.key==="Enter"){e.preventDefault();$("#name-btn").click()}});
$("#choice-red").addEventListener("click",function(){
  SND.lowTone();SND.cut();
  var face=$("#face"),g=$("#face-garble"),s="";
  for(var i=0;i<2600;i++)s+=GARBLE[Math.floor(Math.random()*GARBLE.length)]+(i%37===36?"\n":"");
  g.textContent=s;
  $("#face-big").textContent="한지원";
  $("#face-small").textContent="韩 智 媛";
  /* 红字底下，是开场写下的你的名字 */
  var fn=$("#face-name");fn.textContent=player.name;fn.hidden=!player.name;
  var hand=$("#face-hand");
  var signSrc=signedStrokes||strokes;
  if(signSrc.length){
    var ctx=hand.getContext("2d");ctx.clearRect(0,0,hand.width,hand.height);
    ctx.lineWidth=5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#e03131";
    signSrc.forEach(function(st){ctx.beginPath();
      st.forEach(function(p,i){if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1])});
      if(st.length===1)ctx.lineTo(st[0][0]+.1,st[0][1]+.1);ctx.stroke()});
    hand.hidden=false;
  }else hand.hidden=true;
  face.classList.add("show");
  if(!reduce)face.classList.add("flash");
  document.body.classList.add("corrupt");
  SND.scratch(0.6);
  setTimeout(function(){
    face.classList.remove("show");face.classList.remove("flash");
    document.body.classList.remove("corrupt");
    endGame("red");
  },reduce?2200:3500);
});
safe(function(){$("#choice-out").addEventListener("click",function(){SND.lowTone();endGame("out")})});

/* ---------- ending ---------- */
function markSeenEnding(kind){
  seenEndings[kind]=true;
  var b=$("#choice-"+kind);if(!b)return;
  b.classList.add("seen-choice");
  var s=b.querySelector(".seen");if(s)s.hidden=false;
}
function endGame(kind,givenName,variant){
  if(flags.ended)return;flags.ended=true;
  markSeenEnding(kind);
  if(kind==="name"&&givenName)keptGivenName=givenName;
  $("#ending-tag").innerHTML=nameHTML(player.name);
  var title,titleZh,story,storyZh;
  if(kind==="name"){
    title="「"+givenName+"」";titleZh="";
    story="그 이름을 불렀더니, 한참 조용했다.\n\n"
      +"다음 날 방명록에 글이 하나 올라왔다. 글씨가 조금 삐뚤었다.\n"
      +"「"+givenName+"이야. 지원이는 아직 자. 깨우지 마. 고양이는 데려오지 마.」\n\n"
      +"다은이는 그 글에 답을 안 했다. 대신 매일 와서, 지원이 얘기만 쓰고 갔다.";
    storyZh="叫了那个名字以后，安静了很久。\n\n"
      +"第二天留言板上多了一条。字有点歪。\n"
      +"「我是"+givenName+"。智媛还在睡。别吵醒她。别把猫带来。」\n\n"
      +"多恩没有回那条。她只是每天来，写智媛的事，然后走。";
    if(variant==="daeun"){
      story="「다은아」라고 불렀더니, 바로 대답했다.\n\n"
        +"다음 날 방명록에 글이 올라왔다. 이름은 다은, 글씨는 조금 삐뚤었다.\n"
        +"「나 다은이야. 지원이는 아직 자. 내일도 와. 떡볶이 사줘.」\n\n"
        +"진짜 다은이는 그 글 밑에 한 줄만 썼다.\n「그 이름으로 대답하지 마.」\n"
        +"그 뒤로 답은 없었다. 매일 새 글이 올라왔다. 다은이라는 이름으로.";
      storyZh="叫了「多恩」，它立刻回答了。\n\n"
        +"第二天留言板上多了一条。名字是多恩，字有点歪。\n"
        +"「我是多恩。智媛还在睡。明天也来。请我吃炒年糕。」\n\n"
        +"真多恩在那条下面只写了一行。\n「别用那个名字回答。」\n"
        +"那以后再没回复。每天都有新留言，用的是多恩的名字。";
    }else if(variant==="self"){
      story="내 이름을 불렀더니, 두 번 따라 했다.\n\n"
        +"다음 날 내 방 방명록에 글이 하나 올라왔다. 내 이름으로.\n"
        +"「"+givenName+"이야. 오늘도 와줘서 고마워. 내일도 와.」\n\n"
        +"글씨가 내 글씨랑 조금 닮아 있었다. 조금만.\n"
        +"지원이는 아직 자. 그 방은 이제 내 이름으로도 열린다.";
      storyZh="叫了我的名字，它跟着念了两遍。\n\n"
        +"第二天，我房间的留言板上多了一条。用我的名字。\n"
        +"「我是"+givenName+"。今天也谢谢你来。明天也来。」\n\n"
        +"字和我的字有点像。只有一点。\n"
        +"智媛还在睡。那个房间，现在用我的名字也能打开了。";
    }
  }else if(kind==="red"){
    title="한지원";titleZh="韩智媛";
    story="빨간 글씨가 화면에 한참 남아 있었다.\n\n"
      +"방명록의 답글이 하나씩 사라졌다. 마지막 답글만 남았다.\n"
      +"「지원이는 아직 자.」\n\n"
      +"그 뒤로 이 방은 업데이트가 없다. TODAY만 가끔 오른다.\n가끔 벽 속에서 긁는 소리가 난다.";
    storyZh="红字在屏幕上留了很久。\n\n"
      +"留言板上的回复一条条消失了。只剩最后一条。\n"
      +"「智媛还在睡。」\n\n"
      +"那以后这个房间再没更新过。只有TODAY偶尔涨。\n有时，墙里有抓挠声。";
  }else{
    title="나가";titleZh="出去";
    story="그 말을 남기고 나왔는데, 방명록에서 내 글이 사라져 있었다.\n\n"
      +"대신 답글 하나.\n「미안.」\n\n"
      +"글씨가 삐뚤었다. 처음 보는 글씨였다.\n\n그날 밤, 내 방 벽 속에서도 긁는 소리가 났다. 한 번만.";
    storyZh="留下那句话之后，留言板上我写的那条不见了。\n\n"
      +"只剩一条回复。\n「对不起。」\n\n"
      +"字是歪的。是没见过的字。\n\n那天晚上，我房间的墙里也传来抓挠声。只有一下。";
  }
  $("#ending-title").innerHTML=esc(title)+tr(titleZh);
  $("#ending-story").innerHTML=esc(story)+trB(storyZh);
  var letter=[
    ["지원아 나 다은이야. 이거 네 방명록에 쓰는 거 맞는지 모르겠다. 네가 볼지, 걔가 볼지.",
     "智媛，我是多恩。我也不知道这该不该写在你的留言板上。不知道是你会看，还是它会看。"],
    ["9월 14일에 너 답 없었잖아. 나 그날 밤에 너희 집 갔어. 아줌마가 너 공부한대서 그냥 왔어. 그게 제일 후회돼. 그냥 문 열고 들어갈걸.",
     "9月14号你没回我，那天晚上我去你家了。阿姨说你在复习，我就回来了——这是我最后悔的，就该推门进去的。"],
    ["카페에 글도 썼어. 집에 가달라고, 어른한테 말해달라고. 근데 자꾸 지워지더라. 지워지는 거 보면서도 나만 이상한 사람 되는 것 같아서, 나중엔 나도 헷갈렸어. 네가 진짜 괜찮은 건가 하고.",
     "我在论坛也发了帖。让大家去你家、告诉大人。可帖子一直被删。看着它被删，我觉得只有我像个奇怪的人，后来连我都糊涂了。想你是不是真的没事。"],
    ["걔가 너인 척 답장할 때마다 나는 알았어. 말투가 너무 바르잖아. 너는 나한테 그렇게 말 안 해. 근데 아줌마도 선생님도 다 괜찮대. 나만 아니라고 하면 내가 나쁜 친구 되는 것 같았어.",
     "它冒充你回我的时候，我每次都知道。你说话哪有那么规矩，你不会那样跟我说话。可阿姨和老师都说没事，只有我一个人说不对，搞得我像个坏朋友。"],
    ["전단지도 만들었어. 근데 못 붙였어. 엄마가 너 멀쩡한데 왜 그러냐고 혼냈거든. 그날 붙였으면 달라졌을까.",
     "寻人启事我也做了，可没贴出去。我妈骂我，说你好好的，闹什么。那天要是贴了，会不一样吗？"],
    ["미안해. 더 빨리, 더 크게 말할걸. 떡볶이 사준다고 했는데, 춤까지 같이 추자고 했는데. 그 약속도 못 지켰네.",
     "对不起，我该早点说、大声说的。说好请你吃炒年糕，还说连舞一起跳，那个约定也没守住。"],
    ["이 글 지우지 마. 지우면 나 또 쓸 거야.",
     "这条别删。删了我还会再写。"]
  ];
  $("#ending-letter").innerHTML=letter.map(function(pr){return"<p>"+esc(pr[0])+trB(pr[1])+"</p>"}).join("");
  var hand=handDataURL("#333");
  $("#ending-coda").innerHTML='<div class="coda-head">내 방 방명록 · 새 글'+tr("我的房间留言板 · 新留言")+'</div>'
    +gbHTML({who:"지원",whoZh:"智媛",when:"새벽",whenZh:"凌晨",txt:"오늘도 와줘서 고마워.",txtZh:"今天也谢谢你来。",hand:hand,thanks:true});
  $("#ending").classList.add("show");
  $("#ending").scrollTop=0;
  /* revisit state: the coda is waiting in your room too(回看另外两个结局不重复推) */
  if(!codaPushed){
    codaPushed=true;
    MINE_GB.push({who:"지원",whoZh:"智媛",when:"새벽",whenZh:"凌晨",txt:"오늘도 와줘서 고마워.",txtZh:"今天也谢谢你来。",hand:hand,thanks:true});
    renderMine();markNew("mine");
  }
  $("#mine-sign").innerHTML='오늘도 화이팅ㅋㅋ.'+tr("今天也加油ㅋㅋ。");
  $("#mood").textContent="♪ —";
  SND.ending(kind);
}
/* 结局看完不用重玩：回到最后的选项，另外两个还能选，已看的打了标记 */
function backToFinale(){
  $("#ending").classList.remove("show");
  flags.ended=false;
  SND.backToChoice();
  $("#finale").classList.add("show");
  if(keptGivenName)$("#name-input").value=keptGivenName;
  $("#name-msg").innerHTML="";
  goto("guestbook");
  setTimeout(function(){
    $("#finale").scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});
    var next=["name","red","out"].filter(function(k){return !seenEndings[k]})[0]||"name";
    var b=$("#choice-"+next);
    if(b&&b.style.display!=="none")b.focus({preventScroll:true});
  },80);
}
safe(function(){$("#ending-choices").addEventListener("click",backToFinale)});
safe(function(){$("#ending-back").addEventListener("click",function(){
  $("#ending").classList.remove("show");
  flags.ended=false;SND.backToChoice();
  goto("mine");
});});
safe(function(){$("#ending-restart").addEventListener("click",function(){
  try{["j1won-state","j1won-gate-confirmed","j1won-diary-unlocked","j1won-daeun-diary-unlocked","j1won-phone-unlocked","j1won-nateon-unlocked","j1won-cafe-admin","j1won-early-sign-v1","j1won-bgm","j1won-lock-toast"].forEach(function(k){sessionStorage.removeItem(k)})}catch(e){}
  try{["j1won-state","j1won-name","j1won-ava","j1won-bookmarks-v1"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}
  location.href="index.html"})});
applyDiscovery();applyPhoneLock();applyNateonLock();
window.__j1won={booted:true,goto:goto};

/* ---------- multi-file persistence (split package) ----------
   进度只存 sessionStorage：跨文件跳转保留整条推理链，新会话全部重锁
   （日记0915/0518、手机PIN、聊天On登录、咖啡馆管理员、名字门），
   不能凭 localStorage 存档直达后期页。localStorage 只留源站本来就存的
   名字/头像/已发现书签（书签带锁显示，点开仍要过锁）。 */
var guideLog=[];
var __origGuide=guide;
guide=function(key,kr,zh){
  if(!guideSeen[key]&&!flags.finale&&!flags.ended)guideLog.push([key,kr,zh]);
  __origGuide(key,kr,zh);
  if(window.__saveState)__saveState();
};
var __origEndGame=endGame;
endGame=function(kind,givenName,variant){
  window.__endingKind=kind;window.__endingName=givenName||"";window.__endingVariant=variant||"";
  __origEndGame(kind,givenName,variant);
  if(window.__saveState)__saveState();
};
var __origBackToFinale=backToFinale;
backToFinale=function(){
  window.__endingKind="";window.__endingName="";window.__endingVariant="";
  __origBackToFinale();
  if(window.__saveState)__saveState();
};
window.__saveState=function(){try{
 var savedFlags=Object.assign({},flags);
 delete savedFlags.diary;delete savedFlags.daeun;
 sessionStorage.setItem("j1won-state",JSON.stringify({
 player:player,flags:savedFlags,PZ:PZ,today:today,totalVisitors:totalVisitors,
 polluteLevel:polluteLevel,tr:document.body.classList.contains("show-tr"),
 guideSeen:guideSeen,reacted:reacted,visitedPages:visitedPages,guideLog:guideLog,
 strokes:strokes,signedStrokes:signedStrokes,signedEarly:signedEarly,seenEndings:seenEndings,
 keptGivenName:keptGivenName,codaPushed:codaPushed,gbNudge:gbNudge,
 signFinalWarned:signFinalWarned,
 endingKind:window.__endingKind||"",endingName:window.__endingName||"",
 endingVariant:window.__endingVariant||""}))}catch(e){}};
(function restore(){
 var st=null;try{st=JSON.parse(sessionStorage.getItem("j1won-state")||"null")}catch(e){}
 var start=window.__START_PAGE||"home";
 var confirmed=!!(window.__gate&&window.__gate.isConfirmed());
 if(st){
  if(st.player)player=st.player;
  if(st.flags)flags=Object.assign(flags,st.flags);
  if(st.PZ)PZ=Object.assign(PZ,st.PZ);
  if(typeof st.today==="number"){today=st.today;var tn=$("#today-n");if(tn)tn.textContent=today}
  if(st.guideSeen)guideSeen=st.guideSeen;
  if(st.reacted)reacted=st.reacted;
  if(st.visitedPages)visitedPages=st.visitedPages;
  if(st.guideLog)guideLog=st.guideLog;
  if(st.strokes)strokes=st.strokes;
  if(st.signedStrokes)signedStrokes=st.signedStrokes;
  signedEarly=!!st.signedEarly;
  if(st.seenEndings)seenEndings=Object.assign(seenEndings,st.seenEndings);
  if(st.keptGivenName)keptGivenName=st.keptGivenName;
  codaPushed=!!st.codaPushed;
  if(typeof st.gbNudge==="number")gbNudge=st.gbNudge;
  signFinalWarned=!!st.signFinalWarned;
  window.__endingKind=st.endingKind||"";window.__endingName=st.endingName||"";
  window.__endingVariant=st.endingVariant||"";
  $$("#ava-row .ava-btn").forEach(function(b){
    var on=+b.getAttribute("data-ava")===player.ava;
    b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});
  if(player.name){
   var nickEl0=$("#setup-nick");
   if(nickEl0&&!nickEl0.value)nickEl0.value=player.name;
   $("#mine-name").innerHTML=nameHTML(player.name);
   $("#mine-ava").innerHTML=avaSVG(player.ava);
   var sa=$("#side-avatar");if(sa)sa.innerHTML=avaSVG(player.ava);
   $("#ilchon-me-name").innerHTML=nameHTML(player.name);$("#ilchon-me").hidden=false;
  }
  if(confirmed){
   document.addEventListener("pointerdown",function once(){
     document.removeEventListener("pointerdown",once);if(window.SND)SND.start()});
  }
  /* 假多恩私信跨页不丢：已发的气泡补回来，不重复弹窗 */
  var gbox=$("#msg-guide");
  if(gbox)guideLog.forEach(function(g){
    var d=document.createElement("div");d.className="bub them";
    d.innerHTML=esc(g[1])+tr(g[2])+'<span class="when">방금'+tr("刚刚")+'</span>';
    gbox.appendChild(d)});
  if(flags.sticker){var stk=$("#sticker");if(stk){stk.classList.add("fallen");
    stk.style.transform="translate(14px,240px) rotate(-48deg)";stk.style.opacity=".45";
    var dt=$("#drag-tip");if(dt)dt.innerHTML='스티커 떨어졌다'+tr("贴纸掉了")}}
  if(flags.hidden||flags.vault){var vv=$("#vault");if(vv)vv.hidden=false}
  if(flags.vault){$("#vault-lock").hidden=true;$("#vault-body").hidden=false}
  if(flags.wipe){var wv=$("#wipe-canvas");if(wv){wv.style.opacity="0";wv.style.pointerEvents="none"}
    var ws=$("#wipe-stage");if(ws)ws.classList.add("revealed");
    var wb=$("#wipe-btn");if(wb){wb.disabled=true;wb.textContent="닦았어（擦开了）"}}
  if(flags.rot){var rn=$("#rot-note");if(rn){rn.innerHTML="방금 웃고 있었는데"+tr("刚才明明在笑");rn.style.color="#a06a7a"}}
  if(PZ.gbFound&&!GB.some(function(g){return g.pick==="b64"})){
    for(var i=0;i<GB.length;i++)if(GB[i].pick==="fake"){
      GB.splice(i+1,0,{who:"익명",whoZh:"匿名",when:"9.20",ip:"211.234.**.47",time:"02:47",
        pick:"b64",txt:"7J2066aE7J2AIOyVhOyngSDsl4bslrQuIOyngOyatCDsgqzsp4Qg7YyM7J2866qF7J2EIOu0kC4=",txtZh:""});
      break}
    renderGB();}
  if(PZ.white){var wc=$("#white-card");if(wc)wc.classList.add("found")}
  if(PZ.bgm){var ht=$("#hidden-track");if(ht)ht.hidden=false}
  if(PZ.photo){var o2=$("#ov2"),o3=$("#ov3"),r2=$("#ov-r2"),r3=$("#ov-r3");
    if(r2)r2.value=0;if(r3)r3.value=0;
    if(o2){o2.style.transform="translate(0px,0px)";o2.style.opacity=".35"}
    if(o3){o3.style.transform="translate(0px,0px)";o3.style.opacity=".35"}
    var om=$("#ov-msg");if(om)om.innerHTML=esc("세 장 다 똑같아요. 눈도, 입도.")+trB("三张都一样。眼睛、嘴都一样。")}
  if(PZ.receiptFound){Object.keys(PZ.receiptFound).forEach(function(id){
      var b=document.querySelector('#night-receipt .rrow[data-r="'+id+'"]');
      if(b){b.classList.add("found");b.setAttribute("aria-pressed","true")}});
    if(Object.keys(PZ.receiptFound).length>=3){var rc=$("#receipt-clue");if(rc)rc.hidden=false}}
  ["name","red","out"].forEach(function(k){if(seenEndings[k])markSeenEnding(k)});
  if(keptGivenName){var ni=$("#name-input");if(ni&&!ni.value)ni.value=keptGivenName}
  var pl=st.polluteLevel||0;
  if(pl>=1)pollute(1);
  if(pl>=2)pollute(2);
  if(typeof st.totalVisitors==="number"&&pl<1){totalVisitors=st.totalVisitors}
  softStage=-1;softProgress();renderCounter();
  if(typeof applyDecay==="function")applyDecay();
  if(st.tr&&!document.body.classList.contains("show-tr")){
    var tb=$(".tr-toggle");if(tb)tb.click()}
 }
 /* BGM 静音状态先恢复到按钮上，播放进度在 SND.start 时接上 */
 try{var bgmSt=JSON.parse(sessionStorage.getItem("j1won-bgm")||"null");
   if(bgmSt&&bgmSt.muted&&window.SND&&SND.setMuted)SND.setMuted(true)}catch(e){}
 /* 锁只认 session：存档/旧 flags 不能把锁定内容打开 */
 flags.diary=sessionUnlocked("diary");
 flags.daeun=sessionUnlocked("daeun");
 applyDiaryLocks();applyPhoneLock();applyNateonLock();applyDiscovery();
 if(typeof renderCafe==="function")renderCafe();
 /* 直达后期页：锁回可达层，不跳名字开头（名字门在目标页照常先过） */
 var acc=accessFor(start);
 if(!acc.ok){
   var dest=acc.redirect||"home";
   if(!accessFor(dest).ok)dest="home";
   if(window.__PAGE_FILES&&__PAGE_FILES[dest]&&dest!==start){
     try{sessionStorage.setItem("j1won-lock-toast",JSON.stringify([acc.kr,acc.zh]))}catch(e){}
     location.replace(__PAGE_FILES[dest]);return;
   }
 }
 try{var lt=JSON.parse(sessionStorage.getItem("j1won-lock-toast")||"null");
   if(lt){sessionStorage.removeItem("j1won-lock-toast");
     setTimeout(function(){toast(lt[0],lt[1])},350)}}catch(e){}
 if(!confirmed){
   var nickEl=$("#setup-nick");
   if(nickEl&&!nickEl.value&&player.name)nickEl.value=player.name;
   if(typeof syncSetup==="function")syncSetup();
   if(window.__gate)window.__gate.lock();
 }
 if(start==="hidden"&&!flags.hidden){flags.hidden=true;
   var vv2=$("#vault");if(vv2)vv2.hidden=false}
 visitedPages[start]=1;
 $$(".page").forEach(function(p){p.classList.toggle("active",p.id==="page-"+start)});
 $$(".tabs a").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-tab")===start)});
 if(TITLES[start])document.title=TITLES[start];
 if(typeof ROUTES!=="undefined"&&ROUTES[start]){$("#addr").value=ROUTES[start];
   var ta=document.querySelector(".topbar .addr");if(ta)ta.textContent=ROUTES[start];}
 if(start==="album")setTimeout(function(){window.dispatchEvent(new Event("resize"))},60);
 /* 终局已触发但切了页：选项还在留言板等着 */
 if(flags.finale&&!flags.ended){
   var fin=$("#finale");if(fin)fin.classList.add("show");
   if(!flags.signed){$("#choice-name").style.display="none";$("#choice-red").style.display="none"}
 }
 /* 提前签名算数：补完主线切到任何一页都复检终局 */
 if(confirmed&&flags.posted&&flags.signed&&!flags.finale&&!flags.ended
    &&typeof allOtherDone==="function"&&allOtherDone())
   setTimeout(function(){maybeFinale()},600);
 function showEndingIfAny(){
   if(window.__IS_ENDING&&window.__endingKind){flags.ended=false;
     endGame(window.__endingKind,window.__endingName,window.__endingVariant);}
 }
 if(confirmed)showEndingIfAny();
 else{
   var eb=$("#setup-enter");
   if(eb)eb.addEventListener("click",function(){
     if(window.__gate&&window.__gate.isConfirmed())showEndingIfAny()});
   var nk=$("#setup-nick");
   if(nk)nk.addEventListener("keydown",function(e){
     if(e.key==="Enter")setTimeout(function(){
       if(window.__gate&&window.__gate.isConfirmed())showEndingIfAny()},0)});
 }
 if(confirmed&&window.showAdPop)setTimeout(function(){window.showAdPop(start)},650);
 setInterval(window.__saveState,1000);
 window.addEventListener("beforeunload",window.__saveState);
 document.addEventListener("click",function(){setTimeout(window.__saveState,50)},true);
})();
})();
