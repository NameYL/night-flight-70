// Capture the four maps directly from the local game. The optional baseline
// must be a local build with the original four campuses, never the public site.
import {campusPlans} from '../src/campusPlans.js'
import {existsSync, readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const extra={
 xipu:[
   ["exit",[177,4.15,1],[177,5,50],62],
   ["garden",[177,4.15,26],[177,7.41,73],61],
   ["nine",[177,4.53,-68],[177,9.04,-110],62],
   ["road",[121,4.51,-80],[175,6,-78],61],
   ["eight",[216,41,134],[166,4,13],68],
   ["door8",[177,3.87,105],[177,8.31,59],57],
   ["eating",[205,8,-80],[173,6,-35],55],
   ["side",[146,3,-55],[168,7,-41],62],
   ["copper",[185,4.5,-67],[177,8,-44],54],
   ["food",[177,3.32,-62],[177,5,-42],68],
   ["meal",[177,3.51,-40],[171,3,-8],74],
   ["dusk",[172,4.34,-28],[184,2,-14],70],
   ["counter",[177,3.36,-23],[166,3,-11],58],
   ["back",[181,5,29],[176,4,1],64],
   ["roof",[216,54,-108],[176,0,-26],59],
   ["stall",[182.71,3.25,-15.92],[183.45,3.43,-10.6],57],
   ["stalls",[185.762,3.53,-18.27],[186.991,3.505,-9.85],57],
   ["desk",[177,3.23,-21.643],[189,3.428,-8.77],56],
   ["staff",[171.1,2.719,-14.128],[171.36,2.79,-10.542],56],
   ["wait",[182.366,2.91,-15.1],[183.71,3.245,-10.2],67],
   ["light",[181.47,3.091,-62.7],[176.86,6.391,-45.59],58],
   ["lobby",[177.18,4.14,-31.92],[177.25,3.22,-10.259],64],
   ["lunch",[182.88,2.72,-29.923],[187.495,2.23,-25.19],63],
   ["couple",[169.53,2.7,-36.31],[166.18,2.34,-29.91],60],
   ["start",[-17,6,-461],[0,0,-430],68],
   ["deck",[18,6,-209],[0,8,-167],58],
   ["spine",[76,12,-234],[56,10,-193],69],
   ["shore",[-126,51,-189],[-12,0,-228],60],
   ["islet",[219,37,-180],[218,0,-249],55],
   ["belt",[-20,17,-156],[-1,1,-252],65],
   ["village",[-23.01,8,-249],[-16,8,-335],61],
   ["warm",[-136,77,-539],[-16,0,-420],70],
   ["rails",[-120,72,86],[-189,12,-8],60],
   ["ascent",[263,31,-157],[236,6,-247],58],
   ["traffic",[-201,19,-233],[-236,7,-270],59],
   ["promenade",[33,11,72],[113,8,85],54],
   ["westLoop",[-81,5.66,-71],[-106,2,-93],64],
   ["eastB",[246,11.95,-197],[236,10,-259],63],
   ["curb",[99,2.993,71],[110,1.71,90],56],
   ["bridge",[380.11,17.71,254],[385.6,5.74,309],52],
   ["archway",[178.691,6.647,-57.716],[174.668,7.176,-43.241],62],
   ["badge",[180.879,10.22,-51.302],[177,10.96,-47.52],57],
   ["window",[166.816,8.849,-54.58],[178.194,9.932,-47.644],54],
   ["center",[177,6.728,-85.417],[177,7.21,-46.043],55],
   ["museum",[-61,3.2,61.5],[-69,3.13,49],58],
   ["park",[-35,43,103],[-71,1,43],57],
   ["cfc",[-47,3.6,57],[-48,3.69,33],55],
   ["ss",[-91,6,68.9],[-82.76,3.541,48.218],66],
   ["diesel",[-74.5,3.4,61.574],[-79,3.6,49],56],
   ["yard",[-81.286,4.1,18.11],[-76,3,55],59]
 ],
 emei:[
   ["steps",[-96,5,-236],[-96,23,-309],64],
   ["moon",[-96,30,-325],[-96,29,-342],62],
   ["reading",[61.96,2.62,-4.83],[62,2.46,-14.9],63],
   ["desk",[63.1,2.43,-9.15],[68.2,2.46,-15.94],70],
   ["seats",[192,12,-99],[147,7,-133],58],
   ["west",[-79,66,-30],[-151,12,-247],70],
   ["rope",[-96,30,-362],[-96,31,-427],65],
   ["breeze",[-96,30,-398],[-96,32.35,-436],60],
   ["turn",[-117,45,-392],[-89,33,-431],61],
   ["return",[-96,30,-439],[-96,26.652,-353],58],
   ["bend",[-9,84,46],[-171,8,165],58],
   ["tea",[-77,63,201],[-31,0,273],68],
   ["terraces",[229,51,-254],[98,5,-385],58],
   ["village",[110,11,-239],[181,7,-270],63],
   ["wisteria",[-92,31.5,-413],[-96,35,-435],54]
 ],
 east:[
   ["rail",[171,24,19],[201,15,-49],57],
   ["entry",[12,10,211],[-40,4,166],68],
   ["orchard",[79,127,51],[-36,0,241],69],
   ["ridge",[32,70,-276],[85,0,-477],57],
   ["railto",[193,8,201],[165,5,81],59],
   ["helix",[-54,67,-150],[32,4,-75],70],
   ["subway",[190,21.311,-95],[198,19,-147],67],
   ["solar",[134,26,-354],[103,7,-411],62],
   ["cross",[0.29,13,211],[-25,4,243],63],
   ["net",[-119,6.48,-289],[-123,2,-331],54],
   ["solar1",[-86,8,-432],[-111,2,-444],59],
   ["depart",[204,20.11,-546.13],[198,19.77,-595.29],53],
   ["lounge",[80,7.19,220],[63,2,246],54]
 ],
 tangshan:[
   ["aerial",[81,180,192],[0,0,-54],67],
   ["garden",[-0.5,10,-224],[-13,4,-283],68],
   ["driver",[199,2.89,-13],[193,2.11,-15.98],58],
   ["rods",[204,4.12,-17],[193,2.87,-16.799],49],
   ["platform",[202,2.42,-6.1],[192,3.33,-30.58],66],
   ["arrival",[188,3.74,4.2],[193,4,-14.01],57],
   ["cars",[203,4.83,-41.6],[193,3.551,-51],56],
   ["shops",[9.6,6,205],[-68,5,239],61],
   ["bays",[48.1,2.6,216],[75,4,235],58],
   ["face",[189.491,4.69,2.672],[194.4,3.961,-11.11],53],
   ["cab2",[173,61,-397],[181,0,-627],62],
   ["railway",[222,61.72,-41],[195,3,-453],58],
   ["shed",[207,12.84,269],[192,7,318],60],
   ["works",[142,72.92,210],[196,6,330],53],
   ["under",[190.131,4.48,311],[192.773,5.88,351],73],
   ["crossing",[187,6.351,306],[198,5.66,324],66],
   ["railsHigh",[152.33,45,271.62],[193,0,331],64],
   ["roofline",[256.888,34.4,385.426],[193,7.26,357],56],
   ["coal",[177,12,303],[206,6,325],61],
   ["crest",[193,56,-631],[193,0,-574],60]
 ]
}
const initial=Object.fromEntries(campusPlans.map(c=>[c.id,c.scenes.map(([,eye,aim,lens],i)=>['old'+(i+1),eye,aim,lens])]))
const common={NF_WIDTH:'1600',NF_QUALITY:'high',NF_STATION:'1',NF_TIME:'0',NF_WEATHER:'',NF_DPR:'1',NF_TOUCH:'',NF_HEIGHT:''}
const render=(tag,shots,env={},list=[])=>{
 execFileSync(process.execPath,['qa/art-review.mjs',tag,...list],{stdio:'inherit',env:{...process.env,...common,...env,NF_SHOTS:JSON.stringify(shots)}})
 const {reports,errors}=JSON.parse(readFileSync('.tools/art22/'+tag+'/frames.json','utf8'))
 assert.deepEqual(errors,[]);assert(reports.every(c=>c.gl===0))
 return reports
}
const base=process.env.NF_BASELINE||'.tools/art22/baseline/game/NightFlight70.html'
const after=render('final',extra)
if(existsSync(base)){
 const before=render('beforeExtra',initial,{NF_HTML:base},Object.entries(initial).flatMap(([k,a])=>a.map(p=>k+'-'+p[0])))
 assert.equal(before.length,24)
 for(const b of before){
   const a=after.find(s=>s.id===b.id.replace('-old','-'))
   for(const key of ['pos','target','width','height','grade'])assert.deepEqual(b[key],a[key],a.id+' '+key)
 }
 console.log('24 pairs, matching positions, aim and target resolution')
}
const variations={
 clear:'xipu-6 xipu-1 xipu-light xipu-meal xipu-window xipu-4 xipu-entrance emei-1 emei-6 tangshan-face',
 rain:'xipu-6 xipu-light xipu-side xipu-window xipu-lobby xipu-meal xipu-1 xipu-center emei-2 east-subway tangshan-5 tangshan-1',
 mist:'xipu-6 xipu-4 xipu-1 xipu-roof east-ridge east-subway tangshan-face tangshan-3',
 dusk:'emei-6 emei-rope emei-terraces emei-breeze emei-steps east-6 east-ridge east-subway east-4 east-net'
}
for(const [weather,views] of Object.entries(variations))render('sky-'+weather,extra,{NF_WEATHER:weather,NF_TIME:'0.137'},views.split(' '))
