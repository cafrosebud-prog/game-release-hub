import Link from "next/link";

const GUIDE_ITEMS = [
  { className: "legend-switch", label: "Switch exclusive" },
  { className: "legend-playstation", label: "PlayStation exclusive" },
  { className: "legend-xbox", label: "Xbox exclusive" },
  { className: "legend-pc", label: "PC exclusive" },
  { className: "legend-multi", label: "Multi-platform" },
  { className: "legend-livestream", label: "Livestream" },
  { className: "legend-esports", label: "Esports" },
];

export default function ColorGuidePage() {
  return (
    <main className="calendar-main">
      <header className="calendar-header">
        <div className="calendar-header-row">
          <div>
            <h1 style={{ color: "#ffffff" }}>The Players Hub Color Guide</h1>
            <p style={{ color: "#aaaaaa" }}>Reference for game/event categories in the calendar.</p>
          </div>
          <Link href="/" className="month-nav-today">
            Back to calendar
          </Link>
        </div>
      </header>

      <section className="calendar-toolbar">
        <div className="platform-legend legend-list">
          {GUIDE_ITEMS.map((item) => (
            <div key={item.label} className="legend-item">
              <span className={`legend-dot ${item.className}`} />
              {item.label}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
