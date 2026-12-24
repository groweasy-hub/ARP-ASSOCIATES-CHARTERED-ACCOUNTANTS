import styled from "styled-components";

/*
 * Shared, minimal card for work items (Tasks and Reminders).
 *
 * Anatomy, top to bottom:
 *   Title ................ • Priority
 *   Client
 *   (● Status)  ▬▬▭▭ 2/4             (status row: chip + meter or tags)
 *   Description, one line            (optional)
 *   - - - - - - - - - - - - - - - - -
 *   LABEL          LABEL             (two-column key details)
 *   Value          Value
 *   ─────────────────────────────────
 *   footer actions
 */

export const tones = {
  neutral: { fg: "#4a5568", bg: "#f2f4f7", bd: "#dde2e8" },
  primary: { fg: "#0254a0", bg: "#eef4fb", bd: "#c9dbef" },
  success: { fg: "#2f7a52", bg: "#edf6f0", bd: "#c6e0cf" },
  warning: { fg: "#9a5b16", bg: "#fbf3e8", bd: "#ead3b1" },
  danger: { fg: "#b42318", bg: "#fbeeee", bd: "#f1c9c5" },
  info: { fg: "#2f6690", bg: "#edf3f8", bd: "#c9d9e6" },
};

export const workStatusTone = (status) =>
  ({
    Pending: "warning",
    "In Progress": "primary",
    "Waiting for Client": "info",
    Completed: "success",
  })[status] || "neutral";

const priorityDot = {
  Low: "#2f7a52",
  Medium: "#c27c1a",
  High: "#c2410c",
  Urgent: "#b42318",
};

const workStages = ["Pending", "In Progress", "Waiting for Client", "Completed"];

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const formatCardDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatWeekday = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { weekday: "short" });
};

/** Plain-language distance to a due date, with a tone for colouring. */
export const relativeDue = (value, done = false) => {
  if (!value || done) return null;
  const due = startOfDay(value);
  if (Number.isNaN(due.getTime())) return null;
  const days = Math.round((due - startOfDay(new Date())) / 86400000);
  const plural = (n) => `${n} day${n === 1 ? "" : "s"}`;
  if (days < 0) return { text: `Overdue by ${plural(-days)}`, tone: "danger" };
  if (days === 0) return { text: "Due today", tone: "warning" };
  if (days === 1) return { text: "Due tomorrow", tone: "warning" };
  if (days <= 3) return { text: `Due in ${plural(days)}`, tone: "warning" };
  return { text: `Due in ${plural(days)}`, tone: "neutral" };
};

/* ---------- Layout ---------- */

export const CardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr));
  gap: 0.75rem;

  @media (max-width: 760px) {
    grid-template-columns: 1fr;
    gap: 0.625rem;
  }
`;

export const Card = styled.article`
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid ${({ $focused }) => ($focused ? "#0254a0" : "#e3e8ee")};
  border-radius: 8px;
  background: #ffffff;
  box-shadow: ${({ $focused }) =>
    $focused ? "0 0 0 3px rgba(2, 84, 160, 0.1)" : "0 1px 2px rgba(13, 34, 68, 0.03)"};
  cursor: ${({ onClick }) => (onClick ? "pointer" : "default")};
  text-align: left;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;

  &::before {
    content: "";
    position: absolute;
    inset: 0 auto 0 0;
    width: 3px;
    background: ${({ $overdue }) => ($overdue ? tones.danger.fg : "transparent")};
  }

  &:hover {
    border-color: ${({ $focused }) => ($focused ? "#0254a0" : "#cdd5df")};
    box-shadow: ${({ $focused }) =>
      $focused ? "0 0 0 3px rgba(2, 84, 160, 0.1)" : "0 4px 14px rgba(13, 34, 68, 0.06)"};
  }
`;

export const CardBody = styled.div`
  display: grid;
  gap: 0.75rem;
  padding: 0.875rem 1rem 0.95rem;
`;

/* Title on the left, priority on the right. */
export const CardHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.625rem;
`;

export const TitleBlock = styled.div`
  min-width: 0;

  h3 {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    color: #0d2244;
    font-size: 0.875rem;
    line-height: 1.3;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  p {
    margin: 0.125rem 0 0;
    overflow: hidden;
    color: #6b778a;
    font-size: 0.74rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

/* Status chip, progress meter and other small tags on one line. */
export const StatusRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
`;

const ChipBase = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  height: 1.25rem;
  padding: 0 0.5rem;
  border-radius: 999px;
  background: ${({ $tone }) => tones[$tone]?.bg || tones.neutral.bg};
  color: ${({ $tone }) => tones[$tone]?.fg || tones.neutral.fg};
  font-size: 0.68rem;
  white-space: nowrap;

  &::before {
    content: "";
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }
`;

export function Chip({ tone = "neutral", children }) {
  return <ChipBase $tone={tone}>{children}</ChipBase>;
}

/* A quiet tag with no dot, for secondary labels such as "Monthly". */
export const Tag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  height: 1.25rem;
  padding: 0 0.45rem;
  border: 1px solid #e3e8ee;
  border-radius: 999px;
  color: #5d6b80;
  font-size: 0.66rem;
  white-space: nowrap;

  svg {
    width: 10px;
    height: 10px;
  }
`;

const PriorityText = styled.span`
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.15rem;
  color: #6b778a;
  font-size: 0.68rem;
  white-space: nowrap;

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${({ $color }) => $color};
  }
`;

export function Priority({ value }) {
  const priority = value || "Medium";
  return (
    <PriorityText $color={priorityDot[priority] || priorityDot.Medium} title={`${priority} priority`}>
      <i aria-hidden="true" />
      {priority}
    </PriorityText>
  );
}

const Meter = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: #8a96a8;
  font-size: 0.66rem;

  b {
    display: inline-flex;
    gap: 2px;
  }

  b i {
    width: 0.75rem;
    height: 4px;
    border-radius: 2px;
    background: #e6ebf1;
  }

  b i[data-on="true"] {
    background: ${({ $color }) => $color};
  }
`;

/* Compact four-step meter: Pending, In Progress, Waiting, Completed. */
export function WorkProgress({ status, tone: toneName }) {
  const reached = Math.max(workStages.indexOf(status) + 1, 0);
  const tone = tones[toneName || workStatusTone(status)] || tones.neutral;
  return (
    <Meter $color={tone.fg} title={`Stage ${reached} of ${workStages.length}`}>
      <b aria-hidden="true">
        {workStages.map((stage, i) => (
          <i data-on={i < reached} key={stage} />
        ))}
      </b>
      {reached}/{workStages.length}
    </Meter>
  );
}

/* Small label-over-value grid for the card's key details. */
export const KeyGrid = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem 0.875rem;
  margin: 0;
  padding-top: 0.75rem;
  border-top: 1px dashed #e6ebf1;
`;

const KeyCell = styled.div`
  min-width: 0;
  grid-column: ${({ $wide }) => ($wide ? "1 / -1" : "auto")};

  dt {
    margin-bottom: 0.15rem;
    color: #8a96a8;
    font-size: 0.62rem;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  dd {
    margin: 0;
    overflow: hidden;
    color: #0d2244;
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    display: block;
    margin-top: 0.1rem;
    color: ${({ $tone }) => (tones[$tone] || tones.neutral).fg};
    font-size: 0.68rem;
  }
`;

export function KeyItem({ label, children, note, wide }) {
  return (
    <KeyCell $tone={note?.tone} $wide={wide}>
      <dt>{label}</dt>
      <dd title={typeof children === "string" ? children : undefined}>{children}</dd>
      {note ? <small>{note.text}</small> : null}
    </KeyCell>
  );
}

/* Kept for older callers: icon, label and value on one row. */
export const Facts = styled.dl`
  display: grid;
  gap: 0.5rem;
  margin: 0;
`;

const FactRow = styled.div`
  display: grid;
  grid-template-columns: 1rem 5.5rem minmax(0, 1fr);
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-size: 0.78rem;

  svg {
    width: 13px;
    height: 13px;
    color: #8a96a8;
  }

  dt {
    color: #6b778a;
  }

  dd {
    display: flex;
    min-width: 0;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0.5rem;
    margin: 0;
    color: #0d2244;
  }
`;

export function Fact({ icon, label, children, note }) {
  return (
    <FactRow>
      {icon}
      <dt>{label}</dt>
      <dd>
        <span>{children}</span>
        {note ? <small style={{ color: (tones[note.tone] || tones.neutral).fg }}>{note.text}</small> : null}
      </dd>
    </FactRow>
  );
}

export const Note = styled.p`
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: #6b778a;
  font-size: 0.74rem;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: ${({ $lines }) => $lines || 2};
`;

export const LatestUpdate = styled.div`
  display: flex;
  gap: 0.375rem;
  min-width: 0;
  padding: 0.4rem 0.55rem;
  border-left: 2px solid #c6e0cf;
  border-radius: 0 6px 6px 0;
  background: #f7faf8;
  color: #3b4a63;
  font-size: 0.72rem;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    flex: 0 0 auto;
    color: #2f7a52;
  }
`;

export const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  margin-top: auto;
  padding: 0.625rem 1rem;
  border-top: 1px solid #eef1f5;
  background: #fbfcfd;
`;

export const GhostButton = styled.button`
  display: inline-flex;
  height: 1.75rem;
  align-items: center;
  gap: 0.3rem;
  padding: 0 0.625rem;
  border: 1px solid #e0e6ed;
  border-radius: 4px;
  background: #ffffff;
  color: #0d2244;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;

  &:hover {
    border-color: #c9d2dd;
    background: #f2f5f9;
  }

  svg {
    width: 11px;
    height: 11px;
  }
`;

export const SolidButton = styled(GhostButton)`
  border-color: #0254a0;
  background: #0254a0;
  color: #ffffff;

  &:hover {
    border-color: #024987;
    background: #024987;
  }
`;

/* One-line status update: comment, status, button. Wraps on narrow cards. */
export const UpdateForm = styled.form`
  display: flex;
  width: 100%;
  flex-wrap: wrap;
  gap: 0.375rem;

  input,
  select {
    min-width: 0;
    height: 1.75rem;
    padding: 0 0.5rem;
    border: 1px solid #e0e6ed;
    border-radius: 4px;
    background: #ffffff;
    color: #0d2244;
    font: inherit;
    font-size: 0.72rem;
    outline: none;
  }

  input {
    flex: 1 1 100%;
  }

  select {
    flex: 1 1 8rem;
  }

  input:focus,
  select:focus {
    border-color: #0254a0;
    box-shadow: 0 0 0 3px rgba(2, 84, 160, 0.1);
  }
`;

/* ---------- Icons ---------- */

const svg = (children) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const cardIcons = {
  user: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></>),
  calendar: svg(<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  bell: svg(<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>),
  repeat: svg(<><path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></>),
  status: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  eye: svg(<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  pen: svg(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" /></>),
};
