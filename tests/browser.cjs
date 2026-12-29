// Run with Node and Playwright. Drive only visible controls. The virtual clock is
// a test fixture so an overloaded test runner cannot accidentally miss a release.
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const file=path.resolve(process.argv[2]||'demo.html')

async function run(browser,phone){
  const size=phone?{width:390,height:844}:{width:1280,height:840}
  const p=await browser.newPage({viewport:size,hasTouch:phone,isMobile:phone})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request '+r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>{
    let clock=0,frames=[]
    performance.now=()=>clock
    window.requestAnimationFrame=fn=>frames.push(fn)
    window.stepDemo=ms=>{
      clock+=ms
      const q=frames;frames=[]
      for(const fn of q)fn(clock)
    }
  })
  await p.goto(pathToFileURL(file).href)
  p.setDefaultTimeout(5000)
  const get=id=>p.locator('#'+id)
  const phase=()=>p.locator('body').getAttribute('data-phase')
  const text=id=>get(id).textContent()
  const tick=ms=>p.evaluate(ms=>window.stepDemo(ms),ms)
  const click=async id=>{
    const b=await get(id).boundingBox()
    assert(b,id+' not visible')
    const center=[b.x+b.width/2,b.y+b.height/2]
    if(phone)await p.touchscreen.tap(...center)
    else await p.mouse.click(...center)
  }
  const to=async(name,delta=320,limit=22)=>{
    for(let i=0;i<limit;i++){
      if(await phase()===name)return
      await tick(delta)
    }
    assert.equal(await phase(),name)
  }
  async function snap(name){
    if(!process.env.REVIEW_DIR)return
    await p.screenshot({path:path.join(process.env.REVIEW_DIR,(phone?'phone-':'desktop-')+name+'.jpg'),quality:94})
  }
  const touch=phone?await p.context().newCDPSession(p):null
  const touchEvent=(type,list)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:list})
  const press=async(extraX=0)=>{
    const r=await get('target').boundingBox()
    const x=r.x+r.width/2+extraX,y=r.y+r.height/2
    if(phone)await touchEvent('touchStart',[{x,y}])
    else{await p.mouse.move(x,y);await p.mouse.down()}
    await tick(16)
  }
  const release=async()=>phone?touchEvent('touchEnd',[]):p.mouse.up()
  const green=async(ms,success=true)=>{
    await tick(ms-16)
    assert.equal(await get('meter').getAttribute('data-green'),String(success))
    await release();assert.equal(await phase(),'fly')
  }
  try{
    assert.equal(await phase(),'cover')
    assert.equal(await p.locator('html').getAttribute('lang'),'ja')
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),size.width)
    await snap('cover')
    if(!phone){
      await click('settings')
      await get('subLanguage').selectOption('en')
      await click('done')
      await p.waitForSelector('dialog',{state:'hidden'})
      await click('read');await to('panel')
      assert.equal(await text('subtitle'),'Here it comes!')
      await tick(30000);assert.equal(await phase(),'panel')
      await click('next');await to('panel')
      assert.equal(await text('subtitle'),'Across the lane!')
      await click('prev');await to('panel')
      assert.equal(await text('subtitle'),'Here it comes!')
      await click('home')
    }
    await p.locator('[data-locale="en"]').evaluate(b=>b.click())
    assert.equal(await get('pageLanguage').inputValue(),'ja')
    await click('play');await to('panel');await snap('spread')
    await to('live')
    if(!phone){
      await click('pause')
      await tick(60000)
      assert.equal(await text('resultTitle'),'Paused')
      await click('again')
      await tick(3500);await to('miss')
      assert.equal(await text('resultBody'),'Missed the catch')
      await click('again');await to('live')
      await p.keyboard.down('ArrowLeft');await tick(330);await p.keyboard.up('ArrowLeft')
      await p.keyboard.down('Space');await tick(1400)
      await snap('catch')
      await tick(1510);await p.keyboard.up('Space')
    }else{
      await press();await tick(1450);await snap('catch')
      await tick(1510);await release()
    }
    assert.equal(await phase(),'fly')
    await to('live')
    assert.equal(await p.locator('body').getAttribute('data-beat'),'cut')
    if(!phone){
      await press(-180);await green(770,false);await to('miss')
      assert.equal(await text('resultBody'),'Off target')
      await click('again');await to('live')
      await press();await green(120,false);await to('miss')
      assert.equal(await text('resultBody'),'Released too early')
      await click('again');await to('live')
    }
    await press();await tick(740);await snap('pass')
    assert.equal(await get('meter').getAttribute('data-green'),'true')
    await release();await to('live')
    assert.match(await text('role'),/#12/)
    if(!phone){
      await press();await green(1310,false);await to('miss')
      assert.equal(await text('resultBody'),'Too much power')
      await click('again');await to('live')
      await tick(5600);await to('miss')
      assert.equal(await text('resultBody'),'Time ran out')
      await click('again');await to('live')
    }
    await press();await green(930);await tick(700);await snap('shot')
    await to('end')
    assert.equal(await text('resultTag'),'TIDE 64 – 63 ROCK')
    assert.match(await text('resultBody'),/Points 2 \/ 2.*Plays 3 \/ 3/)
    await snap('end')
    await click('closeRun')
    assert.equal(await phase(),'cover')
    await click('watch');await to('end',100,330)
    assert.equal(await text('resultBody'),'Watching · no points earned')
    assert.equal(await text('resultTitle'),'End of replay')
    await click('closeRun')
    await p.locator('[data-locale="zh"]').evaluate(b=>b.click())
    await click('read');await to('panel')
    assert.equal(await text('subtitle'),'来了！')
    assert.deepEqual(errors,[])
    console.log(phone?'PASS touch':'PASS keyboard and mouse','· score, captions, reading and unscored replay')
  }catch(e){
    console.error(await phase(),await text('resultBody'),await text('guide'),errors)
    throw e
  }finally{await p.close()}
}

;(async()=>{
  assert(fs.existsSync(file),'Build demo.html first')
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
  try{await run(browser,false);await run(browser,true)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
