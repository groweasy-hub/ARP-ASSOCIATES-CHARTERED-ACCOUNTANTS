import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import { TeamProgress, doneThisMonth, isOverdue } from "../components/TaskProgress";
import { taskTitle } from "../taskCatalog";

/*
 * Dashboard laid out like the Sita Shelters overview: a page header with an
 * eyebrow and greeting, joined KPI strips (cells separated by 1px rules),
 * then flat bordered panels. All colours are adminTheme tokens.
 */

const shimmer = keyframes`0%{background-position:200% 0}100%{background-position:-200% 0}`;
const pulse = keyframes`0%,100%{transform:scale(1);opacity:.35}50%{transform:scale(2);opacity:0}`;

const tone = (theme, name) => theme.colors[name] || theme.colors.primary;

/* ---------- Page header ---------- */

const Root = styled.div`
  display: grid;
  gap: 1.5rem;
`;

const PageHeader = styled.header`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  @media (min-width: 640px) {
    flex-direction: row;
    align-items: flex-end;
  }
`;

const EyebrowRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
`;

const AccentLine = styled.span`
  width: 1.5rem;
  height: 1px;
  background: ${({ theme }) => theme.colors.primary};
`;

const Eyebrow = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

const Greeting = styled.p`
  margin: 0 0 0.25rem;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.95rem;
`;

const PageTitle = styled.h1`
  margin: 0;
  color: ${({ theme }) => theme.colors.ink};
  font-size: clamp(1.6rem, 3vw, 2.2rem);
  line-height: 1.1;
  letter-spacing: -0.035em !important;
`;

const Intro = styled.p`
  margin: 0.5rem 0 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.875rem;
`;

const Freshness = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.75rem;
`;

const LiveDot = styled.span`
  position: relative;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.success};

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: inherit;
    animation: ${pulse} 1.6s ease-out infinite;
  }
`;

/* ---------- Sections & KPI strips ---------- */

const SectionBlock = styled.section`
  display: grid;
  gap: 0.75rem;
`;

const SectionHeading = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
`;

const SectionTitle = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.95rem;
`;

const SectionSubtitle = styled.p`
  margin: 0.2rem 0 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.75rem;
`;

const DateFilter = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.75rem;

  input {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radius.sm};
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.ink};
    font: inherit;
    font-size: 0.75rem;
    outline: none;
  }

  input:hover {
    border-color: ${({ theme }) => theme.colors.borderStrong};
  }

  input:focus {
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: ${({ theme }) => theme.shadows.focusRing};
  }
`;

const Metrics = styled.div`
  display: grid;
  gap: 1px;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.border};
  grid-template-columns: repeat(auto-fit, minmax(12.5rem, 1fr));
`;

const metricCell = `
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  min-width: 0;
  padding: 1.25rem 1.5rem;
  color: inherit;
  text-decoration: none;
`;

const Metric = styled(Link)`
  ${metricCell}
  background: ${({ theme }) => theme.colors.surface};
  transition: background 150ms ease;

  &:hover {
    background: ${({ theme }) => theme.colors.surfaceMuted};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }
`;

const MetricPlaceholder = styled.div`
  ${metricCell}
  background: ${({ theme }) => theme.colors.surface};
`;

const MetricIcon = styled.span`
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  flex: 0 0 auto;
  place-items: center;
  border-radius: ${({ theme }) => theme.radius.sm};
  color: ${({ theme, $tone }) => tone(theme, $tone)};
  background: ${({ theme, $tone }) => `${tone(theme, $tone)}14`};

  svg {
    width: 1.125rem;
    height: 1.125rem;
  }
`;

const MetricBody = styled.div`
  min-width: 0;
  flex: 1;
`;

const MetricLabel = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.8rem;
`;

const MetricValue = styled.p`
  margin: 0.375rem 0 0;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 1.375rem;
  line-height: 1.2;
  letter-spacing: -0.03em;
`;

const MetricNote = styled.p`
  margin: 0.375rem 0 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.72rem;
`;

/* ---------- Panels ---------- */

const MainGrid = styled.div`
  display: grid;
  gap: 1.5rem;

  @media (min-width: 1280px) {
    grid-template-columns: minmax(0, 1.45fr) minmax(20rem, 0.75fr);
  }
`;

const Panel = styled.section`
  min-width: 0;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`;

const PanelHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const PanelTitle = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.875rem;
`;

const PanelSubtitle = styled.p`
  margin: 0.25rem 0 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.75rem;
`;

const PanelLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  height: 1.75rem;
  padding: 0 0.625rem;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.sm};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.72rem;
  text-decoration: none;

  svg {
    width: 12px;
    height: 12px;
  }

  &:hover {
    border-color: ${({ theme }) => theme.colors.borderStrong};
    color: ${({ theme }) => theme.colors.ink};
    background: ${({ theme }) => theme.colors.surfaceMuted};
  }
`;

const PanelFooter = styled.div`
  padding: 0.75rem 1.5rem;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surfaceMuted};
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.72rem;
`;

const TableScroll = styled.div`
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
`;

const Table = styled.table`
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: 0.8rem;

  th {
    padding: 0.625rem 1.5rem;
    border-bottom: 1px solid ${({ theme }) => theme.colors.border};
    background: ${({ theme }) => theme.colors.surfaceMuted};
    color: ${({ theme }) => theme.colors.muted};
    font-size: 0.66rem;
    letter-spacing: 0.06em !important;
    text-align: left;
    text-transform: uppercase;
  }

  td {
    padding: 0.75rem 1.5rem;
    border-bottom: 1px solid ${({ theme }) => theme.colors.border};
    color: ${({ theme }) => theme.colors.ink};
    vertical-align: middle;
  }

  tbody tr:last-child td {
    border-bottom: 0;
  }

  tbody tr:hover td {
    background: ${({ theme }) => theme.colors.surfaceMuted};
  }
`;

const Person = styled.div`
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.625rem;
`;

const Initial = styled.span`
  display: grid;
  width: 1.875rem;
  height: 1.875rem;
  flex: 0 0 auto;
  place-items: center;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme, $tone }) => `${tone(theme, $tone)}14`};
  color: ${({ theme, $tone }) => tone(theme, $tone)};
  font-size: 0.75rem;
`;

const Muted = styled.span`
  color: ${({ theme }) => theme.colors.muted};
`;

const EmptyRow = styled.div`
  padding: 2.5rem 1.5rem;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.8rem;
  text-align: center;

  strong {
    display: block;
    margin-bottom: 0.25rem;
    color: ${({ theme }) => theme.colors.ink};
    font-size: 0.875rem;
  }
`;

const QueueItem = styled(Link)`
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  color: inherit;
  text-decoration: none;

  &:last-child {
    border-bottom: 0;
  }

  &:hover {
    background: ${({ theme }) => theme.colors.surfaceMuted};
  }
`;

const QueueIcon = styled.span`
  display: grid;
  width: 2.125rem;
  height: 2.125rem;
  flex: 0 0 auto;
  place-items: center;
  border-radius: ${({ theme }) => theme.radius.sm};
  color: ${({ theme, $tone }) => tone(theme, $tone)};
  background: ${({ theme, $tone }) => `${tone(theme, $tone)}14`};

  svg {
    width: 1rem;
    height: 1rem;
  }
`;

const QueueBody = styled.div`
  min-width: 0;
  flex: 1;
`;

const QueueTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
`;

const QueueMetaTop = styled.span`
  color: ${({ theme }) => theme.colors.muted};
  font-family: ${({ theme }) => theme.typography.fontMono};
  font-size: 0.68rem;
`;

const QueueState = styled.span`
  padding: 1px 7px;
  border: 1px solid ${({ theme, $tone }) => `${tone(theme, $tone)}40`};
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme, $tone }) => `${tone(theme, $tone)}10`};
  color: ${({ theme, $tone }) => tone(theme, $tone)};
  font-size: 0.66rem;
  white-space: nowrap;
`;

const QueueTitle = styled.h3`
  margin: 0.4rem 0 0;
  overflow: hidden;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.85rem;
  line-height: 1.25rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const QueueMeta = styled.p`
  margin: 0.2rem 0 0;
  overflow: hidden;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Skeleton = styled.div`
  width: ${({ $w }) => $w || "100%"};
  height: ${({ $h }) => $h || "14px"};
  border-radius: ${({ theme }) => theme.radius.sm};
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.colors.surfaceMuted} 25%,
    ${({ theme }) => theme.colors.surfaceHover} 50%,
    ${({ theme }) => theme.colors.surfaceMuted} 75%
  );
  background-size: 200% 100%;
  animation: ${shimmer} 1.4s infinite;
`;

/* ---------- Mobile ---------- */

const DesktopDashboard = styled.div`
  @media (max-width: 760px) {
    display: none;
  }
`;

const MobileDashboard = styled.div`
  display: none;

  @media (max-width: 760px) {
    display: grid;
    gap: 1rem;
  }
`;

const MobileWelcome = styled.div`
  padding: 1rem 1.1rem;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-left: 3px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};

  h2 {
    margin: 0 0 0.25rem;
    color: ${({ theme }) => theme.colors.ink};
    font-size: 1.05rem;
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.muted};
    font-size: 0.78rem;
  }
`;

const MobileSection = styled.section`
  display: grid;
  gap: 0.625rem;
`;

const MobileSectionTitle = styled.h2`
  margin: 0 0 0 0.25rem;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.95rem;
`;

const MobileDates = styled(DateFilter)`
  padding: 0.5rem 0.75rem;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};

  input {
    flex: 1;
    min-width: 0;
  }
`;

const MobileMetrics = styled(Metrics)`
  grid-template-columns: repeat(2, minmax(0, 1fr));

  ${Metric} {
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.875rem;
  }

  ${Metric}:last-child:nth-child(odd) {
    grid-column: span 2;
  }

  ${MetricIcon} {
    width: 2rem;
    height: 2rem;
  }

  ${MetricValue} {
    margin-top: 0.25rem;
    font-size: 1.05rem;
  }
`;

const QuickGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(3.75rem, 1fr));
  gap: 0.5rem;
  padding: 1rem;
`;

const QuickAction = styled(Link)`
  display: grid;
  justify-items: center;
  gap: 0.4rem;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.72rem;
  text-decoration: none;

  i {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    place-items: center;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radius.md};
    background: ${({ theme, $tone }) => `${tone(theme, $tone)}10`};
    color: ${({ theme, $tone }) => tone(theme, $tone)};
    font-style: normal;
  }

  svg {
    width: 1.2rem;
    height: 1.2rem;
  }
`;

/* ---------- Data ---------- */

const svg = (children) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const icons = {
  users: svg(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  clock: svg(<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>),
  message: svg(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />),
  alert: svg(<><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></>),
  check: svg(<polyline points="20 6 9 17 4 12" />),
  invoice: svg(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="16" y2="17" /></>),
  amount: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h10M7 16h6" /></>),
  paid: svg(<><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>),
  pending: svg(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>),
  warning: svg(<><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></>),
  task: svg(<><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>),
  badge: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M15 8h3M15 12h3M7 16h4" /></>),
  gear: svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.2.36.3.75.3 1.15V10.3A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z" /></>),
  arrow: svg(<path d="m9 18 6-6-6-6" />),
};

const formatDateInput = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const monthStart = () => {
  const date = new Date();
  return formatDateInput(new Date(date.getFullYear(), date.getMonth(), 1));
};
const monthEnd = () => {
  const date = new Date();
  return formatDateInput(new Date(date.getFullYear(), date.getMonth() + 1, 0));
};
const formatCurrency = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

const leadCards = (s) => [
  { label: "Total leads", value: s.total, note: "All time", tone: "primary", icon: icons.users },
  { label: "New today", value: s.today, note: "Since midnight", tone: "success", icon: icons.clock },
  { label: "Messages", value: s.messages, note: "From the contact form", tone: "info", icon: icons.message },
  { label: "Pending leads", value: s.pending, note: "New + follow up", tone: "warning", icon: icons.alert },
  { label: "Contacted", value: s.contacted, note: "Leads reached", tone: "success", icon: icons.check },
];

const billingCards = (s) => [
  { label: "Invoices raised", value: s.invoicesRaised || 0, note: "In selected period", to: "/admin/clients?billing=INVOICE_RAISED", tone: "primary", icon: icons.invoice },
  { label: "Invoice amount", value: s.invoiceAmount || 0, note: "Billed in period", to: "/admin/clients?billing=INVOICE_RAISED", tone: "info", currency: true, icon: icons.amount },
  { label: "Amount paid", value: s.paidAmount || 0, note: "Received in period", to: "/admin/clients?billing=PAID", tone: "success", currency: true, icon: icons.paid },
  { label: "Pending amount", value: s.pendingAmount || 0, note: "All outstanding", to: "/admin/clients?billing=PAYMENT_PENDING", tone: "warning", currency: true, icon: icons.pending },
  { label: "Pending invoices", value: s.paymentPendingInvoices || 0, note: "Awaiting payment", to: "/admin/clients?billing=PAYMENT_PENDING", tone: "danger", icon: icons.warning },
];

const taskTone = (task) => {
  if (!task.dueDate) return "info";
  const due = new Date(task.dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  if (due < today) return "danger";
  if (due.getTime() - today.getTime() <= 3 * 86400000) return "warning";
  return "info";
};

function MetricCard({ card, to }) {
  return (
    <Metric to={to || card.to}>
      <MetricIcon $tone={card.tone}>{card.icon}</MetricIcon>
      <MetricBody>
        <MetricLabel>{card.label}</MetricLabel>
        <MetricValue data-weight="semibold">
          {card.currency ? formatCurrency(card.value) : Number(card.value || 0).toLocaleString("en-IN")}
        </MetricValue>
        <MetricNote>{card.note}</MetricNote>
      </MetricBody>
    </Metric>
  );
}

function MetricSkeletons({ count = 5 }) {
  return Array.from({ length: count }).map((_, i) => (
    <MetricPlaceholder key={i}>
      <Skeleton $w="2.5rem" $h="2.5rem" />
      <MetricBody>
        <Skeleton $w="55%" $h="12px" />
        <Skeleton $w="45%" $h="22px" style={{ marginTop: 10 }} />
        <Skeleton $w="65%" $h="10px" style={{ marginTop: 10 }} />
      </MetricBody>
    </MetricPlaceholder>
  ));
}

export default function Dashboard() {
  const { admin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [billingStats, setBillingStats] = useState(null);
  const [dateRange, setDateRange] = useState({ from: monthStart(), to: monthEnd() });
  const [recent, setRecent] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [billingLoading, setBillingLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/leads/stats"),
      api.get("/leads?limit=5&sort=newest"),
      api.get("/tasks"),
      api.get("/users"),
    ])
      .then(([s, l, t, u]) => {
        if (s.success) setStats(s.stats);
        if (l.success) setRecent(l.leads);
        if (t.success) setTasks(t.tasks || []);
        if (u.success) setEmployees(u.users || []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setBillingLoading(true);
    const params = new URLSearchParams();
    if (dateRange.from) params.set("from", dateRange.from);
    if (dateRange.to) params.set("to", dateRange.to);
    api
      .get(`/billing/stats?${params}`)
      .then((res) => {
        if (res.success) setBillingStats(res.stats);
      })
      .finally(() => setBillingLoading(false));
  }, [dateRange]);

  const isManager = ["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(admin?.role);
  const firstName = (admin?.firstName || admin?.name || "Admin").split(" ")[0];
  const pendingTasks = tasks
    .filter((task) => task.workStatus !== "Completed")
    .sort((a, b) => new Date(a.dueDate || 8.64e15) - new Date(b.dueDate || 8.64e15));
  const activeEmployees = employees.filter((employee) => employee.status === "Active");
  const billing = billingCards(billingStats || {});
  const seesTeam = ["SUPER_ADMIN", "ADMIN"].includes(admin?.role);
  const teamMembers = activeEmployees.filter((employee) => employee.role !== "SUPER_ADMIN");
  const openTeamMember = (id) => navigate(`/admin/tasks?employee=${encodeURIComponent(id)}`);
  const workCards = [
    { label: "Open tasks", value: pendingTasks.length, note: "Not yet completed", to: "/admin/tasks", tone: "warning", icon: icons.task },
    { label: "Overdue", value: pendingTasks.filter(isOverdue).length, note: "Past the due date", to: "/admin/tasks?filter=overdue", tone: "danger", icon: icons.warning },
    { label: "With client", value: pendingTasks.filter((task) => task.workStatus === "Waiting for Client").length, note: "Waiting for client input", to: "/admin/tasks?filter=waiting", tone: "info", icon: icons.message },
    { label: "Done this month", value: tasks.filter(doneThisMonth).length, note: "Completed tasks", to: "/admin/tasks?filter=completed-month", tone: "success", icon: icons.check },
    ...(isManager
      ? [{ label: "Active employees", value: activeEmployees.length, note: "Across the team", to: "/admin/employees", tone: "primary", icon: icons.badge }]
      : []),
  ];
  const quickActions = [
    { label: "Leads", to: "/admin/leads", tone: "primary", icon: icons.users },
    { label: "Clients", to: "/admin/clients", tone: "success", icon: icons.amount },
    { label: "Tasks", to: "/admin/tasks", tone: "warning", icon: icons.task },
    ...(isManager ? [{ label: "Employees", to: "/admin/employees", tone: "info", icon: icons.badge }] : []),
    { label: "Settings", to: "/admin/settings", tone: "secondary", icon: icons.gear },
  ];
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const dateInputs = (
    <>
      <span>From</span>
      <input
        aria-label="Billing summary from date"
        type="date"
        value={dateRange.from}
        onChange={(e) => setDateRange((current) => ({ ...current, from: e.target.value }))}
      />
      <span>to</span>
      <input
        aria-label="Billing summary to date"
        type="date"
        value={dateRange.to}
        onChange={(e) => setDateRange((current) => ({ ...current, to: e.target.value }))}
      />
    </>
  );

  const taskQueue = (limit) =>
    loading ? (
      Array.from({ length: 3 }).map((_, i) => (
        <QueueItem as="div" key={i}>
          <Skeleton $w="2.125rem" $h="2.125rem" />
          <QueueBody>
            <Skeleton $w="40%" $h="10px" />
            <Skeleton $w="75%" $h="14px" style={{ marginTop: 8 }} />
          </QueueBody>
        </QueueItem>
      ))
    ) : pendingTasks.length === 0 ? (
      <EmptyRow>
        <strong>Queue is clear</strong>
        No open tasks right now.
      </EmptyRow>
    ) : (
      pendingTasks.slice(0, limit).map((task) => {
        const t = taskTone(task);
        return (
          <QueueItem to={`/admin/tasks?task=${encodeURIComponent(task.id)}`} key={task.id}>
            <QueueIcon $tone={t}>{icons.task}</QueueIcon>
            <QueueBody>
              <QueueTop>
                <QueueMetaTop>Due {formatDate(task.dueDate)}</QueueMetaTop>
                <QueueState $tone={t}>{task.workStatus || "Pending"}</QueueState>
              </QueueTop>
              <QueueTitle>{taskTitle(task)}</QueueTitle>
              <QueueMeta>{task.client?.companyName || task.client?.name || "Client"}</QueueMeta>
            </QueueBody>
          </QueueItem>
        );
      })
    );

  return (
    <>
      <MobileDashboard>
        <MobileWelcome>
          <h2>Welcome back, {firstName}</h2>
          <p>{today}</p>
        </MobileWelcome>

        <MobileSection>
          <MobileSectionTitle>Billing summary</MobileSectionTitle>
          <MobileDates>{dateInputs}</MobileDates>
          <MobileMetrics>
            {billingLoading ? <MetricSkeletons count={4} /> : billing.map((card) => <MetricCard card={card} key={card.label} />)}
          </MobileMetrics>
        </MobileSection>

        <MobileSection>
          <MobileSectionTitle>Workload</MobileSectionTitle>
          <MobileMetrics>
            {loading ? <MetricSkeletons count={4} /> : workCards.map((card) => <MetricCard card={card} key={card.label} />)}
          </MobileMetrics>
        </MobileSection>

        {seesTeam && (
          <Panel>
            <PanelHeader>
              <PanelTitle>Team progress</PanelTitle>
              <PanelLink to="/admin/tasks">All tasks</PanelLink>
            </PanelHeader>
            {loading ? (
              <EmptyRow>Loading...</EmptyRow>
            ) : (
              <TeamProgress tasks={tasks} employees={teamMembers} onSelect={openTeamMember} limit={5} />
            )}
          </Panel>
        )}

        <Panel>
          <PanelHeader>
            <PanelTitle>Quick actions</PanelTitle>
          </PanelHeader>
          <QuickGrid>
            {quickActions.map((item) => (
              <QuickAction key={item.label} to={item.to} $tone={item.tone}>
                <i>{item.icon}</i>
                {item.label}
              </QuickAction>
            ))}
          </QuickGrid>
        </Panel>

        <Panel>
          <PanelHeader>
            <PanelTitle>Recent leads</PanelTitle>
            <PanelLink to="/admin/leads">View all</PanelLink>
          </PanelHeader>
          {recent.length === 0 ? (
            <EmptyRow>No leads yet</EmptyRow>
          ) : (
            recent.slice(0, 3).map((lead) => (
              <QueueItem to="/admin/leads" key={lead._id}>
                <Initial $tone="primary">{lead.name?.[0]?.toUpperCase() || "L"}</Initial>
                <QueueBody>
                  <QueueTop>
                    <QueueTitle style={{ margin: 0 }}>{lead.name}</QueueTitle>
                    <StatusBadge status={lead.status} />
                  </QueueTop>
                  <QueueMeta>{lead.email}</QueueMeta>
                </QueueBody>
              </QueueItem>
            ))
          )}
        </Panel>

        <Panel>
          <PanelHeader>
            <PanelTitle>Open tasks</PanelTitle>
            <PanelLink to="/admin/tasks">View all</PanelLink>
          </PanelHeader>
          {taskQueue(3)}
        </Panel>
      </MobileDashboard>

      <DesktopDashboard>
        <Root>
          <PageHeader>
            <div>
              <EyebrowRow>
                <AccentLine />
                <Eyebrow>ARP Associates · Admin workspace</Eyebrow>
              </EyebrowRow>
              <Greeting>Welcome back, {firstName}</Greeting>
              <PageTitle>Dashboard</PageTitle>
              <Intro>Billing, leads and open work across the practice.</Intro>
            </div>
            <Freshness>
              <LiveDot />
              {today}
            </Freshness>
          </PageHeader>

          <SectionBlock aria-labelledby="billing-heading">
            <SectionHeading>
              <div>
                <SectionTitle id="billing-heading">Billing summary</SectionTitle>
                <SectionSubtitle>Invoices and collections for the selected period</SectionSubtitle>
              </div>
              <DateFilter>{dateInputs}</DateFilter>
            </SectionHeading>
            <Metrics>
              {billingLoading ? <MetricSkeletons /> : billing.map((card) => <MetricCard card={card} key={card.label} />)}
            </Metrics>
          </SectionBlock>

          <SectionBlock aria-labelledby="leads-heading">
            <SectionHeading>
              <div>
                <SectionTitle id="leads-heading">Leads</SectionTitle>
                <SectionSubtitle>Enquiries coming in through the website</SectionSubtitle>
              </div>
            </SectionHeading>
            <Metrics>
              {loading
                ? <MetricSkeletons />
                : leadCards(stats || {}).map((card) => <MetricCard card={card} key={card.label} to="/admin/leads" />)}
            </Metrics>
          </SectionBlock>

          <MainGrid>
            <Panel aria-labelledby="recent-leads-heading">
              <PanelHeader>
                <div>
                  <PanelTitle id="recent-leads-heading">Recent leads</PanelTitle>
                  <PanelSubtitle>The latest five enquiries</PanelSubtitle>
                </div>
                <PanelLink to="/admin/leads">View all {icons.arrow}</PanelLink>
              </PanelHeader>
              <TableScroll>
                <Table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          {Array.from({ length: 4 }).map((__, j) => (
                            <td key={j}>
                              <Skeleton />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : recent.length === 0 ? (
                      <tr>
                        <td colSpan={4}>
                          <EmptyRow>
                            <strong>No leads yet</strong>
                            New enquiries will appear here.
                          </EmptyRow>
                        </td>
                      </tr>
                    ) : (
                      recent.map((lead) => (
                        <tr key={lead._id}>
                          <td>
                            <Person>
                              <Initial $tone="primary">{lead.name?.[0]?.toUpperCase() || "L"}</Initial>
                              <div style={{ minWidth: 0 }}>
                                <div>{lead.name}</div>
                                <Muted style={{ fontSize: "0.72rem" }}>{lead.email}</Muted>
                              </div>
                            </Person>
                          </td>
                          <td>{lead.subject || <Muted>—</Muted>}</td>
                          <td>
                            <StatusBadge status={lead.status} />
                          </td>
                          <td>
                            <Muted>{formatDate(lead.createdAt)}</Muted>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </TableScroll>
            </Panel>

            <Panel aria-labelledby="open-tasks-heading">
              <PanelHeader>
                <div>
                  <PanelTitle id="open-tasks-heading">Open tasks</PanelTitle>
                  <PanelSubtitle>Soonest due first</PanelSubtitle>
                </div>
                <PanelLink to="/admin/tasks">View all {icons.arrow}</PanelLink>
              </PanelHeader>
              {taskQueue(5)}
              {!loading && pendingTasks.length > 5 && (
                <PanelFooter>{pendingTasks.length - 5} more open tasks</PanelFooter>
              )}
            </Panel>
          </MainGrid>

          <SectionBlock aria-labelledby="work-heading">
            <SectionHeading>
              <div>
                <SectionTitle id="work-heading">Workload</SectionTitle>
                <SectionSubtitle>Where the team's work stands right now</SectionSubtitle>
              </div>
            </SectionHeading>
            <Metrics>
              {loading ? <MetricSkeletons count={5} /> : workCards.map((card) => <MetricCard card={card} key={card.label} />)}
            </Metrics>
          </SectionBlock>

          {seesTeam && (
            <Panel aria-labelledby="team-progress-heading">
              <PanelHeader>
                <div>
                  <PanelTitle id="team-progress-heading">Team progress</PanelTitle>
                  <PanelSubtitle>Click a person to open their tasks</PanelSubtitle>
                </div>
                <PanelLink to="/admin/tasks">All tasks {icons.arrow}</PanelLink>
              </PanelHeader>
              {loading ? (
                <EmptyRow>Loading team progress...</EmptyRow>
              ) : (
                <TeamProgress tasks={tasks} employees={teamMembers} onSelect={openTeamMember} />
              )}
            </Panel>
          )}
        </Root>
      </DesktopDashboard>
    </>
  );
}
