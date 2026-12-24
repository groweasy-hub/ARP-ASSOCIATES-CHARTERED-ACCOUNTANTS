import styled, { css } from "styled-components";

/*
 * Shared pieces that explain "how far has this work got":
 *   - StageStepper: Pending → In Progress → With client → Done
 *   - TeamProgress: one row per employee with a stage bar and counts
 * plus small helpers used by Tasks and the Dashboard.
 */

export const taskStages = [
  { key: "Pending", label: "Pending", short: "Pending", color: "#c9e3d3" },
  { key: "In Progress", label: "In Progress", short: "In progress", color: "#86c3a0" },
  { key: "Waiting for Client", label: "Waiting for Client", short: "With client", color: "#4e9a71" },
  { key: "Completed", label: "Completed", short: "Done", color: "#2f7a52" },
];

const green = "#2f7a52";
const red = "#b42318";

const dayStart = (value = new Date()) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const isDone = (task) => task?.workStatus === "Completed";

export const isOverdue = (task) => {
  if (!task?.dueDate || isDone(task)) return false;
  const due = dayStart(task.dueDate);
  return !Number.isNaN(due.getTime()) && due < dayStart();
};

export const isThisMonth = (value) => {
  if (!value) return false;
  const date = new Date(value);
  const now = new Date();
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  );
};

export const doneThisMonth = (task) => isDone(task) && isThisMonth(task.updatedAt);

export const initials = (name = "") =>
  String(name)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

export const timeAgo = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const latestComment = (task) =>
  task?.comments?.length ? task.comments[task.comments.length - 1] : null;

/** When anyone last touched the task: newest comment, else last save. */
export const lastActivityAt = (task) => latestComment(task)?.createdAt || task?.updatedAt || task?.createdAt;

const avatarPalette = ["#0254a0", "#2f7a52", "#7a4bb3", "#b4541f", "#1f7a8c", "#9a3b6a"];
export const avatarColor = (seed = "") => {
  let hash = 0;
  for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return avatarPalette[hash % avatarPalette.length];
};

export const Avatar = styled.span`
  display: inline-grid;
  flex: 0 0 auto;
  width: ${({ $size }) => $size || 28}px;
  height: ${({ $size }) => $size || 28}px;
  place-items: center;
  border-radius: 50%;
  background: ${({ $seed }) => avatarColor($seed)};
  color: #ffffff;
  font-size: ${({ $size }) => Math.round((($size || 28) * 0.38))}px;
  letter-spacing: 0.02em;
  line-height: 1;
`;

/* ---------- Stage stepper ---------- */

const Stepper = styled.ol`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Step = styled.li`
  position: relative;
  display: grid;
  justify-items: center;
  gap: ${({ $size }) => ($size === "lg" ? "8px" : "5px")};
  min-width: 0;
  color: ${({ $state }) => ($state === "todo" ? "#98a3b3" : $state === "current" ? "#0d2244" : green)};
  font-size: ${({ $size }) => ($size === "lg" ? "0.72rem" : "0.6rem")};
  text-align: center;

  /* connector to the previous step */
  &:not(:first-child)::before {
    position: absolute;
    top: ${({ $size }) => ($size === "lg" ? "11px" : "6px")};
    right: 50%;
    left: -50%;
    height: 2px;
    content: "";
    background: ${({ $state }) => ($state === "todo" ? "#e3e8ee" : green)};
  }

  span {
    overflow: hidden;
    max-width: 100%;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const Dot = styled.i`
  position: relative;
  z-index: 1;
  display: grid;
  width: ${({ $size }) => ($size === "lg" ? "24px" : "14px")};
  height: ${({ $size }) => ($size === "lg" ? "24px" : "14px")};
  place-items: center;
  box-sizing: border-box;
  border: 2px solid ${({ $state }) => ($state === "todo" ? "#d5dce5" : green)};
  border-radius: 50%;
  background: ${({ $state }) => ($state === "done" ? green : "#ffffff")};
  color: #ffffff;
  font-style: normal;

  ${({ $state, $size }) =>
    $state === "current" &&
    css`
      box-shadow: 0 0 0 ${$size === "lg" ? "5px" : "3px"} rgba(47, 122, 82, 0.16);

      &::after {
        width: ${$size === "lg" ? "10px" : "6px"};
        height: ${$size === "lg" ? "10px" : "6px"};
        content: "";
        border-radius: 50%;
        background: ${green};
      }
    `}

  svg {
    width: ${({ $size }) => ($size === "lg" ? "12px" : "8px")};
    height: ${({ $size }) => ($size === "lg" ? "12px" : "8px")};
  }
`;

const tick = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export function StageStepper({ status, size = "sm" }) {
  const current = Math.max(taskStages.findIndex((stage) => stage.key === status), 0);
  const completed = status === "Completed";
  return (
    <Stepper aria-label={`Stage ${current + 1} of 4: ${taskStages[current].label}`}>
      {taskStages.map((stage, index) => {
        const state =
          index < current || (completed && index === current) ? "done" : index === current ? "current" : "todo";
        return (
          <Step key={stage.key} $state={state} $size={size} aria-current={state === "current" ? "step" : undefined}>
            <Dot $state={state} $size={size}>{state === "done" ? tick : null}</Dot>
            <span>{size === "lg" ? stage.label : stage.short}</span>
          </Step>
        );
      })}
    </Stepper>
  );
}

/* ---------- Team progress ---------- */

const TeamWrap = styled.div`
  display: grid;
`;

const TeamHead = styled.div`
  display: grid;
  grid-template-columns: minmax(180px, 1.3fr) minmax(220px, 2fr) repeat(3, 72px) minmax(110px, 0.8fr);
  gap: 14px;
  align-items: center;
  padding: 10px 18px;
  border-bottom: 1px solid #eef1f5;
  background: #fbfcfd;
  color: #7a8699;
  font-size: 0.64rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  span:nth-child(n + 3):not(:last-child) {
    text-align: center;
  }

  @media (max-width: 900px) {
    display: none;
  }
`;

const TeamRow = styled.button`
  display: grid;
  grid-template-columns: minmax(180px, 1.3fr) minmax(220px, 2fr) repeat(3, 72px) minmax(110px, 0.8fr);
  gap: 14px;
  align-items: center;
  width: 100%;
  padding: 12px 18px;
  border: 0;
  border-bottom: 1px solid #f0f3f7;
  background: ${({ $active }) => ($active ? "#eef4fb" : "#ffffff")};
  box-shadow: ${({ $active }) => ($active ? "inset 3px 0 0 #0254a0" : "none")};
  color: #0d2244;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 150ms ease;

  &:last-child {
    border-bottom: 0;
  }

  &:hover {
    background: ${({ $active }) => ($active ? "#eef4fb" : "#f7f9fc")};
  }

  &:focus-visible {
    outline: 2px solid #0254a0;
    outline-offset: -2px;
  }

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "who stats"
      "bar bar"
      "last last";
    gap: 8px 12px;
    padding: 14px 16px;

    > [data-area="who"] { grid-area: who; }
    > [data-area="bar"] { grid-area: bar; }
    > [data-area="stats"] { grid-area: stats; }
    > [data-area="last"] { grid-area: last; }
  }
`;

const Who = styled.span`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  strong {
    display: block;
    overflow: hidden;
    font-size: 0.82rem;
    font-weight: 400;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    display: block;
    color: #7a8699;
    font-size: 0.68rem;
  }
`;

const BarCell = styled.span`
  display: grid;
  gap: 6px;
  min-width: 0;
`;

const StackBar = styled.span`
  display: flex;
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: #eef1f5;

  i {
    height: 100%;
  }

  i + i {
    box-shadow: inset 2px 0 0 #ffffff;
  }
`;

const BarLegend = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  color: #5d6b80;
  font-size: 0.66rem;

  em {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-style: normal;
    white-space: nowrap;
  }

  em::before {
    width: 7px;
    height: 7px;
    content: "";
    border-radius: 2px;
    background: #c9d2dd;
  }
`;

const LegendSwatch = styled.em`
  &::before {
    background: ${({ $color }) => $color} !important;
  }
`;

const Count = styled.span`
  display: grid;
  justify-items: center;
  font-size: 1rem;
  line-height: 1;
  color: ${({ $tone }) => ($tone === "danger" ? red : $tone === "success" ? green : "#0d2244")};
  opacity: ${({ $zero }) => ($zero ? 0.35 : 1)};

  @media (max-width: 900px) {
    display: none;
  }
`;

const MobileStats = styled.span`
  display: none;
  gap: 6px;

  @media (max-width: 900px) {
    display: flex;
  }

  b {
    padding: 3px 8px;
    border-radius: 999px;
    background: #f2f5f9;
    color: #0d2244;
    font-size: 0.66rem;
    font-weight: 400;
    white-space: nowrap;
  }

  b[data-tone="danger"] {
    background: #fbeeee;
    color: ${red};
  }
`;

const LastCell = styled.span`
  min-width: 0;
  color: #5d6b80;
  font-size: 0.7rem;
  line-height: 1.35;

  b {
    display: block;
    color: #0d2244;
    font-weight: 400;
  }

  @media (max-width: 900px) {
    b {
      display: inline;
    }

    b::after {
      content: " · ";
      color: #98a3b3;
    }
  }
`;

const EmptyTeam = styled.div`
  padding: 28px 18px;
  color: #5d6b80;
  font-size: 0.8rem;
  text-align: center;
`;

/**
 * Build one summary per person. Employees with no work still appear so the
 * super admin can see who has spare capacity.
 */
export function buildTeamRows(tasks = [], employees = []) {
  const rows = new Map();
  const ensure = (id, name) => {
    const key = String(id || "unassigned");
    if (!rows.has(key)) {
      rows.set(key, {
        id: key,
        name: name || "Unassigned",
        byStage: { Pending: 0, "In Progress": 0, "Waiting for Client": 0 },
        open: 0,
        overdue: 0,
        doneMonth: 0,
        lastAt: null,
        lastTask: null,
      });
    }
    return rows.get(key);
  };

  employees.forEach((employee) => ensure(employee.id, employee.name || employee.email));

  tasks.forEach((task) => {
    const row = ensure(task.assignedTo?.id, task.assignedTo?.name || task.assignedTo?.email);
    if (isDone(task)) {
      if (doneThisMonth(task)) row.doneMonth += 1;
    } else {
      row.open += 1;
      row.byStage[task.workStatus] = (row.byStage[task.workStatus] || 0) + 1;
      if (isOverdue(task)) row.overdue += 1;
    }
    const at = latestComment(task)?.createdAt;
    if (at && (!row.lastAt || new Date(at) > new Date(row.lastAt))) {
      row.lastAt = at;
      row.lastTask = task;
    }
  });

  return [...rows.values()].sort(
    (a, b) => b.overdue - a.overdue || b.open - a.open || a.name.localeCompare(b.name),
  );
}

export function TeamProgress({ tasks, employees, selectedId, onSelect, limit }) {
  const rows = buildTeamRows(tasks, employees);
  const shown = limit ? rows.slice(0, limit) : rows;

  if (!rows.length) return <EmptyTeam>No employees or tasks yet.</EmptyTeam>;

  return (
    <TeamWrap>
      <TeamHead aria-hidden="true">
        <span>Employee</span>
        <span>Where their work is</span>
        <span>Open</span>
        <span>Overdue</span>
        <span>Done (month)</span>
        <span>Last update</span>
      </TeamHead>
      {shown.map((row) => {
        const total = row.open + row.doneMonth;
        const parts = [
          ...taskStages.slice(0, 3).map((stage) => ({ ...stage, value: row.byStage[stage.key] || 0 })),
          { ...taskStages[3], value: row.doneMonth },
        ];
        return (
          <TeamRow
            key={row.id}
            type="button"
            $active={String(selectedId) === row.id}
            onClick={() => onSelect?.(row.id)}
            title={`Show ${row.name}'s tasks`}
          >
            <Who data-area="who">
              <Avatar $seed={row.name} $size={32}>{initials(row.name)}</Avatar>
              <span style={{ minWidth: 0 }}>
                <strong>{row.name}</strong>
                <small>
                  {row.open ? `${row.open} open task${row.open === 1 ? "" : "s"}` : "No open work"}
                </small>
              </span>
            </Who>
            <BarCell data-area="bar">
              <StackBar aria-hidden="true">
                {total
                  ? parts.map((part) =>
                      part.value ? (
                        <i key={part.key} style={{ width: `${(part.value / total) * 100}%`, background: part.color }} />
                      ) : null,
                    )
                  : null}
              </StackBar>
              <BarLegend>
                {total ? (
                  parts
                    .filter((part) => part.value)
                    .map((part) => (
                      <LegendSwatch key={part.key} $color={part.color}>
                        {part.value} {part.short.toLowerCase()}
                      </LegendSwatch>
                    ))
                ) : (
                  <span>Nothing assigned this month</span>
                )}
              </BarLegend>
            </BarCell>
            <Count $zero={!row.open}>{row.open}</Count>
            <Count $tone="danger" $zero={!row.overdue}>{row.overdue}</Count>
            <Count $tone="success" $zero={!row.doneMonth}>{row.doneMonth}</Count>
            <MobileStats data-area="stats">
              <b>{row.open} open</b>
              {row.overdue ? <b data-tone="danger">{row.overdue} overdue</b> : null}
            </MobileStats>
            <LastCell data-area="last">
              {row.lastAt ? (
                <>
                  <b>{timeAgo(row.lastAt)}</b>
                  {row.lastTask?.service}
                </>
              ) : (
                "No updates yet"
              )}
            </LastCell>
          </TeamRow>
        );
      })}
    </TeamWrap>
  );
}
