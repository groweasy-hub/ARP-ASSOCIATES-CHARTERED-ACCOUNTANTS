import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import api from "../api";
import { toast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { canManageUser, roleLabel } from "../permissions";
import { useAuth } from "../context/AuthContext";

import { pageHeaderCss } from "../styles/sita";
const fadeIn = keyframes`from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}`;

const PageHeader = styled.div`
  ${pageHeaderCss}
`;
const Toolbar = styled.div`
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
  min-width: 0;
  margin-bottom: 12px;
`;
const Input = styled.input`
  width: 100%;
  max-width: 240px;
  height: 36px;
  padding: 0 11px;
  border: 1.5px solid rgba(13, 34, 68, 0.16);
  border-radius: 4px;
  font: inherit;
  font-size: 0.78rem;
  color: #2a3a55;
  outline: none;
  &:focus {
    border-color: #0254a0;
  }
`;
const Select = styled.select`
  height: 36px;
  padding: 0 10px;
  border: 1.5px solid rgba(13, 34, 68, 0.16);
  border-radius: 4px;
  background: #fff;
  font: inherit;
  font-size: 0.78rem;
  color: #2a3a55;
  outline: none;
`;
const PrimaryBtn = styled.button`
  height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 4px;
  background: #0254a0;
  color: #fff;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;
const SecondaryBtn = styled.button`
  height: 36px;
  padding: 0 14px;
  border: 1px solid #c9d2dd;
  border-radius: 4px;
  background: #fff;
  color: #0d2244;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
`;
const FieldHint = styled.p`
  grid-column: 1/-1;
  margin: 0;
  padding: 10px 12px;
  border: 1px solid #dfe5ec;
  border-left: 3px solid #0254a0;
  background: #f6f9fc;
  color: #3b4a63;
  font-size: 0.74rem;
  line-height: 1.5;
`;
const ProfilePhoto = styled.div`
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0254a0;
  color: #fff;
  font-size: 0.74rem;
  font-weight: 800;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;
const Empty = styled.div`
  padding: 38px 18px;
  text-align: center;
  color: #3b4a63;
  p {
    margin: 0 0 12px;
    font-size: 0.8rem;
  }
`;
const Skeleton = styled.div`
  height: 16px;
  width: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #f2f5f9 25%, #e9eef5 50%, #f2f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }
    100% {
      background-position: -200% 0;
    }
  }
`;
const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 8000;
  background: rgba(11, 31, 60, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  animation: ${fadeIn} 0.2s ease;
`;
const Modal = styled.form`
  width: 100%;
  max-width: 680px;
  max-height: 90vh;
  overflow: auto;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 18px 42px rgba(13, 34, 68, 0.16);
  animation: ${fadeIn} 0.24s ease;
`;
const ModalHeader = styled.div`position:sticky;top:0;z-index:3;background:#fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #dfe5ec;
  h3 {
    margin: 0;
    color: #0d2244;
    font-size: 0.95rem;
  }
  button {
    background: none;
    border: 0;
    cursor: pointer;
    color: #3b4a63;
    font-size: 18px;
  }
& > button{width:30px;height:30px;flex:0 0 30px;display:inline-grid;place-items:center;padding:0;border:1px solid #dfe5ec;border-radius:4px;background:#fff;color:#5d6b80;font-size:.8rem;line-height:1;cursor:pointer;transition:background .15s,color .15s}& > button:hover{background:#f2f5f9;color:#0d2244}`;
const ModalBody = styled.div`
  padding: 18px 20px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;
const Field = styled.label`
  display: grid;
  gap: 6px;
  color: #0d2244;
  font-size: 0.74rem;
  font-weight: 700;
  textarea {
    width: 100%;
    box-sizing: border-box;
    min-height: 72px;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    padding: 8px 10px;
    font: inherit;
    font-size: 0.78rem;
    color: #2a3a55;
    resize: vertical;
    outline: none;
  }
  textarea:focus {
    border-color: #0254a0;
  }
  input,
  select {
    width: 100%;
    box-sizing: border-box;
    height: 36px;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    padding: 0 10px;
    font: inherit;
    font-size: 0.78rem;
    color: #2a3a55;
    outline: none;
  }
  input:focus,
  select:focus {
    border-color: #0254a0;
  }
`;
const ModalActions = styled.div`
  grid-column: 1/-1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
`;

/* ---- Employee cards ---- */
const STATUS_ACCENT = {
  Active: "#16a34a",
  Inactive: "#94a3b8",
  Suspended: "#dc2626",
  Pending: "#d97706",
  Relieved: "#64748b",
};

// Each action keeps its own colour: tinted at rest, filled on hover / keyboard focus.
const ACTION_COLORS = {
  view: "#0254a0",
  edit: "#7c3aed",
  disable: "#d97706",
  activate: "#16a34a",
  relieve: "#0e7490",
  remove: "#dc2626",
};

const EmpGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 18px;

  @media (max-width: 1100px) {
    gap: 14px;
  }

  @media (max-width: 760px) {
    margin-top: 14px;
    gap: 12px;
  }
`;

const EmpCard = styled.article`
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #dfe5ec;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(13, 34, 68, 0.06);
  container-type: inline-size;
  transition: transform 0.18s ease, box-shadow 0.18s ease;

  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 14px 30px rgba(13, 34, 68, 0.12);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover {
      transform: none;
    }
  }
`;

const EmpCover = styled.div`
  position: relative;
  height: 76px;
  background:
    radial-gradient(circle at 85% -20%, rgba(255, 255, 255, 0.22) 0 30%, transparent 31%),
    radial-gradient(circle at 10% 140%, rgba(255, 255, 255, 0.12) 0 35%, transparent 36%),
    ${({ $muted }) =>
      $muted ? "linear-gradient(135deg, #475569 0%, #94a3b8 100%)" : "linear-gradient(135deg, #0d2244 0%, #0254a0 100%)"};
`;

const StatusChip = styled.span`
  position: absolute;
  top: 12px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px 4px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  color: #0d2244;
  font-size: 0.66rem;
  font-weight: 800;
  box-shadow: 0 2px 6px rgba(13, 34, 68, 0.15);

  &::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${({ $s }) => STATUS_ACCENT[$s] || "#94a3b8"};
    box-shadow: 0 0 0 3px ${({ $s }) => `${STATUS_ACCENT[$s] || "#94a3b8"}33`};
  }
`;

const IdChip = styled.span`
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 9px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  backdrop-filter: blur(4px);
`;

const EmpPhoto = styled(ProfilePhoto)`
  width: 84px;
  height: 84px;
  flex-basis: 84px;
  margin: -42px auto 0;
  border: 4px solid #fff;
  font-size: 1.7rem;
  background: linear-gradient(135deg, #0254a0 0%, #0d2244 100%);
  box-shadow: 0 6px 16px rgba(13, 34, 68, 0.18);
  filter: ${({ $muted }) => ($muted ? "grayscale(1)" : "none")};
  position: relative;
  z-index: 1;
`;

const EmpIdentity = styled.div`
  min-width: 0;
  padding: 10px 18px 0;
  text-align: center;

  h3 {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: 0;
    color: #0d2244;
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.25;

    span:first-child {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  p {
    margin: 4px 0 0;
    overflow: hidden;
    color: #5d6b80;
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const YouTag = styled.span`
  flex: 0 0 auto;
  padding: 2px 7px;
  border-radius: 999px;
  background: #eef4fb;
  color: #0254a0;
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
`;

const RolePill = styled.span`
  display: inline-block;
  max-width: 100%;
  margin-top: 10px;
  padding: 4px 12px;
  overflow: hidden;
  border-radius: 999px;
  background: #f1f5fb;
  color: #0254a0;
  font-size: 0.68rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const EmpDetails = styled.ul`
  display: grid;
  gap: 2px;
  margin: 16px 14px 0;
  padding: 6px 0;
  list-style: none;
  border-top: 1px dashed #dfe5ec;

  @container (min-width: 420px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 10px;

    li.wide {
      grid-column: 1 / -1;
    }
  }

  li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 6px 4px;
  }

  i {
    display: inline-grid;
    width: 30px;
    height: 30px;
    place-items: center;
    border-radius: 8px;
    background: #f4f7fb;
    color: #0254a0;
    font-style: normal;
  }

  svg {
    width: 15px;
    height: 15px;
  }

  small {
    display: block;
    color: #8592a6;
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  b,
  a {
    display: block;
    overflow: hidden;
    color: #0d2244;
    font-size: 0.78rem;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a {
    color: #0254a0;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
`;

const ExitBox = styled.div`
  margin: 4px 14px 0;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-left: 3px solid #64748b;
  border-radius: 8px;
  background: #f8fafc;
  color: #3b4a63;
  font-size: 0.74rem;
  line-height: 1.45;

  strong {
    display: block;
    color: #0d2244;
  }
`;

const EmpActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: auto;
  padding: 12px 14px;
  border-top: 1px solid #edf1f5;
  background: #f8fafc;
`;

const Spacer = styled.div`
  height: 14px;
`;

/* Icon-only button; its name shows as a tooltip on hover/focus and is read by screen readers. */
const IconAction = styled.button`
  position: relative;
  display: inline-grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  padding: 0;
  border: 1px solid ${({ $c }) => `${$c}40`};
  border-radius: 10px;
  background: ${({ $c }) => `${$c}12`};
  color: ${({ $c }) => $c};
  cursor: pointer;
  text-decoration: none;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease,
    box-shadow 0.15s ease;

  svg {
    width: 17px;
    height: 17px;
  }

  &:hover,
  &:focus-visible {
    border-color: ${({ $c }) => $c};
    background: ${({ $c }) => $c};
    color: #fff;
    box-shadow: 0 6px 14px ${({ $c }) => `${$c}55`};
    transform: translateY(-1px);
    outline: none;
  }

  &:active {
    transform: translateY(0);
  }

  @media (pointer: coarse) {
    width: 44px;
    height: 44px;
    flex-basis: 44px;

    &::after {
      display: none;
    }
  }

  &::after {
    content: attr(data-tip);
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    z-index: 5;
    padding: 4px 8px;
    border-radius: 6px;
    background: ${({ $c }) => $c};
    color: #fff;
    font-size: 0.66rem;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transform: translate(-50%, 3px);
    transition: opacity 0.12s ease, transform 0.12s ease;
  }

  &:hover::after,
  &:focus-visible::after {
    opacity: 1;
    transform: translate(-50%, 0);
  }
`;

const SkeletonCard = styled.div`
  display: grid;
  gap: 12px;
  padding: 18px 16px;
  border: 1px solid #dfe5ec;
  border-radius: 12px;
  background: #fff;
`;

const detailIcons = {
  id: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M15 8h3M15 12h3M7 16h4" /></svg>,
  dept: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18" /><path d="M5 21V7l8-4v18" /><path d="M19 21V11l-6-4" /></svg>,
  date: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>,
};

const cardIcons = {
  view: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>,
  edit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>,
  disable: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m4.9 4.9 14.2 14.2" /></svg>,
  activate: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>,
  rejoin: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="m10 17 5-5-5-5" /><path d="M15 12H3" /></svg>,
  relieve: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>,
  remove: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>,
  mail: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>,
  phone: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.1 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>,
};

const DesktopEmployees = styled.div`
  @media (max-width: 760px) {
    display: none;
  }
`;

const MobileEmployees = styled.div`
  display: none;

  @media (max-width: 760px) {
    display: grid;
    gap: 14px;
  }
`;

const MobileTitle = styled.h2`
  margin: 0 0 2px;
  color: #0d2244;
  font-size: 1.18rem;
  font-weight: 800;
`;

const MobileToolbar = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;

  & > :first-child {
    grid-column: 1 / -1;
  }
`;

const MobileSearch = styled.div`
  position: relative;

  svg {
    position: absolute;
    left: 12px;
    top: 50%;
    width: 17px;
    height: 17px;
    transform: translateY(-50%);
    color: #5d6b80;
  }

  input {
    width: 100%;
    height: 44px;
    box-sizing: border-box;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    padding: 0 12px 0 36px;
    background: #ffffff;
    color: #0d2244;
    font: inherit;
    font-size: 16px;
    outline: none;
  }
`;

const MobileSelect = styled.select`
  width: 100%;
  min-width: 0;
  height: 44px;
  border: 1px solid #c9d2dd;
  border-radius: 4px;
  padding: 0 10px;
  background: #ffffff;
  color: #0d2244;
  font: inherit;
  font-size: 16px;
  font-weight: 700;
  outline: none;
`;

const MobileAddBtn = styled(PrimaryBtn)`
  width: auto;
  height: 44px;
  padding: 0 16px;
  border-radius: 4px;
  font-size: 0.85rem;
  white-space: nowrap;
`;

const MobileStatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
`;

const MobileStatCard = styled.div`
  min-width: 0;
  min-height: 96px;
  padding: 12px 10px;
  border-radius: 8px;
  background: #ffffff;
  border: 1px solid #dfe5ec;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);

  i {
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: ${({ $bg }) => $bg || "#eef4fb"};
    color: ${({ $color }) => $color || "#0254a0"};
    font-style: normal;
    margin-bottom: 10px;
  }

  svg {
    width: 17px;
    height: 17px;
  }

  span {
    display: block;
    color: #3b4a63;
    font-size: 0.68rem;
    font-weight: 700;
  }

  strong {
    display: block;
    margin-top: 6px;
    color: #0d2244;
    font-size: 1rem;
    line-height: 1;
  }

  small {
    display: block;
    margin-top: 6px;
    color: #5d6b80;
    font-size: 0.62rem;
  }
`;

const ROLE_HIERARCHY = [
  "INTERN",
  "ARTICLE_ASSISTANT",
  "PAID_ASSISTANT",
  "EMPLOYEE",
  "ACCOUNTS_AND_AUDIT_EXECUTIVE",
  "ACCOUNTANT",
  "SENIOR_ACCOUNTANT",
  "MANAGER",
  "ADMIN",
  "SUPER_ADMIN",
];

const ROLE_LIST_ORDER = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "SENIOR_ACCOUNTANT",
  "ACCOUNTANT",
  "ACCOUNTS_AND_AUDIT_EXECUTIVE",
  "EMPLOYEE",
  "PAID_ASSISTANT",
  "ARTICLE_ASSISTANT",
  "INTERN",
];

const ROLE_ALIASES = {
  "Super Admin": "SUPER_ADMIN",
  Admin: "ADMIN",
  Manager: "MANAGER",
  "Senior Accountant": "SENIOR_ACCOUNTANT",
  Accountant: "ACCOUNTANT",
  "Accounts and Audit Executive": "ACCOUNTS_AND_AUDIT_EXECUTIVE",
  "Paid Assistant": "PAID_ASSISTANT",
  "Article Assistant": "ARTICLE_ASSISTANT",
  Intern: "INTERN",
};

const roleSortIndex = (role) => {
  const normalizedRole = ROLE_ALIASES[role] || role;
  const index = ROLE_LIST_ORDER.indexOf(normalizedRole);
  return index === -1 ? ROLE_LIST_ORDER.length : index;
};

const roleLevel = (role) => ROLE_HIERARCHY.indexOf(role);

const assignableRolesFor = (actorRole) =>
  ROLE_LIST_ORDER.filter((role) => {
    const actorLevel = roleLevel(actorRole);
    const targetLevel = roleLevel(role);
    return actorLevel > -1 && targetLevel > -1 && actorLevel > targetLevel;
  });

const sortUsersByRole = (items) =>
  [...items].sort((a, b) => {
    const roleDiff = roleSortIndex(a.role) - roleSortIndex(b.role);
    if (roleDiff !== 0) return roleDiff;
    return (a.name || a.email || "").localeCompare(b.name || b.email || "");
  });

// "Relieved" = no longer with the firm. The record stays here for history, but the person
// cannot sign in, cannot be given work and is not listed on the website's Team page.
const EDITABLE_STATUSES = ["Active", "Inactive", "Suspended", "Pending", "Relieved"];
const STATUS_FILTERS = [
  ["", "Current employees"],
  ["Active", "Active"],
  ["Inactive", "Inactive"],
  ["Suspended", "Suspended"],
  ["Pending", "Pending"],
  ["Relieved", "Relieved (former employees)"],
  ["ALL", "All, including former"],
];
const EXIT_REASONS = ["Resigned", "Transferred", "Retired", "Contract ended", "Terminated", "Absconding", "Other"];

const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dateInput = (value) => (value ? String(value).slice(0, 10) : "");
const fmtDay = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    : "";
};

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  employeeId: "",
  designation: "",
  department: "",
  address: "",
  dateOfJoining: "",
  role: "EMPLOYEE",
  teamMate: "", // free-text teammate name
  password: "",
  confirmPassword: "",
  status: "Active",
  profileImage: "",
  relievingDate: "",
  exitReason: "",
  exitNotes: "",
};

export default function TeamManagement() {
  const { admin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [relieving, setRelieving] = useState(null);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await api.get(`/users?${params}`);
    if (res.success) setUsers(sortUsersByRole(res.users || []));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line

  useEffect(() => {
    const timer = setTimeout(() => load(), 350);
    return () => clearTimeout(timer);
  }, [search, statusFilter]); // eslint-disable-line

  const openCreate = () => {
    const roles = assignableRolesFor(admin?.role);
    setEditing(null);
    setForm({ ...initialForm, role: roles[0] || "EMPLOYEE" });
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({
      ...initialForm,
      ...user,
      teamMate: user.teamMate || "",
      dateOfJoining: dateInput(user.dateOfJoining),
      relievingDate: dateInput(user.relievingDate),
      exitReason: user.exitReason || "",
      exitNotes: user.exitNotes || "",
      password: "",
      confirmPassword: "",
    });
    setModalOpen(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image size must be under 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({
        ...current,
        profileImage: reader.result || "",
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const roles = assignableRolesFor(admin?.role);
    if (!editing && !roles.includes(form.role)) {
      toast.error("You can only create employees below your role level");
      return;
    }
    if (!editing && form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    const payload = { ...form };
    delete payload.confirmPassword;
    if (payload.status !== "Relieved") {
      delete payload.relievingDate;
      delete payload.exitReason;
      delete payload.exitNotes;
    }
    if (editing) delete payload.password;
    if (
      editing &&
      admin?.role === "SUPER_ADMIN" &&
      String(editing.id) === String(admin?.id)
    ) {
      delete payload.role;
      delete payload.status;
    }
    const res = editing
      ? await api.patch(`/users/${editing.id}`, payload)
      : await api.post("/users", payload);
    setSaving(false);
    if (res.success) {
      toast.success(editing ? "Employee updated" : "Employee added");
      warnOpenTasks(res, form.firstName || editing?.name);
      setModalOpen(false);
      load();
    } else {
      toast.error(res.message || "Unable to save employee");
    }
  };

  const warnOpenTasks = (res, name) => {
    if (res.openTasks > 0) {
      toast.info(
        `${res.openTasks} open task${res.openTasks === 1 ? " is" : "s are"} still assigned to ${name || "this employee"}. Reassign ${res.openTasks === 1 ? "it" : "them"} in Tasks.`,
      );
    }
  };

  const changeForm = (field, value) =>
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "status" && value === "Relieved") {
        next.relievingDate = current.relievingDate || todayInput();
        next.exitReason = current.exitReason || "Resigned";
      }
      return next;
    });

  const openRelieve = (user) =>
    setRelieving({ user, relievingDate: todayInput(), exitReason: "Resigned", exitNotes: "" });

  const submitRelieve = async (event) => {
    event.preventDefault();
    const { user, relievingDate, exitReason, exitNotes } = relieving;
    setSaving(true);
    const res = await api.patch(`/users/${user.id}`, { status: "Relieved", relievingDate, exitReason, exitNotes });
    setSaving(false);
    if (res.success) {
      toast.success(`${user.name} marked as relieved`);
      warnOpenTasks(res, user.name);
      setRelieving(null);
      load();
    } else toast.error(res.message || "Unable to update employee");
  };

  const quickStatus = async (user, next) => {
    const res = await api.patch(`/users/${user.id}`, { status: next });
    if (res.success) {
      toast.success(user.status === "Relieved" ? `${user.name} rejoined as ${next}` : `Marked ${next}`);
      load();
    } else toast.error(res.message || "Action denied");
  };

  const handleDelete = async () => {
    const res = await api.delete(`/users/${deleteId}`);
    setDeleteId(null);
    if (res.success) {
      toast.success("Employee deleted");
      load();
    } else toast.error(res.message || "Delete failed");
  };

  const employeeStats = {
    total: users.length,
    active: users.filter((user) => user.status === "Active").length,
    admins: users.filter((user) => user.role === "ADMIN").length,
    superAdmins: users.filter((user) => user.role === "SUPER_ADMIN").length,
  };

  const action = (label, icon, color, props = {}) => (
    <IconAction type="button" aria-label={label} data-tip={label} $c={color} {...props}>
      {icon}
    </IconAction>
  );

  const renderCard = (user) => {
    const manageable = canManageUser(admin, user);
    const isMe = String(user.id) === String(admin?.id);
    const editable = manageable || (admin?.role === "SUPER_ADMIN" && isMe);
    const relieved = user.status === "Relieved";
    const phoneHref = String(user.phone || "").replace(/[^\d+]/g, "");
    const C = ACTION_COLORS;
    return (
      <EmpCard key={user.id} aria-label={user.name}>
        <EmpCover $muted={relieved}>
          {user.employeeId && <IdChip>{user.employeeId}</IdChip>}
          <StatusChip $s={user.status}>{user.status}</StatusChip>
        </EmpCover>
        <EmpPhoto $muted={relieved}>
          {user.profileImage ? (
            <img src={user.profileImage} alt="" />
          ) : (
            (user.name || user.email || "E").slice(0, 1).toUpperCase()
          )}
        </EmpPhoto>

        <EmpIdentity>
          <h3>
            <span>{user.name}</span>
            {isMe && <YouTag>You</YouTag>}
          </h3>
          <p>{user.designation || "No designation"}</p>
          <RolePill title={roleLabel(user.role)}>{roleLabel(user.role)}</RolePill>
        </EmpIdentity>

        <EmpDetails>
          <li>
            <i>{detailIcons.dept}</i>
            <div>
              <small>Department</small>
              <b>{user.department || "—"}</b>
            </div>
          </li>
          <li>
            <i>{detailIcons.date}</i>
            <div>
              <small>{relieved ? "Relieved on" : "Date of joining"}</small>
              <b>{fmtDay(relieved ? user.relievingDate : user.dateOfJoining) || "—"}</b>
            </div>
          </li>
          <li className="wide">
            <i>{cardIcons.mail}</i>
            <div>
              <small>Email</small>
              <a href={`mailto:${user.email}`} title={user.email}>{user.email}</a>
            </div>
          </li>
          <li>
            <i>{cardIcons.phone}</i>
            <div>
              <small>Phone</small>
              {phoneHref ? <a href={`tel:${phoneHref}`}>{user.phone}</a> : <b>—</b>}
            </div>
          </li>
        </EmpDetails>

        {relieved && (user.exitReason || user.exitNotes) ? (
          <ExitBox>
            <strong>{user.exitReason || "Left the firm"}</strong>
            {user.exitNotes}
          </ExitBox>
        ) : null}
        <Spacer />

        <EmpActions>
          {action("View details", cardIcons.view, C.view, { as: Link, to: `/admin/employees/${user.id}` })}
          {editable && action("Edit", cardIcons.edit, C.edit, { onClick: () => openEdit(user) })}
          {manageable && user.status === "Active" &&
            action("Disable sign-in", cardIcons.disable, C.disable, { onClick: () => quickStatus(user, "Inactive") })}
          {manageable && user.status !== "Active" &&
            action(relieved ? "Rejoin" : "Activate", relieved ? cardIcons.rejoin : cardIcons.activate, C.activate, {
              onClick: () => quickStatus(user, "Active"),
            })}
          {manageable && !relieved && !isMe &&
            action("Relieve (left the firm)", cardIcons.relieve, C.relieve, { onClick: () => openRelieve(user) })}
          {admin?.role === "SUPER_ADMIN" && manageable &&
            action("Delete", cardIcons.remove, C.remove, { onClick: () => setDeleteId(user.id) })}
        </EmpActions>
      </EmpCard>
    );
  };

  return (
    <>
    <DesktopEmployees>
      <PageHeader>
        <div>
          <h2>Employees</h2>
          <p>Manage employees, roles, login access and profile details.</p>
        </div>
        <PrimaryBtn onClick={openCreate}>+ Add Employee</PrimaryBtn>
      </PageHeader>

      <Toolbar>
        <Input
          placeholder="Search name, email, department…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {STATUS_FILTERS.map(([value, label]) => (
            <option key={value || "current"} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <SecondaryBtn type="button" onClick={load}>
          Filter
        </SecondaryBtn>
      </Toolbar>


    </DesktopEmployees>

      <MobileEmployees>
        <MobileTitle>Employees Overview</MobileTitle>
        <MobileToolbar>
          <MobileSearch>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
            <input
              placeholder="Search by name, email or ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </MobileSearch>
          <MobileSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_FILTERS.map(([value, label]) => (
              <option key={value || "current"} value={value}>
                {label}
              </option>
            ))}
          </MobileSelect>
          <MobileAddBtn onClick={openCreate}>+ Add Employee</MobileAddBtn>
        </MobileToolbar>

        <MobileStatsGrid>
          <MobileStatCard $bg="#eef4fb" $color="#0254a0">
            <i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /></svg></i>
            <span>Total Employees</span>
            <strong>{employeeStats.total}</strong>
            <small>All registered users</small>
          </MobileStatCard>
          <MobileStatCard $bg="#edf6f0" $color="#2f7a52">
            <i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="m9 12 2 2 4-4" /></svg></i>
            <span>Active</span>
            <strong>{employeeStats.active}</strong>
            <small>Currently active</small>
          </MobileStatCard>
          <MobileStatCard $bg="#edf3f8" $color="#2f6690">
            <i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M6 21v-2a6 6 0 0 1 12 0v2" /></svg></i>
            <span>Admins</span>
            <strong>{employeeStats.admins}</strong>
            <small>Admin users</small>
          </MobileStatCard>
        </MobileStatsGrid>

      </MobileEmployees>

      <EmpGrid aria-busy={loading}>
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index}>
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </SkeletonCard>
          ))
        ) : users.length === 0 ? (
          <Empty style={{ gridColumn: "1/-1" }}>
            <p>No employees found</p>
            <PrimaryBtn onClick={openCreate}>+ Add Employee</PrimaryBtn>
          </Empty>
        ) : (
          users.map(renderCard)
        )}
      </EmpGrid>

      {modalOpen && (
        <ModalOverlay onClick={() => setModalOpen(false)}>
          <Modal onSubmit={handleSave} onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>{editing ? "Edit Employee" : "Add Employee"}</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              {[
                {
                  name: "firstName",
                  label: "First Name",
                  placeholder: "Amit",
                },
                {
                  name: "lastName",
                  label: "Last Name",
                  placeholder: "Sharma",
                },
                {
                  name: "email",
                  label: "Email",
                  type: "email",
                  required: true,
                  placeholder: "amit.sharma@example.com",
                },
                {
                  name: "phone",
                  label: "Phone",
                  placeholder: "+91 98765 43210",
                },
                ...(editing
                  ? [
                      {
                        name: "employeeId",
                        label: "Employee ID",
                        placeholder: "ARP12345",
                      },
                    ]
                  : []),
                {
                  name: "designation",
                  label: "Designation",
                  placeholder: "Senior Accountant",
                },
                {
                  name: "department",
                  label: "Department",
                  placeholder: "Accounts",
                },
                {
                  name: "address",
                  label: "Address",
                  placeholder: "123 MG Road, New Delhi",
                },
                {
                  name: "dateOfJoining",
                  label: "Date of Joining",
                  type: "date",
                  placeholder: "dd-mm-yyyy",
                },
              ].map(({ name, label, type = "text", required, placeholder }) => (
                <Field key={name}>
                  {label}
                  <input
                    pattern={name === "employeeId" ? "ARP[0-9]{5,}" : undefined}
                    required={required}
                    type={type}
                    placeholder={placeholder}
                    value={
                      name === "dateOfJoining" && form[name]
                        ? String(form[name]).slice(0, 10)
                        : form[name] || ""
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [name]: name === "employeeId" ? e.target.value.toUpperCase() : e.target.value,
                      })
                    }
                  />
                </Field>
              ))}

              {/* Role — no Super Admin, no Team Member */}
              <Field>
                Role
                <select
                  disabled={
                    editing &&
                    admin?.role === "SUPER_ADMIN" &&
                    String(editing.id) === String(admin?.id)
                  }
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {(editing && !assignableRolesFor(admin?.role).includes(form.role)
                    ? [form.role, ...assignableRolesFor(admin?.role)]
                    : assignableRolesFor(admin?.role)
                  ).map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(r)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                Status
                <select
                  disabled={
                    editing &&
                    admin?.role === "SUPER_ADMIN" &&
                    String(editing.id) === String(admin?.id)
                  }
                  value={form.status}
                  onChange={(e) => changeForm("status", e.target.value)}
                >
                  {(editing ? EDITABLE_STATUSES : EDITABLE_STATUSES.filter((s) => s !== "Relieved")).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>

              {form.status === "Relieved" && (
                <>
                  <FieldHint>
                    Relieved employees stay in your records but cannot sign in, cannot be given tasks and are
                    removed from the Team page on the website.
                  </FieldHint>
                  <Field>
                    Relieving date
                    <input
                      required
                      type="date"
                      min={dateInput(form.dateOfJoining) || undefined}
                      value={form.relievingDate}
                      onChange={(e) => changeForm("relievingDate", e.target.value)}
                    />
                  </Field>
                  <Field>
                    Reason for leaving
                    <select required value={form.exitReason} onChange={(e) => changeForm("exitReason", e.target.value)}>
                      {EXIT_REASONS.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </Field>
                  <Field style={{ gridColumn: "1/-1" }}>
                    Notes (optional)
                    <textarea
                      maxLength={500}
                      placeholder="e.g. Moved to XYZ & Co.; handover done; full and final settled"
                      value={form.exitNotes}
                      onChange={(e) => changeForm("exitNotes", e.target.value)}
                    />
                  </Field>
                </>
              )}

              <Field>
                Upload Image
                <input
                  accept="image/*"
                  type="file"
                  onChange={handleImageUpload}
                />
              </Field>

              {!editing && (
                <>
                  <Field>
                    Password
                    <input
                      minLength={8}
                      required
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                    />
                  </Field>
                  <Field>
                    Confirm Password
                    <input
                      minLength={8}
                      required
                      type="password"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={(e) =>
                        setForm({ ...form, confirmPassword: e.target.value })
                      }
                    />
                  </Field>
                </>
              )}

              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setModalOpen(false)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={saving} type="submit">
                  {saving ? "Saving…" : "Save"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}

      {relieving && (
        <ModalOverlay onClick={() => setRelieving(null)}>
          <Modal onSubmit={submitRelieve} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <ModalHeader>
              <h3>Relieve {relieving.user.name}</h3>
              <button type="button" aria-label="Close" onClick={() => setRelieving(null)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <FieldHint>
                Use this when the employee leaves the firm. Their details and history stay here under
                <strong> Relieved (former employees)</strong>, but they can no longer sign in, cannot be given tasks
                and are removed from the Team page on the website. You can bring them back later with Rejoin.
              </FieldHint>
              <Field>
                Relieving date
                <input
                  required
                  type="date"
                  min={dateInput(relieving.user.dateOfJoining) || undefined}
                  value={relieving.relievingDate}
                  onChange={(e) => setRelieving({ ...relieving, relievingDate: e.target.value })}
                />
              </Field>
              <Field>
                Reason for leaving
                <select
                  required
                  value={relieving.exitReason}
                  onChange={(e) => setRelieving({ ...relieving, exitReason: e.target.value })}
                >
                  {EXIT_REASONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
              <Field style={{ gridColumn: "1/-1" }}>
                Notes (optional)
                <textarea
                  maxLength={500}
                  placeholder="e.g. Moved to XYZ & Co.; handover done; full and final settled"
                  value={relieving.exitNotes}
                  onChange={(e) => setRelieving({ ...relieving, exitNotes: e.target.value })}
                />
              </Field>
              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setRelieving(null)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={saving} type="submit">
                  {saving ? "Saving…" : "Mark as relieved"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}

      {deleteId && (
        <ConfirmDialog
          title="Delete Employee"
          message="This removes the employee permanently. If they have left the firm, use Relieve instead to keep their record. You can only delete employees at a lower role level than yours."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </>
  );
}
