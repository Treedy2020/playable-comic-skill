// The reader, narrator and player use one story and three independent locales.
const {story,media}=JSON.parse(document.getElementById('story').textContent)
const $=id=>document.getElementById(id)
const view=illustrator($('art'))
const frame=$('frame')
const keys=['ja','zh','en']
const lang={...story.language}
const dict={
  play:['試合を始める','开始比赛','Play'], watch:['観戦','观战','Watch'], read:['ページを読む','翻漫画','Read'],
  home:['表紙へ','返回封面','Cover'], sound:['サウンド','声音','Sound'], settings:['表示設定','显示设置','Settings'],
  labelPage:['紙面の言語','页内文字','Page lettering'],labelSubs:['字幕','底部字幕','Subtitles'],
  labelMotion:['動きを減らす','减少动态效果','Reduce motion'], done:['決定','确定','Done'],
  start:['つかんで、つないで、決めろ。','接住，传出，投进。','Catch. Pass. Score.'],
  controls:['マウス・タッチ / 矢印キー＋スペース','鼠标或触屏 / 方向键移动，空格按住或松开','Mouse or touch / Arrow keys + hold and release Space'],
  guideRead:['右のページから、左へ。','从右页读到左页。','Read from right to left.'],
  guideWatch:['観戦中 · 記録なし','观战中 · 不计分','Watching · no points earned'],
  lead:['プレーの準備','准备接管','Get ready'], turn:['ページをめくる','翻页中','Turning the page'],
  catch:['光る円に合わせて、ボールが届くまで長押し','移动到呼吸圈，按住等球到手','Aim at the pulsing circle. Hold until the catch.'],
  pass:['#% に合わせて長押し。緑で離す','对准 % 号按住，进入绿区松手','Aim at #% and hold. Release in the green.'],
  shoot:['リングに合わせて長押し。緑で離す','对准篮圈按住，进入绿区松手','Aim at the rim and hold. Release in the green.'],
  at:['ここでキャッチ','接球点','Catch here'], hold:['長押し','按住','Hold'], steady:['そのまま！','稳住！','Keep holding'],
  hoop:['リング','篮圈','Rim'], fire:['今！ 離して','现在松手！','Release now!'], fly:['ボールの行方','追踪来球','Ball in flight'],
  caught:['キャッチ！','接稳了！','Caught!'], passed:['ナイスパス！','传球成功！','Pass complete!'], scored:['決めた！','球进了！','Basket!'],
  miss:['もう一度','再试一次','Try again'], over:['時間切れ','操作超时','Time ran out'],
  rushed:['早く離しすぎた','松手太早','Released too early'], late:['力が強すぎた','力度过大','Too much power'],
  aim:['狙いが外れた','方向偏了','Off target'], lost:['ボールを逃した','没能接稳','Missed the catch'],
  prev:['戻る','上一页','Back'], next:['次へ','下一页','Next'], pause:['一時停止','暂停','Pause'],
  paused:['一時停止','已暂停','Paused'], resume:['続ける','继续','Resume'],
  win:['逆転勝利！','逆转取胜！','Comeback win!'], won:['勝利！','胜利！','Victory!'],
  draw:['同点','平局','Tie game'], loss:['試合終了','比赛结束','Full time'],
  finish:['観戦終了','观战结束','End of replay'], again:['もう一度遊ぶ','再打一场','Play again'],
  total:['得点','个人得分','Points'], plays:['成功','操作完成','Plays'],
  paper:['作画・効果音はプログラムで生成。','内置插图和音效由程序生成。','Built-in drawings and effects are procedural.']
}
const say=k=>dict[k][keys.indexOf(lang.ui)]
const show=(id,yes)=>$(id).hidden=!yes
function set(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi))
const list=story.beats, earned=new Set(), images={}
const total=list.reduce((n,b)=>n+(b.points||0),0)
let active=0,beat=list[0],phase='cover',mode='',paused=false,low=matchMedia('(prefers-reduced-motion: reduce)').matches
let age=0,stamp=performance.now(),flip,turnTime=0,back=false,flyTime=0,outcome=false,failure='',offset
let press=null,pressAt=0,onSince=null,lastGreen=-Infinity,priorPower=0,previousFrame=0,carry=0
let cursor=[.5,.58],arrows=new Set(),hitSound=false,metrics
for(const [id,item] of Object.entries(media)){
  if(item.src.startsWith('data:image/')){
    const img=images[id]=new Image()
    img.onload=()=>{if(phase==='panel'&&beat.art===id)paintPage()}
    img.src=item.src
  }
}
const audio=(()=>{
  let ctx=null,enabled=true,gain,voice=null
  const clips=new Map()
  function unlock(){
    if(!enabled||!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      gain=ctx.createGain();gain.gain.value=.58;gain.connect(ctx.destination)
      for(const [id,item] of Object.entries(media)){
        if(!item.src.startsWith('data:audio/'))continue
        const data=Uint8Array.from(atob(item.src.split(',')[1]),c=>c.charCodeAt(0))
        ctx.decodeAudioData(data.buffer).then(b=>clips.set(id,b)).catch(()=>console.warn('Audio unavailable',id))
      }
    }
    if(!paused)ctx.resume().catch(()=>{})
  }
  function stop(){
    if(voice){voice.stop();voice=null}
  }
  function play(id,spoken=false){
    if(!enabled||!ctx||!clips.has(id))return false
    const src=ctx.createBufferSource()
    src.buffer=clips.get(id);src.connect(gain)
    if(spoken){stop();voice=src}
    src.start()
    return true
  }
  // Short filtered noise only. No music or external audio is required.
  function noise(kind){
    if(!enabled||!ctx)return
    const [len,freq,vol,end]={
      turn:[.23,3400,.37,850],grip:[.15,480,.9,150],net:[.31,4400,.50,1140],
      fan:[.72,1250,.35,920],miss:[.18,340,.85,180],throw:[.17,820,.31,2500]
    }[kind]
    const count=Math.ceil(ctx.sampleRate*len),buffer=ctx.createBuffer(1,count,ctx.sampleRate)
    const v=buffer.getChannelData(0)
    for(let i=0;i<count;i++)v[i]=(Math.random()*2-1)*Math.min(1,i/270)*(1-i/count)**1.65
    const source=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),out=ctx.createGain()
    flt.type='bandpass';flt.frequency.value=freq;flt.frequency.exponentialRampToValueAtTime(end,ctx.currentTime+len)
    out.gain.value=vol;source.buffer=buffer;source.connect(flt).connect(out).connect(gain);source.start()
  }
  return {unlock,noise,play,stop,enabled:()=>enabled,
    mute(){enabled=!enabled;if(enabled)unlock();if(gain)gain.gain.value=enabled?.58:0},
    freeze(on){if(ctx){if(on)ctx.suspend().catch(()=>{});else if(enabled)ctx.resume().catch(()=>{})}}
  }
})()
function translatedControls(){
  document.documentElement.lang=lang.ui
  document.title=story.title[lang.ui]+' · Playable Comic'
  for(const k of ['play','read','watch','prev','pause','done','labelPage','labelSubs','labelMotion'])set(k,say(k))
  for(const k of ['home','settings','sound']){
    $(k).title=say(k);$(k).setAttribute('aria-label',say(k))
  }
  for(const el of document.querySelectorAll('[data-locale]'))el.setAttribute('aria-pressed',el.dataset.locale===lang.ui)
  $('sound').setAttribute('aria-pressed',audio.enabled())
  set('labelSettings',say('settings'))
  set('credit',[say('paper'),...new Set(Object.values(media).map(v=>v.credit+' · '+v.license))].join('\n'))
  set('legend',say('controls'));set('blurb',say('start'))
  set('tag','01   /   '+list.length+' PLAYS')
  for(const [id,value] of [['pageLanguage',lang.page],['subLanguage',lang.subtitles]]){
    const el=$(id)
    if(!el.options.length)keys.forEach((k,i)=>el.add(new Option(['日本語','中文','English'][i],k)))
    el.value=value
  }
  $('reduced').checked=low;document.body.classList.toggle('low',low)
  if(phase==='cover')view.cover(story,lang.ui)
  if(phase==='panel')paintPage()
  updateUI()
}
function clearGrip(){
  press=null;onSince=null;lastGreen=-Infinity;priorPower=0;arrows.clear()
}
function stage(name){
  phase=name;age=0;stamp=performance.now();document.body.dataset.phase=name
  if(name!=='live')clearGrip()
  updateUI()
}
function points(){return list.reduce((n,b)=>n+(earned.has(b.id)?b.points||0:0),0)}
function scores(){
  const away=story.score[1]+list.slice(0,active+1).reduce((n,b)=>n+(b.awayPoints||0),0)
  const scripted=list.slice(0,active+Number(['return','end'].includes(phase))).reduce((n,b)=>n+(b.points||0),0)
  const home=story.score[0]+(mode==='play'?points():scripted)
  return [home,away]
}
function scoreLine(){
  const [a,b]=scores()
  return story.teams[0]+' '+a+' – '+b+' '+story.teams[1]
}
function instruction(){
  if(paused)return say('paused')
  if(phase==='end')return scoreLine()
  if(phase==='miss')return say(failure)
  if(mode==='watch')return say('guideWatch')
  if(mode==='read')return say('guideRead')
  if(phase==='live'||phase==='zoom')return say(beat.kind).replace('%',beat.to)
  if(phase==='fly')return say('fly')
  if(phase==='return')return say(({catch:'caught',pass:'passed',shoot:'scored'})[beat.kind])
  if(phase==='turn')return say('turn')
  return say('lead')
}
function updateUI(){
  const cover=phase==='cover',live=phase==='live',manual=mode==='read'
  const overlay=paused||phase==='miss'||phase==='end'
  show('curtain',overlay)
  show('start',cover);show('transport',!cover)
  show('liveBar',live||phase==='fly')
  show('subtitle',!paused&&['panel','zoom'].includes(phase))
  show('pointer',live&&!paused);show('target',live&&!paused)
  show('meter',live&&beat.kind!=='catch')
  show('prev',manual);show('next',manual);show('pause',!manual&&!overlay)
  $('prev').disabled=active===0||phase==='turn'
  $('next').disabled=phase==='turn'
  set('next',say(active===list.length-1?'home':'next'))
  set('guide',instruction());set('subtitle',beat.line[lang.subtitles])
  set('beatNo',String(active+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0'))
  set('role','#'+beat.actor+' '+story.players[beat.actor][lang.ui])
  set('clock',beat.clock);set('gameScore',scoreLine())
  set('seconds','');$('deadline').style.width='0'
  frame.setAttribute('aria-label',story.title[lang.ui])
  if(live){
    $('target').style.left=beat.target[0]*100+'%';$('target').style.top=beat.target[1]*100+'%'
    if(beat.green){
      $('zone').style.left=beat.green[0]*100+'%'
      $('zone').style.width=(beat.green[1]-beat.green[0])*100+'%'
    }
    geometry()
  }
  if(overlay){
    let title,detail
    if(paused){title=say('paused');detail=say(beat.kind).replace('%',beat.to)}
    else if(phase==='miss'){title=say('miss');detail=say(failure)}
    else{
      const [a,b]=scores()
      const verdict=a>b?(story.score[0]<story.score[1]?'win':'won'):a===b?'draw':'loss'
      title=say(mode==='watch'?'finish':verdict)
      detail=mode==='watch'?say('guideWatch'):say('total')+' '+points()+' / '+total+'　'+say('plays')+' '+earned.size+' / '+list.length
    }
    set('resultTag',scoreLine());set('resultTitle',title);set('resultBody',detail)
    set('again',say(paused?'resume':phase==='miss'?'miss':'again'));set('closeRun',say('home'))
  }
}

function paintPage(zoom=0){view.reading(beat,lang.page,images[beat.art],zoom,age,low)}
function turnTo(i,flipPages=true){
  audio.stop()
  const n=flipPages?Math.min(5,Math.max(1,Math.ceil(Math.abs(list[i].page-beat.page)/2))):1
  back=i<active;flip=view.snapshot()
  active=i;beat=list[i];document.body.dataset.beat=beat.id
  turnTime=low?60:390+105*(n-1)
  carry=0;stage('turn');audio.noise('turn')
  flip.leaves=low?1:n
}
function begin(kind){
  audio.unlock();earned.clear();mode=kind;paused=false
  document.body.dataset.mode=kind
  frame.focus({preventScroll:true});turnTo(0,false)
}
function home(){
  audio.stop();audio.freeze(false);paused=false;mode='';earned.clear()
  document.body.dataset.mode='';delete document.body.dataset.beat
  active=0;beat=list[0];stage('cover');view.cover(story,lang.ui)
}
function geometry(){
  const r=frame.getBoundingClientRect(),x=beat.target[0],y=beat.target[1]
  const radius=Math.max(24,r.height*beat.radius)
  metrics={w:r.width,h:r.height,radius}
  const d=2*radius
  $('target').style.width=d+'px';$('target').style.height=d+'px'
  $('target').classList.toggle('above',y>.68)
  $('target').style.left=100*x+'%'
}
const observer=new ResizeObserver(geometry)
observer.observe(frame)
function inRange(){
  if(!metrics)geometry()
  const {w,h,radius}=metrics
  if(beat.kind==='catch'&&age>=beat.arrivalMs*.76){
    const [bx,by]=view.inbound(beat,clamp(age/beat.arrivalMs))
    if(Math.hypot((cursor[0]-bx/1440)*w,(cursor[1]-by/810)*h)<=radius*.8)return true
  }
  return Math.hypot((cursor[0]-beat.target[0])*w,(cursor[1]-beat.target[1])*h)<=radius
}
function power(){
  if(press===null||!beat.chargeMs)return 0
  const u=(age-pressAt)/beat.chargeMs
  return 1-Math.abs(u%2-1)
}
function green(p){return !!beat.green&&p>=beat.green[0]&&p<=beat.green[1]}
function ready(){
  cursor=[.5,.58];clearGrip();previousFrame=16;hitSound=false
  stage('live');drawControl()
}
function drawControl(){
  const aligned=inRange(),gripped=press!==null,catching=beat.kind==='catch'
  const p=power(),good=aligned&&gripped&&green(p)
  if(good){lastGreen=age;priorPower=p}
  $('target').classList.toggle('lock',aligned)
  const label=catching?say('at'):beat.kind==='pass'?'#'+beat.to:say('hoop')
  const tip=good?say('fire'):aligned?(gripped?say('steady'):say('hold')):label
  const child=$('target').firstElementChild
  if(child.textContent!==tip)child.textContent=tip
  $('pointer').style.left=100*cursor[0]+'%';$('pointer').style.top=100*cursor[1]+'%'
  if(!catching){
    $('power').style.width=100*p+'%';$('needle').style.left=100*p+'%'
    $('meter').dataset.green=String(good)
  }
  const left=clamp(beat.windowMs-age,0,beat.windowMs)
  $('deadline').style.width=100*left/beat.windowMs+'%'
  $('seconds').classList.toggle('hot',left<1300);set('seconds',(Math.ceil(left/100)/10).toFixed(1)+'s')
}
function launch(ok,why='',error=[0,0]){
  if(phase!=='live')return
  outcome=ok;failure=why;offset=error;hitSound=false
  flyTime=beat.kind==='catch'?540:beat.kind==='pass'?710:1010
  if(beat.kind!=='catch')audio.noise('throw')
  stage('fly')
}
function down(input){
  if(phase!=='live'||paused||press!==null)return
  press=input;pressAt=age;onSince=inRange()?age:null;lastGreen=-Infinity
}
function release(input){
  if(press!==input||phase!=='live'||paused)return
  if(beat.kind==='catch'){clearGrip();return}
  if(age>beat.windowMs){launch(false,'over',[155,246]);return}
  const p=power(),aligned=inRange()
  // Grace applies to a genuine, rendered green sample only. No auto-aim.
  const grace=aligned&&age-lastGreen<=clamp(previousFrame+2,32,88)
  const chosen=grace?priorPower:p
  const success=aligned&&age-pressAt>=175&&green(chosen)
  const why=!aligned?'aim':p<beat.green[0]?'rushed':'late'
  const e=chosen-(beat.green[0]+beat.green[1])/2
  let dx=(cursor[0]-beat.target[0])*1440,dy=(cursor[1]-beat.target[1])*810-e*730
  if(!success&&Math.abs(dx)<130)dx=dx<0?-160:160
  launch(success,why,[dx,dy])
}
function playStep(dt){
  const catching=beat.kind==='catch',target=beat.target
  if(mode==='watch'){
    // A preview may step over the entire green interval on a slow device.
    // Show the scripted play and leave the player's earned set untouched.
    const at=Math.min(810,catching?beat.arrivalMs*.65:beat.windowMs-beat.chargeMs-120)
    const k=clamp(age/at)
    cursor=[.5+(target[0]-.5)*k,.58+(target[1]-.58)*k]
    if(press===null&&age>=at){down('demo');pressAt=at}
    const when=catching?beat.arrivalMs:at+beat.chargeMs*(beat.green[0]+beat.green[1])/2
    if(age>=when)return launch(true)
  }else{
    const axes=[Number(arrows.has('ArrowRight'))-Number(arrows.has('ArrowLeft')),
                Number(arrows.has('ArrowDown'))-Number(arrows.has('ArrowUp'))]
    for(let k=0;k<2;k++)cursor[k]=clamp(cursor[k]+axes[k]*dt*(k?.00083:.00048))
  }
  if(phase!=='live')return
  if(catching){
    if(press!==null&&inRange()){if(onSince===null)onSince=age}
    else onSince=null
    if(age>=beat.arrivalMs&&onSince!==null&&age-onSince>=70&&onSince+70<=beat.windowMs)
      return launch(true)
  }
  if(age>=beat.windowMs)return launch(false,catching?'lost':'over',[200,171])
  drawControl()
  // Hold the illustrated pose while charging. The meter, pointer and clock
  // update every frame without redrawing the court behind them.
  if(!catching&&age>0&&(low||press!==null))return
  view.action(beat,age,catching?clamp(age/beat.arrivalMs):0,-1,false,[0,0],low)
}
function animate(now){
  requestAnimationFrame(animate)
  const dt=Math.max(0,now-stamp)
  stamp=now
  if(paused||['cover','miss','end'].includes(phase))return
  age+=dt
  if(phase==='turn'){
    const u=clamp(age/turnTime),n=flip.leaves
    if(u>=1){
      flip=null;stage('panel');paintPage()
      if(beat.voice)audio.play(beat.voice,true)
    }else{
      const leaf=Math.floor(u*n)
      if(leaf>carry){carry=leaf;audio.noise('turn')}
      paintPage()
      view.turn(flip,u,back)
    }
  }else if(phase==='panel'){
    if(mode==='read')return
    const dwell=Math.max(active===0?1250:1610,(media[beat.voice]?.ms||0)+120)
    if(age>=dwell)stage('zoom')
  }else if(phase==='zoom'){
    const k=clamp(age/(low?100:640))
    paintPage(k)
    if(k>=1){ready();playStep(0)}
  }else if(phase==='live'){
    previousFrame=dt
    playStep(dt)
  }else if(phase==='fly'){
    const u=clamp(age/flyTime)
    view.action(beat,age,1,u,outcome,offset,low)
    if(!hitSound&&u>=({catch:0,pass:.7,shoot:.85})[beat.kind]){
      hitSound=true
      if(!outcome)audio.noise('miss')
      else{
        if(!beat.effect||!audio.play(beat.effect))audio.noise(beat.kind==='shoot'?'net':'grip')
        if(beat.kind==='shoot')audio.noise('fan')
      }
    }
    if(u>=1){
      if(!outcome){stage('miss');return}
      if(mode==='play')earned.add(beat.id)
      stage('return')
    }
  }else if(phase==='return'){
    const k=clamp(age/(low?260:740))
    if(k>.3)paintPage(1-(k-.3)/.7)
    if(k>=1){
      if(active+1===list.length)stage('end')
      else turnTo(active+1)
    }
  }
}
function togglePause(){
  if(!['turn','panel','zoom','live','fly','return'].includes(phase)||mode==='read')return
  paused=!paused;clearGrip();stamp=performance.now();audio.freeze(paused);updateUI()
  if(!paused)frame.focus({preventScroll:true})
}
function normalized(e){
  const r=frame.getBoundingClientRect()
  cursor=[(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height]
}
function canInput(){return !paused&&phase==='live'&&mode==='play'&&!$('dialog').open}
frame.onpointerdown=e=>{
  if(!canInput()||!e.isPrimary||e.button!==0||press!==null)return
  e.preventDefault();frame.focus({preventScroll:true});audio.unlock()
  frame.setPointerCapture(e.pointerId);normalized(e);down(e.pointerId)
}
frame.onpointermove=e=>{if(canInput()&&e.isPrimary&&(press===null||press===e.pointerId))normalized(e)}
frame.onpointerup=e=>{
  if(!canInput()||!e.isPrimary||press!==e.pointerId)return
  normalized(e);release(e.pointerId)
}
frame.onpointercancel=frame.onlostpointercapture=e=>{if(e.pointerId===press)clearGrip()}
document.addEventListener('keydown',e=>{
  if($('dialog').open)return
  if(e.key==='Escape'&&!e.repeat){togglePause();return}
  if(mode==='read'&&!e.repeat){
    if(e.key==='ArrowLeft')$('next').click()
    if(e.key==='ArrowRight')$('prev').click()
    return
  }
  if(!canInput())return
  if(e.key.startsWith('Arrow')){e.preventDefault();frame.focus({preventScroll:true});arrows.add(e.key)}
  if(e.code==='Space'&&!e.repeat&&document.activeElement===frame){e.preventDefault();down('key')}
})
document.addEventListener('keyup',e=>{
  arrows.delete(e.key)
  if(e.code==='Space'&&press==='key'){e.preventDefault();release('key')}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)togglePause()})
window.addEventListener('blur',()=>{if(!paused)togglePause()})
$('play').onclick=()=>begin('play')
$('watch').onclick=()=>begin('watch')
$('read').onclick=()=>begin('read')
$('home').onclick=$('closeRun').onclick=home
$('pause').onclick=togglePause
$('prev').onclick=()=>{if(active>0)turnTo(active-1)}
$('next').onclick=()=>{if(active+1<list.length)turnTo(active+1);else home()}
$('again').onclick=()=>{
  if(paused)togglePause()
  else if(phase==='miss'){frame.focus({preventScroll:true});stage('zoom')}
  else begin('play')
}
for(const el of document.querySelectorAll('[data-locale]')){
  el.onclick=()=>{
    lang.ui=lang.subtitles=el.dataset.locale
    translatedControls()
    if(canInput())frame.focus({preventScroll:true})
  }
}
$('sound').onclick=()=>{audio.mute();$('sound').setAttribute('aria-pressed',audio.enabled());if(canInput())frame.focus({preventScroll:true})}
$('settings').onclick=()=>{
  if(!paused)togglePause()
  $('dialog').showModal()
}
$('dialog').onclose=()=>{
  lang.page=$('pageLanguage').value;lang.subtitles=$('subLanguage').value
  low=$('reduced').checked;translatedControls()
}
translatedControls()
stage('cover')
requestAnimationFrame(animate)
