import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import styled from "styled-components";
import api from "../api";
import { roleLabel } from "../permissions";

const Header = styled.div`display:flex;align-items:center;gap:14px;margin-bottom:18px;padding-bottom:16px;border-bottom:1px solid #dfe5ec;h2{margin:0;color:#0d2244;font-size:clamp(1.25rem,2vw,1.5rem);line-height:1.2}p{margin:4px 0 0;color:#5d6b80;font-size:.85rem}`;
const Avatar = styled.div`width:48px;height:48px;flex:0 0 48px;border-radius:50%;overflow:hidden;background:#0254a0;color:#fff;display:flex;align-items:center;justify-content:center;font-size:1rem;img{width:100%;height:100%;object-fit:cover;display:block}`;
const Card = styled.div`background:#fff;border-radius:8px;border:1px solid #dfe5ec;box-shadow:0 1px 2px rgba(13,34,68,.04);overflow:hidden`;
const Grid = styled.div`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;background:#fff;margin-bottom:-1px;@media(max-width:980px){grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:560px){grid-template-columns:1fr}`;
const Item = styled.div`min-height:58px;padding:12px 16px;background:#fff;box-shadow:inset -1px 0 0 #eef1f5,inset 0 -1px 0 #eef1f5;label{display:block;color:#5d6b80;font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px}span{color:#0d2244;font-size:.85rem;word-break:break-word}`;
const SectionTitle = styled.div`padding:12px 16px;border-bottom:1px solid #dfe5ec;color:#0d2244;font-size:.85rem;font-weight:600`;
const Back = styled(Link)`display:inline-flex;align-items:center;gap:6px;margin-bottom:12px;color:#0254a0;font-size:.8rem;text-decoration:none;&:hover{text-decoration:underline}`;
const fmtDate = (v, withTime) => { const d = v ? new Date(v) : null; if (!d || Number.isNaN(d.getTime())) return "-"; return withTime ? d.toLocaleString("en-IN") : d.toLocaleDateString("en-IN"); };
const Skeleton = styled.div`height:18px;border-radius:4px;background:linear-gradient(90deg,#f2f5f9 25%,#e9eef5 50%,#f2f5f9 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`;

export default function UserProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/users/${id}`).then((res) => { if (res.success) setData(res); }).finally(() => setLoading(false));
  }, [id]);

  const user = data?.user;

  if (loading) return <Card><Skeleton /><br /><Skeleton /><br /><Skeleton /></Card>;
  if (!user) return <Card>User request could not be completed.</Card>;

  return (
    <div>
      <Back to="/admin/employees">← Back to employees</Back>
      <Header>
        <Avatar>
          {user.profileImage ? (
            <img src={user.profileImage} alt={user.name || "Employee"} />
          ) : (
            (user.name || user.email || "U").slice(0, 1).toUpperCase()
          )}
        </Avatar>
        <div><h2>{user.name}</h2><p>{user.customRole?.name || roleLabel(user.role)} | {user.email}</p></div>
      </Header>
      <Card>
        <SectionTitle>Employee details</SectionTitle>
        <Grid>
          {[
            ["Name", user.name], ["Email", user.email], ["Phone", user.phone || "-"],
            ["Employee ID", user.employeeId || "-"], ["Designation", user.designation || "-"],
            ["Department", user.department || "-"], ["Address", user.address || "-"],
            ["Date of Joining", fmtDate(user.dateOfJoining)],
            ["Role", user.customRole?.name || roleLabel(user.role)], ["Status", user.status],
            ...(user.status === "Relieved"
              ? [
                  ["Relieving Date", user.relievingDate ? fmtDate(user.relievingDate) : "-"],
                  ["Reason for Leaving", user.exitReason || "-"],
                  ["Exit Notes", user.exitNotes || "-"],
                ]
              : []),
            ["Password Change Required", user.mustChangePassword ? "Yes" : "No"],
            ["Created Date", fmtDate(user.createdAt)],
            ["Last Login", user.lastLogin ? fmtDate(user.lastLogin, true) : "Never"],
          ].map(([label, value]) => <Item key={label}><label>{label}</label><span>{value}</span></Item>)}
        </Grid>
      </Card>
    </div>
  );
}
