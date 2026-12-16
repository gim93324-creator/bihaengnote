/* Takeoff collectibles. Independently drawn pseudo-3D SVGs. */
const species={
  cat:['#fbd5ad','#df8e6f','M31 65 24 27q-2-10 7-7l35 25h28l35-25q9-3 7 7l-7 38','M40 51 33 30l22 16m50 0 22-16-7 21'],
  bunny:['#ffe4ec','#da91ad','M39 64C12 10 36-7 54 12l20 40m13 0L105 12c18-19 42-2 15 52','M43 45 37 18m83 0-9 27'],
  bear:['#f5cd9e','#c98560','M30 69A23 23 0 1 1 62 40h36a23 23 0 1 1 32 29','M34 51a11 11 0 0 1 17-13m58 0a11 11 0 0 1 17 13'],
  frog:['#e5f5ac','#78af83','M30 68a24 24 0 1 1 44-17h12a24 24 0 1 1 44 17','M36 43q10-12 20-2m48 0q10-10 20 2'],
  cloud:['#e5f5ff','#9cace0','M29 72a20 20 0 1 1 21-33 32 32 0 0 1 60 0 20 20 0 1 1 21 33','M45 38q7-10 17-10m42 0q10 1 16 8'],
  dino:['#f2dcf8','#aa87ce','M26 72 18 57l15-9-2-17 21 4 12-20 17 14 17-14 12 20 21-4-2 17 15 9-10 15','M48 51 61 43m38 0 13 8']
};
const palette={classic:['#fb9ba9','#bb5076','#fff0b9'],royal:['#ffc4d4','#ce4f8d','#ffe695'],film:['#dec6ff','#7250bd','#fff197'],flight:['#c3f0fc','#367ca7','#fff4ce'],forest:['#bbe3bd','#4a895b','#fce4a3'],rain:['#cbdbfe','#526eb6','#f9cddc']};
const outfits={
classic:'<path d="M68 111q14 9 24 0l16 12-16 9-12-9-12 9-16-9Z" fill="url(#cloth)"/>',
royal:'<path d="M52 48l-9-27 24 10 13-22 14 22 24-10-9 27Z" fill="url(#metal)" stroke="#bd7d57" stroke-width="2"/><circle cx="80" cy="33" r="5" fill="#f46bb1"/><path d="m65 118 15 14 15-14" fill="none" stroke="#fff0bb" stroke-width="5"/>',
film:'<path d="M52 116 29 146l37-5 14-18 14 18 37 5-23-30Z" fill="url(#cloth)"/><path d="m80 13 6 13 15 2-11 11 3 14-13-7-13 7 3-14-11-11 15-2Z" fill="url(#metal)" stroke="#9252b5" stroke-width="2"/>',
flight:'<path d="M51 45l11-22 33-3 16 20-9 11-53-2Z" fill="url(#cloth)" stroke="#34638a" stroke-width="2"/><path d="m65 38 14-4 14 4m-14-4v6" fill="none" stroke="#fff6db" stroke-width="3"/><path d="m59 116 25 9-8 15-13-2 5-9-15-7Z" fill="url(#cloth)"/>',
forest:'<path d="M67 48Q60 21 88 17 92 39 67 48Zm21-3Q96 23 118 33 112 54 88 45Z" fill="url(#cloth)" stroke="#408758" stroke-width="2"/><path d="M61 115q19 8 38 0l9 8q-28 15-56 0Z" fill="url(#cloth)"/>',
rain:'<path d="M42 45 60 25l46 1 18 18q-43-12-83 13Z" fill="url(#cloth)" stroke="#5672a6" stroke-width="2"/><path d="m56 117 25 13 25-13 6 14q-31 19-62 0Z" fill="url(#cloth)"/>'
};
let next=0;
function collectibleArt(character='cat',skin='classic'){
  const [a,b,ears,inner]=species[character]||species.cat,[top,bottom,accent]=palette[skin]||palette.classic;
  const tag='collect-'+(++next)+'-';
  return `<svg aria-hidden="true" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="body" cx=".33" cy=".26" r=".72"><stop stop-color="#fff9ee"/><stop offset=".58" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient><linearGradient id="cloth" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient><linearGradient id="metal" x2=".85" y2="1"><stop stop-color="#fff9d9"/><stop offset=".55" stop-color="${accent}"/><stop offset="1" stop-color="#d48959"/></linearGradient></defs><ellipse cx="80" cy="142" rx="46" ry="8" fill="#9e567b" opacity=".17"/><g fill="url(#body)" stroke="${b}" stroke-width="1.5"><path d="${ears}"/><path d="M46 124q5-25 34-25t34 25q11 19-14 20H60q-25-1-14-20Z"/><path d="M27 81q0-37 53-37t53 37q0 39-53 39T27 81Z"/></g><path d="${inner}" fill="none" stroke="${b}" stroke-width="6" stroke-linecap="round" opacity=".42"/><ellipse cx="50" cy="95" rx="12" ry="6" fill="#ec84a2" opacity=".33"/><ellipse cx="111" cy="95" rx="12" ry="6" fill="#ec84a2" opacity=".33"/><g fill="#44304f"><ellipse cx="61" cy="84" rx="4.7" ry="6.1"/><ellipse cx="99" cy="84" rx="4.7" ry="6.1"/></g><g fill="white" opacity=".85"><circle cx="60" cy="81" r="1.5"/><circle cx="98" cy="81" r="1.5"/></g><path d="M74 96q6 8 12 0" stroke="#654453" stroke-width="2" fill="none" stroke-linecap="round"/>${outfits[skin]||outfits.classic}<g fill="${accent}"><path d="M21 21q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9Zm117 76q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9Z"/><circle cx="17" cy="91" r="2.5"/><circle cx="146" cy="49" r="2.5"/></g></svg>`.replace(/id="(body|cloth|metal)"|url\(#(body|cloth|metal)\)/g,(s,id,ref)=>id?'id="'+tag+id+'"':'url(#'+tag+ref+')');
}
