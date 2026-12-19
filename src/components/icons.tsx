const P: Record<string, React.ReactNode> = {
  home: <path d="M3 11l9-7 9 7v9H3z" />,
  team: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .7 3.2 2.5 3.5 5.2" /></>,
  forum: <path d="M4 5h16v11H9l-5 4z" />,
  ev: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></>,
  lib: <path d="M4 4h5v16H4zM10 4h5v16h-5zM16 5l4 1-3 14-4-1" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  img: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" /></>,
  inbox: <path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5" />,
  money: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  give: <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
  meet: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3" /></>,
  chev: <path d="M6 9l6 6 6-6" />,
};
export const Icon = ({ k, className }: { k: keyof typeof P | string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className}>{P[k]}</svg>
);
