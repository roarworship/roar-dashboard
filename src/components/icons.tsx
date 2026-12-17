const P: Record<string, React.ReactNode> = {
  home: <path d="M3 11l9-7 9 7v9H3z" />,
  team: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .7 3.2 2.5 3.5 5.2" /></>,
  forum: <path d="M4 5h16v11H9l-5 4z" />,
  ev: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></>,
  chev: <path d="M6 9l6 6 6-6" />,
};
export const Icon = ({ k, className }: { k: keyof typeof P | string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className}>{P[k]}</svg>
);
