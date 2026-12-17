/* eslint-disable @next/next/no-img-element */
export default function Home() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
      <div style={{ display: "grid", gap: 18, justifyItems: "center" }}>
        <img src="/logo-light.png" alt="ROAR" style={{ height: 64 }} />
        <p style={{ opacity: 0.7, margin: 0 }}>Team dashboard. Coming soon.</p>
      </div>
    </main>
  );
}
