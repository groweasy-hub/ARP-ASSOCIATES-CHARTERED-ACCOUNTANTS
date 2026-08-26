import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faBuildingColumns,
  faCalendarDays,
  faClipboardCheck,
  faClock,
  faEye,
  faFileLines,
  faFlag,
  faPen,
  faSearch,
  faTriangleExclamation,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import api from "../api";

const Page = styled.div`display:grid;gap:16px;@media(max-width:760px){gap:22px}`;
const HeaderRow = styled.div`display:grid;grid-template-columns:minmax(260px,1fr) minmax(520px,auto);gap:18px;align-items:center;@media(max-width:1020px){grid-template-columns:1fr}@media(max-width:760px){display:block}`;
const TitleBlock = styled.div`position:relative;padding-left:20px;h2{margin:0 0 4px;color:#06164f;font-size:1.16rem;font-weight:400}p{margin:0;color:#53658c;font-size:.76rem}.bar{position:absolute;left:6px;top:3px;width:5px;height:31px;border-radius:999px;background:#2447ff}@media(max-width:760px){display:none}`;
const Controls = styled.div`display:grid;grid-template-columns:minmax(250px,1fr) 138px 146px auto;gap:10px;align-items:center;@media(max-width:760px){grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.add{height:36px;border:0;border-radius:7px;background:linear-gradient(135deg,#2d6dff,#241eea);color:#fff;font:inherit;font-size:.74rem;font-weight:400;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;box-shadow:0 8px 16px rgba(36,30,234,.14)}@media(max-width:760px){.add{width:100%;height:36px;padding:0 8px;border-radius:8px;background:linear-gradient(135deg,#2c649c,#0254a0);font-size:.62rem;gap:5px;box-shadow:none}.add span{font-size:.9rem;line-height:1}}`;
const SearchBox = styled.label`height:36px;display:flex;align-items:center;gap:9px;padding:0 12px;border:1px solid rgba(13,34,68,.12);border-radius:8px;background:#fff;box-shadow:0 4px 14px rgba(11,31,60,.035);color:#66758f;input{min-width:0;flex:1;border:0;outline:0;background:transparent;color:#0d2244;font:inherit;font-size:.74rem}@media(max-width:760px){grid-column:1/-1;height:36px;border-radius:8px;padding:0 9px 0 10px;gap:8px;box-shadow:none;svg{width:15px;height:15px;color:#64748b}input{font-size:.62rem}}`;
const Select = styled.select`height:36px;border:1px solid rgba(13,34,68,.12);border-radius:8px;background:#fff;color:#0d2244;font:inherit;font-size:.74rem;font-weight:400;padding:0 11px;outline:0;@media(max-width:760px){width:100%;height:36px;min-width:0;border-radius:8px;padding:0 22px 0 6px;background:#fff;color:#071e49;font-size:.62rem;font-weight:700;box-shadow:none}`;
const SummaryGrid = styled.div`display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;@media(max-width:1000px){grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:760px){gap:16px}@media(max-width:360px){grid-template-columns:1fr}`;
const SummaryCard = styled.div`position:relative;overflow:hidden;min-height:86px;display:grid;grid-template-columns:50px 1fr;gap:12px;align-items:center;padding:12px 15px;border:1px solid rgba(13,34,68,.07);border-radius:8px;background:#fff;box-shadow:0 10px 22px rgba(11,31,60,.055);.icon{width:44px;height:44px;display:grid;place-items:center;border-radius:12px;background:${({$bg})=>$bg};color:${({$color})=>$color};font-size:1.08rem}.label{display:block;color:#07185a;font-size:.74rem;font-weight:400}.value{display:block;margin-top:7px;color:#06164f;font-size:1.28rem;font-weight:400;line-height:1}.hint{display:block;margin-top:8px;color:#53658c;font-size:.66rem}.dots{position:absolute;right:8px;bottom:7px;color:${({$color})=>$color};opacity:.2;letter-spacing:4px;line-height:6px;font-weight:400}@media(max-width:760px){min-height:88px;grid-template-columns:42px minmax(0,1fr);gap:10px;padding:11px;border-radius:12px;box-shadow:0 8px 18px rgba(11,31,60,.055);.icon{width:38px;height:38px;border-radius:10px;font-size:.92rem}.label{font-size:.68rem;line-height:1.18}.value{margin-top:5px;font-size:1.08rem}.hint{margin-top:5px;font-size:.6rem;line-height:1.2}.dots{right:8px;bottom:9px;letter-spacing:3px;line-height:5px;font-size:.58rem}}`;
const CardsPanel = styled.div`display:grid;gap:12px;@media(max-width:760px){gap:18px}`;
const ReminderGrid = styled.div`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;@media(max-width:1180px){grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:760px){grid-template-columns:1fr;gap:22px}`;
const ReminderCard = styled.article`min-height:214px;display:flex;flex-direction:column;padding:11px;border:1px solid rgba(13,34,68,.07);border-radius:10px;background:#fff;box-shadow:0 2px 10px rgba(11,31,60,.06);cursor:pointer;transition:border-color 150ms,box-shadow 150ms,transform 150ms;&:hover{border-color:rgba(2,84,160,.28);box-shadow:0 8px 24px rgba(2,84,160,.1);transform:translateY(-1px)}@media(max-width:760px){min-height:0;padding:15px;border-radius:14px;box-shadow:0 10px 24px rgba(11,31,60,.065)}`;
const ReminderTop = styled.div`display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:start;.taskIcon{width:30px;height:30px;display:grid;place-items:center;border-radius:9px;background:${({$bg})=>$bg};color:${({$color})=>$color}}h3{margin:0 0 4px;color:#0d2244;font-size:.8rem;line-height:1.25;font-weight:400}p{margin:0;color:#33425e;font-size:.68rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(max-width:760px){grid-template-columns:58px minmax(0,1fr) auto;gap:14px;align-items:start;.taskIcon{width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#2c649c,#0254a0);color:#fff;font-size:1.15rem}h3{margin:0;color:#071e49;font-size:.78rem;line-height:1.25}p{margin-top:5px;color:#0254a0;font-size:.64rem;svg{margin-right:5px;width:12px;color:#0254a0}}}`;
const ReminderMetaGrid = styled.div`display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:7px;@media(max-width:760px){gap:0;margin-top:12px;border:1px solid rgba(13,34,68,.1);border-radius:8px;overflow:hidden;background:#fff}`;
const ReminderMeta = styled.div`display:grid;gap:1px;min-width:0;padding:5px 6px;border:1px solid rgba(13,34,68,.07);border-radius:7px;background:#fff;font-size:.62rem;label{color:#33425e;font-size:.5rem;text-transform:uppercase;letter-spacing:.03em}span{color:#0d2244;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.date{display:block}.day{display:block;margin-top:1px;color:#53658c;font-size:.56rem}svg{width:10px}i{display:none}@media(max-width:760px){min-height:58px;grid-template-columns:24px minmax(0,1fr);grid-template-rows:auto auto;column-gap:8px;align-content:center;padding:8px 9px;border:0;border-right:1px solid rgba(13,34,68,.1);border-bottom:1px solid rgba(13,34,68,.1);border-radius:0;font-size:.68rem;&:nth-child(2n){border-right:0}&:nth-last-child(-n+2){border-bottom:0}i{grid-row:1/3;display:grid;place-items:center;color:#07185a;font-style:normal}i svg{width:14px;height:14px}label{font-size:.56rem;line-height:1.1;text-transform:none;letter-spacing:0;color:#53658c}.day{font-size:.58rem;margin-top:2px}.date{font-size:.68rem}.date > svg{display:none}svg{width:11px}}`;
const Pill = styled.span`display:inline-flex;align-items:center;justify-content:center;min-height:19px;padding:0 7px;border-radius:999px;background:${({$bg})=>$bg};color:${({$color})=>$color};font-size:.58rem;font-weight:400;white-space:nowrap;@media(max-width:760px){min-height:20px;padding:0 8px;font-size:.62rem}`;
const StatusPill = styled(Pill)`gap:8px;&::before{content:"";width:5px;height:5px;border-radius:999px;background:currentColor}@media(max-width:760px){min-width:0;min-height:22px;padding:3px 8px;font-size:.66rem;gap:6px;&::before{width:4px;height:4px}}`;
const ReminderActions = styled.div`display:flex;justify-content:flex-end;gap:7px;margin-top:8px;button{height:30px;padding:0 11px;border:1px solid rgba(13,34,68,.12);border-radius:7px;background:#fff;color:#07185a;font:inherit;font-size:.64rem;font-weight:400;cursor:pointer}.primary{border:0;background:linear-gradient(135deg,#2c649c,#0254a0);color:#fff}@media(max-width:760px){display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px;padding-left:0;button{height:36px;border-radius:9px;font-size:.72rem;display:inline-flex;align-items:center;justify-content:center;gap:7px}.primary{background:linear-gradient(135deg,#2d6dff,#241eea)}}`;
const Footer = styled.div`min-height:34px;display:flex;align-items:center;justify-content:space-between;gap:12px;color:#53658c;font-size:.7rem;@media(max-width:760px){display:none}`;
const Empty = styled.div`padding:34px 18px;text-align:center;color:#53658c;h3{margin:0 0 6px;color:#07185a;font-size:.9rem}p{margin:0;font-size:.76rem}`;

const recurrenceLabels = { MONTHLY: "Monthly", QUARTERLY: "Quarterly", YEARLY: "Yearly" };
const recurrenceColors = {
  MONTHLY: { bg: "#eaf1ff", color: "#1d5cff" },
  QUARTERLY: { bg: "#f1e9ff", color: "#6d3df4" },
  YEARLY: { bg: "#eafaf0", color: "#15803d" },
};
const priorityColors = {
  Low: { bg: "#dcfce7", color: "#16a34a" },
  Medium: { bg: "#ffedd5", color: "#ea580c" },
  High: { bg: "#fee2e2", color: "#dc2626" },
  Urgent: { bg: "#ffe4e6", color: "#be123c" },
};
const taskIconStyles = [
  { bg: "#eaf1ff", color: "#1d5cff", icon: faFileLines },
  { bg: "#f1e9ff", color: "#6d3df4", icon: faClipboardCheck },
  { bg: "#eafaf0", color: "#16a34a", icon: faUsers },
  { bg: "#fff1df", color: "#ea580c", icon: faCalendarDays },
];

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
const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const formatDay = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { weekday: "long" });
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
const statusStyle = (status) =>
  ({
    Overdue: { bg: "#fee2e2", color: "#dc2626" },
    Upcoming: { bg: "#eaf1ff", color: "#1d5cff" },
    Scheduled: { bg: "#f1e9ff", color: "#6d3df4" },
  })[status] || { bg: "#dcfce7", color: "#16a34a" };

export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    api.get("/tasks/reminders").then((res) => {
      if (!mounted) return;
      if (res.success) setReminders(res.reminders || []);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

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
        <SummaryCard $bg="#eaf1ff" $color="#1d5cff"><span className="icon"><FontAwesomeIcon icon={faCalendarDays} /></span><div><span className="label">Upcoming in 3 Days</span><span className="value">{stats.upcoming}</span><span className="hint">Tasks due soon</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
        <SummaryCard $bg="#dcfce7" $color="#16a34a"><span className="icon"><FontAwesomeIcon icon={faClock} /></span><div><span className="label">Monthly Repeats</span><span className="value">{stats.monthly}</span><span className="hint">Recurring every month</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
        <SummaryCard $bg="#fff1df" $color="#ea580c"><span className="icon"><FontAwesomeIcon icon={faCalendarDays} /></span><div><span className="label">Quarterly Repeats</span><span className="value">{stats.quarterly}</span><span className="hint">Recurring every quarter</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
        <SummaryCard $bg="#fee2e2" $color="#dc2626"><span className="icon"><FontAwesomeIcon icon={faTriangleExclamation} /></span><div><span className="label">Overdue</span><span className="value">{stats.overdue}</span><span className="hint">Past due reminders</span></div><span className="dots">....<br />....<br />....</span></SummaryCard>
      </SummaryGrid>

      <CardsPanel>
        {loading ? (
          <Empty><h3>Loading reminders...</h3><p>Please wait while recurring tasks are checked.</p></Empty>
        ) : filteredReminders.length === 0 ? (
          <Empty><h3>No reminders found</h3><p>Repeated tasks will appear here with their reminder dates.</p></Empty>
        ) : (
          <ReminderGrid>
            {filteredReminders.map((task, index) => {
              const cycleStyle = recurrenceColors[task.recurrenceFrequency] || recurrenceColors.MONTHLY;
              const priorityStyle = priorityColors[task.workPreference] || priorityColors.Medium;
              const status = reminderStatus(task);
              const currentStatusStyle = statusStyle(status);
              const iconStyle = taskIconStyles[index % taskIconStyles.length];
              const alertDate = reminderDate(task.dueDate);
              return (
                <ReminderCard key={task.id} onClick={() => openTask(task)}>
                  <ReminderTop $bg={iconStyle.bg} $color={iconStyle.color}>
                    <span className="taskIcon"><FontAwesomeIcon icon={iconStyle.icon} /></span>
                    <div>
                      <h3>{task.service}</h3>
                      <p><FontAwesomeIcon icon={faBuildingColumns} /> {task.client?.companyName || task.client?.name || "Client"}</p>
                    </div>
                    <StatusPill $bg={currentStatusStyle.bg} $color={currentStatusStyle.color}>{status}</StatusPill>
                  </ReminderTop>
                  <ReminderMetaGrid>
                    <ReminderMeta>
                      <i><FontAwesomeIcon icon={faUsers} /></i>
                      <label>Assigned To</label>
                      <span>{task.assignedTo?.name || task.assignedTo?.email || "-"}</span>
                    </ReminderMeta>
                    <ReminderMeta>
                      <i><FontAwesomeIcon icon={faClock} /></i>
                      <label>Repeat Cycle</label>
                      <span><Pill $bg={cycleStyle.bg} $color={cycleStyle.color}>{recurrenceLabels[task.recurrenceFrequency] || "Repeating"}</Pill></span>
                    </ReminderMeta>
                    <ReminderMeta>
                      <i><FontAwesomeIcon icon={faCalendarDays} /></i>
                      <label>Due Date</label>
                      <span className="date"><FontAwesomeIcon icon={faCalendarDays} /> {formatDate(task.dueDate)}</span>
                      <span className="day">{formatDay(task.dueDate)}</span>
                    </ReminderMeta>
                    <ReminderMeta>
                      <i><FontAwesomeIcon icon={faBell} /></i>
                      <label>Reminder Date</label>
                      <span className="date"><FontAwesomeIcon icon={faBell} /> {formatDate(alertDate)}</span>
                      <span className="day">{formatDay(alertDate)}</span>
                    </ReminderMeta>
                    <ReminderMeta>
                      <i><FontAwesomeIcon icon={faFlag} /></i>
                      <label>Priority</label>
                      <span><Pill $bg={priorityStyle.bg} $color={priorityStyle.color}>{task.workPreference || "Medium"}</Pill></span>
                    </ReminderMeta>
                    <ReminderMeta>
                      <i><FontAwesomeIcon icon={faClock} /></i>
                      <label>Current Status</label>
                      <span>{task.workStatus || "-"}</span>
                    </ReminderMeta>
                  </ReminderMetaGrid>
                  <ReminderActions onClick={(event) => event.stopPropagation()}>
                    <button type="button" onClick={() => openTask(task)}><FontAwesomeIcon icon={faEye} /> View</button>
                    <button className="primary" type="button" onClick={() => openTask(task)}><FontAwesomeIcon icon={faPen} /> Edit</button>
                  </ReminderActions>
                </ReminderCard>
              );
            })}
          </ReminderGrid>
        )}
        <Footer>
          <span>Showing {filteredReminders.length ? 1 : 0} to {filteredReminders.length} of {filteredReminders.length} reminders</span>
        </Footer>
      </CardsPanel>
    </Page>
  );
}
