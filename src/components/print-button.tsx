"use client";
export function PrintButton({ label = "Print" }: { label?: string }) {
  return <button type="button" className="btn b-ln" onClick={() => window.print()}>{label}</button>;
}
