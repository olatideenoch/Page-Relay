import { Component, ReactNode } from "react";
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div role="alert" className="m-4 rounded-lg border border-problem bg-problem-tint p-4"><p className="font-bold">Something went wrong.</p>
      <p className="mt-1 text-sm">Reload the page. If it keeps happening, use "Reset all demo data" on the home page.</p>
      <button className="mt-2 rounded border px-3 py-2" onClick={() => location.reload()}>Reload</button></div>;
  }
}
