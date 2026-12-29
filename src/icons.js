const paths={
 hangar:'M3 20V9l9-6 9 6v11M6 20V10h12v10M6 14h12M6 17h12M2 20h20',
 back:'M20 12H4m7-7-7 7 7 7',
 orbit:'M16 9l4 3 3-4M20 12c0-3-4-6-9-6S2 9 2 12s4 6 9 6q5 0 8-3M10 2v20',
 cup:'M6 4h12v5a6 6 0 0 1-12 0ZM6 6H2v1q0 6 5 6M18 6h4v1q0 6-5 6M12 15v5M7 21h10',
 sound:'M3 9v6h4l5 4V5L7 9ZM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9v6h4l5 4V5L7 9ZM16 9l6 6m0-6-6 6',
 settings:'M9.5 4 10 2h4l.5 2 2.4 1.3 2.2-.6 2.3 3.8-1.7 1.8v3.4l1.7 1.8-2.3 3.8-2.2-.6-2.4 1.3-.5 2h-4l-.5-2-2.4-1.3-2.2.6-2.3-3.8 1.7-1.8v-3.4L2.6 8.5l2.3-3.8 2.2.6ZM15.5 12a3.5 3.5 0 1 0-7 0a3.5 3.5 0 1 0 7 0',
 flight:'M2 10 22 2 14 22 10.5 13.5 2 10ZM11 13 22 2',
 flag:'M4 22V3Q8 1 12 3T21 3V15Q16 17 12 15T4 15',
 book:'M12 6Q8 3 2 4V19Q7 18 12 21Q17 18 22 19V4Q16 3 12 6V21',
 chevrons:'M6 5l7 7-7 7M13 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M4 16 12 6l8 10-8-4Z',
 moon:'M20.5 14.5A9 9 0 0 1 9.5 3.5 9.1 9.1 0 1 0 20.5 14.5ZM17 2v6m-3-3h6',
 rain:'M6 15a5 5 0 1 1 1-9 6 6 0 0 1 11 2 4 4 0 0 1 1 8M10 14l-2 6m6-4-2 6m6-4-1 3',
 sun:'M18 12a6 6 0 1 0-12 0a6 6 0 1 0 12 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 mist:'M2 6h20M5 10h16M2 14h16M4 18h18',
 pad:'M2 16 3 9q1-4 5-4h8q4 0 5 4l1 7q0 5-4 3l-3-3H9l-3 3q-4 2-4-3Zm4-5h4M8 9v4m7-1h.3m2.4-2h.3',
 pin:'M19 10q0 5-7 12-7-7-7-12a7 7 0 0 1 14 0Zm-4.7 0a2.3 2.3 0 1 0-4.6 0 2.3 2.3 0 1 0 4.6 0',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',height:'M12 20V4m-5 5 5-5 5 5M4 20h16M4 15h2m12 0h2',
 pause:'M8 5v14M16 5v14',camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 0-8 0a4 4 0 1 0 8 0',
 x:'M5 5l14 14M19 5 5 19',check:'m4 12 5 5L20 6',eye:'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0'
}
export function icon(k){
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?3.6:k==='chevrons'?2.25:1.85)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/>'+(k==='flag'?'<path fill="currentColor" stroke="none" d="M4 3h4v4H4zm4 4h4v4H8zm4 4h4v4h-4zm4-4h5v4h-5zM4 11h4v4H4zm8-8h4v4h-4z"/>':'')+'</svg>'
}
