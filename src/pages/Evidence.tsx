import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { evidence, describeCountry, pct, years, type Evidence as EvidenceData } from "../lib/evidence";
import { useRole } from "../lib/RoleContext";

const card = "rounded-lg border border-rule bg-white p-4";
function EvidencePanels({ data: ev }: { data: EvidenceData }) {
  const [name, setName] = useState(ev.countries[0].name);
  const c = ev.countries.find(x => x.name === name) ?? ev.countries[0];
  const b = ev.beyondAccess;
  const val = (year: number) => ev.world.find(point => point.year === year)?.value;
  return <>

    <section className={card} aria-labelledby="p1"><h2 id="p1" className="font-serif text-xl font-bold">1. Access has grown</h2>
      <p className="mt-1">World share of people with some formal education: <b>{pct(val(ev.world[0].year)!)}</b> in {ev.world[0].year} to <b>{pct(val(2020)!)}</b> in 2020. The series dips from {pct(val(2000)!)} in 2000 to {pct(val(2010)!)} in 2010. The file does not say which age group this covers.</p>
      <div className="mt-2 h-56 w-full" role="img" aria-label={`Line chart of the world share with some formal education, every year in the file, ${ev.world[0].year} to 2020`}>
        <ResponsiveContainer><LineChart data={ev.world} margin={{ left: -10, right: 10 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="year" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} /><Tooltip formatter={(v: number) => pct(v)} /><Line type="monotone" dataKey="value" stroke="#1F4E8C" dot /></LineChart></ResponsiveContainer></div>
      <details className="mt-1 text-sm"><summary className="cursor-pointer font-bold text-book">Show the values</summary><ul className="mt-1 columns-2">{ev.world.map(w => <li key={w.year}>{w.year}: {pct(w.value)}</li>)}</ul></details></section>

    <section className={card} aria-labelledby="p2"><h2 id="p2" className="font-serif text-xl font-bold">2. Access is not enough</h2>
      <p className="mt-1 text-sm">Learning-adjusted years of school (LAYS), 2020. This is not a literacy test.</p>
      <ul className="mt-1 space-y-1">{ev.laysGroups.map(g => <li key={g.entity} className="flex items-center gap-2 text-sm"><span className="w-44 shrink-0">{g.entity}</span>
        {g.value === null ? <span>No data</span> : <><div className="h-3 flex-1 rounded bg-rule"><div className="h-3 rounded bg-book" style={{ width: `${(g.value / 12) * 100}%` }} /></div><b className="w-10 text-right">{years(g.value)}</b></>}</li>)}</ul>
      <p className="mt-2">{b.hits} of {b.matched} matched entity codes (World excluded) had at least {b.shareCut}% of the population with some formal education and LAYS below {b.laysCut} in {b.year}. Our team chose the cut-off of {b.laysCut}.</p>
      <details className="mt-1 text-sm"><summary className="cursor-pointer font-bold text-book">Show the {b.hits}</summary><p className="mt-1">{b.names.join("; ")}</p></details></section>

    <section className={card} aria-labelledby="p3"><h2 id="p3" className="font-serif text-xl font-bold">3. Secondary enrolment gap, 2018</h2>
      <p className="mt-1 text-sm">Net secondary enrolment. This is not dropout or retention.</p>
      <table className="mt-1 w-full text-sm"><thead><tr className="text-left"><th className="py-1 pr-2">Region</th><th className="pr-2">Female</th><th>Male</th></tr></thead>
        <tbody>{ev.secondary2018.map(r => <tr key={r.entity} className="border-t border-rule"><td className="py-1 pr-2">{r.entity}</td><td className="pr-2">{r.female === null ? "No data" : pct(r.female)}</td><td>{r.male === null ? "No data" : pct(r.male)}</td></tr>)}</tbody></table></section>

    <section className={card} aria-labelledby="p4"><h2 id="p4" className="font-serif text-xl font-bold">4. What is missing</h2>
      <label className="mt-1 block text-sm">Country <select className="ml-1 rounded-md border border-book bg-white px-2 py-1" value={name} onChange={e => setName(e.target.value)}>{ev.countries.map(x => <option key={x.code}>{x.name}</option>)}</select></label>
      <table className="mt-2 w-full text-sm"><caption className="sr-only">Values for {c.name}</caption><thead><tr className="text-left"><th className="py-1 pr-2">Measure</th><th className="pr-2">Value</th><th>Year</th></tr></thead>
        <tbody>{describeCountry(c).map(r => <tr key={r.measure} className="border-t border-rule align-top"><td className="py-1 pr-2">{r.measure}</td><td className={`pr-2 ${r.value === "No data" || r.value === "Not in these files" ? "font-semibold text-warn" : ""}`}>{r.value}</td><td>{r.year ?? ""}</td></tr>)}</tbody></table></section>
  </>;
}

export default function Evidence() {
  const { setRole } = useRole(); const nav = useNavigate();
  return <div className="mx-auto max-w-4xl space-y-5">
    <header><h1 className="font-serif text-3xl font-bold">Evidence View</h1>
      {evidence && <><p className="mt-1 text-lg">The supplied data shows wider education challenges but says nothing about books.</p>
        <p className="mt-1 text-sm">Source: files supplied by the hackathon organisers. The files do not state their original publisher. Years differ by measure, so these are not all current figures.</p></>}</header>

    {evidence ? <EvidencePanels data={evidence} /> : <section className={card} aria-labelledby="evidence-unavailable">
      <h2 id="evidence-unavailable" className="font-serif text-xl font-bold">Education data is not available here</h2>
      <p className="mt-1 max-w-prose">This deployment does not include the organiser dataset, so there are no national charts or country figures to show.</p>
    </section>}

    <section className="rounded-lg border-2 border-book bg-book-tint p-4"><h2 className="font-serif text-xl font-bold">From national figures to one school</h2>
      <p className="mt-1 text-sm">National figures do not tell us a school's need. A school book check starts from that school's own counts.</p>
      <button className="mt-2 rounded-md bg-book px-5 py-3 font-bold text-white hover:bg-ink" onClick={() => { setRole("School staff"); nav("/books"); }}>Start a school book check</button></section>
  </div>;
}
