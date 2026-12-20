/** Highlighted board: how many coverages each person has taken part in. */
export default function Contributions({ people, currentId }) {
  if (people.length === 0) return null;
  const max = Math.max(...people.map((p) => p.total));

  return (
    <section className="team-section contrib">
      <h2 className="contrib-title">
        نجوم الفريق الإعلامي
      </h2>
      <p className="contrib-sub">عدد المشاركات في التغطيات — شكرًا لكل من يعمل بجد</p>
      <ol className="contrib-grid">
        {people.map((p) => (
          <li
            key={p.key}
            className={"contrib-card" + (p.total === max ? " is-top" : "") + (p.memberId === currentId ? " is-me" : "")}
          >
            <span className="contrib-num">{p.total}</span>
            <span className="contrib-name">{p.name}</span>
            <span className="contrib-dots" aria-hidden="true">
              {Array.from({ length: p.total }, (_, k) => (
                <i key={k} />
              ))}
            </span>
            <span className="contrib-label">{p.total === 1 ? "تغطية" : "تغطيات"}</span>
            {p.total === max && <span className="contrib-badge">الأكثر مشاركة</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
