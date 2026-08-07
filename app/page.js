"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Check, Plus, Trash2, Users, ClipboardCheck, ChevronRight, ChevronLeft, X, RefreshCw } from "lucide-react";

const COLORS = {
  navy: "#16232F",
  navySoft: "#20303F",
  cream: "#F7F4EC",
  card: "#FFFFFF",
  amber: "#E2A33B",
  amberDeep: "#B87E22",
  sage: "#4B8368",
  sageBg: "#E7EFE9",
  rust: "#C15B41",
  rustBg: "#F6E7E2",
  ink: "#1F2A33",
  mist: "#8A9199",
  line: "#E4E0D3",
};

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayLabel() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function dateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfWeek(d) {
  const nd = new Date(d);
  const day = nd.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  nd.setDate(nd.getDate() + diff);
  nd.setHours(0, 0, 0, 0);
  return nd;
}

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function datesUpTo(start, end) {
  const dates = [];
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  const last = new Date(end);
  last.setHours(0, 0, 0, 0);
  while (cur <= last) {
    dates.push(dateStr(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function shortLabel(ds) {
  const d = new Date(ds + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function groupByWeek(dates) {
  const groups = {};
  dates.forEach((ds) => {
    const d = new Date(ds + "T00:00:00");
    const ws = dateStr(startOfWeek(d));
    if (!groups[ws]) groups[ws] = [];
    groups[ws].push(ds);
  });
  return groups;
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

async function storageGet(key, shared) {
  if (!shared) {
    if (typeof window === "undefined") return null;
    try {
      const v = window.localStorage.getItem(key);
      return v ? JSON.parse(v) : null;
    } catch (e) {
      return null;
    }
  }
  try {
    const res = await fetch(`/api/storage?key=${encodeURIComponent(key)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.value ?? null;
  } catch (e) {
    return null;
  }
}

async function storageSet(key, value, shared) {
  if (!shared) {
    if (typeof window === "undefined") return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }
  try {
    const res = await fetch("/api/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

const emptyRoster = { employees: [], tasks: [] };

const DEFAULT_NAMES = [
  "Vinu",
  "Abhijith",
  "Amra",
  "Tia",
  "Sachin Shiv",
  "Sachin Sharma",
  "Kavin",
  "Aastha",
  "Aashima",
  "Bilal",
  "Hana",
  "Vaidehi",
];

function seedRoster() {
  return {
    employees: DEFAULT_NAMES.map((name) => ({ id: uid(), name })),
    tasks: [],
  };
}

const DEFAULT_TASKS = [
  ["Pre Search page", "Abhijith"],
  ["Hero widget", "Amra"],
  ["Homepage carousels (regular + themed)", "Aashima"],
  ["SBC section + P1 widget", "Sachin Sharma"],
  ["Deal zone tab", "Amra"],
  ["Baby tab", "Amra"],
  ["Middle button", "Aashima"],
  ["Beauty tab", "Sachin Sharma"],
  ["Health tab", "Sachin Sharma"],
  ["Home tab", "Abhijith"],
  ["Electronics tab", "Abhijith"],
  ["Pre Search page", "Sachin Shiv"],
  ["Splash Screen", "Sachin Shiv"],
  ["SBC section HP", "Tia"],
  ["Hero widget", "Vinu"],
  ["Splash Screen", "Vinu"],
  ["Hero banners", "Bilal"],
  ["Hero banners", "Aastha"],
  ["Big module", "Hana"],
  ["Big module", "Kavin"],
  ["Homepage carousels (regular + themed)", "Kavin"],
  ["SBC section HP -> non food ALL", "Tia"],
  ["SBC section HP -> non food ALL", "Bilal"],
  ["SBC section HP -> food ALL", "Aashima"],
  ["SBC section HP -> core ALL", "Hana"],
  ["SBC section HP -> food ALL", "Vaidehi"],
  ["SBC section HP -> core ALL", "Aastha"],
];

const DEFAULT_SUBTASKS = [
  "Landings are relevant (Products, discounts, etc.) & not breaking",
  "Design is as per guidelines",
  "No blurriness",
  "Hero SKU is visible",
  "Callout is relevant to assortment",
  "Text not cut off/missing",
  "Discount callouts match discounts on products",
  "Tile landings are correct/relevant",
  "Padding is equal across the page",
];

function makeSubtasks() {
  return DEFAULT_SUBTASKS.map((title) => ({ id: uid(), title }));
}

function isTaskDone(task, employeeId, map) {
  if (!task.subtasks || task.subtasks.length === 0) return !!map[`${task.id}::${employeeId}`];
  return task.subtasks.every((st) => map[`${task.id}::${st.id}::${employeeId}`]);
}

function seedTasks(employees) {
  return DEFAULT_TASKS.map(([title, name]) => {
    const emp = employees.find((e) => e.name === name);
    return { id: uid(), title, assignedTo: emp ? emp.id : "all", subtasks: makeSubtasks() };
  });
}

export default function ShiftBoard() {
  const [roster, setRoster] = useState(emptyRoster);
  const [completions, setCompletions] = useState({});
  const [loading, setLoading] = useState(true);
  const [saveError, setSaveError] = useState(false);
  const [view, setView] = useState("me");
  const [myId, setMyId] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [newEmployeeName, setNewEmployeeName] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState("all");
  const [trendsMap, setTrendsMap] = useState({});
  const [trendsLoading, setTrendsLoading] = useState(false);
  const [trendsLoaded, setTrendsLoaded] = useState(false);
  const [trendsSubview, setTrendsSubview] = useState("week");

  const date = todayKey();
  const completionsKey = `completions:${date}`;

  const monthDates = useMemo(() => {
    const today = new Date();
    return datesUpTo(startOfMonth(today), today);
  }, [date]);

  const weekDates = useMemo(() => {
    const today = new Date();
    return datesUpTo(startOfWeek(today), today);
  }, [date]);

  const load = useCallback(async () => {
    setLoading(true);
    const [r, c, mine] = await Promise.all([
      storageGet("roster", true),
      storageGet(completionsKey, true),
      storageGet("my-employee-id", false),
    ]);
    let rosterToUse = r;
    if (!r || r.employees.length === 0) {
      const seeded = seedRoster();
      rosterToUse = { employees: seeded.employees, tasks: r ? r.tasks : [] };
    }
    if (!rosterToUse.tasks || rosterToUse.tasks.length === 0) {
      rosterToUse = { ...rosterToUse, tasks: seedTasks(rosterToUse.employees) };
    }
    if (rosterToUse !== r) {
      await storageSet("roster", rosterToUse, true);
    }
    setRoster(rosterToUse);
    setCompletions(c || {});
    if (mine && rosterToUse.employees.some((e) => e.id === mine)) {
      setMyId(mine);
    }
    setLoading(false);
  }, [completionsKey]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (view !== "trends" || trendsLoaded) return;
    (async () => {
      setTrendsLoading(true);
      const results = await Promise.all(monthDates.map((d) => storageGet(`completions:${d}`, true)));
      const map = {};
      monthDates.forEach((d, i) => {
        map[d] = results[i] || {};
      });
      setTrendsMap(map);
      setTrendsLoaded(true);
      setTrendsLoading(false);
    })();
  }, [view, trendsLoaded, monthDates]);

  const saveRoster = async (next) => {
    setRoster(next);
    const ok = await storageSet("roster", next, true);
    setSaveError(!ok);
  };

  const toggleSubtask = async (taskId, subtaskId, employeeId) => {
    const k = `${taskId}::${subtaskId}::${employeeId}`;
    const next = { ...completions, [k]: !completions[k] };
    if (!next[k]) delete next[k];
    setCompletions(next);
    const ok = await storageSet(completionsKey, next, true);
    setSaveError(!ok);
  };

  const pickMe = async (id) => {
    setMyId(id);
    await storageSet("my-employee-id", id, false);
  };

  const switchMe = async () => {
    setMyId(null);
    await storageSet("my-employee-id", null, false);
  };

  const tasksFor = useCallback(
    (employeeId) => roster.tasks.filter((t) => t.assignedTo === "all" || t.assignedTo === employeeId),
    [roster.tasks]
  );

  const statFor = useCallback(
    (employeeId) => {
      const list = tasksFor(employeeId);
      const done = list.filter((t) => isTaskDone(t, employeeId, completions)).length;
      return { done, total: list.length };
    },
    [tasksFor, completions]
  );

  const overall = useMemo(() => {
    let done = 0,
      total = 0;
    roster.employees.forEach((e) => {
      const s = statFor(e.id);
      done += s.done;
      total += s.total;
    });
    return { done, total };
  }, [roster.employees, statFor]);

  const zeroCompletionNames = useMemo(
    () =>
      roster.employees
        .filter((e) => {
          const s = statFor(e.id);
          return s.total > 0 && s.done === 0;
        })
        .map((e) => e.name),
    [roster.employees, statFor]
  );

  const effectiveTrendsMap = useMemo(() => ({ ...trendsMap, [date]: completions }), [trendsMap, completions, date]);

  const computeRangeStat = useCallback(
    (dates, employeeId) => {
      const tasks = tasksFor(employeeId);
      let done = 0;
      dates.forEach((d) => {
        const map = effectiveTrendsMap[d] || {};
        tasks.forEach((t) => {
          if (isTaskDone(t, employeeId, map)) done += 1;
        });
      });
      return { done, total: tasks.length * dates.length };
    },
    [tasksFor, effectiveTrendsMap]
  );

  const weeklyStats = useMemo(
    () => roster.employees.map((e) => ({ id: e.id, name: e.name, ...computeRangeStat(weekDates, e.id) })),
    [roster.employees, computeRangeStat, weekDates]
  );

  const monthlyStats = useMemo(
    () => roster.employees.map((e) => ({ id: e.id, name: e.name, ...computeRangeStat(monthDates, e.id) })),
    [roster.employees, computeRangeStat, monthDates]
  );

  const weekBreakdown = useMemo(() => {
    const groups = groupByWeek(monthDates);
    return Object.keys(groups)
      .sort()
      .map((ws) => ({
        weekStart: ws,
        label: shortLabel(ws),
        employees: roster.employees.map((e) => ({ id: e.id, name: e.name, ...computeRangeStat(groups[ws], e.id) })),
      }));
  }, [monthDates, roster.employees, computeRangeStat]);

  const addEmployee = async () => {
    const name = newEmployeeName.trim();
    if (!name) return;
    const next = { ...roster, employees: [...roster.employees, { id: uid(), name }] };
    setNewEmployeeName("");
    await saveRoster(next);
  };

  const removeEmployee = async (id) => {
    const next = {
      ...roster,
      employees: roster.employees.filter((e) => e.id !== id),
      tasks: roster.tasks.map((t) => (t.assignedTo === id ? { ...t, assignedTo: "all" } : t)),
    };
    await saveRoster(next);
    if (myId === id) switchMe();
  };

  const addTask = async () => {
    const title = newTaskTitle.trim();
    if (!title) return;
    const next = { ...roster, tasks: [...roster.tasks, { id: uid(), title, assignedTo: newTaskAssignee, subtasks: makeSubtasks() }] };
    setNewTaskTitle("");
    setNewTaskAssignee("all");
    await saveRoster(next);
  };

  const removeTask = async (id) => {
    const next = { ...roster, tasks: roster.tasks.filter((t) => t.id !== id) };
    await saveRoster(next);
  };

  const displayFont = { fontFamily: "'Barlow Condensed', sans-serif" };
  const bodyFont = { fontFamily: "'Inter', sans-serif" };
  const monoFont = { fontFamily: "'JetBrains Mono', monospace" };

  if (loading) {
    return (
      <div style={{ ...bodyFont, minHeight: 300, display: "flex", alignItems: "center", justifyContent: "center", color: COLORS.mist }}>
        Loading board…
      </div>
    );
  }

  const me = roster.employees.find((e) => e.id === myId);
  const pct = overall.total ? Math.round((overall.done / overall.total) * 100) : 0;

  return (
    <div style={{ ...bodyFont, minHeight: 400, background: COLORS.cream, borderRadius: 16, overflow: "hidden", border: `1px solid ${COLORS.line}` }}>
      {/* Header shell */}
      <div style={{ background: COLORS.navy, padding: "20px 24px", color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ ...displayFont, fontSize: 26, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", lineHeight: 1 }}>
              QC Tracker
            </div>
            <div style={{ ...bodyFont, fontSize: 13, color: "#A9B3BC", marginTop: 4 }}>{todayLabel()}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ ...monoFont, fontSize: 30, fontWeight: 600, color: COLORS.amber, lineHeight: 1 }}>{pct}%</div>
            <div style={{ ...bodyFont, fontSize: 12, color: "#A9B3BC", marginTop: 2 }}>
              {overall.done}/{overall.total} tasks done team-wide
            </div>
          </div>
        </div>

        {/* Segmented progress bar */}
        <div style={{ display: "flex", gap: 3, marginTop: 16 }}>
          {Array.from({ length: Math.max(overall.total, 1) }).map((_, i) => (
            <div
              key={i}
              style={{
                height: 6,
                flex: 1,
                borderRadius: 2,
                background: overall.total && i < overall.done ? COLORS.amber : "rgba(255,255,255,0.15)",
              }}
            />
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
          <button
            onClick={() => setView("me")}
            style={{
              ...displayFont,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              fontSize: 14,
              padding: "7px 16px",
              borderRadius: 20,
              border: "none",
              cursor: "pointer",
              background: view === "me" ? COLORS.amber : "rgba(255,255,255,0.08)",
              color: view === "me" ? COLORS.navy : "#D6DCE1",
              fontWeight: 700,
            }}
          >
            My tasks
          </button>
          <button
            onClick={() => setView("board")}
            style={{
              ...displayFont,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              fontSize: 14,
              padding: "7px 16px",
              borderRadius: 20,
              border: "none",
              cursor: "pointer",
              background: view === "board" ? COLORS.amber : "rgba(255,255,255,0.08)",
              color: view === "board" ? COLORS.navy : "#D6DCE1",
              fontWeight: 700,
            }}
          >
            Team board
          </button>
          <button
            onClick={() => setView("trends")}
            style={{
              ...displayFont,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              fontSize: 14,
              padding: "7px 16px",
              borderRadius: 20,
              border: "none",
              cursor: "pointer",
              background: view === "trends" ? COLORS.amber : "rgba(255,255,255,0.08)",
              color: view === "trends" ? COLORS.navy : "#D6DCE1",
              fontWeight: 700,
            }}
          >
            Trends
          </button>
        </div>
      </div>

      {/* Alerts */}
      {zeroCompletionNames.length > 0 && (
        <div
          style={{
            background: COLORS.rustBg,
            borderBottom: `1px solid ${COLORS.rust}33`,
            padding: "12px 24px",
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 16, lineHeight: "18px" }}>⚠️</span>
          <div style={{ fontSize: 13, color: COLORS.rust }}>
            <span style={{ fontWeight: 700 }}>0% completed today: </span>
            {zeroCompletionNames.join(", ")}
          </div>
        </div>
      )}

      {/* Body */}
      <div style={{ padding: 24 }}>
        {saveError && (
          <div style={{ background: COLORS.rustBg, color: COLORS.rust, padding: "8px 12px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
            Couldn't save that change. Check your connection and try again.
          </div>
        )}

        {view === "me" && (
          <MeView
            roster={roster}
            me={me}
            myId={myId}
            pickMe={pickMe}
            switchMe={switchMe}
            tasksFor={tasksFor}
            completions={completions}
            toggleSubtask={toggleSubtask}
            statFor={statFor}
            colors={COLORS}
            displayFont={displayFont}
            monoFont={monoFont}
          />
        )}

        {view === "board" && (
          <BoardView
            roster={roster}
            statFor={statFor}
            tasksFor={tasksFor}
            completions={completions}
            colors={COLORS}
            displayFont={displayFont}
            monoFont={monoFont}
            showAdmin={showAdmin}
            setShowAdmin={setShowAdmin}
            newEmployeeName={newEmployeeName}
            setNewEmployeeName={setNewEmployeeName}
            addEmployee={addEmployee}
            removeEmployee={removeEmployee}
            newTaskTitle={newTaskTitle}
            setNewTaskTitle={setNewTaskTitle}
            newTaskAssignee={newTaskAssignee}
            setNewTaskAssignee={setNewTaskAssignee}
            addTask={addTask}
            removeTask={removeTask}
          />
        )}

        {view === "trends" && (
          <TrendsView
            loading={trendsLoading}
            subview={trendsSubview}
            setSubview={setTrendsSubview}
            weeklyStats={weeklyStats}
            monthlyStats={monthlyStats}
            weekBreakdown={weekBreakdown}
            colors={COLORS}
            displayFont={displayFont}
            monoFont={monoFont}
          />
        )}
      </div>
    </div>
  );
}

function MeView({ roster, me, myId, pickMe, switchMe, tasksFor, completions, toggleSubtask, statFor, colors, displayFont, monoFont }) {
  const [expanded, setExpanded] = useState({});

  if (roster.employees.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "32px 12px", color: colors.mist }}>
        <Users size={28} style={{ marginBottom: 8, opacity: 0.5 }} />
        <div style={{ fontSize: 14 }}>No one's on the roster yet. Add your team from the Team board tab.</div>
      </div>
    );
  }

  if (!myId || !me) {
    return (
      <div>
        <div style={{ fontSize: 14, color: colors.ink, marginBottom: 14, fontWeight: 500 }}>Who's checking in?</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
          {roster.employees.map((e) => (
            <button
              key={e.id}
              onClick={() => pickMe(e.id)}
              style={{
                background: colors.card,
                border: `1px solid ${colors.line}`,
                borderRadius: 12,
                padding: "14px 12px",
                cursor: "pointer",
                textAlign: "left",
                fontSize: 14,
                color: colors.ink,
                fontWeight: 500,
              }}
            >
              {e.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const tasks = tasksFor(myId);
  const stat = statFor(myId);
  const donePct = stat.total ? Math.round((stat.done / stat.total) * 100) : 0;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <div style={{ ...displayFont, fontSize: 20, fontWeight: 700, color: colors.ink, textTransform: "uppercase", letterSpacing: 0.5 }}>
            {me.name}
          </div>
          <div style={{ fontSize: 13, color: colors.mist, marginTop: 2 }}>
            <span style={monoFont}>
              {stat.done}/{stat.total}
            </span>{" "}
            tasks fully checked today
          </div>
        </div>
        <button
          onClick={switchMe}
          style={{ fontSize: 12, color: colors.mist, background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}
        >
          Not you?
        </button>
      </div>

      {tasks.length === 0 ? (
        <div style={{ color: colors.mist, fontSize: 14, padding: "20px 0" }}>No tasks assigned to you today.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tasks.map((t) => {
            const subtasks = t.subtasks || [];
            const doneCount = subtasks.filter((st) => completions[`${t.id}::${st.id}::${myId}`]).length;
            const done = subtasks.length > 0 && doneCount === subtasks.length;
            const isOpen = !!expanded[t.id];
            return (
              <div
                key={t.id}
                style={{
                  borderRadius: 12,
                  border: `1px solid ${done ? colors.sage : colors.line}`,
                  background: done ? colors.sageBg : colors.card,
                  overflow: "hidden",
                }}
              >
                <button
                  onClick={() => setExpanded((prev) => ({ ...prev, [t.id]: !prev[t.id] }))}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "14px 16px",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      border: `2px solid ${done ? colors.sage : colors.mist}`,
                      background: done ? colors.sage : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {done && <Check size={14} color="#fff" strokeWidth={3} />}
                  </div>
                  <span
                    style={{
                      fontSize: 15,
                      color: done ? colors.sage : colors.ink,
                      textDecoration: done ? "line-through" : "none",
                      fontWeight: 500,
                      flex: 1,
                    }}
                  >
                    {t.title}
                  </span>
                  <span style={{ ...monoFont, fontSize: 12, color: colors.mist }}>
                    {doneCount}/{subtasks.length}
                  </span>
                  <ChevronRight
                    size={16}
                    color={colors.mist}
                    style={{ transform: isOpen ? "rotate(90deg)" : "none", transition: "transform 0.15s", flexShrink: 0 }}
                  />
                </button>

                {isOpen && subtasks.length > 0 && (
                  <div style={{ padding: "0 16px 14px 50px", display: "flex", flexDirection: "column", gap: 8 }}>
                    {subtasks.map((st) => {
                      const stDone = !!completions[`${t.id}::${st.id}::${myId}`];
                      return (
                        <button
                          key={st.id}
                          onClick={() => toggleSubtask(t.id, st.id, myId)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            textAlign: "left",
                            padding: "2px 0",
                          }}
                        >
                          <div
                            style={{
                              width: 17,
                              height: 17,
                              borderRadius: 5,
                              border: `2px solid ${stDone ? colors.sage : colors.mist}`,
                              background: stDone ? colors.sage : "transparent",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            {stDone && <Check size={11} color="#fff" strokeWidth={3} />}
                          </div>
                          <span
                            style={{
                              fontSize: 13,
                              color: stDone ? colors.sage : colors.ink,
                              textDecoration: stDone ? "line-through" : "none",
                            }}
                          >
                            {st.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {donePct === 100 && stat.total > 0 && (
        <div style={{ marginTop: 16, fontSize: 13, color: colors.sage, fontWeight: 500 }}>All done for today — nice work.</div>
      )}
    </div>
  );
}

function StatRow({ name, done, total, colors, monoFont }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div style={{ background: colors.card, border: `1px solid ${colors.line}`, borderRadius: 12, padding: "12px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: colors.ink }}>{name}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ ...monoFont, fontSize: 12, color: colors.mist }}>
            {done}/{total}
          </span>
          <span style={{ ...monoFont, fontSize: 14, fontWeight: 600, color: pct === 100 && total > 0 ? colors.sage : colors.ink, minWidth: 36, textAlign: "right" }}>
            {pct}%
          </span>
        </div>
      </div>
      <div style={{ height: 5, borderRadius: 2, background: colors.line, marginTop: 8, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 && total > 0 ? colors.sage : colors.amber, borderRadius: 2 }} />
      </div>
    </div>
  );
}

function TrendsView({ loading, subview, setSubview, weeklyStats, monthlyStats, weekBreakdown, colors, displayFont, monoFont }) {
  if (loading) {
    return <div style={{ color: colors.mist, fontSize: 14, padding: "24px 0", textAlign: "center" }}>Crunching the numbers…</div>;
  }

  const stats = subview === "week" ? weeklyStats : monthlyStats;
  const sorted = [...stats].sort((a, b) => (b.total ? b.done / b.total : 0) - (a.total ? a.done / a.total : 0));

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <button
          onClick={() => setSubview("week")}
          style={{
            fontSize: 13,
            fontWeight: 500,
            padding: "6px 14px",
            borderRadius: 20,
            border: `1px solid ${subview === "week" ? colors.navy : colors.line}`,
            background: subview === "week" ? colors.navy : "transparent",
            color: subview === "week" ? "#fff" : colors.ink,
            cursor: "pointer",
          }}
        >
          This week
        </button>
        <button
          onClick={() => setSubview("month")}
          style={{
            fontSize: 13,
            fontWeight: 500,
            padding: "6px 14px",
            borderRadius: 20,
            border: `1px solid ${subview === "month" ? colors.navy : colors.line}`,
            background: subview === "month" ? colors.navy : "transparent",
            color: subview === "month" ? "#fff" : colors.ink,
            cursor: "pointer",
          }}
        >
          This month
        </button>
      </div>

      {sorted.length === 0 ? (
        <div style={{ color: colors.mist, fontSize: 14 }}>No data to summarize yet.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sorted.map((s) => (
            <StatRow key={s.id} name={s.name} done={s.done} total={s.total} colors={colors} monoFont={monoFont} />
          ))}
        </div>
      )}

      {subview === "month" && weekBreakdown.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <div style={{ ...displayFont, fontSize: 14, fontWeight: 700, color: colors.ink, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>
            Weekly breakdown
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "6px 8px", color: colors.mist, fontWeight: 500, borderBottom: `1px solid ${colors.line}` }}>Member</th>
                  {weekBreakdown.map((w) => (
                    <th key={w.weekStart} style={{ textAlign: "center", padding: "6px 8px", color: colors.mist, fontWeight: 500, borderBottom: `1px solid ${colors.line}` }}>
                      Wk of {w.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weekBreakdown[0].employees.map((e, idx) => (
                  <tr key={e.id}>
                    <td style={{ padding: "6px 8px", color: colors.ink, fontWeight: 500, borderBottom: `1px solid ${colors.line}` }}>{e.name}</td>
                    {weekBreakdown.map((w) => {
                      const emp = w.employees[idx];
                      const pct = emp.total ? Math.round((emp.done / emp.total) * 100) : null;
                      return (
                        <td
                          key={w.weekStart}
                          style={{
                            ...monoFont,
                            textAlign: "center",
                            padding: "6px 8px",
                            color: pct === null ? colors.mist : pct === 100 ? colors.sage : colors.ink,
                            borderBottom: `1px solid ${colors.line}`,
                          }}
                        >
                          {pct === null ? "—" : `${pct}%`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function BoardView({
  roster,
  statFor,
  tasksFor,
  completions,
  colors,
  displayFont,
  monoFont,
  showAdmin,
  setShowAdmin,
  newEmployeeName,
  setNewEmployeeName,
  addEmployee,
  removeEmployee,
  newTaskTitle,
  setNewTaskTitle,
  newTaskAssignee,
  setNewTaskAssignee,
  addTask,
  removeTask,
}) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ ...displayFont, fontSize: 16, fontWeight: 700, color: colors.ink, textTransform: "uppercase", letterSpacing: 0.5 }}>
          Team status
        </div>
        <button
          onClick={() => setShowAdmin(!showAdmin)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            color: colors.navy,
            background: "none",
            border: `1px solid ${colors.line}`,
            borderRadius: 20,
            padding: "6px 12px",
            cursor: "pointer",
            fontWeight: 500,
          }}
        >
          {showAdmin ? "Done editing" : "Manage roster"}
          {showAdmin ? <X size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {roster.employees.length === 0 ? (
        <div style={{ textAlign: "center", padding: "24px 12px", color: colors.mist, fontSize: 14 }}>
          Add employees below to start building the board.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: showAdmin ? 24 : 0 }}>
          {roster.employees.map((e) => {
            const stat = statFor(e.id);
            const pct = stat.total ? Math.round((stat.done / stat.total) * 100) : 0;
            const complete = stat.total > 0 && stat.done === stat.total;
            const tasks = tasksFor(e.id);
            return (
              <div
                key={e.id}
                style={{
                  background: colors.card,
                  border: `1px solid ${colors.line}`,
                  borderRadius: 12,
                  padding: "14px 16px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: colors.ink }}>{e.name}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ ...monoFont, fontSize: 13, color: colors.mist }}>
                      {stat.done}/{stat.total}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                        padding: "3px 10px",
                        borderRadius: 20,
                        background: complete ? colors.sageBg : stat.done > 0 ? "#FCF1DC" : colors.rustBg,
                        color: complete ? colors.sage : stat.done > 0 ? colors.amberDeep : colors.rust,
                      }}
                    >
                      {stat.total === 0 ? "No tasks" : complete ? "Complete" : stat.done > 0 ? "In progress" : "Not started"}
                    </span>
                  </div>
                </div>
                {tasks.length > 0 && (
                  <div style={{ display: "flex", gap: 3, marginTop: 10 }}>
                    {tasks.map((t) => (
                      <div
                        key={t.id}
                        title={t.title}
                        style={{
                          height: 5,
                          flex: 1,
                          borderRadius: 2,
                          background: isTaskDone(t, e.id, completions) ? colors.sage : colors.line,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showAdmin && (
        <div style={{ borderTop: `1px solid ${colors.line}`, paddingTop: 20, display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Employees admin */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: colors.ink, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Employees
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
              {roster.employees.map((e) => (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, color: colors.ink, padding: "4px 0" }}>
                  <span>{e.name}</span>
                  <button onClick={() => removeEmployee(e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: colors.rust, display: "flex" }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={newEmployeeName}
                onChange={(ev) => setNewEmployeeName(ev.target.value)}
                onKeyDown={(ev) => ev.key === "Enter" && addEmployee()}
                placeholder="Employee name"
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: `1px solid ${colors.line}`,
                  fontSize: 14,
                  fontFamily: "inherit",
                }}
              />
              <button
                onClick={addEmployee}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  background: colors.navy,
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "0 14px",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          {/* Tasks admin */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: colors.ink, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Daily tasks
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
              {roster.tasks.map((t) => (
                <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, color: colors.ink, padding: "4px 0" }}>
                  <span>
                    {t.title}{" "}
                    <span style={{ color: colors.mist, fontSize: 12 }}>
                      — {t.assignedTo === "all" ? "everyone" : roster.employees.find((e) => e.id === t.assignedTo)?.name || "unassigned"}
                    </span>
                  </span>
                  <button onClick={() => removeTask(t.id)} style={{ background: "none", border: "none", cursor: "pointer", color: colors.rust, display: "flex" }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                value={newTaskTitle}
                onChange={(ev) => setNewTaskTitle(ev.target.value)}
                onKeyDown={(ev) => ev.key === "Enter" && addTask()}
                placeholder="Task description"
                style={{
                  flex: "1 1 160px",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: `1px solid ${colors.line}`,
                  fontSize: 14,
                  fontFamily: "inherit",
                }}
              />
              <select
                value={newTaskAssignee}
                onChange={(ev) => setNewTaskAssignee(ev.target.value)}
                style={{
                  padding: "9px 10px",
                  borderRadius: 8,
                  border: `1px solid ${colors.line}`,
                  fontSize: 14,
                  fontFamily: "inherit",
                  background: "#fff",
                }}
              >
                <option value="all">Everyone</option>
                {roster.employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <button
                onClick={addTask}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  background: colors.navy,
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "0 14px",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>
            <div style={{ fontSize: 12, color: colors.mist, marginTop: 8 }}>Tasks reset automatically each day — nothing to clear manually.</div>
          </div>
        </div>
      )}
    </div>
  );
}
