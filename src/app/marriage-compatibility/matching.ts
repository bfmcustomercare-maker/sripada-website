const rashis = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const nakshatras = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Moola", "Purvashadha", "Uttarashadha", "Shravana", "Dhanishtha", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
const lords = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const varna = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const vashya: Record<number, number[]> = { 0: [1,4], 1: [0,2], 2: [4,6], 3: [7,4], 4: [0,6,8], 5: [2,11], 6: [4,2], 7: [3,5], 8: [11,4], 9: [10,6], 10: [9,11], 11: [8,10] };
const gana = [0,1,2,0,0,2,0,0,2,2,1,1,0,2,0,2,0,2,2,1,1,0,2,2,1,1,0];
const yoni = [0,1,2,3,3,4,5,2,5,6,6,7,8,9,8,9,10,10,4,11,12,11,13,0,13,7,1];
const yoniNames = ["Horse","Elephant","Sheep","Serpent","Dog","Cat","Rat","Cow","Buffalo","Tiger","Deer","Monkey","Mongoose","Lion"];
const yoniMatrix = [[4,2,2,3,2,2,2,1,0,1,3,2,2,1],[2,4,3,2,2,2,2,2,2,1,2,2,2,0],[2,3,4,2,2,2,2,3,2,0,2,1,2,1],[3,2,2,4,2,1,1,1,1,2,2,2,0,2],[2,2,2,2,4,2,1,2,2,2,0,2,2,1],[2,2,2,1,2,4,0,2,2,2,2,2,2,1],[2,2,2,1,1,0,4,2,2,2,2,2,2,1],[1,2,3,1,2,2,2,4,3,0,2,2,2,1],[0,2,2,1,2,2,2,3,4,2,2,2,1,1],[1,1,0,2,2,2,2,0,2,4,1,2,2,1],[3,2,2,2,0,2,2,2,2,1,4,2,2,2],[2,2,1,2,2,2,2,2,2,2,2,4,2,2],[2,2,2,0,2,2,2,2,1,2,2,2,4,2],[1,0,1,2,1,1,1,1,1,1,2,2,2,4]];
const nadi = Array.from({ length: 27 }, (_, i) => [0,1,2,2,1,0,0,1,2][i % 9]);
const rajju = Array.from({ length: 27 }, (_, i) => [0,1,2,3,4,3,2,1,0][i % 9]);
const rajjuNames = ["Pada (Feet)", "Kati (Waist)", "Udara (Stomach)", "Kantha (Neck)", "Siro (Head)"];
const vedhaPairs = [[0,17],[1,16],[2,15],[3,14],[4,22],[5,21],[6,20],[7,19],[8,18],[9,26],[10,25],[11,24],[12,23]];
const friendship = [[0,1,1,-1,1,-1,-1],[1,0,-1,0,1,-1,-1],[1,1,0,-1,1,-1,-1],[1,-1,-1,0,-1,1,-1],[1,1,1,-1,0,-1,-1],[-1,0,-1,1,0,0,1],[-1,-1,-1,0,-1,1,0]];
const planetIndex: Record<string, number> = { Sun:0, Moon:1, Mars:2, Mercury:3, Jupiter:4, Venus:5, Saturn:6 };
export type MatchPerson = { name: string; nakshatraIdx: number; rashiIdx: number; pada: number };
export type ScoreRow = { name: string; points: number; max: number; note: string };
export type MatchCheck = { name: string; status: "pass" | "warn" | "fail"; description: string };
export type MatchResult = { score: number; level: string; color: string; verdict: string; guna: ScoreRow[]; checks: MatchCheck[]; groom: MatchPerson; bride: MatchPerson; nakshatra: { groomTara: number; brideTara: number; groomTaraNature: string; brideTaraNature: string; groomYoni: string; brideYoni: string; yoniScore: number; groomGana: string; brideGana: string; groomNadi: string; brideNadi: string; groomRajju: string; brideRajju: string }; shashta: { groomToBride: number; brideToGroom: number; is68: boolean; is212: boolean; is59: boolean; hasDosham: boolean; cancelled: boolean; groomLord: string; brideLord: string; impact: string } };
const mod = (n: number, m: number) => ((n % m) + m) % m;
const range = (a: number, b: number) => [mod(b-a, 12)+1, mod(a-b, 12)+1];
function lordsFriendly(a: number, b: number) { const x = lords[a], y = lords[b]; if (x === y) return true; const i = planetIndex[x], j = planetIndex[y]; return friendship[i][j] >= 0 && friendship[j][i] >= 0; }
export function calculateMatch(groom: MatchPerson, bride: MatchPerson): MatchResult {
  const gi = groom.nakshatraIdx, bi = bride.nakshatraIdx, gr = groom.rashiIdx, br = bride.rashiIdx;
  const [d1,d2] = range(gr,br), combination = (a: number,b: number) => (d1===a&&d2===b)||(d1===b&&d2===a), friendly = lordsFriendly(gr,br);
  const sameNadi = nadi[gi] === nadi[bi], nadiCancelled = sameNadi && ((gr===br&&gi!==bi)||(gi===bi&&gr!==br));
  const yScore = yoniMatrix[yoni[gi]][yoni[bi]], taraGood = (x: number,y: number) => [1,3,5,7,8].includes(mod(y-x,27)%9);
  const taraNumber = (day: number, birth: number) => mod(day-birth,27)%9+1;
  const taraNature = (number: number) => ["Neutral","Good","Bad","Good","Bad","Good","Bad","Good","Very Good"][number-1];
  const groomTara=taraNumber(gi,bi), brideTara=taraNumber(bi,gi), groomTaraNature=taraNature(groomTara), brideTaraNature=taraNature(brideTara);
  const tara1 = taraGood(gi,bi), tara2 = taraGood(bi,gi);
  const l1 = planetIndex[lords[gr]], l2 = planetIndex[lords[br]], f1=friendship[l1][l2], f2=friendship[l2][l1];
  const gSet=vashya[gr]||[], bSet=vashya[br]||[], mutual=gSet.includes(br)&&bSet.includes(gr), oneWay=gSet.includes(br)||bSet.includes(gr);
  const vashyaNote=gr===br?"Same Rashi — Full Vashya":mutual?"Mutual Vashya — Full compatibility":oneWay?"One-way Vashya — Partial compatibility":"No Vashya — Not compatible";
  const taraNote=tara1&&tara2?"Both directions auspicious — Full Tara compatibility":tara1||tara2?"One direction auspicious — Partial Tara":"Neither direction auspicious — No Tara match";
  const yoniQual=yScore===4?"Same animal — Excellent":yScore===3?"Friendly animals — Good":yScore===2?"Neutral animals — Average":yScore===1?"Enemy animals — Poor":"Sworn enemies — Very poor";
  const grahaQual=f1===1&&f2===1?"Both friends — Excellent":((f1===1&&f2===0)||(f1===0&&f2===1))?"One friend, one neutral — Good":f1===0&&f2===0?"Both neutral — Average":((f1===1&&f2===-1)||(f1===-1&&f2===1))?"One friend, one enemy — Poor":((f1===0&&f2===-1)||(f1===-1&&f2===0))?"One neutral, one enemy — Bad":"Both enemies — Very poor";
  const relation=combination(6,8)?"6/8 (Shashta Ashtaka)":combination(2,12)?"2/12 (Dwirdwadasha)":"5/9 (Pancha Navama)";
  const guna: ScoreRow[] = [
    {name:"Varna", max:1, points:varna[gr]>=varna[br]?1:0, note:`Groom: ${["Shudra","Vaishya","Kshatriya","Brahmin"][varna[gr]]}, Bride: ${["Shudra","Vaishya","Kshatriya","Brahmin"][varna[br]]}${varna[gr]>=varna[br]?" — Compatible":" — Groom's varna is lower"}`},
    {name:"Vashya",max:2,points:gr===br||mutual?2:oneWay?1:0,note:vashyaNote},
    {name:"Tara",max:3,points:tara1&&tara2?3:tara1||tara2?1.5:0,note:taraNote},
    {name:"Yoni",max:4,points:yScore,note:`Groom: ${yoniNames[yoni[gi]]}, Bride: ${yoniNames[yoni[bi]]} — ${yoniQual}`},
    {name:"Graha Maitri",max:5,points:l1===l2?5:f1===1&&f2===1?5:(f1===1&&f2===0)||(f1===0&&f2===1)?4:f1===0&&f2===0?3:(f1===1&&f2===-1)||(f1===-1&&f2===1)?1:(f1===0&&f2===-1)||(f1===-1&&f2===0)?0.5:0,note:l1===l2?`Same Rashi lord (${lords[gr]}) — Excellent mental compatibility`:`${lords[gr]} & ${lords[br]} — ${grahaQual}`},
    {name:"Gana",max:6,points:[[6,5,1],[5,6,0],[1,0,6]][gana[gi]][gana[bi]],note:`Groom: ${["Deva","Manushya","Rakshasa"][gana[gi]]}, Bride: ${["Deva","Manushya","Rakshasa"][gana[bi]]} — ${([[6,5,1],[5,6,0],[1,0,6]][gana[gi]][gana[bi]]>=5?"Good":([[6,5,1],[5,6,0],[1,0,6]][gana[gi]][gana[bi]]>=1?"Average":"Incompatible"))} temperament match`},
    {name:"Bhakoot",max:7,points:!(combination(6,8)||combination(2,12)||combination(5,9))||friendly?7:0,note:!(combination(6,8)||combination(2,12)||combination(5,9))?"No inauspicious Rashi combination — Full score":friendly?`${relation} found but cancelled by Rashi lord friendship — Full score`:`${relation} Dosha — ${rashis[gr]} & ${rashis[br]}`},
    {name:"Nadi",max:8,points:!sameNadi||nadiCancelled?8:0,note:!sameNadi?`Different Nadi (${["Aadi (Vata)","Madhya (Pitta)","Antya (Kapha)"][nadi[gi]]} & ${["Aadi (Vata)","Madhya (Pitta)","Antya (Kapha)"][nadi[bi]]}) — No dosha`:nadiCancelled?gr===br?"Same Nadi but different Nakshatra in same Rashi — Dosha cancelled":"Same Nakshatra but different Rashi — Dosha cancelled":`Same Nadi (${["Aadi (Vata)","Madhya (Pitta)","Antya (Kapha)"][nadi[gi]]}) — Nadi Dosha! Serious health/progeny concerns`},
  ];
  const vedha = vedhaPairs.some(([a,b])=>(gi===a&&bi===b)||(gi===b&&bi===a));
  const checks: MatchCheck[] = [
    {name:"Rajju",status:rajju[gi]===rajju[bi]?"fail":"pass",description:rajju[gi]===rajju[bi]?`Same Rajju (${rajjuNames[rajju[gi]]})`:`Different Rajju · no dosha`},
    {name:"Vedha",status:vedha?"fail":"pass",description:vedha?`Vedha pair: ${nakshatras[gi]} and ${nakshatras[bi]}`:"No Vedha pair"},
    {name:"Shashta Ashtaka",status:combination(6,8)?friendly?"warn":"fail":"pass",description:combination(6,8)?friendly?"6/8 relationship, cancelled by Rashi lord friendship":"6/8 Rashi relationship":"No 6/8 relationship"},
    {name:"Dwirdwadasha",status:combination(2,12)?friendly?"warn":"fail":"pass",description:combination(2,12)?friendly?"2/12 relationship, cancelled by Rashi lord friendship":"2/12 Rashi relationship":"No 2/12 relationship"},
    {name:"Pancha Navama",status:combination(5,9)?friendly?"warn":"fail":"pass",description:combination(5,9)?friendly?"5/9 relationship, cancelled by Rashi lord friendship":"5/9 Rashi relationship":"No 5/9 relationship"},
    {name:"Stree Deergha",status:mod(gi-bi,27)>9?"pass":"warn",description:`Bride-to-groom star count: ${mod(gi-bi,27)} · ${mod(gi-bi,27)>9?"satisfied":"not met"}`},
    {name:"Mahendra",status:[4,7,10,13,16,19,22,25].includes(mod(gi-bi,27)+1)?"pass":"warn",description:`${[4,7,10,13,16,19,22,25].includes(mod(gi-bi,27)+1)?"Present":"Absent"} · a supportive factor in traditional matching`},
    {name:"Nadi Dosha",status:!sameNadi?"pass":nadiCancelled?"warn":"fail",description:!sameNadi?"Different Nadi":nadiCancelled?"Same Nadi, cancellation applies":"Same Nadi without cancellation"},
  ];
  const score=guna.reduce((sum,g)=>sum+g.points,0), critical=checks.some(c=>(["Rajju","Vedha","Shashta Ashtaka","Nadi Dosha"].includes(c.name))&&c.status==="fail");
  const level=critical||score<14?"Not Recommended":score>=33?"Excellent":score>=25?"Very Good":score>=21?"Good":score>=18?"Average":"Below Average";
  const color=level==="Excellent"?"#2e7d32":level==="Very Good"?"#4caf50":level==="Good"?"#8bc34a":level==="Average"?"#f9a825":level==="Below Average"?"#ff9800":"#e53935";
  const is68=combination(6,8), is212=combination(2,12), is59=combination(5,9), hasDosham=is68||is212||is59;
  const impact=is68?"Enmity, disease, sudden troubles between couple":is212?"Financial losses, separation risk":is59?"Issues with children and fortune":"No Rashi dosham — Rashis are in safe positions";
  return {score,level,color,verdict:`${level} · ${score.toFixed(1)} out of 36`,guna,checks,groom,bride,nakshatra:{groomTara,brideTara,groomTaraNature,brideTaraNature,groomYoni: yoniNames[yoni[gi]],brideYoni:yoniNames[yoni[bi]],yoniScore:yScore,groomGana:["Deva","Manushya","Rakshasa"][gana[gi]],brideGana:["Deva","Manushya","Rakshasa"][gana[bi]],groomNadi:["Aadi (Vata)","Madhya (Pitta)","Antya (Kapha)"][nadi[gi]],brideNadi:["Aadi (Vata)","Madhya (Pitta)","Antya (Kapha)"][nadi[bi]],groomRajju:rajjuNames[rajju[gi]],brideRajju:rajjuNames[rajju[bi]]},shashta:{groomToBride:d1,brideToGroom:d2,is68,is212,is59,hasDosham,cancelled:hasDosham&&friendly,groomLord:lords[gr],brideLord:lords[br],impact}};
}
export { rashis, nakshatras };
