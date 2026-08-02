import { useState, useMemo, useCallback } from "react";
import DATA from "./data.json";
import MultiSelect from "./components/MultiSelect.jsx";
import SeatPill from "./components/SeatPill.jsx";
import useDebounced from "./hooks/useDebounced.js";

const COLLEGES = DATA.colleges;
const ROWS = DATA.rows;

const COMMUNITIES = ["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"];

const BRANCH_OPTIONS = Array.from(new Set(ROWS.map((r) => r.b)))
  .sort()
  .map((b) => ({ value: b, label: b }));

const DISTRICT_OPTIONS = Array.from(new Set(Object.values(COLLEGES).map((c) => c.district)))
  .sort((a, b) => (a === "Other") - (b === "Other") || a.localeCompare(b))
  .map((d) => ({ value: d, label: d }));

const COLLEGE_OPTIONS = Object.entries(COLLEGES)
  .map(([code, c]) => ({ value: code, label: c.name, district: c.district }))
  .sort((a, b) => a.label.localeCompare(b.label));

function rowTotal(r) {
  return COMMUNITIES.reduce((sum, k) => sum + r[k], 0);
}

function normalizeCollegeName(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "");
}

export default function App() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput, 150);
  const [collegeNameInput, setCollegeNameInput] = useState("");
  const collegeNameQuery = useDebounced(collegeNameInput, 150);
  const [branches, setBranches] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [collegeCodes, setCollegeCodes] = useState([]);
  const [community, setCommunity] = useState("ALL");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [minSeats, setMinSeats] = useState(1);
  const [sortBy, setSortBy] = useState("college");
  const [visibleCount, setVisibleCount] = useState(150);

  const resetFilters = useCallback(() => {
    setSearchInput("");
    setCollegeNameInput("");
    setBranches([]);
    setDistricts([]);
    setCollegeCodes([]);
    setCommunity("ALL");
    setOnlyAvailable(true);
    setMinSeats(1);
    setSortBy("college");
    setVisibleCount(150);
  }, []);

  const branchSet = useMemo(() => new Set(branches), [branches]);
  const districtSet = useMemo(() => new Set(districts), [districts]);
  const collegeSet = useMemo(() => new Set(collegeCodes), [collegeCodes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cq = normalizeCollegeName(collegeNameQuery);
    let rows = ROWS.filter((r) => {
      const college = COLLEGES[r.c];
      if (branchSet.size && !branchSet.has(r.b)) return false;
      if (districtSet.size && !districtSet.has(college.district)) return false;
      if (collegeSet.size && !collegeSet.has(r.c)) return false;
      if (cq && !normalizeCollegeName(college.name).includes(cq)) return false;
      if (q) {
        const hay = (college.name + " " + r.b + " " + r.c + " " + r.bc).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (onlyAvailable) {
        if (community === "ALL") {
          if (rowTotal(r) < minSeats) return false;
        } else {
          if (r[community] < minSeats) return false;
        }
      }
      return true;
    });

    rows = rows.slice().sort((a, b) => {
      if (sortBy === "college") {
        const ca = COLLEGES[a.c].name,
          cb = COLLEGES[b.c].name;
        return ca.localeCompare(cb) || a.b.localeCompare(b.b);
      }
      if (sortBy === "branch") {
        return a.b.localeCompare(b.b) || COLLEGES[a.c].name.localeCompare(COLLEGES[b.c].name);
      }
      if (sortBy === "seats-desc") {
        const va = community === "ALL" ? rowTotal(a) : a[community];
        const vb = community === "ALL" ? rowTotal(b) : b[community];
        return vb - va;
      }
      if (sortBy === "seats-asc") {
        const va = community === "ALL" ? rowTotal(a) : a[community];
        const vb = community === "ALL" ? rowTotal(b) : b[community];
        return va - vb;
      }
      return 0;
    });

    return rows;
  }, [
    search,
    collegeNameQuery,
    branchSet,
    districtSet,
    collegeSet,
    community,
    onlyAvailable,
    minSeats,
    sortBy,
  ]);

  const totals = useMemo(() => {
    const collegeAgg = new Set();
    let totalSeats = 0;
    filtered.forEach((r) => {
      collegeAgg.add(r.c);
      totalSeats += community === "ALL" ? rowTotal(r) : r[community];
    });
    return { rows: filtered.length, colleges: collegeAgg.size, seats: totalSeats };
  }, [filtered, community]);

  const visibleRows = filtered.slice(0, visibleCount);

  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <div>
            <p className="eyebrow">Directorate of Technical Education, Chennai · Round 1</p>
            <h1 className="title">
              TNEA 2026 <em>Vacancy</em> Explorer
            </h1>
            <p className="subtitle">
              General academic vacancy position after Round&nbsp;1 counselling — browse open
              seats by course, college, location and community.
            </p>
          </div>
          <div className="header-stats">
            <div className="stat">
              <div className="num">{totals.rows.toLocaleString()}</div>
              <div className="lbl">Programme rows</div>
            </div>
            <div className="stat">
              <div className="num">{totals.colleges.toLocaleString()}</div>
              <div className="lbl">Colleges</div>
            </div>
            <div className="stat">
              <div className="num">{totals.seats.toLocaleString()}</div>
              <div className="lbl">{community === "ALL" ? "Vacant seats" : community + " seats"}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="layout">
        <aside className="panel filters">
          <h2>
            Filters
            <button className="reset-link" onClick={resetFilters}>
              Reset
            </button>
          </h2>

          <div className="field">
            <label htmlFor="q">
              Quick search <span className="hint">college, course or code</span>
            </label>
            <input
              id="q"
              type="search"
              placeholder="e.g. PSG, Anna University, CSE…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setVisibleCount(150);
              }}
            />
          </div>

          <div className="field">
            <label htmlFor="collegeName">
              College name <span className="hint">live filter, no need to open the list</span>
            </label>
            <input
              id="collegeName"
              type="search"
              placeholder="Type to filter by college name…"
              value={collegeNameInput}
              onChange={(e) => {
                setCollegeNameInput(e.target.value);
                setVisibleCount(150);
              }}
            />
          </div>

          <MultiSelect
            label="Course / Branch"
            hint={"(" + BRANCH_OPTIONS.length + ")"}
            options={BRANCH_OPTIONS}
            selected={branches}
            onChange={(v) => {
              setBranches(v);
              setVisibleCount(150);
            }}
            placeholder="All courses"
          />

          <MultiSelect
            label="Location / District"
            hint={"(" + DISTRICT_OPTIONS.length + ")"}
            options={DISTRICT_OPTIONS}
            selected={districts}
            onChange={(v) => {
              setDistricts(v);
              setVisibleCount(150);
            }}
            placeholder="All Tamil Nadu"
          />

          <MultiSelect
            label="College"
            hint={"(" + COLLEGE_OPTIONS.length + ") pick specific colleges"}
            options={COLLEGE_OPTIONS}
            selected={collegeCodes}
            onChange={(v) => {
              setCollegeCodes(v);
              setVisibleCount(150);
            }}
            placeholder="All colleges"
          />

          <div className="field">
            <label>
              Community <span className="hint">seat availability column</span>
            </label>
            <div className="community-grid">
              <button
                type="button"
                className={"comm-btn" + (community === "ALL" ? " active" : "")}
                onClick={() => setCommunity("ALL")}
              >
                ALL
              </button>
              {COMMUNITIES.map((c) => (
                <button
                  type="button"
                  key={c}
                  className={"comm-btn" + (community === c ? " active" : "")}
                  onClick={() => setCommunity(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <div className="toggle-row">
              <input
                id="avail"
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
              />
              <label htmlFor="avail">Only show rows with vacant seats</label>
            </div>
          </div>

          {onlyAvailable && (
            <div className="field">
              <label htmlFor="minSeats">Minimum seats</label>
              <div className="min-seats-row">
                <input
                  id="minSeats"
                  type="range"
                  min="1"
                  max="15"
                  value={minSeats}
                  onChange={(e) => {
                    setMinSeats(Number(e.target.value));
                    setVisibleCount(150);
                  }}
                />
                <span className="val">{minSeats}</span>
              </div>
            </div>
          )}

          <div className="legend">
            <b>OC</b> Open Category · <b>BC</b> Backward Class · <b>BCM</b> BC Muslim ·
            <b> MBC</b> Most Backward Class · <b>SC</b> Scheduled Caste ·
            <b> SCA</b> SC (Arunthathiyar) · <b>ST</b> Scheduled Tribe.
            <br />
            <br />
            Data source: DoTE TNEA 2026 general academic vacancy position PDF, Round&nbsp;1.
            District is inferred from the printed college address.
          </div>
        </aside>

        <main>
          <div className="panel results-toolbar">
            <div className="result-count">
              Showing <b>{Math.min(visibleCount, filtered.length).toLocaleString()}</b> of{" "}
              <b>{filtered.length.toLocaleString()}</b> matching rows
            </div>
            <div className="sort-row">
              <label htmlFor="sort">Sort</label>
              <select id="sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="college">College name (A–Z)</option>
                <option value="branch">Course name (A–Z)</option>
                <option value="seats-desc">Most seats first</option>
                <option value="seats-asc">Fewest seats first</option>
              </select>
            </div>
          </div>

          <div className="panel table-wrap">
            {visibleRows.length === 0 ? (
              <div className="empty-state">
                <div className="big">No matching rows</div>
                <div>Try widening your filters, or lowering the minimum seat count.</div>
              </div>
            ) : (
              <table className="data">
                <thead>
                  <tr>
                    <th style={{ minWidth: 260 }}>College</th>
                    <th style={{ minWidth: 200 }}>Course</th>
                    {COMMUNITIES.map((c) => (
                      <th key={c} className="num">
                        {c}
                      </th>
                    ))}
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((r, i) => {
                    const college = COLLEGES[r.c];
                    const total = rowTotal(r);
                    return (
                      <tr key={r.c + "-" + r.bc + "-" + i}>
                        <td>
                          <div className="college-name">{college.name}</div>
                          <div className="college-meta">
                            <span className="chip">#{r.c}</span>
                            <span className="chip dist">{college.district}</span>
                          </div>
                        </td>
                        <td>
                          <div className="branch-name">{r.b}</div>
                          <div className="branch-code">{r.bc}</div>
                        </td>
                        {COMMUNITIES.map((c) => (
                          <td key={c} className="num">
                            <SeatPill value={r[c]} highlight={community === c} />
                          </td>
                        ))}
                        <td className="num total">
                          <span className={"seat-pill" + (total === 0 ? " zero" : "")}>
                            {total}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {visibleCount < filtered.length && (
            <div className="load-more">
              <button onClick={() => setVisibleCount((v) => v + 150)}>
                Load more ({(filtered.length - visibleCount).toLocaleString()} remaining)
              </button>
            </div>
          )}
        </main>
      </div>

      <footer className="note">
        Built from "GENERAL ACADEMIC VACANCY POSITION AFTER ROUND 1 COUNSELLING" — TNEA 2026,
        Directorate of Technical Education, Chennai. For official use, always cross-check against
        the source PDF / TNEA portal before making counselling decisions.
      </footer>
    </>
  );
}
