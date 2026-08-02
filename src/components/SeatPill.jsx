export default function SeatPill({ value, highlight }) {
  const cls = "seat-pill" + (value > 0 ? " has" : "") + (highlight ? " highlight" : "");
  return <span className={cls}>{value}</span>;
}
