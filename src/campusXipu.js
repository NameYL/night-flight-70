import {xipuShuttles} from './xipuTraffic.js'
import {districts} from './xipuDistricts.js'
import {diningHall} from './xipuDining.js'
import {southAxis} from './xipuGate.js'
import {museum} from './xipuMuseum.js'
import {sportsPark} from './xipuSport.js'

import {xiLake} from './xipuLake.js'
import {teachingDistrict} from './xipuAcademics.js'
import {library} from './xipuLibrary.js'
export function xipu(k){
 southAxis(k)
 k.road(0,224,712,18)
 k.road(0,91,697,15)
 k.road(0,-80,673,13)
 museum(k)
 diningHall(k)
 teachingDistrict(k)
 xiLake(k)
 library(k)
 sportsPark(k)
 districts(k)
 xipuShuttles(k)
}
