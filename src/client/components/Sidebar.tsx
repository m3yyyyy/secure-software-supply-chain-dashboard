const links = [
  ["OV", "Overview", "#overview"], ["GT", "Release gate", "#gate"], ["RK", "Risk queue", "#risk"],
  ["CK", "Controls", "#controls"], ["SB", "Inventory", "#inventory"], ["EX", "Exceptions", "#exceptions"], ["AU", "Audit", "#audit"]
] as const;

export function Sidebar() {
  return (
    <aside className="sidebar">
      <a className="brand" href="#overview" aria-label="ChainGuard Control home">
        <span className="brand-mark">CG</span>
        <span><strong>ChainGuard</strong><small>Supply chain control</small></span>
      </a>
      <nav aria-label="Dashboard sections">
        {links.map(([icon, label, href], index) => <a className={index === 0 ? "active" : ""} href={href} key={href}><span>{icon}</span>{label}</a>)}
      </nav>
      <div className="sidebar-safety">
        <span><i /> Read-only lab</span>
        <p>No package downloads, release commands, or deployments.</p>
      </div>
    </aside>
  );
}
