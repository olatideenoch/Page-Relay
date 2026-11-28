import { lazy, ReactNode, Suspense, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { APP_NAME } from "./lib/constants";
import { RoleCtx, useRole } from "./lib/RoleContext";
import { ROLES, Role, canSee, isRole } from "./lib/roles";
import Home from "./pages/Home";
import GuidedDemo from "./pages/GuidedDemo";
import TeachingGuide from "./pages/TeachingGuide";
import Reader from "./pages/Reader";
import Demos from "./pages/Demos";
const Books = lazy(() => import("./pages/Books"));

const KEY = "pagerelay:role";
const loadRole = (): Role => { try { const r = localStorage.getItem(KEY); return isRole(r) ? r : "Visitor"; } catch { return "Visitor"; } };
const NAV: [string, string][] = [["/", "Home"], ["/demo", "Guided demo"], ["/guide", "Teaching Guide"], ["/reader", "Reading Buddy"], ["/books", "Book Manager"], ["/demos", "Demo screens"]];

function Gate({ path, children }: { path: string; children: ReactNode }) {
  const { role } = useRole();
  if (canSee(role, path)) return <>{children}</>;
  return <div role="status" className="rounded border bg-white p-4"><p className="font-semibold">This space is not part of the {role} demo view.</p>
    <p className="mt-1 text-sm">Use the demo role switcher at the top, or <Link className="underline" to="/demo">start the guided demo</Link>. This is a demo view, not security.</p></div>;
}
export default function App({ initialRole }: { initialRole?: Role }) {
  const [role, setRoleState] = useState<Role>(initialRole ?? loadRole());
  const setRole = (r: Role) => { setRoleState(r); try { localStorage.setItem(KEY, r); } catch { /* storage unavailable */ } };
  return <RoleCtx.Provider value={{ role, setRole }}>
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-2">Skip to content</a>
      <header className="border-b bg-white p-3 print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
          <Link to="/" className="text-lg font-bold">{APP_NAME}</Link>
          <span className="rounded border border-amber-700 px-2 py-0.5 text-xs text-amber-800">SAMPLE DATA</span>
          <label className="ml-auto text-sm">Demo role <select className="rounded border p-1" value={role} onChange={e => setRole(e.target.value as Role)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
          <p className="w-full text-xs text-stone-700">Demo role switcher: not real security.</p>
          <nav aria-label="Main" className="flex w-full flex-wrap gap-x-4 gap-y-1 text-sm underline">{NAV.filter(([p]) => canSee(role, p)).map(([p, l]) => <Link key={p} to={p}>{l}</Link>)}</nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl p-3">
        <p className="mb-2 text-xs text-stone-700 print:hidden">Do not enter real personal information. Adults only: this prototype is not approved for use by real children.</p>
        <Suspense fallback={<p role="status">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/demo" element={<GuidedDemo />} />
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
