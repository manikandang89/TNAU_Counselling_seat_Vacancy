import { useState, useMemo, useRef, useEffect } from "react";

export default function MultiSelect({ label, hint, options, selected, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const q = query.trim().toLowerCase();
  const filteredOptions = q
    ? options.filter((o) => o.label.toLowerCase().includes(q))
    : options;

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  function toggle(value) {
    if (selectedSet.has(value)) onChange(selected.filter((v) => v !== value));
    else onChange([...selected, value]);
  }

  function selectAllFiltered() {
    const ids = filteredOptions.map((o) => o.value);
    const merged = new Set([...selected, ...ids]);
    onChange(Array.from(merged));
  }

  return (
    <div className="field ms-field" ref={ref}>
      <label>
        {label} {hint && <span className="hint">{hint}</span>}
      </label>
      <button
        type="button"
        className={"ms-trigger" + (open ? " open" : "")}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{selected.length === 0 ? placeholder : selected.length + " selected"}</span>
        <span className="chevron">{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className="ms-panel">
          <input
            autoFocus
            type="search"
            className="ms-search"
            placeholder={"Search " + label.toLowerCase() + "…"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="ms-actions">
            <button type="button" onClick={selectAllFiltered}>
              Select {q ? "matching" : "all"}
            </button>
            <button type="button" onClick={() => onChange([])} disabled={selected.length === 0}>
              Clear
            </button>
          </div>
          <div className="ms-list">
            {filteredOptions.length === 0 && <div className="ms-empty">No matches</div>}
            {filteredOptions.slice(0, 400).map((o) => (
              <label key={o.value} className="ms-item">
                <input
                  type="checkbox"
                  checked={selectedSet.has(o.value)}
                  onChange={() => toggle(o.value)}
                />
                <span>{o.label}</span>
              </label>
            ))}
            {filteredOptions.length > 400 && (
              <div className="ms-empty">
                Keep typing to narrow {filteredOptions.length - 400} more…
              </div>
            )}
          </div>
        </div>
      )}

      {selected.length > 0 && (
        <div className="chips chips-wrap">
          {selected.slice(0, 8).map((v) => {
            const opt = options.find((o) => o.value === v);
            return (
              <span key={v} className="chip removable" onClick={() => toggle(v)}>
                {opt ? opt.label : v} <span className="x">×</span>
              </span>
            );
          })}
          {selected.length > 8 && <span className="chip">+{selected.length - 8} more</span>}
        </div>
      )}
    </div>
  );
}
