/* Ilustrações vetoriais do Pitoku, desenhadas para este protótipo. */
const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('')
const gradient = (id,colors,tilt=0)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="'+tilt+'" y2="1">'+colors.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
const glint=(x,y,r,c='#fff')=>`<path transform="translate(${x} ${y}) scale(${r/12})" fill="${c}" d="M-12 0Q-2-1 0-12Q1-2 12 0Q1 2 0 12Q-1 2-12 0"/>`
const flower=(x,y,s,color='#fff',rot=0)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${rot})" fill="${color}">${repeat(6,i=>`<ellipse ry="7" rx="4" cy="-7" transform="rotate(${60*i})"/>`)}<circle r="5.5" fill="#ffb431"/></g>`
const bush=(x,y,s,angle,c,d)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})" fill="${c}">
  <path d="M0 0C18-47-19-57-20-39S-12-8 0 0ZM0-3Q20-54 37-37T0-3Z"/>
  <path d="M0 0Q4-50 0-86M1-53Q-25-68-24-78M1-38Q24-54 23-66" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
  <path d="M0-86C-17-105 0-116 6-105Q11-97 0-86M0-53C-50-66-26-106-12-81ZM1-40Q5-80 21-71C33-65 28-53 1-40" fill="${d}"/>
  </g>`
const hillDots=()=>repeat(26,i=>`<path d="M${(i*137)%630+37} ${222+(i*23)%34}q-3 -9 5 -3m1 -2q7 -10 5 0" stroke="#d7fbda" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/>`)
const cloud=(x,y,k)=>`<path fill="white" opacity=".72" transform="translate(${x} ${y}) scale(${k})" d="M0 0q4-11 21-11Q28-32 51-24C70-72 134-61 139-24Q165-33 177-6Q200-8 209 0Z"/>`
const sky = () => `<g class="sky">
 <g class="sunrise"><circle cx="528" cy="89" r="62" fill="#fff7db" opacity=".48"/><circle cx="528" cy="89" r="48" fill="url(#sunset)"/></g>
 <g class="clouds">${cloud(524,82,.98)}${cloud(160,123,.7)}${cloud(23,70,.46)}${cloud(372,43,.38)}</g>
 <path d="M5 233Q57 194 125 195C193 193 202 108 321 143S495 117 541 121Q630 118 700 70V290H0Z" fill="#c7c3ff"/>
 <path d="M323 259C405 200 446 191 507 171Q543 149 584 153T722 100V270Z" fill="#9aacec"/>
 <path d="M-18 257Q96 144 221 176T411 189Q566 125 687 182V290H0Z" fill="#a5dbe4"/>
 <path d="M531 168q-2-51 7-61t16 53m21 7q9-63 19-50t4 51m-43 2q0-36 11-40t7 36" fill="#82c6ce"/>
 <path d="M-24 273Q140 160 297 226C479 302 507 135 706 150V290Z" fill="url(#meadow)"/>
 <g opacity=".65" fill="#6bb7ae">${[173,188,201,562,576,592].map((x,i)=>`<path d="M${x} ${(i<3?208:196)}q-7 -27 5 -${i%2?48:36}q15 18 5 44Z"/>`).join('')}</g>
 <path d="M65 268Q219 191 396 216T709 199V280Z" fill="#89d9bf"/>
 ${hillDots()}
</g>`
const plane = () => `<g class="flight"><path class="trail" d="M37 137c65 20 148-50 101-58-35-7-22 70 92-5" fill="none" stroke="#9981ef" stroke-width="2.7" stroke-linecap="round" stroke-dasharray="5 8"/><g transform="translate(231 63) rotate(-14)"><g class="plane">
 <path d="M-28-10 53-21 0 6Z" fill="#fff"/><path d="M0 6 3 30 52-21Z" fill="#8e78e7"/>
 <path d="M52-21 9 7 34 30Z" fill="#fff"/><path d="M9 7 3 30 19 16Z" fill="#b2a5ff"/></g></g></g>`
const character = () => `<g class="bird">
 <path d="M419 204Q483 200 486 144C466 133 434 166 422 184Z M422 184Q476 140 494 167Q488 190 419 204Z" fill="#5235cc"/>
 <path d="M419 202Q505 167 501 195T423 216" fill="#7447dc"/>
 <path d="M286 210Q284 101 360 93Q442 97 452 200Q409 253 286 210" fill="url(#birdbody)"/>
 <path d="M285 208Q264 138 337 134Q413 142 403 214Z" fill="#f6f3ff"/>
 <g class="head">
 <path d="M348 56Q316 39 325 22Q337 8 356 42C347-2 408 8 360 53Z" fill="url(#birdhead)"/>
 <path d="M270 110C274 63 310 38 355 38C412 38 445 79 440 125C437 168 404 183 355 184C292 187 265 157 270 110" fill="url(#birdhead)"/>
 <path d="M297 69Q306 53 338 49Q308 56 297 69" fill="#bfadff"/>
 <path d="M273 128C272 89 303 67 330 86Q340 94 346 86C386 53 424 98 408 143Q395 180 340 173Q282 175 273 128" fill="url(#face)"/>
 <g fill="#ffc0c5"><ellipse cx="293" cy="139" rx="13" ry="7"/><ellipse cx="385" cy="139" rx="14" ry="7"/></g>
 <g fill="#2a205b" class="eyes">
 <ellipse cx="303" cy="119" rx="9.3" ry="12.2"/><ellipse cx="374" cy="119" rx="9.3" ry="12.2"/>
 <g fill="white"><circle cx="300" cy="115" r="3.5"/><circle cx="371" cy="115" r="3.5"/></g></g>
 <path d="M324 132q14 25 29 0Z" fill="#df6d24"/><path d="M323 131Q335 113 353 130q1 5-13 7Q325 136 323 131" fill="url(#beak)"/>
 <path d="M334 126q3-2 7-1" fill="none" stroke="#ffefba" stroke-width="2.4" stroke-linecap="round"/>
 <g fill="#ba9bff"><ellipse cx="419" cy="124" rx="3" ry="5" transform="rotate(25 419 124)"/><circle cx="428" cy="120" r="2.5"/><circle cx="424" cy="132" r="2.5"/></g></g>
 <path d="M287 158Q347 197 424 155L427 170Q361 207 288 171Z" fill="url(#scarf)"/>
 <path d="M407 174Q431 184 458 171Q462 181 449 197Q422 192 407 174" fill="#02a8a9"/>
 <path d="M403 175Q430 185 432 212L405 219Q412 194 403 175" fill="#21cebd"/>
 <ellipse cx="407" cy="174" rx="13" ry="11" fill="#52e1d3"/>
</g>`
const pencil = () => `<g transform="translate(414 218) rotate(31)"><g class="pen">
 <rect x="-11" y="-137" width="22" height="122" fill="#ed8d1d"/><path d="M-11-125H5V-18H-11Z" fill="#ffc338"/><path d="M-10-120h6v102h-6Z" fill="#ffdf73"/>
 <path d="M-11-130v-9q0-8 8-8h6q8 0 8 8v9Z" fill="#ff767c"/><rect x="-12" y="-131" width="24" height="13" rx="2" fill="#cae1fa"/>
 <path d="M-11-18q3-6 7-1 4-7 8 0 4-5 7 1L0 6Z" fill="#ffdeb4"/>
 <path d="M-4-3Q0-6 4-3L0 6Z" fill="#37225e"/>
 </g></g>`
const journal=()=>`<g class="journal">
 <ellipse cx="364" cy="247" rx="184" ry="11" fill="#558f9c" opacity=".3"/>
 <path d="M209 235l33-56Q300 172 351 208Q407 175 468 181L509 230Q511 241 497 241Q432 235 365 256H340Q290 239 215 244Z" fill="#4d34bc"/>
 <path d="M210 232l28-51Q307 171 350 206Q432 164 475 182L509 230Q508 239 503 237Q438 233 359 251H343Q277 235 211 239Z" fill="#8752ff"/>
 <path d="M219 232L242 180Q313 174 351 210Q399 175 467 179L495 233Q416 226 351 248Q305 227 219 232" fill="#c2c5eb"/>
 <path d="M223 228L243 174Q312 169 351 206Q401 171 466 175L492 229Q417 220 351 245Q305 223 223 228" fill="#e2def7"/>
 <path d="M227 224L246 171Q313 167 351 204Q404 166 464 172L487 225Q424 218 351 243Q302 220 227 224" fill="#cdc9ec"/>
 <path d="M228 219L248 167Q316 165 351 199V241Q303 213 228 219" fill="url(#paper1)"/>
 <path d="M351 199Q413 158 466 170L485 219Q415 211 351 241" fill="url(#paper2)"/>
 <g fill="none" stroke="#d0d5f0" stroke-width="2.6" stroke-linecap="round">
 <path d="M266 187q32-2 64 13m-70-3q38 0 68 14m54-5q18-11 55-14m-50 22q33-13 61-12"/>
 </g>
 <path class="ink" d="M401 216q8-12 10-6t7-1q5-8 8-2l16-1" stroke="#9171ed" stroke-width="2.5" fill="none" pathLength="1" stroke-linecap="round"/><path d="M351 199Q413 158 466 170L485 219Q415 211 351 241" class="turnpage" fill="url(#paper2)" opacity="0"/>
 <path d="M276 220Q293 220 302 223L293 259L281 249L267 256Z" fill="#ff8348"/>
 </g>`
const grove=()=>`<g class="grove">
 ${bush(587,263,1.22,31,'#399f9f','#32b6ae')}${bush(639,256,1.5,-5,'#4a77aa','#5b9cc2')}
 ${bush(200,266,.92,-33,'#499ca0','#51bba5')}
 ${bush(527,262,.84,13,'#4276bd','#548ece')}
 ${bush(159,272,.75,-17,'#4b90ba','#6cb4d6')}
 <path fill="#5ec2a0" d="M96 263q12-34 30-25 14-37 44-14 31-20 43 39M487 268q14-36 34-24 15-35 43-18 54-22 70 32"/>
 ${flower(159,223,.9)}${flower(119,241,.6,'#fff',7)}${flower(192,236,.5,'#ffda71',18)}
 ${flower(551,212,1,'#fff',12)}${flower(569,237,.78,'#ffdb74')}${flower(604,224,.55)}${flower(657,195,1.15,'#fff',-11)}
 </g>`
const gradients=()=>`<defs>
 ${gradient('sunset','fffaca ffda78',.3)}${gradient('meadow','a8e8d2 65cbb2')}
 ${gradient('birdhead','ab87ff 7a51f3 5831c2',.55)}${gradient('birdbody','9c74ff 6138d9',.4)}
 ${gradient('beak','ffce43 ff9125')}${gradient('face','fffefa f7f3ff')}${gradient('scarf','61efdd 00b3b4',.25)}
 ${gradient('paper1','fffffe fffcf8 e5e0f6',.9)}${gradient('paper2','eae5fd fffdf9 fffefc',.9)}
 </defs>`
const landscape = (story=false) => `<svg viewBox="0 0 680 260" class="scene${story?' story':''}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 ${gradients()}${sky()}${plane()}${grove()}${character()}${journal()}${pencil()}
 <path class="wing" d="M432 160C471 158 473 193 442 201Q416 209 418 196C405 191 421 167 432 160" fill="url(#birdhead)"/>
 <path d="M299 170Q285 152 267 157C245 167 252 186 273 184Q289 184 299 170" fill="url(#birdhead)"/>
 <g class="glints">${glint(248,142,15,'#ffb52e')}${glint(455,64,14)}${glint(466,84,6)}${glint(216,127,7)}${glint(559,123,8)}${glint(114,159,9)}</g>
</svg>` 

const artMini={
 full:`<g stroke="#ffac25" fill="none" stroke-width="5" stroke-linecap="round">${repeat(10,i=>`<path d="M32 4v5" transform="rotate(${i*36} 32 32)"/>`)}</g>
 <circle cx="32" cy="32" r="18.5" fill="url(#honey)"/><path d="M21 28q2-6 8-7" stroke="#fff5ae" stroke-width="3.2" stroke-linecap="round" fill="none"/>`,
 short:`<g transform="rotate(-9 32 32)"><rect x="27" y="4" width="10" height="10" fill="#7464da"/><rect x="23" y="2" width="18" height="6" rx="3" fill="#a58ff6"/><rect transform="rotate(44 48 15)" x="43" y="11" width="12" height="8" rx="2.5" fill="#8061db"/>
 <circle cx="32" cy="36" r="24.7" fill="url(#purple)"/><circle cx="32" cy="36" r="18.9" fill="#fff"/><path d="M32 36V17a19 19 0 0 1 16 29Z" fill="#dfd6ff"/><path d="M32 23v13l9 6" fill="none" stroke="#5841ae" stroke-width="4.5" stroke-linecap="round"/></g>`,
 home:`<rect x="43" y="12" width="8" height="18" rx="1.5" fill="#e07346"/><path d="M11 29 32 10l21 19v23q0 5-5 5H16q-5 0-5-5Z" fill="url(#peach)"/><path d="M7 32 32 10l25 22" stroke="#f57e54" stroke-width="8.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 57V41a8 8 0 0 1 16 0v16" fill="#d96746"/><circle cx="35" cy="47" r="1.7" fill="white"/>`,
 incident:`<g transform="rotate(41 32 32)"><rect x="18.5" y="1" width="27" height="62" rx="12" fill="url(#pink)"/><rect x="22" y="21" width="20" height="22" rx="5" fill="#fff0ed"/>${[10,16,48,54].map(y=>[28.5,35.5].map(x=>`<circle cx="${x}" cy="${y}" r="1.9" fill="#cf455c"/>`).join('')).join('')}<path d="M32 37C17 28 30 24 32 29C36 23 45 29 32 37" fill="#ff7c86"/></g>`,
 chat:`<path d="M39 22c23-1 26 21 17 28l3 9-12-4c-20 5-33-14-20-27Z" fill="#87caff"/><path d="M27 7C-1 7-1 34 11 41l-4 11 14-6C54 52 62 7 27 7" fill="url(#blue)"/>${[17,27,37].map(x=>`<circle cx="${x}" cy="26.5" r="2.8" fill="#fff"/>`).join('')}`,
 good:`<path d="M30 56q-3-21 7-27l3 2q-8 6-5 25" fill="#00a580"/><path d="M31 45Q4 48 4 20Q34 20 31 45" fill="url(#mint)"/><path d="M32 36Q28 8 60 6Q62 33 32 36" fill="url(#jade)"/><path d="M32 49 14 30l15 12 5-12 16-14-13 16Z" fill="#0e976b"/>${glint(17,11,8,'#ffb932')}${glint(53,45,7,'#ffbe38')}`,
 voice:`<path d="M9 41V28a23 23 0 0 1 46 0v13" fill="none" stroke="#6752ce" stroke-width="6"/><rect x="4" y="29" width="16" height="26" fill="url(#purple)" rx="7"/><rect x="44" y="29" width="16" height="26" fill="url(#purple)" rx="7"/><path d="M26 39v6m6-13v20m6-15v9" stroke="#6c3bff" stroke-linecap="round" stroke-width="3"/>`,
 report:`<g transform="rotate(-11 30 30)"><rect x="7" y="8" width="40" height="51" fill="#7854e7" rx="6"/></g><g transform="rotate(10 30 30)"><rect x="14" y="8" width="40" height="51" fill="#c7b8ff" rx="5"/><rect x="14" y="6" width="40" height="50" fill="#fff" rx="5"/><rect x="23" y="3" width="22" height="9" fill="url(#purple)" rx="4"/><path d="M22 23h23M22 31h17M22 39h12" stroke="#ac99f9" stroke-width="3" stroke-linecap="round"/></g><circle cx="48" cy="46" r="13.5" fill="url(#jade)"/><path d="m42 46 4 4 8-9" stroke="white" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>${glint(6,12,6,'#ffbc37')}`
}
const gallery=()=>`<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs>
 ${gradient('honey','ffdf48 ff9e14',.45)}${gradient('purple','b09aff 794be9',.6)}
 ${gradient('peach','ffe3a0 ffa15c',.3)}${gradient('pink','ffa296 ff5d7d',.66)}
 ${gradient('blue','74c8ff 367bee',.4)}${gradient('jade','70e5a2 00ab86',.55)}
 ${gradient('mint','b4eb6b 1cb779',.5)}
 ${Object.entries(artMini).map(([id,art])=>`<symbol viewBox="0 0 64 64" id="ill-${id}">${art}</symbol>`).join('')}
 </defs></svg>`
const stamp=(type,size=44)=>`<svg aria-hidden="true" class="stamp" width="${size}" height="${size}" viewBox="0 0 64 64"><use href="#ill-${type}"/></svg>`
const avatar=()=>`<svg aria-hidden="true" viewBox="0 0 80 80" width="46" height="46" xmlns="http://www.w3.org/2000/svg" class="avatar">
<rect width="80" height="80" rx="40" fill="#ffdfa6"/>
<path fill="#48407e" d="M13 81q3-21 27-21t27 21"/>
<rect x="34" y="53" width="12" height="15" rx="6" fill="#cf743d"/>
<path fill="#452344" d="M13 41q-9-9 0-16-1-11 10-11Q29 3 40 8q9-7 16 3 14 0 12 13 8 8-1 18Z"/>
<circle cx="18" cy="45" r="6" fill="#ec9959"/><circle cx="62" cy="45" r="6" fill="#ec9959"/>
<path fill="#ffb16b" d="M20 36q1-19 19-19 22 0 22 19v8a21 20 0 0 1-41 0Z"/>
<path fill="#452344" d="M15 30Q29 0 63 22L61 41Q54 39 55 30Q44 33 43 25Q37 35 28 29L21 40Z"/>
<g fill="#281a32"><circle cx="32" cy="43" r="2.4"/><circle cx="49" cy="43" r="2.4"/></g>
<path d="M36 53q4 4 9 0" stroke="#873e34" stroke-width="2.2" stroke-linecap="round" fill="none"/>
<path d="M31 65q10 6 18 0l2 16H28Z" fill="#f9be48"/><path d="m20 80 3-14 7-2 5 16m26 0-4-14-7-2-5 16" fill="#6551da"/></svg>`
const examplePage=()=>`<div class="demo-page"><div>${stamp('good',34)}<strong>O que funcionou</strong></div>
<p>Com o roteiro visual, consegui terminar a atividade.</p>
<i></i><i></i><i></i>
<div class="sticker">${stamp('report',68)}</div></div>`

