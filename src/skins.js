// A livery only changes rendering. Physics, collision and scoring share one airframe.
import {buildChampions,championRows} from './champions.js'
import {buildComic} from './comic.js'
import {buildElegance} from './elegance.js'
import {buildFuture} from './future.js'

export const series=['原厂','蜀韵','整活','幻光','典藏']
const builders=[null,buildElegance,buildComic,buildFuture,buildChampions]
const rows=[
  ['classic',0,'锦江原型','ORIGINAL','碳纤维机架，琥珀黄竞速涂装。',0xffc410,0x283442,0xffda26,0xff9700],
  ['crane',1,'云间纸鹤','PAPER WINGS','素纸折成双翼，衔一线朱砂掠过江面。',0xfff4dc,0xcb2036,0xffb599,0xf42a36],
  ['koi',1,'锦鲤逐浪','GOLDEN TIDE','金鳞摆尾，沿着锦江的倒影逆流而上。',0xff5227,0xffe7b6,0xffb13c,0xffab19],
  ['sakura',1,'春夜花信','NIGHT BLOOM','一枝樱花迎风舒展，粉色花雨随行。',0xffaccf,0x803959,0xff85ca,0xffe4ec],
  ['jade',1,'月宫来客','JADE MOON','白兔倚着青玉弯月，拖出薄荷色月光。',0x64e6bd,0x116158,0x72ffd6,0xffda82],
  ['phoenix',1,'朱雀焚天','FIREBIRD','赤金长羽随风起伏，超频时燃起双焰。',0xe72d18,0x75101c,0xff6817,0xffbc31],
  ['panda',2,'熊猫出差','BAMBOO CLUB','竹子带好，今天的航班只送一位乘客。',0xf4fff7,0x1b2732,0xaeff57,0x8dcc46],
  ['hotpot',2,'微辣警告','HOT DROP','锅底正在沸腾，飞快点就不烫了。',0xf3321a,0x791a0b,0xff8023,0xf9bd48],
  ['duck',2,'鸭力全开','QUACK BOOST','泳圈已充气，锦江巨浪也拦不住它。',0xffd929,0x1ebfc6,0x46efff,0xff861d],
  ['toast',2,'吐司弹射','POP UP','两片烤到金黄的早餐，随时准备弹射。',0x90eee6,0xc35c27,0xffc16b,0xff9558],
  ['bao',2,'一笼升天','BAO AIR','连笼打包，七十秒内趁热送达。',0xe99542,0x7f3921,0xffe3ac,0xffdd89],
  ['void',3,'奇点引擎','SINGULARITY','紫色吸积盘围绕暗核旋转，拉出双重光轨。',0x914eff,0x311466,0xc379ff,0xd3aaff],
  ['ice',3,'极地冰棱','FROSTBITE','冰蓝晶簇折射冷光，拖出两道霜痕。',0x95f6ff,0x226db7,0x57e8ff,0xdefaff],
  ['volt',3,'高压禁区','OVERDRIVE','黄绿电弧跳过线圈，超频时放电加剧。',0xddff16,0x34401a,0xcfff22,0x96e425],
  ['medusa',3,'霓虹水母','MOON JELLY','流光触须随气流摆动，游过楼群间的深海。',0xed80ff,0x408bfa,0x67edff,0xffa2e6],
  ['nova',3,'赤刃战机','REDLINE','可变后掠翼与双喷口，超频进入突击姿态。',0xe5243d,0x222a3c,0xff334a,0xeae5de],
  ...championRows
]
export const skins=rows.map(([id,group,name,en,desc,primary,secondary,glow,trim],index)=>
  ({id,group,name,en,desc,primary,secondary,glow,trim,index,build:builders[group]}))
export const skinById=id=>skins.find(s=>s.id===id)||skins[0]
export const hex=n=>'#'+n.toString(16).padStart(6,'0')
