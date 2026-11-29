import { lazy, ReactNode, Suspense, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { JOURNEY, journeyStep, stepUrl } from "./lib/journey";
import { APP_NAME } from "./lib/constants";
import { RoleCtx, useRole } from "./lib/RoleContext";
import { ROLES, Role, canSee, isRole } from "./lib/roles";
import Home from "./pages/Home";
import GuidedDemo from "./pages/GuidedDemo";
import TeachingGuide from "./pages/TeachingGuide";
import Reader from "./pages/Reader";
import Demos from "./pages/Demos";
const Books = lazy(() => import("./pages/Books"));
const Evidence = lazy(() => import("./pages/Evidence"));

const KEY = "pagerelay:role";
const loadRole = (): Role => { try { const r = localStorage.getItem(KEY); return isRole(r) ? r : "Visitor"; } catch { return "Visitor"; } };
const NAV: [string, string][] = [["/", "Home"], ["/demo", "Guided demo"], ["/evidence", "Evidence View"], ["/guide", "Teaching Guide"], ["/reader", "Reading Buddy"], ["/books", "Book Manager"], ["/demos", "Demo screens"]];

function Gate({ path, children }: { path: string; children: ReactNode }) {
  const { role } = useRole();
  if (canSee(role, path)) return <>{children}</>;
  return <div role="status" className="rounded-lg border border-rule bg-white p-4"><p className="font-bold">This space is not part of the {role} demo view.</p>
    <p className="mt-1 text-sm">Use the demo role switcher at the top, or <Link className="font-bold text-book underline" to="/demo">start the guided demo</Link>. This is a demo view, not security.</p></div>;
}

/** Progress bar for the guided demo. Shown only on a journey screen reached with ?tour=N. Back and Next switch the demo role and open the neighbouring stop. */
function JourneyBar() {
  const loc = useLocation(); const nav = useNavigate(); const { setRole } = useRole();
  const i = journeyStep(loc.pathname, loc.search); if (i === null) return null;
  const go = (j: number) => { setRole(JOURNEY[j].role); nav(stepUrl(j)); };
  const b = "rounded-md border border-book bg-white px-3 py-2 text-sm font-bold text-book hover:bg-book-tint disabled:border-ink/30 disabled:text-ink/60 disabled:hover:bg-white";
  return <nav aria-label="Guided demo progress" className="mb-4 rounded-lg border border-rule bg-white p-3 print:hidden">
    <div className="flex flex-wrap items-center gap-3">
      <p className="flex-1 basis-56 text-sm"><b>Guided demo, step {i + 1} of {JOURNEY.length}:</b> {JOURNEY[i].space}</p>
      <button className={b} disabled={i === 0} onClick={() => go(i - 1)}>Back</button>
      {i < JOURNEY.length - 1 ? <button className="rounded-md bg-book px-4 py-2 text-sm font-bold text-white hover:bg-ink" onClick={() => go(i + 1)}>Next: {JOURNEY[i + 1].space}</button>
        : <button className="rounded-md bg-book px-4 py-2 text-sm font-bold text-white hover:bg-ink" onClick={() => nav("/demo")}>Finish</button>}</div>
    <div className="mt-2 h-2 rounded-full bg-rule" role="progressbar" aria-label="Guided demo progress" aria-valuemin={1} aria-valuemax={JOURNEY.length} aria-valuenow={i + 1} aria-valuetext={`Step ${i + 1} of ${JOURNEY.length}`}><div className="h-2 rounded-full bg-book" style={{ width: `${((i + 1) / JOURNEY.length) * 100}%` }} /></div>
    <p className="mt-1 text-xs">{JOURNEY[i].what}</p>
  </nav>;
}
export default function App({ initialRole }: { initialRole?: Role }) {
  const [role, setRoleState] = useState<Role>(initialRole ?? loadRole());
  const setRole = (r: Role) => { setRoleState(r); try { localStorage.setItem(KEY, r); } catch { /* storage unavailable */ } };
  return <RoleCtx.Provider value={{ role, setRole }}>
    <div className="min-h-screen bg-page text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-2">Skip to content</a>
      <header className="border-b border-rule bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
          <Link to="/" className="font-serif text-xl font-bold text-book">{APP_NAME}</Link>
          <label className="ml-auto flex flex-wrap items-center gap-x-2 text-sm">Demo role <select className="rounded-md border border-book bg-white px-2" value={role} onChange={e => setRole(e.target.value as Role)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
          <p className="w-full text-xs sm:w-auto">Demo role switcher: not real security.</p>
          <nav aria-label="Main" className="-mx-1 flex w-full gap-1 overflow-x-auto pb-1 text-sm">{NAV.filter(([p]) => canSee(role, p)).map(([p, l]) =>
            <NavLink key={p} to={p} end={p === "/"} className={({ isActive }) => `whitespace-nowrap rounded-md px-2 py-2 ${isActive ? "bg-book-tint font-bold text-book underline decoration-2 underline-offset-4" : "text-ink hover:bg-book-tint"}`}>{l}</NavLink>)}</nav>
        </div>
      </header>
      <div className="border-b border-warn/40 bg-warn-tint print:hidden"><p className="mx-auto max-w-6xl px-4 py-1.5 text-sm text-warn"><b>SAMPLE DATA</b> · fictional records only · do not enter real personal information · adults only: not approved for use by real children.</p></div>
      <main id="main" className="mx-auto max-w-6xl px-4 py-5">
        <JourneyBar />
        <Suspense fallback={<p role="status">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/demo" element={<GuidedDemo />} />
            <Route path="/evidence" element={<Evidence />} />
            <Route path="/guide" element={<Gate path="/guide"><TeachingGuide /></Gate>} />
            <Route path="/reader" element={<Gate path="/reader"><Reader /></Gate>} />
            <Route path="/books" element={<Gate path="/books"><Books /></Gate>} />
            <Route path="/demos" element={<Demos />} />
            <Route path="*" element={<div className="p-4"><p className="font-semibold">Page not found.</p><Link className="underline" to="/">Go to the home page</Link></div>} />
          </Routes>
        </Suspense>
      </main>
    </div></RoleCtx.Provider>;
}
