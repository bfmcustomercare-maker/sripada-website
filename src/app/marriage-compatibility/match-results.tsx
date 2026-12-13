"use client";

import Image from "next/image";
import { useState } from "react";
import type { CSSProperties } from "react";
import { nakshatras, rashis, type MatchResult } from "./matching";

export function MatchResults({ result, onEdit }: { result: MatchResult; onEdit: () => void }) {
  const [scoreExpanded, setScoreExpanded] = useState(true);
  const [nakshatraExpanded, setNakshatraExpanded] = useState(true);
  const [shashtaExpanded, setShashtaExpanded] = useState(true);
  const taraNames = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyak", "Sadhana", "Naidhana", "Mitra", "Paramamitra"];
  const natureColor = (nature: string) => nature === "Good" || nature === "Very Good" ? "#4caf50" : nature === "Neutral" ? "#f9a825" : "#e53935";
  const taraNature = ["Neutral", "Good", "Bad", "Good", "Bad", "Good", "Bad", "Good", "Very Good"];
  const taraCellColor = (a: string, b: string) => {
    const good = (x: string) => x === "Good" || x === "Very Good";
    if (a === "Bad" && b === "Bad") return "#e53935";
    if ((a === "Bad" && good(b)) || (good(a) && b === "Bad")) return "#f9a825";
    if (a === "Bad" || b === "Bad") return "#e53935";
    if (good(a) || good(b)) return "#4caf50";
    return "#f9a825";
  };
  const taraCellIcon = (a: string, b: string) => {
    const good = (x: string) => x === "Good" || x === "Very Good";
    if (a === "Bad" && b === "Bad") return "✗";
    if ((a === "Bad" && good(b)) || (good(a) && b === "Bad")) return "!";
    if (a === "Bad" || b === "Bad") return "✗";
    if (good(a) || good(b)) return "✓";
    return "!";
  };
  const nakNature = (nature: string) => nature === "Good" || nature === "Very Good";
  const nakBorder = nakNature(result.nakshatra.groomTaraNature) && nakNature(result.nakshatra.brideTaraNature) ? "#4caf50"
    : result.nakshatra.groomTaraNature === "Bad" && result.nakshatra.brideTaraNature === "Bad" ? "#e53935"
    : result.nakshatra.groomTaraNature === "Neutral" && result.nakshatra.brideTaraNature === "Neutral" ? "#f9a825"
    : (result.nakshatra.groomTaraNature === "Bad" && nakNature(result.nakshatra.brideTaraNature)) || (result.nakshatra.brideTaraNature === "Bad" && nakNature(result.nakshatra.groomTaraNature)) ? "#f9a825"
    : (result.nakshatra.groomTaraNature === "Bad" && result.nakshatra.brideTaraNature === "Neutral") || (result.nakshatra.brideTaraNature === "Bad" && result.nakshatra.groomTaraNature === "Neutral") ? "#e53935" : "#4caf50";
  const shashtaColor = !result.shashta.hasDosham ? "#4caf50" : result.shashta.cancelled ? "#f9a825" : "#e53935";
  const shashtaType = result.shashta.is68 ? "Shashta Ashtaka (6/8)" : result.shashta.is212 ? "Dwirdwadasha (2/12)" : result.shashta.is59 ? "Pancha Navama (5/9)" : "";
  const scoreClick = () => setScoreExpanded(value => !value);
  const nakClick = () => setNakshatraExpanded(value => !value);
  const shashtaClick = () => setShashtaExpanded(value => !value);
  return <section className="marriage-results" aria-live="polite">
    <div className="marriage-couple-card">
      <div className="marriage-couple-person"><Image src="/marriage/groom.png" alt="" width={40} height={40} /><b>{result.groom.name}</b><span>{nakshatras[result.groom.nakshatraIdx]}<br />{rashis[result.groom.rashiIdx]}</span></div>
      <div className="marriage-couple-heart" aria-hidden="true">♥</div>
      <div className="marriage-couple-person"><Image src="/marriage/brideleft.png" alt="" width={40} height={40} /><b>{result.bride.name}</b><span>{nakshatras[result.bride.nakshatraIdx]}<br />{rashis[result.bride.rashiIdx]}</span></div>
    </div>
    <aside className="marriage-muhurta-banner">
      <div><span>PLAN YOUR WEDDING</span><b>Find marriage muhurtas in the Sripada app</b><small>Explore auspicious wedding dates and timings.</small></div>
      <a href="https://play.google.com/store/apps/details?id=com.sripada.panchangam" target="_blank" rel="noopener noreferrer">Get the app <svg className="external-arrow-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7" /></svg></a>
    </aside>
    <section className="marriage-flutter-card marriage-ashtakoota" onClick={scoreClick} style={{borderColor:`${result.color}cc`,boxShadow:`0 4px 16px ${result.color}1a`}}>
      <div className="marriage-ashtakoota-heading"><b>Ashtakoota Score</b><div className="marriage-score-ring" style={{ "--score-color": result.color, "--score-progress": `${(result.score / 36) * 100}%` } as CSSProperties}><div><strong>{result.score.toFixed(1)}</strong><span>/ 36</span></div></div></div>
      {scoreExpanded && <div className="marriage-expanded-content"><div className="marriage-ashtakoota-label"><b>Ashtakoota Guna</b></div>{result.guna.map((item) => { const pct=item.points/item.max, color=pct>=.7?"#4caf50":pct>=.4?"#f9a825":"#e53935"; return <article className="marriage-flutter-guna" key={item.name}><div className="marriage-flutter-guna-top"><b>{item.name}</b><strong style={{ color }}>{item.points} / {item.max}</strong></div><div className="marriage-flutter-track"><i style={{ width:`${pct*100}%`, background:color }} /></div><p>{item.note}</p></article>; })}<div className="marriage-flutter-total"><b>Total</b><strong style={{ color:result.color }}>{result.score.toFixed(1)} / 36</strong></div><div className="marriage-level-note" style={{ color:result.color, borderColor:`${result.color}4d`, background:`${result.color}1a` }}>{result.level}</div></div>}
      <button className="marriage-expand-chevron" type="button" aria-label={scoreExpanded?"Collapse Ashtakoota Score":"Expand Ashtakoota Score"} onClick={(event)=>{event.stopPropagation();scoreClick();}} style={{color:result.color}}><span className={scoreExpanded?"is-expanded":""} aria-hidden="true" /></button>
    </section>
    <section className="marriage-flutter-card marriage-nakshatra-section" onClick={nakClick} style={{ borderColor:`${nakBorder}cc`, boxShadow:`0 4px 16px ${nakBorder}1a` }}>
      <h2>Nakshatra Bala</h2><div className="marriage-tara-tiles">{([["Groom",result.groom,result.nakshatra.groomTara,result.nakshatra.groomTaraNature,result.bride],["Bride",result.bride,result.nakshatra.brideTara,result.nakshatra.brideTaraNature,result.groom]] as const).map(([label,person,tara,nature,reference])=>{ const color=natureColor(nature); return <div className="marriage-tara-tile" key={label} style={{background:`${color}0f`,borderColor:`${color}33`}}><b>{label} — {nakshatras[person.nakshatraIdx]}</b><p>{nakshatras[person.nakshatraIdx]} Tara for ({nakshatras[reference.nakshatraIdx]}) <strong style={{color}}>{taraNames[tara-1]}</strong></p></div>; })}</div>
      {nakshatraExpanded && <div className="marriage-tara-grid-wrap"><div className="marriage-tara-grid"><span className="marriage-tara-corner" />{taraNames.map(name=><b key={`h-${name}`}>{name}</b>)}{taraNames.map((rowName,row)=> <div className="marriage-tara-grid-row" key={rowName}><b>{rowName}</b>{taraNames.map((colName,col)=>{const color=taraCellColor(taraNature[row],taraNature[col]),active=row===result.nakshatra.groomTara-1&&col===result.nakshatra.brideTara-1; return <span key={`${rowName}-${colName}`} className={active?"active":""} style={{background:active?color:`${color}1f`,color:active?"#fff":color,borderColor:active?color:"transparent"}}>{taraCellIcon(taraNature[row],taraNature[col])}</span>;})}</div>)}</div><div className="marriage-tara-legend"><span><i style={{background:"#4caf50"}}/>Good</span><span><i style={{background:"#f9a825"}}/>Neutral</span><span><i style={{background:"#e53935"}}/>Bad</span></div></div>}
      <button className="marriage-expand-chevron" type="button" aria-label={nakshatraExpanded?"Collapse Nakshatra Bala":"Expand Nakshatra Bala"} onClick={(event)=>{event.stopPropagation();nakClick();}} style={{color:nakBorder}}><span className={nakshatraExpanded?"is-expanded":""} aria-hidden="true" /></button>
    </section>
    <section className="marriage-flutter-card marriage-shashta-section" onClick={shashtaClick} style={{borderColor:`${shashtaColor}cc`}}>
      <h2>Shashta Ashtakalu</h2><div className="marriage-rashi-comparison"><div><b>{rashis[result.groom.rashiIdx]}</b><small>Rashi lord: {result.shashta.groomLord}</small></div><div className="marriage-rashi-position"><b>{result.shashta.groomToBride}/{result.shashta.brideToGroom}</b><small>Position</small></div><div><b>{rashis[result.bride.rashiIdx]}</b><small>Rashi lord: {result.shashta.brideLord}</small></div></div>
      {shashtaExpanded && <div className="marriage-shashta-detail" style={{background:`${shashtaColor}14`,borderColor:`${shashtaColor}4d`}}><b style={{color:shashtaColor}}>{!result.shashta.hasDosham?"✓ No Dosha — Safe":result.shashta.cancelled?`✓ ${shashtaType} — Dosha cancelled`:`× ${shashtaType} — Dosha found`}</b><p>{result.shashta.impact}</p>{result.shashta.cancelled&&<small>✓ Rashi lords {result.shashta.groomLord} and {result.shashta.brideLord} are friendly — dosha cancelled.</small>}{result.shashta.hasDosham&&!result.shashta.cancelled&&<small className="marriage-shashta-warning">Rashi lords are not mutually friendly.</small>}</div>}
      <button className="marriage-expand-chevron" type="button" aria-label={shashtaExpanded?"Collapse Shashta Ashtakalu":"Expand Shashta Ashtakalu"} onClick={(event)=>{event.stopPropagation();shashtaClick();}} style={{color:shashtaColor}}><span className={shashtaExpanded?"is-expanded":""} aria-hidden="true" /></button>
    </section>
  </section>;
}
