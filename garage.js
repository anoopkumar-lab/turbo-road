/* Cars, career, seasons, achievements. Everything here is data plus the rules for earning it. */
const PAINT=['#d3122c','#0f5fd6','#f2b600','#0f8f5a','#e9ebee','#23262e','#f06a14','#6a35c2'];
const CARS=[
 {id:'pip',n:'Pip',cls:'gt',k:'hatch',top:67,acc:13,lat:28.5,price:0},
 {id:'bolt',n:'Bolt',cls:'gt',k:'gt',top:75,acc:16,lat:31.5,price:18000},
 {id:'titan',n:'Titan',cls:'gt',k:'muscle',top:81,acc:16.5,lat:28,price:28000},
 {id:'comet',n:'Comet',cls:'gt',k:'hyper',top:83,acc:16.5,lat:33,price:56000},
 {id:'vortex',n:'Vortex',cls:'gt',k:'proto',top:88,acc:18,lat:37,price:130000},
 {id:'arrowj',n:'Arrow Junior',cls:'formula',k:'formula',top:74,acc:14.5,lat:34,price:22000},
 {id:'arrow',n:'Arrow',cls:'formula',k:'formula',top:85,acc:17,lat:39,price:78000},
 {id:'arrowx',n:'Arrow X',cls:'formula',k:'formula',top:91,acc:19,lat:43,price:190000},
 {id:'scout',n:'Scout',cls:'rally',k:'hatch',top:63,acc:13.5,lat:29.5,price:16000},
 {id:'kodiak',n:'Kodiak',cls:'rally',k:'muscle',top:70,acc:15.5,lat:32,price:48000},
 {id:'fox',n:'Dune Fox',cls:'rally',k:'gt',top:76,acc:17.5,lat:35,price:115000},
 {id:'thunder88',n:'Thunder 88',cls:'stock',k:'stock',top:84,acc:14.5,lat:33.5,price:30000},
 {id:'outlaw',n:'Outlaw',cls:'stock',k:'stock',top:89,acc:16,lat:36,price:95000}];
const CAR=Object.fromEntries(CARS.map(c=>[c.id,c]));
const CLS={gt:'Sports car',formula:'Formula',rally:'Rally',stock:'Stock car'};
const REF={gt:[75,16,31.5],formula:[85,17,39],rally:[68,15,31.5],stock:[85,14.8,34]};
const UPS=[['e','Engine','More top speed'],['g','Gearbox','Quicker pick-up'],['t','Tyres','More grip'],['n','Nitro','Longer boosts']],UPMAX=5;
const upCost=(c,l)=>Math.round((1500+c.price*.07)*(1+l*.75)/100)*100;
const tuned=(c,u={})=>({...c,top:c.top*(1+.013*(u.e||0)),acc:c.acc*(1+.045*(u.g||0)),lat:c.lat*(1+.024*(u.t||0)),nx:1+.12*(u.n||0)});
const DRIVERS=[['Zara','#f06a14'],['Leo','#6a35c2'],['Mina','#e9ebee'],['Kofi','#0fa39c'],['Ines','#e23a8a'],['Taro','#2a2f3a'],['Ruby','#86b81f'],['Arjun','#ff8a1c'],['Freya','#7ec4ef'],['Mateo','#b3202a'],['Noor','#1f7a5c'],['Dex','#c9b037'],['Lina','#9a5cd6'],['Omar','#3f5f8a'],['Sofia','#d96f6f']];

/* ---------- career: five chapters, each ending in a duel for the rival's car ----------
   event: [name, type, track, laps, class, rival power, rivals, bonus goal, pay, weather, time] */
const CHAPTERS=[
 {n:'Rookie Cup',need:0,intro:'A borrowed hatchback, a phone number for a mechanic, and seven drivers who don\'t know your name yet.',boss:['Leo','You drive like you\'re late for school. Beat me and the Bolt is yours.','bolt'],ev:[
  ['First Light','race','bay',1,'gt',.8,5,['speed',220],1500,'clear','dawn'],['Learn to Slide','drift','canyon',60,'gt',1,0,['clean',2],1200,'clear','sunset'],['Harbour Sprint','race','lights',4,'gt',.8,7,['pass',4],1800,'clear','night'],['Against the Clock','trial','alp',1,'gt',.8,0,['clean',0],1500,'cloudy','day'],['Rush Hour','rush','city',0,'gt',1,0,['close',8],1600,'rain','night'],['Leo\'s Challenge','duel','canyon',2,'gt',.87,1,['clean',2],4000,'clear','sunset']]},
 {n:'Dirt and Glory',need:9,intro:'A rally team is one driver short. The car has mud in places mud shouldn\'t be.',boss:['Freya','Snow is where I grew up. Try to keep my tail lights in sight.','kodiak'],ev:[
  ['Shakedown','stage','highland',1,'rally',.84,7,['clean',4],2500,'cloudy','day'],['Mud Season','race','summit',1,'rally',.85,7,['drift',12],3000,'rain','day'],['Last Car Standing','elim','bay',0,'gt',.92,7,['lead',15],3000,'overcast','day'],['White Out','stage','winter',1,'rally',.87,7,['clean',4],3200,'snow','dawn'],['Dust Devils','race','raid',1,'rally',.89,7,['air',3],3400,'clear','sunset'],['Freya\'s Mountain','duel','winter',1,'rally',.93,1,['drift',10],7000,'snow','dawn']]},
 {n:'Thunder Season',need:20,intro:'Forty tonnes of cars, three metres apart, at 300 km/h. The stock car series wants new blood.',boss:['Dex','Nobody has out-drafted me on this oval in six years.','outlaw'],ev:[
  ['Pack Animal','race','thunder',5,'stock',.93,13,['pass',8],4500,'clear','day'],['Short Fuse','race','lights',8,'stock',.94,11,['clean',4],4800,'clear','night'],['Copper Rush','elim','copper',0,'stock',.95,11,['lead',20],5000,'clear','sunset'],['Storm Warning','race','city',2,'gt',1,7,['speed',290],5200,'storm','night'],['The Long Haul','endure','highland',3,'rally',.95,7,['clean',10],8000,'cloudy','day'],['Dex\'s Oval','duel','thunder',4,'stock',1,1,['lead',30],12000,'clear','sunset']]},
 {n:'Road to the Grid',need:33,intro:'The call every driver waits for. A junior formula seat, real circuits, and no second chances in qualifying.',boss:['Ines','Monaco belongs to people who never blink.','arrow'],ev:[
  ['Junior Test','trial','silverstone',1,'formula',.88,0,['clean',1],6000,'clear','day'],['Temple of Speed','race','monza',2,'formula',.92,9,['speed',280],8000,'clear','day'],['Ardennes Rain','race','spa',1,'formula',.94,9,['clean',2],9000,'rain','day'],['Dunes','race','zandvoort',2,'formula',.95,9,['pass',5],9000,'cloudy','day'],['Desert Lights','race','bahrain',2,'formula',.96,9,['lead',25],9500,'clear','night'],['Ines at Monaco','duel','monaco',2,'formula',.99,1,['clean',3],20000,'clear','sunset']]},
 {n:'World Class',need:47,intro:'Every discipline. Every rival. One trophy with your name spelled right.',boss:['Zara','I\'ve been waiting for someone worth racing.','vortex'],ev:[
  ['Anticlockwise','race','interlagos',3,'formula',1,9,['pass',6],14000,'storm','day'],['Summit Endurance','endure','summit',3,'rally',1.02,9,['clean',12],20000,'cloudy','day'],['Super Speedway','race','thunder',8,'stock',1.02,15,['lead',40],16000,'clear','night'],['Texas Heat','race','austin',2,'formula',1.03,9,['speed',315],16000,'clear','sunset'],['Marina Bay','race','singapore',2,'formula',1.05,9,['clean',3],18000,'rain','night'],['Zara, One Last Lap','duel','spa',2,'formula',1.09,1,['lead',45],50000,'overcast','dawn']]}];
const GOAL={clean:v=>v?`Hit walls or cars at most ${v} times`:'Hit nothing at all',drift:v=>`Drift for ${v} seconds in total`,speed:v=>`Reach ${v} km/h`,lead:v=>`Lead for ${v} seconds`,pass:v=>`Overtake ${v} cars`,close:v=>`Make ${v} close passes`,air:v=>`Get airborne ${v} times`};
const TYPE={race:'Race',duel:'Duel',stage:'Rally stage',endure:'Endurance',trial:'Time trial',rush:'Traffic rush',drift:'Drift',elim:'Knockout',gp:'Grand prix'};
const SEASONS=[
 {id:'f',n:'Formula World Season',cls:'formula',p:1,laps:2,type:'gp',need:33,prize:60000,r:['bahrain','monaco','spielberg','silverstone','spa','zandvoort','monza','singapore','austin','interlagos']},
 {id:'r',n:'Rally World Season',cls:'rally',p:.95,laps:1,type:'stage',need:9,prize:25000,r:['winter','raid','highland','summit','raid','winter']},
 {id:'s',n:'Stock Car Series',cls:'stock',p:.97,laps:6,type:'race',need:20,prize:35000,r:['thunder','lights','copper','thunder','copper','lights']}];
const PTS=[25,18,15,12,10,8,6,4,2,1];

const ACH=[
 ['first','Off the line','Finish your first race',s=>s.races>=1],['win1','Top step','Win a race',s=>s.wins>=1],['win10','Regular winner','Win 10 races',s=>s.wins>=10],['win50','Dynasty','Win 50 races',s=>s.wins>=50],
 ['clean','Not a scratch','Win without touching anything',(s,r)=>r&&r.win&&r.hits===0],['last','Back to front','Win after starting last against 7 or more',(s,r)=>r&&r.win&&r.n>=7&&r.last&&r.type!=='stage'],['speed300','Three hundred','Reach 300 km/h',s=>s.top>=300],['speed350','Slipstream missile','Reach 350 km/h',s=>s.top>=350],
 ['drift10','Sideways','Hold one drift for 5 seconds',s=>s.bestDrift>=5],['drift300','Tyre merchant','Drift for 5 minutes in total',s=>s.drift>=300],['air','Four wheels up','Get airborne 10 times',s=>s.air>=10],['rain','Rainmaster','Win in the rain or a storm',(s,r)=>r&&r.win&&r.wet],['night','Night shift','Win after dark',(s,r)=>r&&r.win&&r.night],['snow','Cold hands','Win in snowfall',(s,r)=>r&&r.win&&r.wx==='snow'],
 ['full','All of it','Use a full tank of nitro in one go',s=>s.full>=1],['pass100','Excuse me','Overtake 100 cars',s=>s.pass>=100],['km100','Hundred club','Drive 100 km',s=>s.km>=100],['km500','Road trip','Drive 500 km',s=>s.km>=500],
 ['rush10','Commuter','Score 8,000 in traffic rush',s=>s.rush>=8000],['monaco','Principality','Win at Monaco',(s,r)=>r&&r.win&&r.track==='monaco'],['spa','Flat through','Win at Spa-Francorchamps',(s,r)=>r&&r.win&&r.track==='spa'],['monza','Cathedral','Win at Monza',(s,r)=>r&&r.win&&r.track==='monza'],['tour','World tour','Race on every real circuit',s=>TRACKS.filter(t=>t.g==='gp').every(t=>s.tracks[t.id])],['oval','Turn left','Win on every oval',s=>TRACKS.filter(t=>t.g==='oval').every(t=>s.won[t.id])],
 ['stage','Pace notes','Win a rally stage',(s,r)=>r&&r.win&&r.type==='stage'],['endure','Long distance','Win an endurance race',(s,r)=>r&&r.win&&r.type==='endure'],['car5','Collector','Own 5 cars',()=>Object.keys(ME.cars).length>=5],['carall','Full garage','Own every car',()=>Object.keys(ME.cars).length>=CARS.length],['max','Nothing left to bolt on','Fully upgrade a car',()=>Object.values(ME.cars).some(c=>UPS.every(u=>(c.up[u[0]]||0)>=UPMAX))],['champ','Champion','Win a season',()=>(ME.titles||0)>=1],['boss3','Giant killer','Beat 3 rivals in duels',()=>CHAPTERS.filter((c,i)=>(ME.ev[i+'-5']||0)>=2).length>=3],['legend','Turbo legend','Beat Zara',()=>(ME.ev['4-5']||0)>=2]];
const OFFERS=[['KITE TYRES','podium',3,'Finish in the top three in 3 events',4000],['VOLTA','win',2,'Win 2 events',4500],['APEX OIL','km',25,'Drive 25 km',3000],['ZEPHYR','drift',45,'Drift for 45 seconds',3000],['NOVA','pass',20,'Overtake 20 cars',3500],['TURBO','cleanr',2,'Finish 2 events with 2 bumps or fewer',4500]];

const ME=Object.assign({cr:2500,xp:0,cars:{pip:{up:{},col:2}},car:'pip',ev:{},ach:{},st:{},titles:0,sea:{},con:null,conN:0,day:''},store.get('career',{}));
ME.st=Object.assign({races:0,wins:0,podium:0,km:0,drift:0,bestDrift:0,top:0,pass:0,cleanr:0,air:0,rush:0,full:0,tracks:{},won:{}},ME.st);
ME.won3=ME.won3||{};
/* earned stars are gold, the rest are unlit */
const star=on=>`<s${on?'':' class="no"'}>★</s>`,starRow=n=>`<span class="sr" role="img" aria-label="${n} of 3 stars">${[0,1,2].map(i=>star(i<n)).join('')}</span>`;
/* which of an event's three stars are earned; older saves only kept the count */
const starsOf=id=>{const n=ME.ev[id]||0,w=ME.won3[id];return w&&w[0]+w[1]+w[2]===n?w:[n>0,n>1,n>2]};
const saveMe=()=>store.set('career',ME);
const stars=()=>Object.values(ME.ev).reduce((a,b)=>a+b,0),lvlOf=x=>1+Math.floor(Math.sqrt(x/250)),lvlXp=l=>(l-1)**2*250;
const TITLES=['Learner','Rookie','Club racer','Contender','Podium regular','Pro','Star driver','Ace','Champion','Legend'];
const titleOf=l=>TITLES[Math.min(TITLES.length-1,Math.floor((l-1)/3))];
const bestCar=cls=>Object.keys(ME.cars).filter(i=>CAR[i].cls===cls).sort((a,b)=>CAR[b].price-CAR[a].price)[0];
const loaner={rally:'scout',formula:'arrowj',stock:'thunder88',gt:'pip'};
function offers(){const r=rng(ME.conN*77+5),a=OFFERS.slice();return[0,1,2].map(()=>a.splice(r()*a.length|0,1)[0])}
function daily(){const d=new Date(),k=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),r=rng(d.getFullYear()*372+d.getMonth()*31+d.getDate()),g=['road','gp','oval','rally'][r()*4|0],L=TRACKS.filter(t=>t.g===g),T=L[r()*L.length|0],cls={road:'gt',gp:'formula',oval:'stock',rally:'rally'}[g];
 return{key:k,T,cls,type:g==='rally'?'stage':r()<.3&&g!=='gp'?'elim':'race',wx:rollWeather(T,r),time:rollTime(T,r),laps:g==='oval'?5:g==='road'?2:1,p:.92+r()*.1,pay:3500}}

/* after any event: update records, pay, stars, contracts, achievements. Returns lines to show. */
function settle(res,ctx){const s=ME.st,out=[];s.races++;s.km+=res.km;s.drift+=res.drift;s.bestDrift=Math.max(s.bestDrift,res.bestDrift);s.top=Math.max(s.top,res.top);s.pass+=res.pass;s.air+=res.air;s.full+=res.full;s.tracks[res.track]=1;if(res.win){s.wins++;s.won[res.track]=1}if(res.place&&res.place<=3)s.podium++;if(res.hits<=2)s.cleanr++;if(res.type==='rush')s.rush=Math.max(s.rush,res.score);
 let xp=Math.round(40+res.km*12+(res.win?90:res.place<=3?50:0)),cr=0;
 if(ctx&&ctx.ev){const e=ctx.ev,had=ME.ev[ctx.id]||0,n=(res.ok?1:0)+(res.win?1:0)+(res.goal&&res.ok?1:0),got=Math.max(had,n);cr=Math.round(e[8]*(res.win?1:res.ok?.6:.15)*(had>=2?.4:1)/10)*10;if(n>=had)ME.won3[ctx.id]=[res.ok,res.win,res.goal&&res.ok].map(x=>x?1:0);if(got>had){ME.ev[ctx.id]=got;xp+=60*(got-had)}out.push(['Stars',starRow(n)]);
  if(ctx.boss&&res.win&&!ME.cars[ctx.boss[2]]){ME.cars[ctx.boss[2]]={up:{},col:0};out.push([ctx.boss[0]+' hands you the keys',CAR[ctx.boss[2]].n])}else if(ctx.boss&&res.win&&had<2){cr+=15000;out.push(['Rival bonus','+15,000'])}}
 if(ctx&&ctx.daily){if(res.ok&&ME.day!==ctx.daily.key){ME.day=ctx.daily.key;cr=ctx.daily.pay*(res.win?2:1)}}
 if(ctx&&ctx.season){const S=ctx.season,t=ME.sea[S.id];const names=res.order;names.forEach((n,i)=>t.pts[n]=(t.pts[n]||0)+(PTS[i]||0));t.i++;cr=Math.round(4000*(PTS[res.place-1]||1)/25+500);const tb=Object.entries(t.pts).sort((a,b)=>b[1]-a[1]);out.push(['Season points',(t.pts.You||0)+' ('+ord(tb.findIndex(x=>x[0]==='You')+1)+')']);
  if(t.i>=S.r.length){if(tb[0][0]==='You'){ME.titles++;cr+=S.prize;out.push(['Season champion!','+'+S.prize.toLocaleString('en')])}t.last=ord(tb.findIndex(x=>x[0]==='You')+1);t.i=0;t.pts={}}}
 if(!ctx)cr=res.win?300:res.place<=3?200:100;
 if(ME.con){const c=ME.con,add={podium:res.place&&res.place<=3?1:0,win:res.win?1:0,km:res.km,drift:res.drift,pass:res.pass,cleanr:res.hits<=2?1:0}[c[1]];c[5]=(c[5]||0)+add;if(c[5]>=c[2]){cr+=c[4];out.push([c[0]+' contract paid','+'+c[4].toLocaleString('en')]);ME.con=null;ME.conN++}}
 const l0=lvlOf(ME.xp);ME.xp+=xp;ME.cr+=cr;const l1=lvlOf(ME.xp);if(l1>l0){const b=l1*400;ME.cr+=b;out.push(['Level '+l1+', '+titleOf(l1),'+'+b.toLocaleString('en')])}
 ACH.forEach(([id,n,,f])=>{if(!ME.ach[id]&&f(s,res)){ME.ach[id]=1;ME.cr+=1000;out.push(['Trophy: '+n,'+1,000'])}});
 out.unshift(['Credits earned','+'+cr.toLocaleString('en')]);saveMe();return out}
