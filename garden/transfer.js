(() => {
  'use strict';
  const $=id=>document.getElementById(id), choices=[
    {level:40,species:13,task:'從改稿的蜂室帶回一枚花籽。',organ:'留意走過的蠟星。'},
    {level:58,species:22,task:'把捕囊裡的種籽帶回匙葉巢。',organ:'留意探絲與相鄰葉片。'},
    {level:62,species:24,task:'從改稿採回球根種籽，返回根盤。',organ:'看看根盤上的地線。'}
  ];
  let config,record=null,current=null,pendingChoice='',independentLevel=null,restoring=false,destination=null;
  const $body=()=>$('obsBody'),$heading=()=>$('obsHeading');
  function open(el){if(!el.open)el.showModal();}
  function shut(el){if(el.open)el.close();}
  function elem(tag,text){const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;}
  function button(text,fn,style=''){const b=elem('button',text);b.type='button';if(style)b.className=style;b.onclick=fn;return b;}
  function row(...children){const el=elem('div');el.className='trip-tools';el.append(...children);return el;}
  function note(text){const el=elem('p',text);el.className='trip-note';return el;}
  function panel(title,...children){
    $heading().textContent=title;$body().replaceChildren(...children);open($('obsPanel'));
    const h=$heading();h.tabIndex=-1;h.focus({preventScroll:true});
  }
  function badge(){
    if(!config.visit)return;
    $('obsBadge').hidden=false;
    $('obsBadge').textContent=record?.active()?'● 手記':'試玩手記';
    $('obsBadge').setAttribute('aria-label',record?.active()?'試玩手記：登記預判、求助、匯出或停止':'開啟本機試玩手記');
  }
  function chooseCards(){
    const tray=$('plantChoices');
    tray.replaceChildren(...choices.map(c=>{
      const species=GardenBook.species[c.species-1];
      const b=button('',()=>{
        independentLevel=c.level;pendingChoice='plant_cards';record?.choose(c.level,pendingChoice,c.species);
        shut($('pickPlant'));config.load(c.level);
      });
      b.className='plant-warrant';
      const img=elem('img');img.src=species.art;img.alt='';img.width=96;img.height=96;
      const words=elem('span');words.append(elem('small','第 '+c.level+' 題'),elem('strong',species.name),elem('span',c.task),elem('em',c.organ));
      b.append(img,words,elem('b','›'));return b;
    }));
  }
  function openCards(){
    shut($('finish'));shut($('routesMenu'));chooseCards();open($('pickPlant'));
    if(record?.active())record.note('choose_open');
  }
  function createRecorder(){
    let store=null;try{store=window.sessionStorage;}catch{}
    return FolioObservation.make(store,()=>performance.now(),()=>{
      if(window.crypto?.getRandomValues){const id=new Uint8Array(8);window.crypto.getRandomValues(id);return [...id].map(n=>n.toString(16).padStart(2,'0')).join('');}
      return 's'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
    });
  }
  function begin(){record.start();badge();shut($('obsPanel'));pendingChoice='start';config.load(19);}
  function resume(){
    const place=record.resume();badge();
    if(!record.active()){summary();return;}
    shut($('obsPanel'));
    if(place?.level){restoring=true;try{config.load(place.level,place.path);}finally{restoring=false;}}
    else {pendingChoice='start';config.load(19);}
  }
  function welcome(){
    if(!config.visit)return;
    badge();
    const main=elem('p','先玩夾燈草，再自己挑一株採種。想留下這趟試玩的步驟嗎？');
    const terms=note('同意後，手記會在本分頁記下相對時間、所選植物、按鍵動作、提示與撤回。你可以選擇明示下一步的預判。沒有姓名或聯絡欄位，也不會自動傳送。預判文字由你自填，請略去個人資料。可隨時停止並下載匿名 JSON，自行決定是否分享。');
    const tools=row(button('同意記錄，開始第 19 題',begin,'trip-primary'),button('只玩遊戲',()=>{shut($('obsPanel'));}));
    if(record.hasSaved){tools.prepend(button('開啟本分頁既有手記',resume));tools.querySelector('.trip-primary').textContent='另開新手記，取代舊暫存';}
    panel('是否留下試玩手記？',main,terms,tools);
  }
  const targets=[['cross','穿縫'],['cw','順行'],['ccw','逆行'],['turn','轉動'],['press','施壓'],['take','採籽'],['home','歸巢']];
  function select(label,entries){
    const wrapper=elem('label',label), input=elem('select');input.required=true;
    const empty=elem('option','請選擇');empty.value='';input.append(empty);
    entries.forEach(([value,text])=>{const op=elem('option',text);op.value=value;input.append(op);});wrapper.append(input);
    return [wrapper,input];
  }
  function prediction(){
    if(!record?.active()||record.predicted)return;
    const [byTag,by]=select('這是誰所述？',[['player','我現在明示的預判'],['observer','觀察者補登玩家已明說的預判']]);
    const [actTag,act]=select('打算採取哪個動作？',targets);
    const claimTag=elem('label','照自己的話寫下預期的變化（最多 80 字）'),claim=elem('textarea');
    claim.required=true;claim.maxLength=80;claim.rows=2;claimTag.append(claim);
    const form=elem('form'), field=elem('label','玩家是在第幾步之後明說？'), num=elem('input');num.type='number';num.min='0';num.max=String(FolioGarden.getHistory().length);num.value=num.max;num.step='1';field.append(num);field.hidden=true;
    by.onchange=()=>{field.hidden=by.value!=='observer';num.required=!field.hidden;};
    const ok=elem('button','記下這次明示預判');ok.type='submit';ok.className='trip-primary';
    form.append(byTag,actTag,claimTag,field,row(ok,button('略過',()=>shut($('obsPanel')))));
    form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;
      const words=claim.value.trim();
      if(!words || /(?:https?:\/\/|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\d[ -]?){8,})/i.test(words)){
        claim.setCustomValidity('請只寫機關預期，略去識別資料或網址。');claim.reportValidity();claim.setCustomValidity('');return;
      }
      record.prediction(by.value,act.value,words,by.value==='observer'?Number(num.value):FolioGarden.getHistory().length);
      panel('本株這一局的第一個明示預判已記下',note('可繼續操作，遊戲不會判定這句話是否代表理解。'),button('繼續遊玩',()=>shut($('obsPanel')),'trip-primary'));};
    panel('記下下一步的預判',note('每次開局可記一次，也可以略過。只寫遊戲會怎麼變，別填姓名或聯絡方式。觀察者只抄錄玩家已經說出的預期。'),form);
  }
  function exportText(){return record?.exportData();}
  function download(){
    const text=exportText();if(!text)return;
    const blob=new Blob([text],{type:'application/json'}), url=URL.createObjectURL(blob);
    const a=elem('a');a.href=url;a.download='翻頁蟲-匿名手記-'+record.data.session_id+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function textCopy(){
    const area=elem('textarea');area.readOnly=true;area.value=exportText()||'';
    area.setAttribute('aria-label','匿名手記 JSON 全文');area.rows=6;
    $body().append(area);area.focus();area.select();
  }
  function stop(choice=null,go=null){
    if(!record?.active()){if(go)go();return;}
    destination=go;
    record.stop(choice);badge();summary();
  }
  function summary(){
    const done=record.data.status==='completed';
    const buttons=row(button('下載匿名 JSON',download,'trip-primary'),button('選取文字以複製',textCopy));
    if(destination)buttons.append(button('前往剛選的玩法　›',()=>{const go=destination;destination=null;shut($('obsPanel'));go();}));
    else buttons.append(button('回到遊戲',()=>shut($('obsPanel'))));
    panel(done?'本次換株採集已完成':'本次手記已停止',note('共 '+record.data.events.length+' 筆事件。'+(record.stored?'可在本分頁再次開啟手記。':'瀏覽器限制暫存，離開前請先下載或複製。')),buttons);
  }
  function notebook(){
    if(!record?.data){welcome();return;}
    if(!record.active()){summary();return;}
    const explanation=note('停在任何一步都可以。只記你主動明示的預期；看工具、停頓或走對不會自動算成預判。'+(record.stored?'':'目前只能存在此頁記憶體，離開前請匯出。'));
    const b=button(record.predicted?'本局已記一個預判':'記下第一個明示預判',prediction,'trip-primary');b.disabled=record.predicted;
    const assisted=button('登記真人給過協助',()=>{record.help('human');assisted.disabled=true;assisted.textContent='已登記這次真人協助';});
    panel('試玩手記',explanation,row(b,assisted),row(button('下載目前記錄',download),button('選取文字以複製',textCopy)),row(button('繼續遊玩',()=>shut($('obsPanel'))),button(record.data.transfer_won_level?'完成手記':'停下並保留手記',()=>stop(record.data.transfer_won_level?'end_here':null))));
  }
  function follow(choice,go){if(record?.active())stop(choice,go);else go();}
  function finish(level,trail){
    const show=!trail;$('transferResults').hidden=!show;if(!show)return;
    const habit=window.FolioHabits?.get(level.species);
    $('pickAfterWin').textContent=level.id===19?'採過夾燈草了。自選下一株　›':'自選另一株　›';
    $('followHabit').hidden=!habit;
    $('followHabit').textContent=habit?'挑戰習性章 · '+habit.title:'挑戰習性章';
    $('followHabit').onclick=()=>{if(habit)follow('habit',()=>startHabit(habit));};
  }
  function startHabit(habit){
    shut($('finish'));shut($('guide'));config.load(habit.level);
    $('habitBriefTitle').textContent=habit.title;
    $('habitBriefGoal').textContent=habit.goal;
    open($('habitBrief'));
  }
  function handleExit(e){
    const a=e.target.closest('a[href]');if(!a||!record?.active())return;
    if(a.download||a.href.startsWith('blob:'))return;
    const dest=new URL(a.href,location.href);
    const same=dest.pathname===location.pathname;
    const chosen=Number(dest.searchParams.get('level'));
    if(same&&chosen>0&&a.closest('.habit-line')){e.preventDefault();follow('habit',()=>{const h=FolioHabits.get(current.species);if(h)startHabit(h);});return;}
    if(same)return;
    const choice=a.id==='imprint'?'imprint':dest.pathname.includes('/trails/')&&dest.searchParams.get('mode')==='wild'?'wild':'other';
    e.preventDefault();
    follow(choice,()=>location.assign(dest.href));
  }
  function init(c){
    config=c;
    const params=new URLSearchParams(location.search);
    if(params.get('independent')==='1')independentLevel=Number(params.get('level'));
    $('startHabit').onclick=()=>shut($('habitBrief'));
    $('pickFromRoutes').onclick=openCards;$('pickAfterWin').onclick=openCards;
    for(const d of [$('pickPlant'),$('obsPanel')])d.querySelector('.trip-close').onclick=()=>shut(d);
    if(!c.visit)return;
    record=createRecorder();$('obsBadge').onclick=notebook;
    document.querySelector('.station-status').append($('obsBadge'));badge();
    document.addEventListener('click',handleExit,true);
    document.addEventListener('click',e=>{
      if(!record.active())return;
      const b=e.target.closest('button');if(!b)return;
      if(b.id==='help')record.help('guide');
      if(b.id==='fieldNote'&&b.getAttribute('aria-expanded')!=='true')record.help('trait');
      if(b.id==='rehearse'&&b.getAttribute('aria-pressed')!=='true')record.help('preview');
      if(b.id==='restart'||b.id==='kitRestart')pendingChoice='restart';
      if(b.id==='next')pendingChoice='next';
      if(b.closest('#drawer')&&b.hasAttribute('data-level'))pendingChoice='cabinet';
    },true);
    window.addEventListener('pagehide',()=>record.leave());
  }
  function enter(l,route,s,fromRestore){
    const old=current;current=l;if(!record?.active()||restoring||fromRestore)return;
    const reason=pendingChoice||(old?.id===l.id?'restart':'navigation');
    if(reason!=='plant_cards'&&reason!=='start'&&old?.id!==l.id)record.choose(l.id,reason,l.species);
    pendingChoice='';record.enter(l.id,route,reason,l.species);
  }
  function visitHabit(anchor,l,route=null){
    let text=anchor.nextElementSibling;
    if(!text?.classList.contains('visit-habit')){text=elem('p');text.className='habit-line visit-habit';anchor.after(text);}
    const h=window.FolioHabits?.get(l.species);text.hidden=!h||!!l.partner;
    if(text.hidden)return;
    const won=route&&l.id===h.level&&FolioHabits.check(l,route);
    text.textContent=won?'本次採集已達成習性章「'+h.title+'」。':'習性章「'+h.title+'」 · '+h.goal;
  }
  function independent(l){
    if(!config||config.trail)return false;
    if(config.visit&&l.species!==7)return true;
    if(independentLevel!==l.id)independentLevel=null;
    return independentLevel===l.id;
  }
  window.FolioTransfer={init,welcome,finish,visitHabit,independent,enter,help:k=>record?.help(k),action:(a,s,n)=>record?.action(a,s,n),undo:(a,s,n)=>record?.undo(a,s,n)};
})();
