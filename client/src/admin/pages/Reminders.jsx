import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faClock,
  faSearch,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import api from "../api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import {
  Card as WorkCard,
  CardBody,
  CardFooter,
  CardGrid,
  CardHead,
  Chip,
  KeyGrid,
  KeyItem,
  GhostButton,
  Priority,
  SolidButton,
  StatusRow,
  Tag,
  TitleBlock as CardTitle,
  cardIcons,
  formatCardDate,
  formatWeekday,
  relativeDue,
} from "../components/WorkCard";
import { taskTitle } from "../taskCatalog";

const Page = styled.div`display:grid;gap:16px;@media(max-width:760px){gap:22px}`;
const HeaderRow = styled.div`display:grid;grid-template-columns:minmax(260px,1fr) minmax(520px,auto);gap:18px;align-items:end;padding-bottom:1.25rem;border-bottom:1px solid #dfe5ec;@media(max-width:760px){padding-bottom:0;border-bottom:0}@media(max-width:1020px){grid-template-columns:1fr}@media(max-width:760px){display:block}`;
const TitleBlock = styled.div`h2{margin:0;color:#0d2244;font-size:clamp(1.35rem,2vw,1.6rem);line-height:1.15;letter-spacing:-0.025em!important}p{margin:.375rem 0 0;color:#5d6b80;font-size:.85rem}.bar{display:none}@media(max-width:760px){display:none}`;
const Controls = styled.div`display:grid;grid-template-columns:minmax(250px,1fr) 138px 146px auto;gap:10px;align-items:center;@media(max-width:760px){grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.add{height:36px;border:0;border-radius:4px;background:#0254a0;color:#fff;font:inherit;font-size:.74rem;font-weight:400;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;box-shadow:none}@media(max-width:760px){.add{width:100%;height:36px;padding:0 8px;border-radius:8px;background:#0254a0;font-size:.62rem;gap:5px;box-shadow:none}.add span{font-size:.9rem;line-height:1}}`;
const SearchBox = styled.label`height:36px;display:flex;align-items:center;gap:9px;padding:0 12px;border:1px solid #c9d2dd;border-radius:4px;background:#fff;box-shadow:0 1px 2px rgba(13, 34, 68, 0.04);color:#66758f;input{min-width:0;flex:1;border:0;outline:0;background:transparent;color:#0d2244;font:inherit;font-size:.74rem}@media(max-width:760px){grid-column:1/-1;height:36px;border-radius:8px;padding:0 9px 0 10px;gap:8px;box-shadow:none;svg{width:15px;height:15px;color:#5d6b80}input{font-size:.62rem}}`;
const Select = styled.select`height:36px;border:1px solid #c9d2dd;border-radius:4px;background:#fff;color:#0d2244;font:inherit;font-size:.74rem;font-weight:400;padding:0 11px;outline:0;@media(max-width:760px){width:100%;height:36px;min-width:0;border-radius:8px;padding:0 22px 0 6px;background:#fff;color:#0d2244;font-size:.62rem;font-weight:700;box-shadow:none}`;
const SummaryGrid = styled.div`display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;overflow:hidden;border:1px solid #dfe5ec;border-radius:8px;background:#dfe5ec;@media(max-width:1000px){grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:360px){grid-template-columns:1fr}`;
const SummaryCard = styled.div`position:relative;overflow:hidden;min-height:86px;display:grid;grid-template-columns:50px 1fr;gap:12px;align-items:center;padding:1.25rem 1.5rem;border:0;border-radius:0;background:#fff;box-shadow:none;.icon{width:2.5rem;height:2.5rem;display:grid;place-items:center;border-radius:4px;background:${({$bg})=>$bg};color:${({$color})=>$color};font-size:1.08rem}.label{display:block;color:#5d6b80;font-size:.8rem;font-weight:400}.value{display:block;margin-top:.375rem;color:#0d2244;font-size:1.375rem;line-height:1.2;letter-spacing:-0.03em}.hint{display:block;margin-top:8px;color:#5d6b80;font-size:.66rem}.dots{display:none;position:absolute;right:8px;bottom:7px;color:${({$color})=>$color};opacity:.2;letter-spacing:4px;line-height:6px;font-weight:400}@media(max-width:760px){min-height:88px;grid-template-columns:42px minmax(0,1fr);gap:10px;padding:11px;border-radius:0;box-shadow:none;.icon{width:38px;height:38px;border-radius:4px;font-size:.92rem}.label{font-size:.68rem;line-height:1.18}.value{margin-top:5px;font-size:1.08rem}.hint{margin-top:5px;font-size:.6rem;line-height:1.2}.dots{right:8px;bottom:9px;letter-spacing:3px;line-height:5px;font-size:.58rem}}`;
const CardsPanel = styled.div`display:grid;gap:12px;@media(max-width:760px){gap:18px}`;
const Footer = styled.div`min-height:34px;display:flex;align-items:center;justify-content:space-between;gap:12px;color:#5d6b80;font-size:.7rem;@media(max-width:760px){display:none}`;
const Empty = styled.div`padding:34px 18px;text-align:center;color:#5d6b80;h3{margin:0 0 6px;color:#0d2244;font-size:.9rem}p{margin:0;font-size:.76rem}`;
const ModalOverlay = styled.div`position:fixed;inset:0;z-index:8000;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(11,31,60,.45)`;
const Modal = styled.form`width:min(680px,100%);max-height:90vh;overflow:auto;border-radius:8px;background:#fff;box-shadow:0 18px 42px rgba(13, 34, 68, 0.16)`;
const ModalHeader = styled.div`position:sticky;top:0;z-index:3;background:#fff;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid #dfe5ec;h3{margin:0;color:#0d2244;font-size:.95rem}button{border:0;background:transparent;color:#3b4a63;cursor:pointer;font:inherit;font-size:1rem}& > button{width:30px;height:30px;flex:0 0 30px;display:inline-grid;place-items:center;padding:0;border:1px solid #dfe5ec;border-radius:4px;background:#fff;color:#5d6b80;font-size:.8rem;line-height:1;cursor:pointer;transition:background .15s,color .15s}& > button:hover{background:#f2f5f9;color:#0d2244}`;
const ModalBody = styled.div`display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:16px 18px 18px;@media(max-width:760px){grid-template-columns:1fr}`;
const Field = styled.label`display:grid;gap:6px;color:#0d2244;font-size:.72rem;font-weight:800;input,select,textarea{width:100%;box-sizing:border-box;border:1px solid #c9d2dd;border-radius:4px;padding:0 10px;color:#2a3a55;font:inherit;font-size:.78rem;outline:none}input,select{height:38px}textarea{min-height:82px;padding-top:9px;resize:vertical}`;
const FullField = styled(Field)`grid-column:1/-1`;
const ModalActions = styled.div`grid-column:1/-1;display:flex;justify-content:flex-end;gap:10px`;
const SecondaryAction = styled.button`height:38px;padding:0 14px;border:1px solid #c9d2dd;border-radius:4px;background:#fff;color:#0d2244;font:inherit;font-size:.78rem;font-weight:800;cursor:pointer`;
const PrimaryAction = styled.button`height:38px;padding:0 14px;border:0;border-radius:4px;background:#0254a0;color:#fff;font:inherit;font-size:.78rem;font-weight:800;cursor:pointer;&:disabled{opacity:.65;cursor:wait}`;

const reminderTone = { Overdue: "danger", Upcoming: "warning", Scheduled: "neutral" };
const recurrenceLabels = { MONTHLY: "Monthly", QUARTERLY: "Quarterly", YEARLY: "Yearly" };
const priorityColors = {
  Low: { main: "#22C55E", bg: "#edf6f0", text: "#2f7a52", border: "#BBF7D0" },
  Medium: { main: "#F59E0B", bg: "#FFF8E6", text: "#9a5b16", border: "#FDE68A" },
  High: { main: "#F97316", bg: "#FFF1E8", text: "#C2410C", border: "#FED7AA" },
  Urgent: { main: "#EF4444", bg: "#fbeeee", text: "#DC2626", border: "#FECACA" },
};

const startOfDay = (value = new Date()) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};
const addDays = (value, days) => {
  const date = startOfDay(value);
  date.setDate(date.getDate() + days);
  return date;
};
const reminderDate = (dueDate) => addDays(dueDate, -3);
const daysFromToday = (value) => {
  const date = startOfDay(value);
  return Math.round((date.getTime() - startOfDay().getTime()) / (24 * 60 * 60 * 1000));
};
const reminderStatus = (task) => {
  const dueIn = daysFromToday(task.dueDate);
  if (dueIn < 0) return "Overdue";
  if (dueIn <= 3) return "Upcoming";
  return "Scheduled";
};

const statusOptions = ["In Progress", "Pending", "Waiting for Client", "Completed"];
const recurrenceOptions = [
  { value: "NONE", label: "Just this month" },
  { value: "MONTHLY", label: "Repeat every month" },
  { value: "QUARTERLY", label: "Quarterly repeat" },
  { value: "YEARLY", label: "Yearly repeat" },
];

const formatDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  // Local calendar day, matching how dates are shown in the lists (toISOString would
  // give the previous day for dates stored at midnight India time).
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};


export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [editingTask, setEditingTask] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const navigate = useNavigate();
  const { admin } = useAuth();
  const canEditReminders = ["SUPER_ADMIN", "ADMIN"].includes(admin?.role);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    const res = await api.get("/tasks/reminders");
    if (res.success) setReminders(res.reminders || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadReminders().finally(() => {
      if (!mounted) return;
    });
    return () => {
      mounted = false;
    };
  }, [loadReminders]);

  useEffect(() => {
    if (!canEditReminders) return;
    api.get("/users").then((res) => {
      if (res.success) {
        setEmployees(
          (res.users || []).filter(
            (user) => user.role !== "SUPER_ADMIN" && user.status === "Active",
          ),
        );
      }
    });
  }, [canEditReminders]);

  const stats = useMemo(() => ({
    upcoming: reminders.filter((task) => {
      const dueIn = daysFromToday(task.dueDate);
      return dueIn >= 0 && dueIn <= 3;
    }).length,
    monthly: reminders.filter((task) => task.recurrenceFrequency === "MONTHLY").length,
    quarterly: reminders.filter((task) => task.recurrenceFrequency === "QUARTERLY").length,
    overdue: reminders.filter((task) => daysFromToday(task.dueDate) < 0).length,
  }), [reminders]);

  const filteredReminders = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return reminders.filter((task) => {
      const haystack = [
        task.service,
        task.returnForm,
        task.client?.companyName,
        task.client?.name,
        task.assignedTo?.name,
        task.assignedTo?.email,
      ].join(" ").toLowerCase();
      const matchesQuery = !needle || haystack.includes(needle);
      const matchesType = typeFilter === "ALL" || task.recurrenceFrequency === typeFilter;
      const matchesPriority = priorityFilter === "ALL" || task.workPreference === priorityFilter;
      return matchesQuery && matchesType && matchesPriority;
    });
  }, [priorityFilter, query, reminders, typeFilter]);

  const openTask = (task) => {
    const employeeId = task.assignedTo?.id || "all";
    navigate(`/admin/tasks?filter=assigned&employee=${encodeURIComponent(employeeId)}&task=${encodeURIComponent(task.id)}`);
  };

  const openEditTask = (task) => {
    if (!canEditReminders) return;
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
    setSavingEdit(true);
    const res = await api.patch(`/tasks/${editingTask.id}`, editForm);
    setSavingEdit(false);
    if (res.success) {
      toast.success("Reminder updated");
      setEditingTask(null);
      setEditForm({});
      loadReminders();
    } else {
      toast.error(res.message || "Unable to edit reminder");
    }
  };

  return (
    <Page>
      <HeaderRow>
        <TitleBlock>
          <span className="bar" />
          <h2>Task Reminders</h2>
          <p>Get notified 3 days before recurring task due dates.</p>
        </TitleBlock>
        <Controls>
          <SearchBox>
            <FontAwesomeIcon icon={faSearch} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reminders, tasks or assignees..." />
          </SearchBox>
          <Select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter reminder type">
            <option value="ALL">All Types</option>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
            <option value="YEARLY">Yearly</option>
          </Select>
          <Select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filter priority">
            <option value="ALL">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </Select>
          <button className="add" type="button" onClick={() => navigate("/admin/clients")}>
            <span>+</span> Add Reminder
          </button>
        </Controls>
      </HeaderRow>

      <SummaryGrid>
        <SummaryCard $bg="#eef4fb" $color="#0254a0"><span className="icon"><FontAwesomeIcon icon={faCalendarDays} /></span><div><span className="label">Upcoming in 3 Days</span><span className="value">{stats.upcoming}</span><span className="hint">Tasks due soon</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
        <SummaryCard $bg="#edf6f0" $color="#2f7a52"><span className="icon"><FontAwesomeIcon icon={faClock} /></span><div><span className="label">Monthly Repeats</span><span className="value">{stats.monthly}</span><span className="hint">Recurring every month</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
        <SummaryCard $bg="#fff1df" $color="#ea580c"><span className="icon"><FontAwesomeIcon icon={faCalendarDays} /></span><div><span className="label">Quarterly Repeats</span><span className="value">{stats.quarterly}</span><span className="hint">Recurring every quarter</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
        <SummaryCard $bg="#fee2e2" $color="#dc2626"><span className="icon"><FontAwesomeIcon icon={faTriangleExclamation} /></span><div><span className="label">Overdue</span><span className="value">{stats.overdue}</span><span className="hint">Past due reminders</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
      </SummaryGrid>

      <CardsPanel>
        {loading ? (
          <Empty><h3>Loading reminders...</h3><p>Please wait while recurring tasks are checked.</p></Empty>
        ) : filteredReminders.length === 0 ? (
          <Empty><h3>No reminders found</h3><p>Repeated tasks will appear here with their reminder dates.</p></Empty>
        ) : (
          <CardGrid>
            {filteredReminders.map((task) => {
              const status = reminderStatus(task);
              const alertDate = reminderDate(task.dueDate);
              const done = task.workStatus === "Completed";
              return (
                <WorkCard key={task.id} $overdue={status === "Overdue"} onClick={() => openTask(task)}>
                  <CardBody>
                    <CardHead>
                      <CardTitle>
                        <h3>{taskTitle(task)}</h3>
                        <p>{task.client?.companyName || task.client?.name || "Client"}</p>
                      </CardTitle>
                      <Priority value={task.workPreference} />
                    </CardHead>
                    <StatusRow>
                      <Chip tone={reminderTone[status]}>{status}</Chip>
                      <Tag>
                        {cardIcons.repeat}
                        {recurrenceLabels[task.recurrenceFrequency] || "Repeating"}
                      </Tag>
                    </StatusRow>
                    <KeyGrid>
                      <KeyItem label="Due" note={relativeDue(task.dueDate, done)}>
                        {formatCardDate(task.dueDate)}
                      </KeyItem>
                      <KeyItem label="Remind on">
                        {formatWeekday(alertDate)}, {formatCardDate(alertDate)}
                      </KeyItem>
                      <KeyItem label="Assigned to">
                        {task.assignedTo?.name || task.assignedTo?.email || "Unassigned"}
                      </KeyItem>
                      <KeyItem label="Work status">{task.workStatus || "Pending"}</KeyItem>
                    </KeyGrid>
                  </CardBody>
                  <CardFooter onClick={(event) => event.stopPropagation()}>
                    <GhostButton type="button" onClick={() => openTask(task)}>
                      {cardIcons.eye} View
                    </GhostButton>
                    {canEditReminders && (
                      <SolidButton type="button" onClick={() => openEditTask(task)}>
                        {cardIcons.pen} Edit
                      </SolidButton>
                    )}
                  </CardFooter>
                </WorkCard>
              );
            })}
          </CardGrid>
        )}
        <Footer>
          <span>Showing {filteredReminders.length ? 1 : 0} to {filteredReminders.length} of {filteredReminders.length} reminders</span>
        </Footer>
      </CardsPanel>
      {editingTask && (
        <ModalOverlay onClick={() => setEditingTask(null)}>
          <Modal onClick={(event) => event.stopPropagation()} onSubmit={submitTaskEdit}>
            <ModalHeader>
              <h3>Edit {editingTask.service}</h3>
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
                  {Object.keys(priorityColors).map((item) => (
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
                  {savingEdit ? "Saving..." : "Save Reminder"}
                </PrimaryAction>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}
    </Page>
  );
}
