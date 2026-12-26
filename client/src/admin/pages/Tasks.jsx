import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import styled from "styled-components";
import api from "../api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import TaskDetailPanel from "../components/TaskDetailPanel";
import {
  GST_RETURN_FORMS,
  NOTICE_SERVICES,
  REPEAT_OPTIONS,
  WORK_PREFERENCES,
  canAssignTaskTo,
  complianceServicesFor,
  needsReturnForm,
  subServicesFor,
  taskTitle,
} from "../taskCatalog";
import {
  Avatar,
  StageStepper,
  TeamProgress,
  doneThisMonth,
  initials,
  isDone,
  isOverdue,
  latestComment,
  taskStages,
  timeAgo,
} from "../components/TaskProgress";

import { pageHeaderCss } from "../styles/sita";
import {
  Card as WorkCard,
  CardBody,
  CardFooter,
  CardGrid,
  CardHead,
  KeyGrid,
  KeyItem,
  Note,
  Priority,
  SolidButton,
  TitleBlock,
  UpdateForm,
  formatCardDate,
  relativeDue,
} from "../components/WorkCard";

/* ---------- Layout ---------- */

const PageHeader = styled.div`
  ${pageHeaderCss}

  @media (max-width: 760px) {
    margin-bottom: 1rem;
    padding-bottom: 0.875rem;
  }
`;

const Empty = styled.div`
  display: grid;
  gap: 6px;
  padding: 38px 16px;
  border: 1px dashed #d5dce5;
  border-radius: 8px;
  background: #ffffff;
  color: #5d6b80;
  font-size: 0.82rem;
  text-align: center;

  strong {
    color: #0d2244;
    font-size: 0.9rem;
  }
`;

/* Stage pipeline: All open | Pending › In progress › With client › Done | Overdue */
const Pipeline = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 1px repeat(3, minmax(0, 1fr) 14px) minmax(0, 1fr) 1px minmax(0, 1fr);
  align-items: stretch;
  gap: 8px;
  margin-bottom: 1.25rem;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));

    > [data-sep] {
      display: none;
    }
  }
`;

const Sep = styled.span`
  display: grid;
  place-items: center;
  color: #b4bfcc;

  svg {
    width: 14px;
    height: 14px;
  }

  &:empty {
    margin: 10px 0;
    background: #e3e8ee;
  }
`;

const StageCard = styled.button`
  position: relative;
  display: grid;
  gap: 6px;
  min-width: 0;
  padding: 14px 16px 13px;
  border: 1px solid ${({ $active, $color }) => ($active ? $color : "#e3e8ee")};
  border-radius: 8px;
  background: ${({ $active, $soft }) => ($active ? $soft : "#ffffff")};
  box-shadow: ${({ $active, $color }) => ($active ? `0 0 0 3px ${$color}22` : "0 1px 2px rgba(13, 34, 68, 0.03)")};
  color: #0d2244;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease,
    background 150ms ease;

  &:hover {
    border-color: ${({ $color }) => $color};
  }

  &:focus-visible {
    outline: 2px solid #0254a0;
    outline-offset: 2px;
  }

  span {
    display: flex;
    align-items: center;
    gap: 7px;
    color: #5d6b80;
    font-size: 0.72rem;
    white-space: nowrap;
  }

  span i {
    width: 8px;
    height: 8px;
    flex: 0 0 auto;
    border-radius: 50%;
    background: ${({ $color }) => $color};
  }

  strong {
    color: ${({ $danger }) => ($danger ? "#b42318" : "#0d2244")};
    font-size: 1.5rem;
    line-height: 1;
    letter-spacing: -0.03em;
  }

  small {
    color: #8a96a8;
    font-size: 0.66rem;
  }

  @media (max-width: 760px) {
    padding: 12px;

    strong {
      font-size: 1.25rem;
    }

    small {
      display: none;
    }
  }
`;

const Panel = styled.section`
  margin-bottom: 1.25rem;
  overflow: hidden;
  border: 1px solid #e3e8ee;
  border-radius: 8px;
  background: #ffffff;
`;

const PanelHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid #eef1f5;

  h3 {
    margin: 0;
    color: #0d2244;
    font-size: 0.92rem;
  }

  p {
    margin: 2px 0 0;
    color: #7a8699;
    font-size: 0.72rem;
  }
`;

const TextButton = styled.button`
  flex: 0 0 auto;
  padding: 6px 10px;
  border: 1px solid #dfe5ec;
  border-radius: 4px;
  background: #ffffff;
  color: #0254a0;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;

  &:hover {
    background: #eef4fb;
  }
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 0.875rem;
`;

const Search = styled.label`
  position: relative;
  display: flex;
  flex: 1 1 260px;
  align-items: center;
  max-width: 420px;

  svg {
    position: absolute;
    left: 11px;
    width: 15px;
    height: 15px;
    color: #8a96a8;
    pointer-events: none;
  }

  input {
    width: 100%;
    height: 38px;
    padding: 0 34px;
    border: 1px solid #d5dce5;
    border-radius: 4px;
    background: #ffffff;
    color: #0d2244;
    font: inherit;
    font-size: 0.8rem;
    outline: none;
    box-sizing: border-box;
  }

  input:focus {
    border-color: #0254a0;
    box-shadow: 0 0 0 3px rgba(2, 84, 160, 0.1);
  }

  button {
    position: absolute;
    right: 6px;
    width: 26px;
    height: 26px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: #8a96a8;
    cursor: pointer;
  }

  button:hover {
    background: #f2f5f9;
    color: #0d2244;
  }

  @media (max-width: 760px) {
    max-width: none;
  }
`;

const Select = styled.select`
  height: 38px;
  min-width: 190px;
  padding: 0 10px;
  border: 1px solid #d5dce5;
  border-radius: 4px;
  background: #ffffff;
  color: #0d2244;
  font: inherit;
  font-size: 0.8rem;
  outline: none;
  cursor: pointer;

  @media (max-width: 760px) {
    flex: 1 1 100%;
  }
`;

const ResultLine = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  color: #5d6b80;
  font-size: 0.76rem;

  b {
    color: #0d2244;
  }

  @media (max-width: 760px) {
    margin-left: 0;
  }
`;

const ClearButton = styled.button`
  padding: 4px 9px;
  border: 0;
  border-radius: 999px;
  background: #eef4fb;
  color: #0254a0;
  font: inherit;
  font-size: 0.7rem;
  cursor: pointer;

  &:hover {
    background: #dde9f7;
  }
`;

const Person = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const LastUpdate = styled.div`
  display: grid;
  gap: 3px;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: ${({ $empty }) => ($empty ? "#fbfcfd" : "#f7faf8")};
  border: 1px solid ${({ $empty }) => ($empty ? "#eef1f5" : "#e3ede6")};
  font-size: 0.72rem;

  p {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    color: ${({ $empty }) => ($empty ? "#8a96a8" : "#33425e")};
    line-height: 1.4;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  small {
    color: #8a96a8;
    font-size: 0.66rem;
  }
`;

/* ---------- Edit modal ---------- */

const SecondaryAction = styled.button`
  height: 36px;
  padding: 0 12px;
  border: 1px solid #c9d2dd;
  border-radius: 4px;
  background: #ffffff;
  color: #0d2244;
  font: inherit;
  font-size: 0.74rem;
  font-weight: 800;
  cursor: pointer;
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 8000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  background: rgba(11, 31, 60, 0.45);
`;

const Modal = styled.form`
  width: min(680px, 100%);
  max-height: 90vh;
  overflow: auto;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 18px 42px rgba(13, 34, 68, 0.16);
`;

const ModalHeader = styled.div`position:sticky;top:0;z-index:3;background:#fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid #dfe5ec;

  h3 {
    margin: 0;
    color: #0d2244;
    font-size: 0.95rem;
  }

  button {
    border: 0;
    background: transparent;
    color: #3b4a63;
    cursor: pointer;
    font: inherit;
    font-size: 1rem;
  }
& > button{width:30px;height:30px;flex:0 0 30px;display:inline-grid;place-items:center;padding:0;border:1px solid #dfe5ec;border-radius:4px;background:#fff;color:#5d6b80;font-size:.8rem;line-height:1;cursor:pointer;transition:background .15s,color .15s}& > button:hover{background:#f2f5f9;color:#0d2244}`;

const ModalBody = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 16px 18px 18px;

  @media (max-width: 760px) {
    grid-template-columns: 1fr;
  }
`;

const Field = styled.label`
  display: grid;
  gap: 6px;
  color: #0d2244;
  font-size: 0.72rem;
  font-weight: 800;

  input,
  select,
  textarea {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    padding: 0 10px;
    color: #2a3a55;
    font: inherit;
    font-size: 0.78rem;
    outline: none;
  }

  input,
  select {
    height: 38px;
  }

  textarea {
    min-height: 82px;
    padding-top: 9px;
    resize: vertical;
  }
`;

const FullField = styled(Field)`
  grid-column: 1 / -1;
`;

const ModalActions = styled.div`
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
`;

const Warning = styled.div`
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 12px;
  border: 1px solid #fedf89;
  border-radius: 4px;
  background: #fffaeb;
  color: #93370d;
  font-size: 0.76rem;
  line-height: 1.45;

  strong {
    color: #7a2e0e;
  }
`;

const Hint = styled.span`
  color: #5d6b80;
  font-size: 0.68rem;
  font-weight: 500;
`;

const PrimaryAction = styled.button`
  height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 4px;
  background: #0254a0;
  color: #ffffff;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 800;
  cursor: pointer;

  &:disabled {
    opacity: 0.65;
    cursor: wait;
  }
`;

/* ---------- Data ---------- */

const statusOptions = taskStages.map((stage) => stage.key);

const stageColor = Object.fromEntries(taskStages.map((stage) => [stage.key, stage.color]));

// Filter keys stay the same as before so old links (notifications) still work.
const pipeline = [
  { key: "assigned", label: "All open", note: "Not completed yet", color: "#0254a0", soft: "#eef4fb", test: (t) => !isDone(t) },
  { key: "pending", label: "Pending", note: "Not started", color: stageColor.Pending, soft: "#f4faf6", test: (t) => t.workStatus === "Pending" },
  { key: "in-progress", label: "In progress", note: "Being worked on", color: stageColor["In Progress"], soft: "#f1f8f4", test: (t) => t.workStatus === "In Progress" },
  { key: "waiting", label: "With client", note: "Waiting for client", color: stageColor["Waiting for Client"], soft: "#eef6f1", test: (t) => t.workStatus === "Waiting for Client" },
  { key: "completed-month", label: "Done this month", note: "Completed", color: stageColor.Completed, soft: "#edf6f0", test: doneThisMonth },
  { key: "overdue", label: "Overdue", note: "Past due date", color: "#b42318", soft: "#fdf3f2", danger: true, test: isOverdue },
];

const chevron = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const searchIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

// Today as a date-input value (local calendar day): the earliest due date allowed.
const todayInputValue = () => formatDateInput(new Date());

const formatDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  // Local calendar day, matching how dates are shown in the lists (toISOString would
  // give the previous day for dates stored at midnight India time).
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const recurrenceOptions = [
  { value: "NONE", label: "Just this month" },
  { value: "MONTHLY", label: "Repeat every month" },
  { value: "QUARTERLY", label: "Quarterly repeat" },
  { value: "YEARLY", label: "Yearly repeat" },
];

// Open work first, most urgent first; finished work after.
const byUrgency = (a, b) => {
  if (isDone(a) !== isDone(b)) return isDone(a) ? 1 : -1;
  if (isOverdue(a) !== isOverdue(b)) return isOverdue(a) ? -1 : 1;
  return new Date(a.dueDate || 8.64e15) - new Date(b.dueDate || 8.64e15);
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updates, setUpdates] = useState({});
  const [query, setQuery] = useState("");
  const [openTaskId, setOpenTaskId] = useState(null);
  const [showTeam, setShowTeam] = useState(true);
  const [editingTask, setEditingTask] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const taskRefs = useRef({});
  const openedFromLink = useRef(null);
  const { admin } = useAuth();
  const activeFilter = searchParams.get("filter") || "all";
  const selectedEmployee = searchParams.get("employee") || "all";
  const focusedTaskId = searchParams.get("task");
  // Super admins and admins receive every task from the server.
  const seesTeam = ["SUPER_ADMIN", "ADMIN"].includes(admin?.role);

  const load = useCallback(async () => {
    const res = await api.get("/tasks");
    if (res.success) setTasks(res.tasks || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get("/users").then((res) => {
      if (res.success) {
        setEmployees(
          (res.users || []).filter(
            (user) => user.role !== "SUPER_ADMIN" && user.status === "Active",
          ),
        );
      }
    });
  }, []);

  // A link with ?task=<id> (from notifications or the dashboard) opens that task.
  useEffect(() => {
    if (!focusedTaskId || loading || openedFromLink.current === focusedTaskId) return;
    if (tasks.some((task) => String(task.id) === String(focusedTaskId))) {
      openedFromLink.current = focusedTaskId;
      setOpenTaskId(focusedTaskId);
      const target = taskRefs.current[focusedTaskId];
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focusedTaskId, loading, tasks]);

  const setParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "all") next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next, { replace: true });
  };

  const openTask = (task) => setOpenTaskId(String(task.id));
  const closeTask = () => {
    setOpenTaskId(null);
    if (focusedTaskId) setParams({ task: null });
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setEditForm({
      assignedTo: task.assignedTo?.id || "",
      dueDate: formatDateInput(task.dueDate),
      workStatus: task.workStatus || "Pending",
      workPreference: task.workPreference || "Medium",
      recurrenceFrequency: task.recurrenceFrequency || "NONE",
      description: task.description || "",
    });
  };

  const submitTaskEdit = async (event) => {
    event.preventDefault();
    if (!editingTask) return;
    const dueChanged = editForm.dueDate !== formatDateInput(editingTask.dueDate);
    if (dueChanged && editForm.dueDate && editForm.dueDate < todayInputValue()) {
      toast.error("Due date cannot be in the past. Choose today or a later date.");
      return;
    }
    setSavingEdit(true);
    const res = await api.patch(`/tasks/${editingTask.id}`, editForm);
    setSavingEdit(false);
    if (res.success) {
      toast.success("Task updated");
      setEditingTask(null);
      setEditForm({});
      load();
    } else {
      toast.error(res.message || "Unable to edit task");
    }
  };

  const postUpdate = async (task, values) => {
    if (!values.comment) {
      toast.error("Please enter a comment");
      return false;
    }
    const res = await api.patch(`/tasks/${task.id}/status`, {
      workStatus: values.workStatus || task.workStatus,
      comment: values.comment,
    });
    if (res.success) {
      toast.success("Update posted");
      await load();
      return true;
    }
    toast.error(res.message || "Unable to update task");
    return false;
  };

  const submitCardUpdate = async (event, task) => {
    event.preventDefault();
    const values = updates[task.id] || {};
    const ok = await postUpdate(task, values);
    if (ok) setUpdates((current) => ({ ...current, [task.id]: {} }));
  };

  const setCardValue = (task, key, value) =>
    setUpdates((current) => ({
      ...current,
      [task.id]: { ...(current[task.id] || {}), [key]: value },
    }));

  // Tasks for the chosen person (if any) — the pipeline counts follow this.
  const personTasks = useMemo(
    () =>
      selectedEmployee === "all"
        ? tasks
        : tasks.filter((task) => String(task.assignedTo?.id) === selectedEmployee),
    [selectedEmployee, tasks],
  );

  const counts = useMemo(
    () => Object.fromEntries(pipeline.map((item) => [item.key, personTasks.filter(item.test).length])),
    [personTasks],
  );

  const visibleTasks = useMemo(() => {
    const stage = pipeline.find((item) => item.key === activeFilter);
    const test = stage ? stage.test : (task) => !isDone(task);
    const q = query.trim().toLowerCase();
    return personTasks
      .filter(test)
      .filter((task) => {
        if (!q) return true;
        return [
          task.service,
          task.returnForm,
          task.description,
          task.client?.companyName,
          task.client?.name,
          task.assignedTo?.name,
          task.workStatus,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));
      })
      .sort(byUrgency);
  }, [activeFilter, personTasks, query]);

  const openTaskData = openTaskId ? tasks.find((task) => String(task.id) === String(openTaskId)) : null;
  const activeStage = pipeline.find((item) => item.key === activeFilter);
  const employeeName =
    selectedEmployee !== "all"
      ? employees.find((e) => String(e.id) === selectedEmployee)?.name ||
        tasks.find((t) => String(t.assignedTo?.id) === selectedEmployee)?.assignedTo?.name ||
        "Selected employee"
      : null;
  const hasFilters = activeFilter !== "all" || selectedEmployee !== "all" || query.trim();

  const selectStage = (key) => setParams({ filter: activeFilter === key ? null : key, task: null });
  const selectPerson = (id) =>
    setParams({ employee: selectedEmployee === id ? null : id, task: null });

  return (
    <>
      <PageHeader>
        <div>
          <h2>Tasks</h2>
          <p>
            {seesTeam
              ? "Assign work to the team and see how far every task has got."
              : "Your assigned work. Post an update whenever something moves forward."}
          </p>
        </div>
        {seesTeam && (
          <PrimaryAction type="button" onClick={() => setAddingTask(true)}>
            + Add Task
          </PrimaryAction>
        )}
      </PageHeader>

      <Pipeline>
        {pipeline.map((item, index) => (
          <FragmentWithSep key={item.key} index={index}>
            <StageCard
              type="button"
              $active={activeFilter === item.key}
              $color={item.color}
              $soft={item.soft}
              $danger={item.danger && counts[item.key] > 0}
              onClick={() => selectStage(item.key)}
              aria-pressed={activeFilter === item.key}
              title={`Show ${item.label.toLowerCase()} tasks`}
            >
              <span>
                <i aria-hidden="true" />
                {item.label}
              </span>
              <strong>{loading ? "–" : counts[item.key]}</strong>
              <small>{item.note}</small>
            </StageCard>
          </FragmentWithSep>
        ))}
      </Pipeline>

      {seesTeam && (
        <Panel aria-labelledby="team-progress-heading">
          <PanelHead>
            <div>
              <h3 id="team-progress-heading">Team progress</h3>
              <p>Where each person's work stands. Click a person to see only their tasks.</p>
            </div>
            <TextButton type="button" onClick={() => setShowTeam((value) => !value)} aria-expanded={showTeam}>
              {showTeam ? "Hide" : "Show"}
            </TextButton>
          </PanelHead>
          {showTeam &&
            (loading ? (
              <Empty style={{ border: 0, borderRadius: 0 }}>Loading team progress...</Empty>
            ) : (
              <TeamProgress
                tasks={tasks}
                employees={employees}
                selectedId={selectedEmployee}
                onSelect={selectPerson}
              />
            ))}
        </Panel>
      )}

      <Toolbar>
        <Search>
          {searchIcon}
          <input
            value={query}
            placeholder="Search client, service, employee..."
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && setQuery("")}
            aria-label="Search tasks"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
              ✕
            </button>
          ) : null}
        </Search>
        {seesTeam && (
          <Select
            value={selectedEmployee}
            onChange={(event) => setParams({ employee: event.target.value, task: null })}
            aria-label="Filter by employee"
          >
            <option value="all">Everyone</option>
            {employees.map((employee) => (
              <option key={employee.id} value={String(employee.id)}>
                {employee.name || employee.email}
              </option>
            ))}
          </Select>
        )}
        <ResultLine>
          <span>
            <b>{visibleTasks.length}</b> {activeStage ? activeStage.label.toLowerCase() : "open"} task
            {visibleTasks.length === 1 ? "" : "s"}
            {employeeName ? ` for ${employeeName}` : ""}
          </span>
          {hasFilters ? (
            <ClearButton
              type="button"
              onClick={() => {
                setQuery("");
                setSearchParams({}, { replace: true });
              }}
            >
              Clear filters
            </ClearButton>
          ) : null}
        </ResultLine>
      </Toolbar>

      {loading ? (
        <Empty>Loading tasks...</Empty>
      ) : visibleTasks.length === 0 ? (
        <Empty>
          <strong>{hasFilters ? "No tasks match" : "No open tasks"}</strong>
          {hasFilters ? "Try another stage, person or search." : "Everything assigned has been completed."}
        </Empty>
      ) : (
        <CardGrid>
          {visibleTasks.map((task) => {
            const done = isDone(task);
            const latest = latestComment(task);
            const assignee = task.assignedTo?.name || task.assignedTo?.email || "Unassigned";
            return (
              <WorkCard
                key={task.id}
                ref={(element) => {
                  if (element) taskRefs.current[task.id] = element;
                }}
                $focused={String(task.id) === String(openTaskId)}
                $overdue={isOverdue(task)}
                onClick={() => openTask(task)}
                title="Open task details"
              >
                <CardBody>
                  <CardHead>
                    <TitleBlock>
                      <h3>{taskTitle(task)}</h3>
                      <p>{task.client?.companyName || task.client?.name || "Client"}</p>
                    </TitleBlock>
                    <Priority value={task.workPreference} />
                  </CardHead>
                  <StageStepper status={task.workStatus} />
                  {task.description ? <Note $lines={1}>{task.description}</Note> : null}
                  <KeyGrid>
                    <KeyItem label="Assigned to">
                      <Person>
                        <Avatar $seed={assignee} $size={20}>{initials(assignee)}</Avatar>
                        <span>{assignee}</span>
                      </Person>
                    </KeyItem>
                    <KeyItem label="Due" note={relativeDue(task.dueDate, done)}>
                      {formatCardDate(task.dueDate)}
                    </KeyItem>
                  </KeyGrid>
                  <LastUpdate $empty={!latest}>
                    {latest ? (
                      <>
                        <p>{latest.text}</p>
                        <small>
                          {latest.authorName || "Update"} · {timeAgo(latest.createdAt)}
                        </small>
                      </>
                    ) : (
                      <p>No progress update yet</p>
                    )}
                  </LastUpdate>
                </CardBody>
                <CardFooter onClick={(event) => event.stopPropagation()}>
                  <UpdateForm onSubmit={(event) => submitCardUpdate(event, task)}>
                    <input
                      placeholder="Quick update: what changed?"
                      value={updates[task.id]?.comment || ""}
                      onChange={(e) => setCardValue(task, "comment", e.target.value)}
                    />
                    <select
                      aria-label="Task stage"
                      value={updates[task.id]?.workStatus || task.workStatus}
                      onChange={(e) => setCardValue(task, "workStatus", e.target.value)}
                    >
                      {statusOptions.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                    <SolidButton type="submit">Update</SolidButton>
                  </UpdateForm>
                </CardFooter>
              </WorkCard>
            );
          })}
        </CardGrid>
      )}

      {openTaskData && (
        <TaskDetailPanel task={openTaskData} onClose={closeTask} onEdit={openEditTask} onUpdate={postUpdate} />
      )}

      {addingTask && (
        <AddTaskModal
          admin={admin}
          tasks={tasks}
          onClose={() => setAddingTask(false)}
          onCreated={() => {
            setAddingTask(false);
            load();
          }}
        />
      )}

      {editingTask && (
        <ModalOverlay onClick={() => setEditingTask(null)}>
          <Modal onClick={(event) => event.stopPropagation()} onSubmit={submitTaskEdit}>
            <ModalHeader>
              <h3>Edit {taskTitle(editingTask)}</h3>
              <button type="button" onClick={() => setEditingTask(null)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <Field>
                Assign
                <select
                  required
                  value={editForm.assignedTo || ""}
                  onChange={(event) => setEditForm({ ...editForm, assignedTo: event.target.value })}
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name || employee.email}
                    </option>
                  ))}
                </select>
              </Field>
              <Field>
                Due Date
                <input
                  required
                  type="date"
                  // New dates must be today or later; an overdue task may keep its date.
                  min={[todayInputValue(), formatDateInput(editingTask?.dueDate)].filter(Boolean).sort()[0]}
                  title="Today or a later date"
                  value={editForm.dueDate || ""}
                  onChange={(event) => setEditForm({ ...editForm, dueDate: event.target.value })}
                />
              </Field>
              <Field>
                Work Status
                <select
                  value={editForm.workStatus || "Pending"}
                  onChange={(event) => setEditForm({ ...editForm, workStatus: event.target.value })}
                >
                  {statusOptions.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <Field>
                Work Preference
                <select
                  value={editForm.workPreference || "Medium"}
                  onChange={(event) => setEditForm({ ...editForm, workPreference: event.target.value })}
                >
                  {["Low", "Medium", "High", "Urgent"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <FullField>
                Repeat
                <select
                  value={editForm.recurrenceFrequency || "NONE"}
                  onChange={(event) => setEditForm({ ...editForm, recurrenceFrequency: event.target.value })}
                >
                  {recurrenceOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </FullField>
              <FullField>
                Description
                <textarea
                  required
                  value={editForm.description || ""}
                  onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}
                />
              </FullField>
              <ModalActions>
                <SecondaryAction type="button" onClick={() => setEditingTask(null)}>
                  Cancel
                </SecondaryAction>
                <PrimaryAction disabled={savingEdit} type="submit">
                  {savingEdit ? "Saving..." : "Save Task"}
                </PrimaryAction>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}
    </>
  );
}

const emptyTask = {
  client: "",
  taskType: "Compliance",
  service: "",
  subService: "",
  returnForm: "",
  dueDate: "",
  recurrenceFrequency: "NONE",
  assignedTo: "",
  workPreference: "Medium",
  description: "",
  comment: "",
};

const clientLabel = (client) => {
  const company = client.companyName && client.companyName !== client.name ? client.companyName : "";
  return [company || client.name, company ? client.name : "", client.status && client.status !== "Active" ? `(${client.status})` : ""]
    .filter(Boolean)
    .join(" — ");
};

/* "Add Task": pick any client, the service (and sub-service), due date, how often it
   repeats and who does it. Relieved employees are listed but cannot be picked, and a
   warning appears when the person who last did this work for the client has left. */
function AddTaskModal({ admin, tasks, onClose, onCreated }) {
  const [form, setForm] = useState(emptyTask);
  const [clients, setClients] = useState([]);
  const [staff, setStaff] = useState([]);
  const [relieved, setRelieved] = useState([]);
  const [loadingLists, setLoadingLists] = useState(true);
  const [saving, setSaving] = useState(false);
  const set = (changes) => setForm((current) => ({ ...current, ...changes }));

  useEffect(() => {
    Promise.all([
      api.get("/clients?page=1&limit=all"),
      api.get("/users"),
      api.get("/users?status=Relieved"),
    ]).then(([c, u, r]) => {
      if (c.success) {
        setClients(
          [...(c.clients || [])].sort(
            (a, b) =>
              (a.status === "Active" ? 0 : 1) - (b.status === "Active" ? 0 : 1) ||
              clientLabel(a).localeCompare(clientLabel(b)),
          ),
        );
      }
      if (u.success) setStaff(u.users || []);
      if (r.success) setRelieved(r.users || []);
      setLoadingLists(false);
    });
  }, []);

  const client = clients.find((item) => String(item.id) === String(form.client));
  const services = form.taskType === "Notice" ? NOTICE_SERVICES : complianceServicesFor(client);
  const subServices = form.taskType === "Notice" ? [] : subServicesFor(form.service);
  const finalService = subServices.length ? form.subService : form.service;
  const assignable = staff.filter((person) => canAssignTaskTo(admin, person));
  const otherStaff = staff.filter((person) => person.role !== "SUPER_ADMIN" && !canAssignTaskTo(admin, person));

  // Who last handled this service for this client? Warn if they have been relieved.
  const previous = useMemo(() => {
    if (!form.client || !finalService) return null;
    return tasks
      .filter((task) => String(task.client?.id) === String(form.client) && task.service === finalService && task.assignedTo)
      .sort((a, b) => new Date(b.createdAt || b.dueDate || 0) - new Date(a.createdAt || a.dueDate || 0))[0]?.assignedTo || null;
  }, [tasks, form.client, finalService]);
  const relievedIds = new Set(relieved.map((person) => String(person.id)));
  const previousLeft = previous && (previous.status === "Relieved" || relievedIds.has(String(previous.id)));
  const previousInactive = previous && !previousLeft && previous.status && previous.status !== "Active";

  const submit = async (event) => {
    event.preventDefault();
    if (!finalService) {
      toast.error(subServices.length ? "Choose the sub-service" : "Choose the service");
      return;
    }
    if (needsReturnForm(finalService) && !form.returnForm) {
      toast.error("Choose the return type (GSTR-1 or GSTR-3B)");
      return;
    }
    if (form.dueDate < todayInputValue()) {
      toast.error("Due date cannot be in the past. Choose today or a later date.");
      return;
    }
    if (relievedIds.has(String(form.assignedTo))) {
      toast.error("This employee has been relieved. Assign the task to a current employee.");
      return;
    }
    setSaving(true);
    const res = await api.post("/tasks", {
      client: form.client,
      service: finalService,
      returnForm: needsReturnForm(finalService) ? form.returnForm : "",
      taskType: form.taskType,
      dueDate: form.dueDate,
      recurrenceFrequency: form.recurrenceFrequency,
      recurringMonthly: form.recurrenceFrequency === "MONTHLY",
      assignedTo: form.assignedTo,
      // New tasks always start as Pending; the status is set later from the task itself.
      workStatus: "Pending",
      workPreference: form.workPreference,
      description: form.description,
      comment: form.comment,
    });
    setSaving(false);
    if (res.success) {
      toast.success(`${taskTitle({ service: finalService, returnForm: needsReturnForm(finalService) ? form.returnForm : "" })} task assigned`);
      onCreated();
    } else {
      toast.error(res.message || "Unable to add the task");
    }
  };

  // Rendered on <body> so the phone's fixed top bar and bottom menu cannot cover it.
  return createPortal(
    <ModalOverlay onClick={onClose}>
      <Modal onClick={(event) => event.stopPropagation()} onSubmit={submit}>
        <ModalHeader>
          <h3>Add Task</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </ModalHeader>
        <ModalBody>
          <FullField>
            Client
            <select
              required
              autoFocus
              value={form.client}
              onChange={(event) => set({ client: event.target.value, service: "", subService: "", returnForm: "" })}
            >
              <option value="">{loadingLists ? "Loading clients…" : "Select client"}</option>
              {clients.map((item) => (
                <option key={item.id} value={item.id}>
                  {clientLabel(item)}
                </option>
              ))}
            </select>
          </FullField>

          <Field>
            Task Type
            <select value={form.taskType} onChange={(event) => set({ taskType: event.target.value, service: "", subService: "", returnForm: "" })}>
              <option value="Compliance">Compliance</option>
              <option value="Notice">Notice</option>
            </select>
          </Field>
          <Field>
            Service
            <select required value={form.service} onChange={(event) => set({ service: event.target.value, subService: "", returnForm: "" })}>
              <option value="">Select service</option>
              {services.map((item) => (
                <option key={item.label} value={item.label}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          {subServices.length > 0 && (
            <FullField>
              Sub Service
              <select required value={form.subService} onChange={(event) => set({ subService: event.target.value, returnForm: "" })}>
                <option value="">Select sub service</option>
                {subServices.map((item) => (
                  <option key={item.label} value={item.label}>
                    {item.title} — {item.hint}
                  </option>
                ))}
              </select>
            </FullField>
          )}

          {needsReturnForm(finalService) && (
            <FullField>
              Return Type
              <select required value={form.returnForm} onChange={(event) => set({ returnForm: event.target.value })}>
                <option value="">Select return type</option>
                {GST_RETURN_FORMS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FullField>
          )}

          <Field>
            Due Date
            <input
              required
              type="date"
              min={todayInputValue()}
              title="Today or a later date"
              value={form.dueDate}
              onChange={(event) => set({ dueDate: event.target.value })}
            />
          </Field>
          <Field>
            Repeat
            <select value={form.recurrenceFrequency} onChange={(event) => set({ recurrenceFrequency: event.target.value })}>
              {REPEAT_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>

          {previousLeft && (
            <Warning role="alert">
              <span aria-hidden="true">⚠</span>
              <span>
                <strong>{previous.name}</strong> handled {finalService} for this client and has been relieved. Assign this task to a
                current employee.
              </span>
            </Warning>
          )}
          {previousInactive && (
            <Warning role="status">
              <span aria-hidden="true">⚠</span>
              <span>
                <strong>{previous.name}</strong>, who handled {finalService} for this client, is currently {previous.status}. Consider
                assigning it to an active employee.
              </span>
            </Warning>
          )}

          <FullField>
            Assign To
            <select required value={form.assignedTo} onChange={(event) => set({ assignedTo: event.target.value })}>
              <option value="">{loadingLists ? "Loading employees…" : "Select employee"}</option>
              {!loadingLists && assignable.length === 0 && (
                <option disabled value="">
                  No eligible employees
                </option>
              )}
              {assignable.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name || person.email}
                  {previous && String(previous.id) === String(person.id) ? " (handled this before)" : ""}
                </option>
              ))}
              {otherStaff.length > 0 && (
                <optgroup label="Cannot be assigned (inactive or senior role)">
                  {otherStaff.map((person) => (
                    <option key={person.id} value={person.id} disabled>
                      {person.name || person.email} — {person.status !== "Active" ? person.status : "senior role"}
                    </option>
                  ))}
                </optgroup>
              )}
              {relieved.length > 0 && (
                <optgroup label="Relieved — no longer with the firm">
                  {relieved.map((person) => (
                    <option key={person.id} value={person.id} disabled>
                      {person.name || person.email} — Relieved
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {relieved.length > 0 && <Hint>Relieved employees are shown for reference and cannot be assigned.</Hint>}
          </FullField>

          <FullField>
            Work Preference
            <select value={form.workPreference} onChange={(event) => set({ workPreference: event.target.value })}>
              {WORK_PREFERENCES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </FullField>
          <FullField>
            Description
            <textarea
              required
              placeholder="Write what the employee needs to do for this task"
              value={form.description}
              onChange={(event) => set({ description: event.target.value })}
            />
          </FullField>
          <FullField>
            Initial Comment
            <textarea
              placeholder="Optional note for the assigned employee"
              value={form.comment}
              onChange={(event) => set({ comment: event.target.value })}
            />
          </FullField>
          <ModalActions>
            <SecondaryAction type="button" onClick={onClose}>
              Cancel
            </SecondaryAction>
            <PrimaryAction disabled={saving || loadingLists} type="submit">
              {saving ? "Assigning..." : "Assign Task"}
            </PrimaryAction>
          </ModalActions>
        </ModalBody>
      </Modal>
    </ModalOverlay>,
    document.body,
  );
}

/* Puts a chevron between the four stage cards, and a gap around the outer two. */
function FragmentWithSep({ index, children }) {
  const lastStage = pipeline.length - 2;
  return (
    <>
      {index === 1 || index === pipeline.length - 1 ? <Sep data-sep aria-hidden="true" /> : null}
      {index > 1 && index <= lastStage ? (
        <Sep data-sep aria-hidden="true">
          {chevron}
        </Sep>
      ) : null}
      {children}
    </>
  );
}
