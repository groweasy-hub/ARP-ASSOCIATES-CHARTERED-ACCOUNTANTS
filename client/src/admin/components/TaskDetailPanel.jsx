import { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import { Priority, cardIcons, formatCardDate, relativeDue, tones } from "./WorkCard";
import {
  Avatar,
  StageStepper,
  initials,
  isDone,
  isOverdue,
  taskStages,
  timeAgo,
} from "./TaskProgress";
import { taskTitle } from "../taskCatalog";

/*
 * Slide-over with everything about one task: where it stands, who has it,
 * the full history of updates, and the quick status update.
 */

const fadeIn = keyframes`from { opacity: 0 } to { opacity: 1 }`;
const slideIn = keyframes`from { transform: translateX(24px); opacity: 0 } to { transform: none; opacity: 1 }`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 7800;
  display: flex;
  justify-content: flex-end;
  background: rgba(11, 31, 60, 0.32);
  animation: ${fadeIn} 160ms ease;
`;

const Panel = styled.aside`
  display: flex;
  flex-direction: column;
  width: min(520px, 100%);
  height: 100%;
  background: #ffffff;
  box-shadow: -18px 0 42px rgba(13, 34, 68, 0.16);
  animation: ${slideIn} 200ms ease;
`;

const Head = styled.header`
  display: grid;
  gap: 12px;
  padding: 18px 20px 16px;
  border-bottom: 1px solid #eef1f5;
`;

const HeadTop = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;

  h3 {
    margin: 0;
    color: #0d2244;
    font-size: 1.05rem;
    line-height: 1.3;
  }

  p {
    margin: 3px 0 0;
    color: #5d6b80;
    font-size: 0.8rem;
  }
`;

const IconButton = styled.button`
  display: inline-grid;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  place-items: center;
  padding: 0;
  border: 1px solid #dfe5ec;
  border-radius: 4px;
  background: #ffffff;
  color: #5d6b80;
  font: inherit;
  cursor: pointer;

  &:hover {
    background: #f2f5f9;
    color: #0d2244;
  }
`;

const Flags = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

const Flag = styled.span`
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  background: ${({ $tone }) => (tones[$tone] || tones.neutral).bg};
  color: ${({ $tone }) => (tones[$tone] || tones.neutral).fg};
  font-size: 0.68rem;
  white-space: nowrap;
`;

const StageBox = styled.div`
  padding: 14px 12px 12px;
  border: 1px solid #e3ede6;
  border-radius: 8px;
  background: #f8fbf9;
`;

const Body = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 18px 20px 24px;
`;

const Section = styled.section`
  & + & {
    margin-top: 22px;
  }

  h4 {
    margin: 0 0 10px;
    color: #7a8699;
    font-size: 0.66rem;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }
`;

const Facts = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 16px;
  margin: 0;

  dt {
    margin-bottom: 4px;
    color: #7a8699;
    font-size: 0.66rem;
  }

  dd {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    margin: 0;
    color: #0d2244;
    font-size: 0.8rem;
  }

  dd small {
    display: block;
    color: #5d6b80;
    font-size: 0.68rem;
  }
`;

const Description = styled.p`
  margin: 0;
  padding: 12px 14px;
  border-radius: 8px;
  background: #f6f8fb;
  color: #33425e;
  font-size: 0.8rem;
  line-height: 1.55;
  white-space: pre-wrap;
`;

const Timeline = styled.ol`
  position: relative;
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0 0 0 4px;
  list-style: none;

  &::before {
    position: absolute;
    top: 8px;
    bottom: 8px;
    left: 17px;
    width: 2px;
    content: "";
    background: #eef1f5;
  }
`;

const Event = styled.li`
  position: relative;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 12px;
`;

const EventCard = styled.div`
  min-width: 0;

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    color: #0d2244;
    font-size: 0.78rem;
  }

  time {
    color: #8a96a8;
    font-size: 0.68rem;
  }

  p {
    margin: 6px 0 0;
    padding: 9px 12px;
    border-radius: 0 10px 10px 10px;
    background: #f6f8fb;
    color: #33425e;
    font-size: 0.78rem;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
`;

const SystemDot = styled.span`
  display: inline-grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 50%;
  background: #eef4fb;
  color: #0254a0;

  svg {
    width: 13px;
    height: 13px;
  }
`;

const Footer = styled.form`
  display: grid;
  gap: 10px;
  padding: 14px 20px calc(14px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid #eef1f5;
  background: #fbfcfd;

  label {
    color: #0d2244;
    font-size: 0.74rem;
  }

  textarea,
  select {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #d5dce5;
    border-radius: 4px;
    background: #ffffff;
    color: #0d2244;
    font: inherit;
    font-size: 0.8rem;
    outline: none;
  }

  textarea {
    min-height: 64px;
    padding: 9px 11px;
    resize: vertical;
  }

  select {
    height: 38px;
    padding: 0 10px;
  }

  textarea:focus,
  select:focus {
    border-color: #0254a0;
    box-shadow: 0 0 0 3px rgba(2, 84, 160, 0.1);
  }
`;

const FooterRow = styled.div`
  display: flex;
  gap: 8px;

  select {
    flex: 1;
  }
`;

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 14px;
  border: 1px solid ${({ $primary }) => ($primary ? "#0254a0" : "#d5dce5")};
  border-radius: 4px;
  background: ${({ $primary }) => ($primary ? "#0254a0" : "#ffffff")};
  color: ${({ $primary }) => ($primary ? "#ffffff" : "#0d2244")};
  font: inherit;
  font-size: 0.78rem;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    background: ${({ $primary }) => ($primary ? "#024987" : "#f2f5f9")};
  }

  &:disabled {
    opacity: 0.6;
    cursor: wait;
  }

  svg {
    width: 13px;
    height: 13px;
  }
`;

const recurrenceLabel = {
  MONTHLY: "Every month",
  QUARTERLY: "Every quarter",
  YEARLY: "Every year",
};

const fullDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

export default function TaskDetailPanel({ task, onClose, onEdit, onUpdate }) {
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState(task.workStatus || "Pending");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setComment("");
    setStatus(task.workStatus || "Pending");
  }, [task.id, task.workStatus]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const done = isDone(task);
  const overdue = isOverdue(task);
  const due = relativeDue(task.dueDate, done);
  const assignee = task.assignedTo?.name || task.assignedTo?.email || "Unassigned";
  const assigner = task.assignedBy?.name || task.assignedBy?.email || "Admin";
  const history = [...(task.comments || [])].reverse();

  const submit = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    const ok = await onUpdate(task, { workStatus: status, comment: comment.trim() });
    setSaving(false);
    if (ok) setComment("");
  };

  return (
    <Overlay onClick={onClose}>
      <Panel role="dialog" aria-modal="true" aria-label={`${taskTitle(task)} details`} onClick={(e) => e.stopPropagation()}>
        <Head>
          <HeadTop>
            <div style={{ minWidth: 0 }}>
              <h3>{taskTitle(task)}</h3>
              <p>{task.client?.companyName || task.client?.name || "Client"}</p>
            </div>
            <IconButton type="button" aria-label="Close" onClick={onClose}>
              ✕
            </IconButton>
          </HeadTop>
          <Flags>
            <Flag $tone="success">{task.workStatus || "Pending"}</Flag>
            {overdue ? <Flag $tone="danger">{due?.text || "Overdue"}</Flag> : null}
            {!overdue && due ? <Flag $tone={due.tone}>{due.text}</Flag> : null}
            {recurrenceLabel[task.recurrenceFrequency] ? (
              <Flag $tone="info">Repeats {recurrenceLabel[task.recurrenceFrequency].toLowerCase()}</Flag>
            ) : null}
            {task.needsReassignment ? <Flag $tone="warning">Needs reassignment</Flag> : null}
            <span style={{ marginLeft: "auto" }}>
              <Priority value={task.workPreference} />
            </span>
          </Flags>
          <StageBox>
            <StageStepper status={task.workStatus} size="lg" />
          </StageBox>
        </Head>

        <Body>
          <Section>
            <h4>Details</h4>
            <Facts>
              <div>
                <dt>Assigned to</dt>
                <dd>
                  <Avatar $seed={assignee} $size={26}>{initials(assignee)}</Avatar>
                  {assignee}
                </dd>
              </div>
              <div>
                <dt>Assigned by</dt>
                <dd>
                  <Avatar $seed={assigner} $size={26}>{initials(assigner)}</Avatar>
                  {assigner}
                </dd>
              </div>
              <div>
                <dt>Due date</dt>
                <dd>
                  <span>
                    {formatCardDate(task.dueDate)}
                    {due ? <small style={{ color: tones[due.tone]?.fg }}>{due.text}</small> : null}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>
                  <span>
                    {formatCardDate(task.createdAt)}
                    <small>{timeAgo(task.createdAt)}</small>
                  </span>
                </dd>
              </div>
            </Facts>
          </Section>

          {task.description ? (
            <Section>
              <h4>What needs to be done</h4>
              <Description>{task.description}</Description>
            </Section>
          ) : null}

          <Section>
            <h4>
              Progress history · {history.length} update{history.length === 1 ? "" : "s"}
            </h4>
            <Timeline>
              {history.map((item, index) => {
                const who = item.authorName || "Team member";
                return (
                  <Event key={item._id || index}>
                    <Avatar $seed={who} $size={28}>{initials(who)}</Avatar>
                    <EventCard>
                      <header>
                        <strong>{who}</strong>
                        {item.status ? <Flag $tone="success" style={{ height: 18 }}>{item.status}</Flag> : null}
                        <time dateTime={item.createdAt} title={fullDateTime(item.createdAt)}>
                          {timeAgo(item.createdAt)}
                        </time>
                      </header>
                      <p>{item.text}</p>
                    </EventCard>
                  </Event>
                );
              })}
              <Event>
                <SystemDot>{cardIcons.user}</SystemDot>
                <EventCard>
                  <header>
                    <span>
                      Assigned to <strong>{assignee}</strong> by {assigner}
                    </span>
                    <time dateTime={task.createdAt} title={fullDateTime(task.createdAt)}>
                      {timeAgo(task.createdAt)}
                    </time>
                  </header>
                </EventCard>
              </Event>
            </Timeline>
          </Section>
        </Body>

        <Footer onSubmit={submit}>
          <label htmlFor="task-panel-comment">Post a progress update</label>
          <textarea
            id="task-panel-comment"
            placeholder="What was done, or what is pending?"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <FooterRow>
            <select aria-label="Move task to stage" value={status} onChange={(event) => setStatus(event.target.value)}>
              {taskStages.map((stage) => (
                <option key={stage.key} value={stage.key}>
                  {stage.label}
                </option>
              ))}
            </select>
            <Button type="button" onClick={() => onEdit(task)}>
              {cardIcons.pen} Edit
            </Button>
            <Button $primary type="submit" disabled={saving || !comment.trim()}>
              {saving ? "Saving..." : "Post update"}
            </Button>
          </FooterRow>
        </Footer>
      </Panel>
    </Overlay>
  );
}
