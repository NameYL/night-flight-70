import {finishPaths} from './tangPaths.js'
import {setup} from './tangArchitecture.js'
import {ironGate} from './tangGate.js'
import {lectures,residence,library} from './tangHalls.js'
import {alumniCourt} from './tangGarden.js'
import {grounds} from './tangGrounds.js'
import {railway} from './tangRail.js'
import {west} from './tangWest.js'

export function tangshan(k){
 setup(k)
 ironGate(k,152)
 lectures(k,-67,'西讲堂')
 lectures(k,67,'东讲堂')
 library(k)
 residence(k)
 alumniCourt(k)
 grounds(k)
 west(k)
 railway(k)
 finishPaths(k)
}
