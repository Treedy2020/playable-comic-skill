// Original pen-and-ink panels. All drawing coordinates use a 1440 x 810 stage.
function illustrator(canvas) {
  const W=1440, H=810, ink='#122531', paper='#fbf5e5', red='#ed4b2c'
  const skin='#f3aa75', shadow='#ab533a', mist='#9caba5', blue='#20566b'
  let g=canvas.getContext('2d',{alpha:false})
  const fonts='Arial,"Noto Sans CJK JP","Noto Sans CJK SC",sans-serif'
  const twoPI=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>x*x*(3-2*x)
  let seed=1
  function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function run(path,fill,stroke,width){
    if(fill){g.fillStyle=fill;g.fill(path)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(path)}
  }
  function p(d,fill,stroke=ink,w=5){run(new Path2D(d),fill,stroke,w)}
  function ellipse(x,y,a,b,c,stroke=null,width=2){
    const path=new Path2D();path.ellipse(x,y,a,b,0,0,twoPI);run(path,c,stroke,width)
  }
  function line(x,y,u,v,c=ink,width=4){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=width;g.strokeStyle=c;g.stroke()
  }
  function label(t,x,y,size,width,c=ink,align='center',italic=false){
    g.font=(italic?'italic ':'')+'1000 '+size+'px '+fonts
    g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y,width)
  }
  function local(x,y,scale,draw){
    g.save();g.translate(x,y);g.scale(scale,scale);draw();g.restore()
  }
  function clip(x,y,w,h,draw){
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();draw();g.restore()
  }
  function dots(color,size,r){
    const tile=document.createElement('canvas');tile.width=tile.height=size
    const t=tile.getContext('2d');t.fillStyle=color
    for(const f of [.25,.75]){
      t.beginPath();t.arc(size*f,size*f,r,0,twoPI);t.fill()
    }
    return g.createPattern(tile,'repeat')
  }
  const shade=dots('#14233350',10,1.55), pulp=dots('#25354018',8,1.1), net=dots('#fef6de66',12,1.9)
  function rays(x,y,inner,outer,n,c){
    g.save();g.translate(x,y)
    for(let i=0;i<n;i++){
      g.rotate(twoPI/n)
      const a=inner*(.86+rnd()*.9), b=outer*(.7+rnd()*.55), t=.5+rnd()**4*7
      if(b<=a)continue
      g.beginPath();g.moveTo(a,0);g.lineTo(b,-t);g.lineTo(b,t);g.closePath();g.fillStyle=c;g.fill()
    }
    g.restore()
  }
  function ball(x,y,r,turn=0){
    local(x,y,r/100,()=>{
      g.rotate(turn)
      ellipse(0,0,100,100,'#ff6a36',ink,8)
      g.save();g.beginPath();g.arc(0,0,99,0,twoPI);g.clip()
      p('M-104 6Q-55 93 31 47T83-79L155 88 -64 145Z','#cb3622',null)
      p('M-93 0Q-72-102 53-91Q-33-76-93 0','#ffbd78',null)
      box(-101,-101,202,202,shade)
      p('M-113 -26Q-14 -15 112 41M-19 -109Q36 -4 4 112M-80 -92C-92 -27 25 9 -95 93M92 -90C-2 -44 65 75 91 71',null,ink,6)
      g.restore()
    })
  }

  // A single follow-through, seen from behind. Separate ink shadows keep
  // the elbow, palm, wrist tape, number and folds clear against the sun.
  function shooter(n,team) {
    g.save();g.transform(1,0,.48,1,-236,0)
    p('M869 517Q833 453 825 387L806 221L789 180L792 158L766 114Q763 103 772 104L804 142L796 82Q799 70 807 84L827 138L834 80Q841 66 844 86L845 145L858 102Q867 92 867 110L859 163L877 142Q889 140 882 160L857 204L854 228L896 351L967 444Z',skin,ink,8)
    p('M858 168L834 215L872 357L848 391L875 496L947 441L892 344L853 222Z',shadow,null)
    p('M815 166L835 174L847 196M797 156L814 174L818 193M838 283L855 348L849 380',null,ink,4)
    p('M818 259L866 243L889 308L825 327Z',paper,ink,7)
    p('M826 313L878 296M821 302L880 285',null,ink,3)
    g.restore()
    p('M1014 513Q1107 468 1135 365Q1188 294 1197 218L1220 123L1255 134L1281 156Q1293 162 1290 148L1274 123L1295 134Q1307 133 1297 121L1279 102L1305 115Q1317 114 1308 103L1261 68L1205 58Q1184 49 1166 77L1158 105L1133 131Q1131 149 1150 135L1173 122Q1161 165 1134 218L1091 301Q1042 335 975 386Z',skin,ink,9)
    p('M1024 457L1106 345L1150 307L1177 230L1194 130L1219 91L1248 105L1276 136L1256 135L1227 126L1207 214Q1195 291 1142 370Q1111 478 1014 515Z',shadow,null)
    p('M1180 108L1206 91L1262 108L1274 124M1215 75L1265 90L1280 103M1172 152L1183 121M1127 276Q1148 243 1155 197M1056 416Q1125 348 1126 323M1140 338L1169 295',null,ink,4)
    p('M1162 148L1210 158L1195 224L1134 205Z',paper,ink,7)
    p('M1154 161L1205 174M1141 193L1199 208',null,ink,3)
    p('M1036 343Q1098 313 1111 288L1131 316L1092 366L1064 438L972 484Z',shade,null)
    p('M856 363L816 337L818 295L780 246L865 193L937 243L926 308L941 347L1001 387L922 457L838 420Z',skin,ink,8)
    p('M828 291L921 280L914 352L967 384L876 431L849 403L866 350Z',shadow,null)
    p('M816 304L787 294L799 282L772 264L786 247L760 244L785 221L764 214L807 206L801 186L842 190L836 174L873 187L890 171L900 193L932 190L920 204L949 221L936 226L947 260L928 279L920 317L902 305L888 326L870 315L851 331L833 307L827 323Z',ink,ink,6)
    p('M783 233L822 201L814 216L856 193L837 217L895 205L855 227L814 232L804 253L806 231Z',blue,null)
    p('M927 274Q950 253 947 288Q945 316 919 318',skin,ink,6)
    p('M922 297L935 281L935 296M872 325L876 344L931 379',null,ink,4)
    p('M859 350L791 391L778 431Q733 453 728 581L709 664L727 674L696 722L683 838L1063 838L1065 771L1040 742L1055 698L1041 605L1047 551Q982 493 1051 337L994 358L944 371Q913 430 859 350Z',ink,ink,11)
    p('M848 363Q903 455 973 366L996 359Q930 484 828 376ZM805 384Q833 460 742 587L747 552Q805 446 785 396ZM1045 341Q958 498 1045 552L1042 575Q916 503 1024 349Z',paper,null)
    p('M839 367Q910 466 981 365M796 391Q815 460 741 572M1031 346Q940 498 1048 566',null,red,5)
    p('M764 581L794 507L853 458L795 549L772 618L847 578L741 665ZM1042 605L982 514L1011 608L966 573L1028 709L944 689L1051 765L1020 707L1035 699Z',blue,null)
    p('M744 696L850 690L779 711L721 778L757 756L713 830L683 826L704 733ZM1031 781L973 727L1049 769L1068 836L1010 841L973 793Z',blue,null)
    g.save();g.translate(897,540);g.rotate(-.082);g.transform(1,0,-.07,1,0,0)
    label(Array.from(team).join(' '),0,-39,49,186,paper)
    g.font='1000 207px Arial,sans-serif';g.textAlign='center';g.lineWidth=12;g.strokeStyle=red
    g.strokeText(n,-2,92,215)
    label(n,-2,92,207,215,paper)
    g.restore()
    p('M718 803L842 750L807 780L924 753L856 794L982 780L937 818L707 855Z',ink,null)
  }
  function cover(s,lang) {
    seed=711
    box(0,0,W,H,paper);box(0,0,W,H,pulp)
    p('M479 810L1138 0H1440V810Z',ink,null)
    ellipse(1082,407,455,455,red)
    ellipse(1082,407,455,455,shade)
    rays(1088,333,296,950,125,'#fbf5e5ac')
    p('M0 0H711L607 319L746 243L612 607L0 780Z',paper,null)
    p('M0 0H711L607 319L746 243L612 607L0 780Z',pulp,null)
    for(let i=0;i<30;i++){
      const y=500+rnd()*460
      line(1440,y,1300-rnd()*250,y+90+rnd()*120,paper,1+rnd()*6)
    }
    ball(1371,-2,125,-.49)
    shooter(s.beats.at(-1).actor,s.teams[0])
    g.save();g.translate(74,95);g.transform(1,-.044,-.135,1,0,0)
    box(8,-19,218,47,ink)
    label('GAME  /  01',117,6,26,188,paper)
    label('FINAL POSSESSION',253,5,24,285,ink,'left')
    const title=s.title[lang],a=title.trim().split(/\s+/)
    const mid=Math.ceil(Array.from(title).length/2)
    const parts=a.length>1?[a.slice(0,Math.ceil(a.length/2)).join(' '),a.slice(Math.ceil(a.length/2)).join(' ')]:[Array.from(title).slice(0,mid).join(''),Array.from(title).slice(mid).join('')]
    const latin=lang==='en'
    label(parts[0].toUpperCase(),20,176,latin?237:222,572,ink,'left')
    label(parts[1].toUpperCase(),17,415,latin?209:255,600,red,'left')
    g.restore()
    p('M42 653L614 617L543 624L664 623L77 662Z',ink,null)
    box(60,690,529,80,ink)
    label(s.teams[0],143,730,34,128,paper)
    label(s.score.join(' – '),322,733,55,202,paper,'center',true)
    label(s.teams[1],503,730,34,128,paper)
    g.save();g.translate(1388,740);g.rotate(-Math.PI*.5)
    box(-16,-19,315,38,ink)
    label('P L A Y A B L E   C O M I C',0,0,19,283,paper,'left')
    g.restore()
    box(0,0,W,H,pulp)
  }

  // COURT. The ball and hands stay independent of the printed spread.
  // Rasterize the stationary bleachers once per camera. Keep only one
  // backdrop so long stories do not retain a canvas for every page.
  const backdrop=document.createElement('canvas')
  backdrop.width=W;backdrop.height=H
  let cameraX=null
  function arena(vx){
    if(vx!==cameraX){
      const live=g
      g=backdrop.getContext('2d',{alpha:false})
      g.lineJoin='round'
      try{drawArena(vx);cameraX=vx}
      finally{g=live}
    }
    g.drawImage(backdrop,0,0)
    seed=100+Math.round(vx)
  }
  function drawArena(vx){
    seed=90210
    box(0,0,W,H,paper)
    box(0,0,W,418,ink)
    for(let i=0;i<15;i++)line(i*194-640,0,vx,478,'#2c4752',11)
    for(let i=0;i<5;i++){
      const x=100+i*310
      p('M'+(x-80)+' 52 h208 l-24 59 h-153 Z','#445a60',ink,6)
      for(let k=0;k<5;k++)ellipse(x-54+k*37,81,12,14,paper)
    }
    line(0,142,W,142,paper,6)
    for(let row=0;row<5;row++){
      const y=198+row*41
      for(let i=0;i<45;i++){
        const x=i*34+rnd()*11-8,f=rnd()
        const c=f<.26?'#a2aaa1':f<.34?'#b74832':f<.65?'#314d56':'#607177'
        ellipse(x,y+rnd()*7,19,21,c,ink,3)
        ellipse(x+2,y-20+rnd()*6,10,13,c,ink,3)
        if(f<.14)line(x+8,y,x+16,y-42,c,6)
      }
      line(0,y+11,W,y+11,ink,6)
    }
    box(0,390,W,102,ink);box(0,396,W,5,mist)
    for(let i=0;i<6;i++){
      box(i*252+12,410,239,70,i%3===1?red:blue)
      for(let k=0;k<4;k++)line(i*252+35+28*k,466,i*252+61+28*k,424,paper,14)
      label('III',i*252+188,447,36,68,paper)
    }
    for(let i=-9;i<=9;i++){
      const x=vx+i*405
      line(vx+(x-vx)*.125,492,x,810,'#c4bda5',3)
    }
    for(let i=0;i<75;i++){
      const x=rnd()*1440,y=510+rnd()*310
      line(x,y,x+10+rnd()*115,y,'#c1b9a3',1.5)
    }
    p('M'+(vx-120)+' 498 l-220 171 h680 l-222 -171Z','#ecb58b',ink,5)
    ellipse(vx,669,341,51,null,ink,6)
    ellipse(vx,523,697,225,null,ink,8)
    box(0,0,W,H,pulp)
  }
  function ring(x,y,r,shake=0){
    local(x,y,r,()=>{
      p('M-32 -115L-26 259H26L32 -115Z',ink)
      p('M-184 -186H184L156 -8H-156Z',paper,ink,10)
      p('M-155 -166H154L137 -27H-137Z',mist,ink,5)
      p('M-72 -112H72V-20H-72Z',null,paper,10)
      p('M-155 -166H130L-50 -27H-137Z',net,null)
      g.save();g.transform(1,0,.23*shake,1+.25*shake,0,0)
      for(let i=-4;i<=4;i++){
        const xx=i*17
        line(xx,3,xx*.59,88,paper,5)
        if(i<4)line(xx,5,(xx+17)*.59,88,paper,3)
      }
      ellipse(0,88,41,7,null,paper,4)
      g.restore()
      ellipse(0,0,73,13,null,ink,16);ellipse(0,0,73,13,null,red,9)
    })
  }
  function athlete(x,y,scale,n,defender=false,bend=0){
    local(x,y,scale,()=>{
      ellipse(0,244,139,15,'#12253148')
      const team=defender?paper:blue, stripe=defender?red:paper
      for(const sign of [-1,1]){
        g.save();g.scale(sign,1)
        p('M2 67Q65 61 76 110L98 146L82 217L51 219L53 155L3 129Z',skin,ink,7)
        p('M57 158L92 142L76 211H66Z',shadow,null)
        p('M46 205L83 202L91 220L124 230L126 243H48L42 230Z',paper,ink,6)
        p('M51 220L83 237L116 230L123 238L54 239Z',red,null)
        p('M-8 58L63 50L91 125L30 139L-6 100Z',team)
        line(42,128,83,118,stripe,6)
        g.restore()
      }
      g.translate(bend*6,6*bend)
      for(const side of [-1,1]){
        g.save();g.scale(side,1)
        g.translate(46,-47)
        g.rotate(defender?-.77+bend*.15:side*.16+bend*.075)
        p('M-20 -2Q18-30 33 8L69 49L39 87L-10 40Z',skin,ink,7)
        p('M38 79L53 60L19 32L2 12L-7 34Z',shadow,null)
        p('M35 76Q25 71 32 54L70 5L66 -15L71 -22L79 -15L86 -42Q92 -46 94 -40L92 -18L103 -32Q112 -35 110 -23L100 -8L113 -12L111 -3L92 17L66 72Q50 89 35 76Z',skin,ink,6)
        p('M51 20L73 41L84 25L63 4Z',paper,ink,4)
        g.restore()
      }
      p('M-22 -84L-64 -62L-47 22L-62 66Q3 85 70 61L53 11L68 -65L29 -85Z',team,ink,7)
      p('M-56 -55L-34 13L-52 60L-12 61L-32 42L-15 8ZM47 -55L29 15L49 34L34 51L62 57Z',defender?shade:ink,null)
      p('M-34 -81Q-5 -35 34 -81',null,stripe,6)
      label(n,1,6,78,82,defender?ink:paper,'center',true)
      p('M-24 -131L-16 -75L1 -63L19 -80L27 -130Z',shadow,ink,5)
      p('M-29 -143L-30 -108L-15 -89L10 -78L31 -103L32 -139L11 -157Z',skin,ink,5)
      p('M-25 -113L-33 -119L-39 -142L-30 -137L-35 -154L-18 -151L-9 -169L0 -161L18 -169L14 -157L42 -156L31 -147L39 -138L32 -120L19 -140L11 -130L-3 -137L-21 -130Z',ink,ink,3)
      p('M-17 -118L-3 -113M7 -114L22 -119M4 -109L8 -100H1M-4 -95L12 -94',null,ink,3)
      ellipse(-7,-110,2,2,ink);ellipse(15,-110,2,2,ink)
    })
  }
  function palm(x,y,s,side,angle){
    g.save();g.translate(x,y);g.scale(s*side,s);g.rotate(angle)
    p('M-94 298L-51 73Q-96 31-85-32L-102-88Q-99-101-89-97L-67-55L-75-142Q-72-162-59-154L-38-77L-44-180Q-32-198-24-180L-6-84L5-165Q19-181 25-161L23-47L44-11L81-57Q104-64 93-42L72 1L51 57L50 83L98 300Z',skin,ink,7)
    p('M-61 276L-26 77L-68 24L-81-27L-51 3L-15 16L1 45L44 14L28 65L40 100L77 264Z',shadow,null)
    p('M-57 88L59 81L71 151L-72 165Z',paper,ink,7)
    p('M-63 103L61 97M-68 148L64 137',null,red,7)
    p('M-44-51L-10-21L23-29M-4-85L-2-49M-31-58L-29-83M7 23L23-19L49-3M-43 54L-66 27',null,ink,4)
    g.restore()
  }
  function location(b){return [b.target[0]*W,b.target[1]*H]}
  function inbound(b,u){
    const [tx,ty]=location(b),start=tx<W*.5?W*.73:W*.27
    return [start+(tx-start)*u,365+(ty-365)*u-151*4*u*(1-u),22+82*u*u]
  }
  function court(b,t,travel,launch,win,offset,low){
    const [x,y]=location(b),isCatch=b.kind==='catch',pass=b.kind==='pass'
    const u=clamp(travel),f=clamp(launch),bob=low?0:Math.sin(t*.004)
    const vx=pass?690:b.kind==='shoot'?x:760
    arena(vx)
    if(b.kind==='shoot'){
      ring(x,y,1.16,win?Math.sin(clamp((f-.84)*6.5)*Math.PI):0)
      athlete(x<700?1090:300,480,1.05,5,true,bob)
    }else if(pass){
      ring(vx,260,.75)
      athlete(x<720?1002:407,482,1.1,3,true,bob)
      athlete(x,y,.99,b.to,false,bob)
    }else{
      ring(vx,242,.75)
      athlete(x<W/2?W*.73:W*.27,380,.81,b.from,false,bob)
      athlete(x<W/2?185:1245,475,1.16,5,true,bob)
    }
    if(isCatch){
      if(launch<0){
        for(let k=1;k<18;k++){
          const [a,bY]=inbound(b,u+(1-u)*k/18)
          ellipse(a,bY,4,4,ink,paper,1)
        }
      }
      const pos=inbound(b,u),q=launch<0?0:smooth(clamp(f*2.1))
      const bx=pos[0]+(win?720-pos[0]:90)*q,by=pos[1]+(win?644-pos[1]:450)*q
      ball(bx,by,pos[2]+q*24,4*u+.2*q)
      for(const side of [-1,1]){
        const hx=(x+(720-x)*q)+side*(150-36*q),hy=y+295-220*u+q*(645-y)
        palm(hx,hy,.83,side*-1,.10+.25*q)
      }
    }else{
      const a=pass?.70:.85,v=clamp(f/a),err=win?[0,0]:offset
      const bx=720+(x+err[0]-720)*v, by=665+(y+err[1]-665)*v-(pass?64:204)*4*v*(1-v)+clamp((f-a)/(1-a))*(pass?18:165)
      const radius=128-(pass?87:90)*v
      const rising=smooth(clamp(f*5))
      for(const side of [-1,1])palm(720+side*(136+42*rising),725-105*rising,.94,-side,.10+rising*.56)
      ball(bx,by,radius,f*7+.5)
      if(!pass&&win&&v>.9){
        g.beginPath();g.ellipse(x,y,85,15,0,0,Math.PI);g.strokeStyle=red;g.lineWidth=10;g.stroke()
      }
    }
    if(!low&&launch>=0&&f<.33)rays(x,y,305,1370,73,'#122531a8')
  }

  function sidePanel(x,w,b,lang) {
    const center=x+w/2
    clip(x,49,w,392,()=>{
      box(x,49,w,392,ink)
      rays(center,212,98,890,91,paper)
      ball(center-w*.15,241,181,-.3)
      p('M'+(center-80)+' 164 l42 -42 -133 -37Z',paper,ink,7)
      ellipse(center,146,w*.448,83,paper,ink,7)
      label(b.line[lang],center,143,53,w*.78)
    })
    clip(x,458,w,303,()=>{
      box(x,458,w,303,red);box(x,458,w,303,shade)
      for(let i=0;i<35;i++){
        const a=482+i*10
        line(x,a,center+w*.23,a-60,paper,rnd()*3)
      }
      local(center-64,1092,3.36,()=>athlete(0,0,1,b.actor))
      box(center+18,670,w*.43,76,ink)
      label('#'+b.actor,center+18+w*.216,708,52,w*.4,paper,'center',true)
    })
    for(const [y,h] of [[49,392],[458,303]]){
      g.lineWidth=8;g.strokeStyle=ink;g.strokeRect(x,y,w,h)
    }
  }
  function spread(b,lang,image) {
    seed=b.page
    box(0,0,W,H,paper)
    if(image?.naturalWidth){
      const ratio=Math.min(W/image.naturalWidth,H/image.naturalHeight)
      const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio
      g.drawImage(image,(W-w)/2,(H-h)/2,w,h)
    }else{
      const [x,,w]=b.panel
      if(x>=.24)sidePanel(40,x*W-66,b,lang)
      if(x+w<=.76)sidePanel((x+w)*W+26,W*(1-x-w)-66,b,lang)
      const valley=g.createLinearGradient(W*.47,0,W*.53,0)
      valley.addColorStop(0,'#131d2600');valley.addColorStop(.5,'#131d2633');valley.addColorStop(1,'#131d2600')
      box(W*.47,0,W*.06,H,valley)
      label(String(b.page).padStart(2,'0'),W-57,H-22,22,85)
      label(String(b.page+1).padStart(2,'0'),57,H-22,22,85)
    }
  }
  function panelRect(b,image){
    const [x,y,w,h]=b.panel
    if(!image?.naturalWidth)return [x*W,y*H,w*W,h*H]
    const k=Math.min(W/image.naturalWidth,H/image.naturalHeight)
    const u=image.naturalWidth*k,v=image.naturalHeight*k
    return [(W-u)*.5+x*u,(H-v)*.5+y*v,w*u,h*v]
  }
  function reading(b,lang,image,zoom,t,low){
    const z=low?0:smooth(clamp(zoom))
    spread(b,lang,image)
    const [x,y,w,h]=panelRect(b,image)
    const left=x*(1-z),top=y*(1-z),vw=w+z*(W-w),vh=h+z*(H-h)
    if(!image?.naturalWidth||z>0){
      clip(left,top,vw,vh,()=>{
        const u=Math.max(vw/W,vh/H)
        g.translate(left+(vw-u*W)*b.target[0],top+(vh-u*H)*b.target[1])
        g.scale(u,u)
        court(b,t,0,-1,true,[0,0],low)
        if(!low&&z<.8){
          g.globalAlpha=1-z
          rays(b.target[0]*W,b.target[1]*H,244,1260,88,'#12253182')
        }
      })
    }
    if(z<.96){
      g.strokeStyle=ink;g.lineWidth=9;g.strokeRect(left,top,vw,vh)
      const wTag=Math.min(150,vw*.45)
      box(left+6,top+6,wTag,49,red)
      label('▶  '+b.clock,left+6+wTag/2,top+31,26,wTag*.9,paper)
    }
  }
  function turn(old,progress,backward){
    if(progress>=1||!old)return
    const k=smooth(clamp(progress)),n=old.leaves
    g.save()
    if(backward){g.translate(W,0);g.scale(-1,1)}
    const x=W*k,dx=168*Math.sin(Math.PI*k)
    for(let leaf=n-1;leaf>0;leaf--){
      const edge=x-leaf*dx*.57
      box(edge,0,dx*.68,H,leaf%2?'#dfd8c9':paper)
      box(edge+5,0,3,H,ink)
      box(edge+18,0,dx*.3,H,shade)
    }
    clip(x,0,W-x,H,()=>{
      if(backward){g.translate(W,0);g.scale(-1,1)}
      g.drawImage(old,0,0,W,H)
    })
    if(dx>0){
      const shade=g.createLinearGradient(x-dx*1.7,0,x+dx*.36,0)
      for(const [stop,c] of [[0,'#13242c00'],[.35,'#13242c70'],[.36,'#cabfa9'],[.63,paper],[.82,'#b7ab99'],[.825,'#1424345c'],[1,'#14243400']])shade.addColorStop(stop,c)
      box(x-dx*1.7,0,dx*2.06,H,shade)
    }
    g.restore()
  }
  function snapshot(){
    const image=document.createElement('canvas')
    image.width=W;image.height=H
    image.getContext('2d').drawImage(canvas,0,0)
    return image
  }
  function action(b,t,travel,launch,win,offset,low){
    g.save()
    if(launch>0&&launch<.38&&!low){
      const k=Math.sin(Math.PI*launch/.38)
      g.translate(-11*k,-5*k);g.scale(1+.015*k,1+.015*k)
    }
    court(b,t,travel,launch,win,offset,low)
    g.restore()
  }
  g.lineJoin='round'
  return {cover,reading,action,snapshot,turn,inbound}
}
