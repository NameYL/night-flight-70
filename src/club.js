// Entry points shared by the timed challenge, competition and course library.
export const challengeTabs=tab=>'<div class="tabs clubTabs">'+[['daily','每日挑战'],['league','锦城杯'],['vs-lobby','双人分屏'],['make-list','航线工坊']].map(([id,title])=>
 '<button data-action="'+id+'" class="'+(tab===id?'active':'')+'">'+title+'</button>').join('')+'</div>'
