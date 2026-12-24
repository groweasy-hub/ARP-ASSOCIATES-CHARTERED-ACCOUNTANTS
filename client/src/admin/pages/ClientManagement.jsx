import { Fragment, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faArrowLeft,
  faBuildingColumns,
  faCalendarDays,
  faClipboardCheck,
  faClock,
  faCommentDots,
  faCreditCard,
  faFileLines,
  faFileCircleCheck,
  faFileInvoice,
  faFileInvoiceDollar,
  faFilter,
  faEye,
  faXmark,
  faChevronRight,
  faEnvelope,
  faIdCard,
  faMoneyBillWave,
  faPen,
  faPhone,
  faReceipt,
  faScaleBalanced,
  faSearch,
  faTrashCan,
  faTriangleExclamation,
  faUserCheck,
  faUserTie,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import api from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../permissions";

import { pageHeaderCss } from "../styles/sita";
const fadeIn = keyframes`from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}`;
const PageHeader = styled.div`
  ${pageHeaderCss}
`;
const ActiveFilterNote = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: -4px 0 12px;
  color: #3b4a63;
  font-size: 0.75rem;

  button {
    padding: 0;
    border: 0;
    background: none;
    color: #0254a0;
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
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
const ProfileEditBtn = styled(PrimaryBtn)`
  @media (max-width: 768px) {
    height: 38px;
    min-width: 112px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border-radius: 8px;
    font-size: 0.62rem;
    box-shadow: none;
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
const TableWrap = styled.div`
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
  border: 1px solid #dfe5ec;
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
`;
const DesktopClientsView = styled.div`
  @media (max-width: 768px) {
    display: none;
  }
`;
const MobileClientsView = styled.div`
  display: none;

  @media (max-width: 768px) {
    display: grid;
    gap: 12px;
  }
`;
const MobileClientsHeader = styled.div`
  h2 {
    margin: 0 0 2px;
    color: #0d2244;
    font-size: 1.18rem;
    font-weight: 800;
  }
`;
const MobileSearchBox = styled.label`
  height: 40px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  border: 1px solid #c9d2dd;
  border-radius: 4px;
  background: #ffffff;
  color: #5d6b80;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);

  svg {
    width: 14px;
    flex: 0 0 auto;
  }

  input {
    min-width: 0;
    flex: 1;
    border: 0;
    outline: 0;
    color: #0d2244;
    font: inherit;
    font-size: 0.78rem;
    background: transparent;
  }

  .clear {
    width: 24px;
    height: 24px;
    flex: 0 0 24px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #eef2f6;
    color: #5d6b80;
  }
  .clear svg {
    width: 11px;
  }
`;
const MobileControlRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 10px;
`;
const MobileSelect = styled.select`
  height: 36px;
  padding: 0 10px;
  border: 1px solid #c9d2dd;
  border-radius: 4px;
  background: #fff;
  color: #0d2244;
  font: inherit;
  font-size: 0.74rem;
`;
const MobileFilterBtn = styled.button`
  height: 36px;
  padding: 0 13px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid #c9d2dd;
  border-radius: 4px;
  background: #fff;
  color: #0d2244;
  font: inherit;
  font-size: 0.74rem;
  font-weight: 700;
`;
const MobileAddBtn = styled.button`
  height: 36px;
  padding: 0 13px;
  border: 0;
  border-radius: 4px;
  background: #0254a0;
  color: #fff;
  font: inherit;
  font-size: 0.74rem;
  font-weight: 800;
  white-space: nowrap;
`;
const MobileStatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
`;
const ClientSummaryGrid = styled(MobileStatsGrid)`
  margin-bottom: 14px;

  @media (min-width: 769px) {
    gap: 1px;
    margin-bottom: 1.25rem;
    overflow: hidden;
    border: 1px solid #dfe5ec;
    border-radius: 8px;
    background: #dfe5ec;

    && > * {
      min-height: 0;
      grid-template-columns: 2.5rem minmax(0, 1fr);
      grid-template-areas: "icon label" "icon value";
      place-items: initial;
      align-content: center;
      column-gap: 0.875rem;
      row-gap: 0.375rem;
      padding: 1.25rem 1.5rem;
      border: 0;
      border-radius: 0;
      box-shadow: none;
      text-align: left;
    }

    && > * > :first-child {
      grid-area: icon;
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 4px;
    }

    && > * strong {
      grid-area: value;
      font-size: 1.375rem;
      letter-spacing: -0.03em;
    }

    && > * span {
      grid-area: label;
      color: #5d6b80;
      font-size: 0.8rem;
    }
  }

  @media (max-width: 768px) {
    margin-bottom: 0;
  }
`;
const MobileStatCard = styled.div`
  min-height: 100px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 6px;
  padding: 10px 6px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
  text-align: center;

  strong {
    color: #0d2244;
    font-size: 1rem;
    line-height: 1;
  }

  span {
    color: #3b4a63;
    font-size: 0.64rem;
    line-height: 1.25;
  }
`;
const MobileStatIcon = styled.div`
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 4px;
  background: ${({ $bg }) => $bg || "#eef4fb"};
  color: ${({ $color }) => $color || "#0254a0"};

  svg {
    width: 15px;
  }
`;
const StatFilterCard = styled(MobileStatCard).attrs({ as: "button", type: "button" })`
  position: relative;
  width: 100%;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: ${({ $active }) => ($active ? "#f2f5f9" : "#ffffff")};
  border-color: ${({ $active }) => ($active ? "#0254a0" : "#dfe5ec")};
  box-shadow: ${({ $active }) => ($active ? "inset 0 -2px 0 #0254a0" : "none")};
  transition: background 150ms ease;

  &:hover {
    background: #f2f5f9;
  }

  &:focus-visible {
    outline: 2px solid #0254a0;
    outline-offset: -2px;
  }

  @media (min-width: 769px) {
    border: 0 !important;
    border-radius: 0 !important;
    text-align: left !important;
    box-shadow: ${({ $active }) => ($active ? "inset 0 -2px 0 #0254a0" : "none")} !important;
    background: ${({ $active }) => ($active ? "#f2f5f9" : "#ffffff")} !important;
  }
`;

const MobileClientList = styled.div`
  display: grid;
  gap: 12px;
`;
const ClientGroupTitle = styled.div`
  padding: 9px 10px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #f2f5f9;
  color: #0d2244;
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.04em;
`;
const MobileClientCard = styled.article`
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid #0254a0;
    outline-offset: 2px;
  }
`;
const MobileClientTop = styled.div`
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
`;
const MobileClientLogo = styled.div`
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: ${({ $tone }) => $tone || "#eef4fb"};
  color: ${({ $color }) => $color || "#0254a0"};

  svg {
    width: 24px;
  }
`;
const MobileClientTitle = styled.div`
  min-width: 0;

  h3 {
    margin: 0 0 5px;
    color: #0d2244;
    font-size: 0.93rem;
    font-weight: 800;
    line-height: 1.25;
  }

  p {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 7px;
    color: #3b4a63;
    font-size: 0.72rem;
  }
`;
const MobileClientDetails = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 14px;
  padding-top: 9px;
  border-top: 1px solid #dfe5ec;
`;
const MobileClientMeta = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  color: #3b4a63;
  font-size: 0.68rem;

  svg {
    width: 12px;
    color: #5d6b80;
    flex: 0 0 auto;
  }

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
const MobileBillingMiniGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
  padding-top: 9px;
  border-top: 1px solid #dfe5ec;
`;
const MobileBillingMini = styled.div`
  min-width: 0;
  display: grid;
  gap: 4px;
  padding: 8px 6px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #f6f8fb;
  text-align: center;

  span {
    color: #5d6b80;
    font-size: 0.5rem;
    font-weight: 800;
    line-height: 1.15;
    text-transform: uppercase;
  }

  strong {
    color: ${({ $pending }) => ($pending ? "#f97316" : "#0d2244")};
    font-size: 0.66rem;
    font-weight: 900;
    line-height: 1;
  }
`;
const MobileCardActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 3px;
`;
const MobileOutlineBtn = styled.button`
  height: 30px;
  min-width: 76px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid rgba(2, 84, 160, 0.24);
  border-radius: 4px;
  background: #ffffff;
  color: #0254a0;
  font: inherit;
  font-size: 0.68rem;
  font-weight: 800;

  svg {
    width: 12px;
  }
`;
const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 10px;
  font-size: 0.58rem;
  font-weight: 900;
  background: ${({ $status }) =>
    ({
      Active: "#edf6f0",
      Inactive: "#fbeeee",
      Prospect: "#fbf3e8",
      Closed: "#fbeeee",
      Completed: "#edf6f0",
      Pending: "#fbf3e8",
      "In Progress": "#eef4fb",
      "Waiting for Client": "#fef3c7",
    })[$status] || "#f3f4f6"};
  color: ${({ $status }) =>
    ({
      Active: "#2f7a52",
      Inactive: "#b42318",
      Prospect: "#9a5b16",
      Closed: "#b42318",
      Completed: "#2f7a52",
      Pending: "#9a5b16",
      "In Progress": "#0254a0",
      "Waiting for Client": "#92400e",
    })[$status] || "#374151"};

  &::before {
    content: "";
    width: 5px;
    height: 5px;
    border-radius: 10px;
    background: currentColor;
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
  align-items: ${({ $top }) => ($top ? "flex-start" : "center")};
  justify-content: center;
  padding: ${({ $top }) => ($top ? "28px 12px 12px" : "12px")};
  animation: ${fadeIn} 0.2s ease;
`;
const Modal = styled.form`
  width: 100%;
  max-width: ${({ $wide }) => ($wide ? "1080px" : "720px")};
  max-height: 90vh;
  overflow: auto;
  scrollbar-width: none;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 18px 42px rgba(13, 34, 68, 0.16);
  animation: ${fadeIn} 0.24s ease;

  &::-webkit-scrollbar {
    display: none;
  }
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
  grid-template-columns: ${({ $threeColumns }) =>
    $threeColumns ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))"};
  gap: 12px;
  @media (max-width: 980px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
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
  input,
  select,
  textarea {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    padding: 0 10px;
    font: inherit;
    font-size: 0.78rem;
    color: #2a3a55;
    outline: none;
  }
  input,
  select {
    height: 36px;
  }
  textarea {
    min-height: 72px;
    padding-top: 9px;
    resize: vertical;
  }
  input:focus,
  select:focus,
  textarea:focus {
    border-color: #0254a0;
  }
`;
const FullField = styled(Field)`
  grid-column: 1/-1;
`;
const PartnerSection = styled.div`
  grid-column: 1/-1;
  display: grid;
  gap: 10px;

  h4 {
    margin: 0;
    color: #0d2244;
    font-size: 0.78rem;
    font-weight: 600 !important;
  }
`;
const PartnerGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;
const PartnerCard = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #f6f8fb;

  ${FullField} {
    grid-column: 1 / -1;
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;
const PartnerHeader = styled.div`
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: #0d2244;
  font-size: 0.74rem;
  font-weight: 600 !important;

  button {
    height: 28px;
    padding: 0 9px;
    border: 1px solid rgba(180, 35, 24, 0.22);
    border-radius: 4px;
    background: #fff;
    color: #b42318;
    font: inherit;
    font-size: 0.66rem;
    cursor: pointer;
  }
`;
const AddPartnerBtn = styled.button`
  width: max-content;
  height: 32px;
  padding: 0 12px;
  border: 1px solid rgba(2, 84, 160, 0.22);
  border-radius: 4px;
  background: #ffffff;
  color: #0254a0;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;
`;
const ModalActions = styled.div`
  grid-column: 1/-1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;

  @media (max-width: 768px) {
    margin-top: 20px;
  }
`;
const DetailShell = styled.div`
  display: grid;
  gap: 14px;

  @media (max-width: 768px) {
    gap: 14px;
    color: #0d2244;
  }
`;
const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #0254a0;
  font-size: 0.78rem;
  font-weight: 700;
  text-decoration: none;

  @media (max-width: 768px) {
    color: #0254a0;
    font-size: 0.9rem;
    font-weight: 800;
    width: max-content;

    svg {
      width: 14px;
    }
  }
`;
const Tabs = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  border-bottom: 1px solid #dfe5ec;

  @media (max-width: 768px) {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
    margin-top: 16px;
    border-bottom-color: rgba(13, 34, 68, 0.14);
  }
`;
const TabButton = styled.button`
  height: 36px;
  padding: 0 12px;
  border: 0;
  border-bottom: 2px solid
    ${({ $active }) => ($active ? "#0254a0" : "transparent")};
  background: transparent;
  color: ${({ $active }) => ($active ? "#0254a0" : "#3b4a63")};
  font: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;

  @media (max-width: 768px) {
    height: 46px;
    padding: 0 3px;
    color: ${({ $active }) => ($active ? "#0254a0" : "#3b4a63")};
    border-bottom-width: 2px;
    border-bottom-color: ${({ $active }) => ($active ? "#0254a0" : "transparent")};
    font-size: 0.62rem;
    font-weight: 800;
    white-space: nowrap;
  }
`;
const Panel = styled.div`
  background: #fff;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
  padding: 16px;

  @media (max-width: 768px) {
    border: 1px solid #dfe5ec;
    border-radius: 8px;
    box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
    padding: 25px 18px 20px;
  }
`;
const ProfileGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (min-width: 769px) {
    ${({ $view }) =>
      $view
        ? `
      gap: 0;
      overflow: hidden;
      border: 1px solid #dfe5ec;
      border-radius: 8px;

      & > div {
        grid-template-columns: 11rem minmax(0, 1fr);
        align-items: baseline;
        gap: 12px;
        padding: 11px 16px;
        border-radius: 0;
        border-bottom: 1px solid #eef1f5;
        background: #fff;
      }
      & > div:nth-child(odd):not(:last-child) {
        border-right: 1px solid #eef1f5;
      }
      & > div:last-child {
        border-bottom: 0;
        background: #f6f8fb;
      }
      & > div strong {
        color: #5d6b80;
        font-size: 0.7rem;
        letter-spacing: 0.04em;
      }
      & > div span {
        font-size: 0.82rem;
      }
    `
        : ""}
  }

  @media (max-width: 768px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 18px;
  }

  @media (max-width: 360px) {
    gap: 12px 14px;
  }
`;
const InfoItem = styled.div`
  display: grid;
  gap: 4px;
  font-size: 0.78rem;
  grid-column: ${({ $full }) => ($full ? "1 / -1" : "auto")};
  padding: ${({ $note }) => ($note ? "18px" : "0")};
  border-radius: ${({ $note }) => ($note ? "10px" : "0")};
  background: ${({ $note }) => ($note ? "#f2f5f9" : "transparent")};

  strong {
    color: #3b4a63;
    font-size: 0.68rem;
    font-weight: 600 !important;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  span {
    color: #0d2244;
  }

  @media (max-width: 768px) {
    gap: 3px;
    color: #0d2244;
    font-size: 0.62rem;
    line-height: 1.52;
    overflow-wrap: anywhere;

    strong {
      color: #3b4a63;
      font-size: 0.62rem;
      font-weight: 600 !important;
      letter-spacing: 0.02em;
    }

    span {
      color: #0d2244;
    }

    ${({ $note }) =>
      $note
        ? `
          margin-top: 2px;
          padding: 12px 14px;
          border-radius: 8px;
          background: #f2f5f9;
          line-height: 1.6;
        `
        : ""}
  }
`;
const GstTypeBar = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #f6f8fb;

  & > span {
    color: #5d6b80;
    font-size: 0.68rem;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  & > div {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  @media (max-width: 768px) {
    & > div {
      grid-template-columns: 1fr;
    }
  }
`;
const GstTypeButton = styled.button`
  display: grid;
  gap: 2px;
  padding: 9px 12px;
  border: 1px solid ${({ $active }) => ($active ? "#0254a0" : "#dfe5ec")};
  border-radius: 4px;
  background: #fff;
  box-shadow: ${({ $active }) => ($active ? "inset 3px 0 0 #0254a0" : "none")};
  color: #0d2244;
  font: inherit;
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: ${({ $active }) => ($active ? "#0254a0" : "#c9d2dd")};
  }

  strong {
    color: ${({ $active }) => ($active ? "#0254a0" : "#0d2244")};
    font-size: 0.78rem;
  }

  small {
    color: #6b778a;
    font-size: 0.68rem;
  }
`;
/* Compliance and Notices: 7 per row on desktop; smaller screens keep the usual layout. */
const MobileServiceTasks = styled.div`
  display: none;

  @media (max-width: 768px) {
    display: grid;
    gap: 10px;
  }
`;
const MobileTaskCard = styled.article`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 10px;
  padding: 10px 12px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
`;
const StatusTracker = styled.div`
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0;
  margin-bottom: 8px;
`;
const StatusStep = styled.div`
  position: relative;
  display: grid;
  justify-items: center;
  gap: 5px;
  min-width: 0;
  color: ${({ $state }) =>
    $state === "done" || $state === "active" ? "#2f7a52" : "#94a3b8"};

  &::before {
    content: "";
    position: absolute;
    top: 6px;
    left: 0;
    right: 50%;
    height: 2px;
    background: ${({ $state }) =>
      $state === "done" || $state === "active" ? "#2f7a52" : "#dfe5ec"};
    display: ${({ $first }) => ($first ? "none" : "block")};
  }

  &::after {
    content: "";
    position: absolute;
    top: 6px;
    left: 50%;
    right: 0;
    height: 2px;
    background: ${({ $state }) => ($state === "done" ? "#2f7a52" : "#dfe5ec")};
    display: ${({ $last }) => ($last ? "none" : "block")};
  }

  i {
    position: relative;
    z-index: 1;
    width: 14px;
    height: 14px;
    border: 2px solid currentColor;
    border-radius: 50%;
    background: ${({ $state }) =>
      $state === "done" || $state === "active" ? "#2f7a52" : "#ffffff"};
    box-shadow: 0 0 0 3px #ffffff;
  }

  span {
    max-width: 100%;
    color: ${({ $state }) =>
      $state === "done" || $state === "active" ? "#166534" : "#5d6b80"};
    font-size: 0.48rem;
    font-weight: 800;
    line-height: 1.1;
    text-align: center;
  }
`;
const MobileTaskMetric = styled.button`
  min-width: 0;
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  gap: 7px;
  align-items: center;
  padding: 8px 0;
  border: 0;
  border-bottom: 1px solid #dfe5ec;
  background: transparent;
  color: #0d2244;
  text-align: left;
  font: inherit;

  &:nth-last-child(-n + 2) {
    border-bottom: 0;
  }

  svg {
    width: 12px;
    height: 12px;
    padding: 7px;
    border-radius: 8px;
    background: #f2f5f9;
    color: #0254a0;
    box-sizing: content-box;
  }

  span {
    display: block;
    color: #5d6b80;
    font-size: 0.54rem;
    line-height: 1.2;
  }

  strong {
    display: block;
    min-width: 0;
    margin-top: 2px;
    color: #0d2244;
    font-size: 0.6rem;
    line-height: 1.28;
    overflow-wrap: anywhere;
  }

  ${Badge} {
    margin-top: 2px;
    padding: 2px 7px;
    font-size: 0.56rem;
  }
`;
const MobileBillingSummaryGrid = styled.div`
  display: none;

  @media (max-width: 768px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 10px;
  }
`;
const MobileBillingCard = styled.button`
  min-height: 88px;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  padding: 14px;
  border: 1px solid ${({ $active }) => ($active ? "#0254a0" : "rgba(13, 34, 68, 0.1)")};
  border-radius: 8px;
  background: #fff;
  color: #0d2244;
  text-align: left;
  font: inherit;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);

  svg {
    width: 17px;
    height: 17px;
    padding: 12px;
    border-radius: 8px;
    background: #f2f5f9;
    color: #0254a0;
    box-sizing: content-box;
  }

  span {
    display: block;
    color: #0d2244;
    font-size: 0.72rem;
    font-weight: 800;
    line-height: 1.18;
  }

  strong {
    display: block;
    margin-top: 6px;
    color: #0d2244;
    font-size: 1rem;
    line-height: 1;
  }
`;
const MobileBillingRows = styled.div`
  display: none;

  @media (max-width: 768px) {
    display: grid;
    gap: 10px;
  }
`;
const MobileInvoiceCard = styled.article`
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(13, 34, 68, 0.04);
`;
const MobileInvoiceHead = styled.div`
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 10px;
  align-items: center;

  svg {
    width: 16px;
    height: 16px;
    padding: 11px;
    border-radius: 8px;
    background: #f2f5f9;
    color: #0254a0;
    box-sizing: content-box;
  }

  h4 {
    margin: 0 0 3px;
    color: #0d2244;
    font-size: 0.78rem;
    line-height: 1.2;
  }

  p {
    margin: 0;
    color: #3b4a63;
    font-size: 0.62rem;
  }
`;
const MobileInvoiceMeta = styled.div`
  display: grid;
  gap: 0;
  border-top: 1px solid #dfe5ec;
`;
const MobileInvoiceLine = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #dfe5ec;
  color: #3b4a63;
  font-size: 0.66rem;

  &:last-child {
    border-bottom: 0;
  }

  strong {
    color: #0d2244;
    font-weight: 800;
    text-align: right;
  }
`;
const MobileFullBtn = styled(PrimaryBtn)`
  @media (max-width: 768px) {
    width: 100%;
    height: 44px;
    border-radius: 8px;
    font-size: 0.78rem;
  }
`;
const TaskTable = styled.table`
  width: 100%;
  min-width: 860px;
  border-collapse: collapse;
  font-size: 0.76rem;
  th,
  td {
    padding: 9px 10px;
    border-bottom: 1px solid #dfe5ec;
    text-align: left;
    vertical-align: top;
  }
  th {
    color: #3b4a63;
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: #f2f5f9;
  }
  td {
    color: #0d2244;
  }
`;
const HistoryBody = styled.div`
  padding: 18px 20px;
  display: grid;
  gap: 14px;
`;
const HistoryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;
const HistoryItem = styled.div`
  padding: 9px 10px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #f6f8fb;
  font-size: 0.76rem;

  strong {
    display: block;
    margin-bottom: 3px;
    color: #3b4a63;
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
`;
const EmptyState = styled.div`
  padding: 22px 14px;
  border: 1px dashed rgba(13, 34, 68, 0.18);
  border-radius: 8px;
  text-align: center;
  color: #3b4a63;
  font-size: 0.78rem;
`;
const Hint = styled.p`
  color: #5f6f89;
  font-size: 0.72rem;
  line-height: 1.5;
`;
const CompactGroup = styled.div`
  display: grid;
  gap: 8px;

  h4 {
    margin: 0;
    color: #0d2244;
    font-size: 0.76rem;
    font-weight: 800;
  }
`;
const CompactCheckGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;
const CompactCheck = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 7px 9px;
  border: 1px solid ${({ $checked }) => ($checked ? "rgba(2,84,160,.32)" : "rgba(13,34,68,.1)")};
  border-radius: 4px;
  background: ${({ $checked }) => ($checked ? "#f2f5f9" : "#fff")};
  color: #0d2244;
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;

  input {
    width: 14px;
    height: 14px;
    margin: 0;
    flex: 0 0 auto;
  }

  svg {
    width: 14px;
    color: #0254a0;
    flex: 0 0 auto;
  }
`;
const TextAction = styled.button`
  border: 0;
  padding: 0;
  background: transparent;
  color: #0254a0;
  font: inherit;
  font-weight: 800;
  cursor: pointer;
`;
const ActionGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
`;
const IconAction = styled.button`
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(180, 35, 24, 0.22);
  border-radius: 4px;
  background: #fff;
  color: #b42318;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: #fbeeee;
    border-color: rgba(180, 35, 24, 0.42);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const initialForm = {
  name: "",
  companyName: "",
  clientType: "Individual",
  contactPerson: "",
  email: "",
  phone: "",
  partners: [
    { name: "", phone: "", email: "", address: "" },
  ],
  pan: "",
  gstin: "",
  address: "",
  service: "",
  returnFrequency: "NONE",
  status: "Active",
  notes: "",
};

const returnFrequencyOptions = [
  { value: "MONTHLY", label: "Monthly Return" },
  { value: "QUARTERLY", label: "Quarterly Return" },
  { value: "YEARLY", label: "Yearly Return" },
  { value: "COMPOSITION", label: "Composition Returns" },
  { value: "NONE", label: "None" },
];

const monthlyDataReminderService =
  "Email Request for Bank Statement, Sales Data, and Expenses Data";

const complianceOptions = [
  { label: "GST Return", icon: faFileCircleCheck },
  { label: "GST Reconciliation", icon: faScaleBalanced },
  { label: "TDS Return - Q2", icon: faClipboardCheck },
  { label: "ITR Filing", icon: faFileInvoice },
  { label: "PF & ESI Return", icon: faClipboardCheck },
  { label: "PT Return", icon: faClipboardCheck },
  { label: "ROC Annual Filing", icon: faBuildingColumns },
  { label: "MCA Filing", icon: faBuildingColumns, companyOnly: true },
];

/* Clicking "GST Return" opens these return types. The first is the regular
   monthly/quarterly return, kept as "GST Return" so existing tasks still match. */
const gstReturnTypes = [
  { label: "GST Return", title: "Regular Return", hint: "Monthly / quarterly" },
  { label: "GSTR-9 Filing", title: "GSTR-9 Filing", hint: "Annual return" },
  { label: "GSTR-9C Filing", title: "GSTR-9C Filing", hint: "Reconciliation statement" },
];
const gstReturnServices = gstReturnTypes.map((item) => item.label);
const isCompanyClient = (client) => client?.clientType === "Company";
const complianceOptionsFor = (client) =>
  complianceOptions.filter((item) => !item.companyOnly || isCompanyClient(client));

const noticeOptions = [
  { label: "GST Notice", icon: faBell },
  { label: "Income Tax Notice", icon: faTriangleExclamation },
  { label: "TDS Notice", icon: faReceipt },
  { label: "PF Notices", icon: faClipboardCheck },
  { label: "ESI Notices", icon: faClipboardCheck },
  { label: "PT Notices", icon: faClipboardCheck },
  { label: "Other Notice", icon: faClipboardCheck },
];

const billingOptions = [
  { key: "INVOICE_TO_BE_RAISED", label: "Invoices to be Raised", icon: faReceipt },
  { key: "INVOICE_RAISED", label: "Invoices Raised", icon: faFileInvoiceDollar },
  { key: "PAYMENT_PENDING", label: "Payments Pending", icon: faMoneyBillWave },
  { key: "PAID", label: "Payments History", icon: faCreditCard },
];

const initialTaskForm = {
  description: "",
  dueDate: "",
  assignedTo: "",
  workStatus: "Pending",
  workPreference: "Medium",
  comment: "",
  recurrenceFrequency: "NONE",
};

const initialInvoiceForm = {
  amount: "",
  invoiceNumber: "",
};

const invoiceServiceOptions = [
  ...complianceOptions.flatMap((item) => [
    { service: item.label, taskType: "Compliance", icon: item.icon, companyOnly: item.companyOnly },
    ...(item.label === "GST Return"
      ? gstReturnTypes
          .filter((type) => type.label !== "GST Return")
          .map((type) => ({ service: type.label, taskType: "Compliance", icon: item.icon }))
      : []),
  ]),
  ...noticeOptions.map((item) => ({ service: item.label, taskType: "Notice", icon: item.icon })),
];

const initialPaymentForm = {
  amount: "",
  note: "",
};

const ROLE_LEVELS = {
  INTERN: 0,
  ARTICLE_ASSISTANT: 0,
  PAID_ASSISTANT: 0,
  EMPLOYEE: 0,
  ACCOUNTS_AND_AUDIT_EXECUTIVE: 1,
  ACCOUNTANT: 1,
  SENIOR_ACCOUNTANT: 2,
  MANAGER: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};


/* ---------- Desktop client list (redesigned) ---------- */
const ListToolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
`;
const SearchField = styled.label`
  flex: 1 1 340px;
  max-width: 420px;
  height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: 1px solid #d5dde7;
  border-radius: 4px;
  background: #fff;
  color: #7b8799;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:focus-within {
    border-color: #0254a0;
    box-shadow: 0 0 0 3px rgba(2, 84, 160, 0.12);
  }
  svg {
    width: 14px;
    height: 14px;
    flex: 0 0 auto;
  }
  input {
    min-width: 0;
    flex: 1;
    border: 0;
    outline: 0;
    background: transparent;
    color: #0d2244;
    font: inherit;
    font-size: 0.82rem;
  }
  input::placeholder {
    color: #8a96a8;
  }
  .clear {
    width: 22px;
    height: 22px;
    flex: 0 0 22px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #eef2f6;
    color: #5d6b80;
    cursor: pointer;
  }
  .clear:hover {
    background: #dde5ef;
    color: #0d2244;
  }
  .clear svg {
    width: 11px;
    height: 11px;
  }
`;
const StatusTabs = styled.div`
  display: inline-flex;
  padding: 3px;
  border: 1px solid #d5dde7;
  border-radius: 4px;
  background: #f2f5f9;
`;
const StatusTab = styled.button`
  height: 32px;
  padding: 0 14px;
  border: 0;
  border-radius: 4px;
  background: ${({ $active }) => ($active ? "#fff" : "transparent")};
  color: ${({ $active }) => ($active ? "#0254a0" : "#5d6b80")};
  box-shadow: ${({ $active }) => ($active ? "0 1px 3px rgba(13, 34, 68, 0.12)" : "none")};
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    color: #0254a0;
  }
`;
const ResultCount = styled.span`
  margin-left: auto;
  color: #5d6b80;
  font-size: 0.78rem;

  b {
    color: #0d2244;
  }
`;
const ClientTableCard = styled.div`
  overflow-x: auto;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(13, 34, 68, 0.05);
`;
const ClientTable = styled.table`
  width: 100%;
  min-width: 980px;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.8rem;

  th {
    padding: 12px 18px;
    background: #f8fafc;
    border-bottom: 1px solid #e5eaf0;
    color: #5d6b80;
    font-size: 0.7rem;
    font-weight: 600 !important;
    letter-spacing: 0.04em !important;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
  }
  th.num,
  td.num {
    text-align: right;
  }
  td {
    padding: 14px 18px;
    border-bottom: 1px solid #eef2f6;
    color: #2a3a55;
    vertical-align: middle;
  }
  tbody tr:last-child td {
    border-bottom: 0;
  }
  ${Badge} {
    padding: 4px 10px;
    font-size: 0.7rem;
  }
`;
const GroupRow = styled.tr`
  td {
    padding: 10px 18px !important;
    background: #f4f7fb;
    border-bottom: 1px solid #e5eaf0 !important;
    color: #0d2244;
    font-size: 0.72rem;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 22px;
    height: 20px;
    margin-left: 8px;
    padding: 0 7px;
    border-radius: 999px;
    background: #dde7f3;
    color: #0254a0;
    font-size: 0.68rem;
    letter-spacing: 0;
  }
`;
const ClientRow = styled.tr`
  cursor: pointer;
  transition: background 0.12s;

  td:first-child {
    box-shadow: inset 3px 0 0 transparent;
    transition: box-shadow 0.12s;
  }
  .go {
    color: #b6c2d1;
    transition: color 0.12s, transform 0.12s;
  }
  &:hover td {
    background: #f7faff;
  }
  &:hover td:first-child {
    box-shadow: inset 3px 0 0 #0254a0;
  }
  &:hover .go {
    color: #0254a0;
    transform: translateX(3px);
  }
  &:focus-visible {
    outline: 2px solid #0254a0;
    outline-offset: -2px;
  }
`;
const ClientIdentity = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;
const ClientAvatar = styled.span`
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  display: grid;
  place-items: center;
  border-radius: 4px;
  background: ${({ $tone }) => $tone.bg};
  color: ${({ $tone }) => $tone.fg};
  font-size: 0.78rem;
  letter-spacing: 0.02em;
`;
const ClientText = styled.div`
  min-width: 0;

  strong {
    display: block;
    max-width: 300px;
    overflow: hidden;
    color: #0d2244;
    font-size: 0.84rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    display: block;
    margin-top: 3px;
    max-width: 300px;
    overflow: hidden;
    color: #6b778a;
    font-size: 0.72rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
const ContactLines = styled.div`
  display: grid;
  gap: 4px;
  min-width: 0;

  span {
    display: flex;
    align-items: center;
    gap: 7px;
    max-width: 230px;
    overflow: hidden;
    white-space: nowrap;
  }
  span em {
    overflow: hidden;
    font-style: normal;
    text-overflow: ellipsis;
  }
  span.mail {
    color: #0254a0;
  }
  svg {
    width: 11px;
    height: 11px;
    flex: 0 0 auto;
    color: #8a96a8;
  }
`;
const GstText = styled.span`
  color: ${({ $empty }) => ($empty ? "#a3aebd" : "#2a3a55")};
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.76rem;
  letter-spacing: 0.02em;
`;
const InvoiceCounts = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  white-space: nowrap;

  .raised {
    color: #0d2244;
  }
  .raised small {
    margin-left: 4px;
    color: #6b778a;
    font-size: 0.7rem;
  }
  .pending {
    padding: 2px 8px;
    border-radius: 999px;
    background: #fff4e5;
    color: #b45309;
    font-size: 0.7rem;
  }
`;
const AmountText = styled.span`
  color: ${({ $pending }) => ($pending ? "#c2410c" : "#8a96a8")};
  font-size: ${({ $pending }) => ($pending ? "0.86rem" : "0.8rem")};
  white-space: nowrap;
`;
const avatarTones = [
  { bg: "#e8f0fb", fg: "#0254a0" },
  { bg: "#e9f5ee", fg: "#2f7a52" },
  { bg: "#fff1e6", fg: "#c2410c" },
  { bg: "#f1ecfb", fg: "#6d28d9" },
  { bg: "#e6f4f7", fg: "#0e7490" },
];
const avatarTone = (client) => {
  const key = String(client.companyName || client.name || "");
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return avatarTones[hash % avatarTones.length];
};

/* ---------- Client profile: Services & Billing (redesigned) ---------- */
const TabSection = styled.section`
  & + & {
    margin-top: 28px;
    padding-top: 24px;
    border-top: 1px solid #eef2f6;
  }
`;
const SectionHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 14px;

  .title {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  .icon {
    width: 36px;
    height: 36px;
    flex: 0 0 36px;
    display: grid;
    place-items: center;
    border-radius: 4px;
    background: ${({ $tone }) => ($tone === "notice" ? "#fff1e6" : "#e8f0fb")};
    color: ${({ $tone }) => ($tone === "notice" ? "#c2410c" : "#0254a0")};
  }
  .icon svg {
    width: 15px;
    height: 15px;
  }
  h3 {
    margin: 0;
    color: #0d2244;
    font-size: 0.98rem;
  }
  p {
    margin: 3px 0 0;
    color: #6b778a;
    font-size: 0.78rem;
  }
  .meta {
    color: #6b778a;
    font-size: 0.76rem;
  }
  .meta b {
    color: #0d2244;
  }
`;
const ReminderCallout = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px 18px;
  border: 1px solid #f6d9b5;
  border-radius: 8px;
  background: linear-gradient(90deg, #fff8ef 0%, #fffdf9 100%);

  .icon {
    width: 42px;
    height: 42px;
    flex: 0 0 42px;
    display: grid;
    place-items: center;
    border-radius: 4px;
    background: #ffedd5;
    color: #c2410c;
  }
  .icon svg {
    width: 17px;
    height: 17px;
  }
  .text {
    flex: 1 1 280px;
    min-width: 0;
  }
  h4 {
    margin: 0;
    color: #7c2d12;
    font-size: 0.9rem;
  }
  p {
    margin: 4px 0 0;
    color: #9a5b16;
    font-size: 0.78rem;
    line-height: 1.45;
  }
  button {
    height: 38px;
    padding: 0 16px;
    border: 0;
    border-radius: 4px;
    background: #c2410c;
    color: #fff;
    font: inherit;
    font-size: 0.8rem;
    cursor: pointer;
    white-space: nowrap;
  }
  button:hover:not(:disabled) {
    background: #9a3412;
  }
  button:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`;
const ServiceTileGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;

  @media (max-width: 768px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
`;
const ServiceTile = styled.button`
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 64px;
  padding: 11px 12px;
  border: 1px solid ${({ $active }) => ($active ? "#0254a0" : "#e1e7ef")};
  border-radius: 8px;
  background: ${({ $active }) => ($active ? "#f2f7fd" : "#fff")};
  box-shadow: ${({ $active }) => ($active ? "0 0 0 3px rgba(2, 84, 160, 0.1)" : "0 1px 2px rgba(13, 34, 68, 0.04)")};
  color: #0d2244;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, box-shadow 0.15s, transform 0.15s;

  &:hover {
    border-color: ${({ $active }) => ($active ? "#0254a0" : "#b9c8da")};
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(13, 34, 68, 0.08);
  }
  .icon {
    width: 36px;
    height: 36px;
    flex: 0 0 36px;
    display: grid;
    place-items: center;
    border-radius: 4px;
    background: ${({ $active, $tone }) =>
      $active ? ($tone === "notice" ? "#c2410c" : "#0254a0") : $tone === "notice" ? "#fff1e6" : "#e8f0fb"};
    color: ${({ $active, $tone }) => ($active ? "#fff" : $tone === "notice" ? "#c2410c" : "#0254a0")};
    transition: background 0.15s, color 0.15s;
  }
  .icon svg {
    width: 15px;
    height: 15px;
  }
  .text {
    min-width: 0;
  }
  .name {
    display: block;
    color: ${({ $active }) => ($active ? "#0254a0" : "#0d2244")};
    font-size: 0.82rem;
    line-height: 1.25;
  }
  .count {
    display: block;
    margin-top: 3px;
    color: ${({ $busy }) => ($busy ? "#2f7a52" : "#8a96a8")};
    font-size: 0.7rem;
  }

  @media (max-width: 768px) {
    min-height: 60px;
    padding: 9px;
    gap: 9px;
    .name {
      font-size: 0.7rem;
    }
    .icon {
      width: 32px;
      height: 32px;
      flex-basis: 32px;
    }
    &:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }
`;
const ServiceDetailCard = styled.div`
  margin-top: 14px;
  overflow: hidden;
  border: 1px solid #e1e7ef;
  border-radius: 8px;
  background: #fff;

  .detail-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 14px 18px;
    border-bottom: 1px solid #eef2f6;
    background: #f8fafc;
  }
  .detail-head h4 {
    margin: 0;
    color: #0d2244;
    font-size: 0.9rem;
  }
  .detail-head p {
    margin: 3px 0 0;
    color: #6b778a;
    font-size: 0.74rem;
  }
  .detail-body {
    padding: 0;
  }
  .detail-empty {
    padding: 30px 18px;
    text-align: center;
    color: #6b778a;
    font-size: 0.8rem;
  }
  .detail-empty b {
    display: block;
    margin-bottom: 4px;
    color: #0d2244;
    font-size: 0.86rem;
  }

  @media (max-width: 768px) {
    .detail-body {
      padding: 12px;
    }
  }
`;
const AddTaskBtn = styled.button`
  height: 36px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 14px;
  border: 0;
  border-radius: 4px;
  background: #0254a0;
  color: #fff;
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    background: #024987;
  }
`;
const ModernTableWrap = styled.div`
  overflow-x: auto;

  @media (max-width: 768px) {
    display: none;
  }
`;
const ModernTable = styled.table`
  width: 100%;
  min-width: ${({ $min }) => $min || "900px"};
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.78rem;

  th {
    padding: 11px 16px;
    border-bottom: 1px solid #eef2f6;
    background: #fff;
    color: #6b778a;
    font-size: 0.68rem;
    font-weight: 600 !important;
    letter-spacing: 0.05em !important;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
  }
  td {
    padding: 13px 16px;
    border-bottom: 1px solid #f1f4f8;
    color: #2a3a55;
    vertical-align: middle;
  }
  tbody tr:last-child td {
    border-bottom: 0;
  }
  tbody tr {
    transition: background 0.12s;
  }
  tbody tr:hover td {
    background: #f8fbff;
  }
  tr.clickable {
    cursor: pointer;
  }
  .num {
    text-align: right;
    white-space: nowrap;
  }
  .muted {
    color: #a3aebd;
  }
  .strong {
    color: #0d2244;
  }
  .sub {
    display: block;
    margin-top: 3px;
    max-width: 320px;
    overflow: hidden;
    color: #6b778a;
    font-size: 0.72rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .comment {
    display: -webkit-box;
    max-width: 240px;
    overflow: hidden;
    color: #5d6b80;
    font-size: 0.74rem;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
  ${Badge} {
    padding: 4px 10px;
    font-size: 0.7rem;
  }
`;
const DateCell = styled.span`
  white-space: nowrap;
  color: ${({ $overdue }) => ($overdue ? "#b42318" : "#2a3a55")};

  small {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 6px;
    border-radius: 999px;
    background: #fbeeee;
    color: #b42318;
    font-size: 0.64rem;
  }
`;
const Assignee = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;

  i {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #e8f0fb;
    color: #0254a0;
    font-size: 0.64rem;
    font-style: normal;
  }
`;
const PriorityPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  color: ${({ $level }) => ({ High: "#b42318", Medium: "#b45309", Low: "#2f7a52" })[$level] || "#6b778a"};
  font-size: 0.74rem;

  &::before {
    content: "";
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
  }
`;
const BillingStatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 22px;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 768px) {
    display: none;
  }
`;
const BillingStatCard = styled.button`
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 4px 12px;
  align-items: center;
  padding: 15px 16px;
  overflow: hidden;
  border: 1px solid ${({ $active, $tone }) => ($active ? $tone.fg : "#e1e7ef")};
  border-radius: 8px;
  background: ${({ $active, $tone }) => ($active ? $tone.soft : "#fff")};
  box-shadow: ${({ $active }) => ($active ? "0 4px 14px rgba(13, 34, 68, 0.08)" : "0 1px 2px rgba(13, 34, 68, 0.04)")};
  color: #0d2244;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s, background 0.15s;

  &:hover {
    transform: translateY(-1px);
    border-color: ${({ $tone }) => $tone.fg};
  }
  .icon {
    grid-row: span 2;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 4px;
    background: ${({ $tone }) => $tone.bg};
    color: ${({ $tone }) => $tone.fg};
  }
  .icon svg {
    width: 16px;
    height: 16px;
  }
  .label {
    color: #5d6b80;
    font-size: 0.76rem;
  }
  .value {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }
  .value strong {
    color: #0d2244;
    font-size: 1.35rem;
    line-height: 1.1;
  }
  .value small {
    overflow: hidden;
    color: ${({ $tone }) => $tone.fg};
    font-size: 0.74rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
const BillingTableCard = styled.div`
  overflow: hidden;
  border: 1px solid #e1e7ef;
  border-radius: 8px;
  background: #fff;

  @media (max-width: 768px) {
    border: 0;
    border-radius: 0;
    overflow: visible;
  }
`;
const InvoiceChip = styled.span`
  display: inline-block;
  padding: 3px 8px;
  border-radius: 4px;
  background: #f2f5f9;
  color: #0d2244;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.72rem;
  white-space: nowrap;
`;
const BillingStatusPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: ${({ $status }) => ({ PAID: "#e9f5ee", PAYMENT_PENDING: "#fff4e5", INVOICE_RAISED: "#e8f0fb" })[$status] || "#f2f5f9"};
  color: ${({ $status }) => ({ PAID: "#2f7a52", PAYMENT_PENDING: "#b45309", INVOICE_RAISED: "#0254a0" })[$status] || "#5d6b80"};
  font-size: 0.7rem;
  white-space: nowrap;

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }
`;
const RowActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;

  button {
    height: 32px;
    padding: 0 12px;
    border-radius: 4px;
    font: inherit;
    font-size: 0.74rem;
    white-space: nowrap;
    cursor: pointer;
  }
  .primary {
    border: 0;
    background: #0254a0;
    color: #fff;
  }
  .primary:hover:not(:disabled) {
    background: #024987;
  }
  .ghost {
    border: 1px solid #d5dde7;
    background: #fff;
    color: #0d2244;
  }
  .ghost:hover:not(:disabled) {
    border-color: #0254a0;
    color: #0254a0;
  }
  .danger {
    width: 32px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 1px solid #f1c4bf;
    background: #fff;
    color: #b42318;
  }
  .danger:hover:not(:disabled) {
    background: #b42318;
    border-color: #b42318;
    color: #fff;
  }
  button:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`;
const billingTones = {
  INVOICE_TO_BE_RAISED: { fg: "#0254a0", bg: "#e8f0fb", soft: "#f5f9fe" },
  INVOICE_RAISED: { fg: "#6d28d9", bg: "#f1ecfb", soft: "#faf7fe" },
  PAYMENT_PENDING: { fg: "#c2410c", bg: "#fff1e6", soft: "#fffaf5" },
  PAID: { fg: "#2f7a52", bg: "#e9f5ee", soft: "#f6fbf8" },
};
const niceDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value).slice(0, 10)
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const personInitials = (name) =>
  String(name || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
const isTaskOverdue = (task) =>
  Boolean(task.dueDate) &&
  !/^completed$/i.test(String(task.workStatus || "")) &&
  new Date(task.dueDate).setHours(23, 59, 59, 999) < Date.now();

const StatusSwitch = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 3px 9px 3px 3px;
  border: 1px solid ${({ $on }) => ($on ? "#b7dcc5" : "#f1c4bf")};
  border-radius: 999px;
  background: ${({ $on }) => ($on ? "#edf6f0" : "#fbeeee")};
  color: ${({ $on }) => ($on ? "#2f7a52" : "#b42318")};
  font: inherit;
  font-size: 0.68rem;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;

  .track {
    position: relative;
    width: 26px;
    height: 15px;
    border-radius: 999px;
    background: ${({ $on }) => ($on ? "#2f7a52" : "#b42318")};
    transition: background 0.15s;
  }
  .track::after {
    content: "";
    position: absolute;
    top: 2px;
    left: ${({ $on }) => ($on ? "13px" : "2px")};
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
    transition: left 0.15s;
  }
  &:hover:not(:disabled) {
    border-color: ${({ $on }) => ($on ? "#2f7a52" : "#b42318")};
  }
  &:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`;

// One-click Active / Inactive switch.
function ClientStatusSwitch({ client, saving, onToggle }) {
  const on = client.status === "Active";
  const next = on ? "Inactive" : "Active";
  return (
    <StatusSwitch
      type="button"
      role="switch"
      aria-checked={on}
      $on={on}
      disabled={saving}
      title={`Click to mark as ${next}`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(client, next);
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <span className="track" />
      {client.status || "Inactive"}
    </StatusSwitch>
  );
}

const canAssignTaskTo = (actor, target) => {
  if (!actor || !target) return false;
  if (target.status !== "Active") return false;
  if (String(actor.id) === String(target.id)) return actor.role === "ADMIN";
  if (target.role === "SUPER_ADMIN") return false;
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "ADMIN") {
    return ROLE_LEVELS[actor.role] > ROLE_LEVELS[target.role];
  }
  return false;
};

const formatDate = (value) => (value ? String(value).slice(0, 10) : "-");
const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN") : "-";
const formatCurrency = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
const returnFrequencyLabel = (value) =>
  returnFrequencyOptions.find((item) => item.value === value)?.label || "None";
const uppercaseCompany = (value) => String(value || "").toUpperCase();
const blankPartner = { name: "", phone: "", email: "", address: "" };
const partnerList = (partners = []) => {
  const list = partners.length ? partners : [blankPartner];
  return list.map((partner) => ({ ...blankPartner, ...(partner || {}) }));
};
const clientToForm = (client = {}) => ({
  ...initialForm,
  ...client,
  companyName: uppercaseCompany(client.companyName),
  partners: partnerList(client.partners),
});
const normalizeClientForm = (form) => {
  const partners = partnerList(form.partners);
  if (form.clientType !== "Partnership") return { ...form, partners: [] };
  const primaryPartner = partners[0] || partners.find((partner) => partner.name || partner.phone || partner.email || partner.address);
  return {
    ...form,
    partners,
    phone: primaryPartner?.phone || "",
    email: primaryPartner?.email || "",
    contactPerson: primaryPartner?.name || "",
  };
};
const clientPhone = (client) => client.phone || client.partners?.find((partner) => partner.phone)?.phone || "";
const clientEmail = (client) => client.email || client.partners?.find((partner) => partner.email)?.email || "";
const clientAddress = (client) =>
  client.clientType === "Partnership"
    ? client.partners?.find((partner) => partner.address)?.address || client.address || ""
    : client.address || client.partners?.find((partner) => partner.address)?.address || "";
const clientInitials = (client) =>
  (client.companyName || client.name || "C")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "C";
const normalizeText = (value) => String(value || "").trim().toLowerCase();
const normalizeServiceKey = (value) => normalizeText(value).replace(/[^a-z0-9]/g, "");
const taskStatusSteps = [
  { key: "new", label: "New" },
  { key: "pending", label: "Pending" },
  { key: "in-progress", label: "In Process" },
  { key: "waiting", label: "Waiting" },
  { key: "completed", label: "Completed" },
];
const taskStatusStepIndex = (status) =>
  ({
    "": 0,
    pending: 1,
    "in progress": 2,
    "waiting for client": 3,
    completed: 4,
  })[normalizeText(status)] ?? 0;
function TaskStatusTracker({ status }) {
  const activeIndex = taskStatusStepIndex(status);
  return (
    <StatusTracker aria-label={`Task status: ${status || "New"}`}>
      {taskStatusSteps.map((step, index) => (
        <StatusStep
          key={step.key}
          $first={index === 0}
          $last={index === taskStatusSteps.length - 1}
          $state={index < activeIndex ? "done" : index === activeIndex ? "active" : "todo"}
        >
          <i />
          <span>{step.label}</span>
        </StatusStep>
      ))}
    </StatusTracker>
  );
}
const taskMetricRows = (task) => {
  const lastComment = task.comments?.length ? task.comments[task.comments.length - 1] : null;
  return [
    { label: "Service", value: task.service || "-", icon: faFileLines },
    { label: "Assigned Date", value: formatDate(task.createdAt), icon: faCalendarDays },
    { label: "Due Date", value: formatDate(task.dueDate), icon: faCalendarDays },
    {
      label: "Assigned To",
      value: task.needsReassignment
        ? "Reassign"
        : task.assignedTo?.name || task.assignedTo?.email || "-",
      icon: faUserTie,
      reassign: task.needsReassignment,
    },
    { label: "Status", value: task.workStatus || "-", icon: faClock, badge: true },
    { label: "Preference", value: task.workPreference || "-", icon: faUserCheck },
    { label: "Description", value: task.description || "-", icon: faFileLines },
    { label: "Last Comment", value: lastComment?.text || "-", icon: faCommentDots },
  ];
};

function PartnershipFields({ form, setForm }) {
  if (form.clientType !== "Partnership") return null;
  const partners = partnerList(form.partners);
  const updatePartner = (index, field, value) => {
    setForm({
      ...form,
      partners: partners.map((partner, partnerIndex) =>
        partnerIndex === index ? { ...partner, [field]: value } : partner,
      ),
    });
  };
  const addPartner = () => {
    setForm({ ...form, partners: [...partners, { ...blankPartner }] });
  };
  const removePartner = (index) => {
    const nextPartners = partners.filter((_, partnerIndex) => partnerIndex !== index);
    setForm({ ...form, partners: nextPartners.length ? nextPartners : [{ ...blankPartner }] });
  };

  return (
    <PartnerSection>
      <h4>Partner Details</h4>
      <PartnerGrid>
        {partners.map((partner, index) => (
          <PartnerCard key={index}>
            <PartnerHeader>
              <span>Partner {index + 1}</span>
              {partners.length > 1 && (
                <button type="button" onClick={() => removePartner(index)}>
                  Remove
                </button>
              )}
            </PartnerHeader>
            <Field>
              Name
              <input
                placeholder="Partner name"
                value={partner.name}
                onChange={(e) => updatePartner(index, "name", e.target.value)}
              />
            </Field>
            <Field>
              Mobile Number
              <input
                placeholder="+91 98765 43210"
                value={partner.phone}
                onChange={(e) => updatePartner(index, "phone", e.target.value)}
              />
            </Field>
            <Field>
              Email Address
              <input
                type="email"
                placeholder="partner@example.com"
                value={partner.email}
                onChange={(e) => updatePartner(index, "email", e.target.value)}
              />
            </Field>
            <FullField>
              Address
              <textarea
                placeholder="Partner address"
                value={partner.address}
                onChange={(e) => updatePartner(index, "address", e.target.value)}
              />
            </FullField>
          </PartnerCard>
        ))}
      </PartnerGrid>
      <AddPartnerBtn type="button" onClick={addPartner}>
        + Add Partner
      </AddPartnerBtn>
    </PartnerSection>
  );
}

function ClientDetail({ canEditClient }) {
  const { admin } = useAuth();
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [clientTasks, setClientTasks] = useState([]);
  const [billingItems, setBillingItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [taskForm, setTaskForm] = useState(initialTaskForm);
  const [invoiceForm, setInvoiceForm] = useState(initialInvoiceForm);
  const [paymentForm, setPaymentForm] = useState(initialPaymentForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [savingBilling, setSavingBilling] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [editingProfile, setEditingProfile] = useState(false);
  const [selectedComplianceService, setSelectedComplianceService] = useState(
    null,
  );
  const [selectedNoticeService, setSelectedNoticeService] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedTaskType, setSelectedTaskType] = useState("Compliance");
  const [selectedTaskHistory, setSelectedTaskHistory] = useState(null);
  const [reassignTask, setReassignTask] = useState(null);
  const [reassignTo, setReassignTo] = useState("");
  const [selectedBillingStatus, setSelectedBillingStatus] = useState(
    "INVOICE_TO_BE_RAISED",
  );
  const [invoiceItem, setInvoiceItem] = useState(null);
  const [groupedInvoice, setGroupedInvoice] = useState(null);
  const [billingServicePickerOpen, setBillingServicePickerOpen] = useState(false);
  const [selectedInvoiceServices, setSelectedInvoiceServices] = useState([]);
  const [selectedInvoiceItemIds, setSelectedInvoiceItemIds] = useState([]);
  const [paymentItem, setPaymentItem] = useState(null);
  const [deleteInvoiceItem, setDeleteInvoiceItem] = useState(null);

  const loadClient = useCallback(async () => {
    setLoading(true);
    const res = await api.get(`/clients/${id}`);
    if (res.success) {
      setClient(res.client);
      setForm(clientToForm(res.client));
    } else {
      toast.error(res.message || "Unable to load client");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  const loadBillingItems = useCallback(async () => {
    const res = await api.get(`/billing?client=${id}`);
    if (res.success) setBillingItems(res.billingItems || []);
  }, [id]);

  useEffect(() => {
    loadBillingItems();
  }, [loadBillingItems]);

  const loadClientTasks = useCallback(async () => {
    const res = await api.get(`/tasks?client=${id}`);
    if (res.success) {
      setClientTasks(res.tasks || []);
      loadBillingItems();
    }
  }, [id, loadBillingItems]);

  useEffect(() => {
    loadClientTasks();
  }, [loadClientTasks]);

  useEffect(() => {
    api.get("/users").then((res) => {
      if (res.success) setEmployees(res.users || []);
    });
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    const res = await api.patch(`/clients/${id}`, normalizeClientForm(form));
    setSaving(false);
    if (res.success) {
      setClient(res.client);
      setForm(clientToForm(res.client));
      setEditingProfile(false);
      toast.success("Client profile updated");
    } else {
      toast.error(res.message || "Unable to update client");
    }
  };

  const openTaskForm = (service, taskType = "Compliance") => {
    setSelectedService(service);
    setSelectedTaskType(taskType);
    setTaskForm(initialTaskForm);
  };

  const createComplianceTask = async (event) => {
    event.preventDefault();
    setSavingTask(true);
    const res = await api.post("/tasks", {
      ...taskForm,
      recurringMonthly: taskForm.recurrenceFrequency === "MONTHLY",
      client: id,
      service: selectedService,
      taskType: selectedTaskType,
    });
    setSavingTask(false);
    if (res.success) {
      toast.success(`${selectedService} task assigned`);
      setSelectedService(null);
      setTaskForm(initialTaskForm);
      if (selectedTaskType === "Notice") {
        setSelectedNoticeService(selectedService);
      } else {
        setSelectedComplianceService(selectedService);
      }
      loadClientTasks();
      loadBillingItems();
    } else {
      toast.error(res.message || "Unable to assign task");
    }
  };

  const openReassignTask = (task) => {
    setReassignTask(task);
    setReassignTo("");
  };

  const submitReassignTask = async (event) => {
    event.preventDefault();
    if (!reassignTask || !reassignTo) {
      toast.error("Select an active employee");
      return;
    }
    setSavingTask(true);
    const res = await api.patch(`/tasks/${reassignTask.id}/reassign`, {
      assignedTo: reassignTo,
    });
    setSavingTask(false);
    if (res.success) {
      toast.success("Task reassigned");
      setReassignTask(null);
      setReassignTo("");
      loadClientTasks();
    } else {
      toast.error(res.message || "Unable to reassign task");
    }
  };

  const openInvoiceForm = (item) => {
    setInvoiceItem(item);
    setInvoiceForm({
      amount: item.amount || "",
      invoiceNumber: item.invoiceNumber || "",
    });
  };

  const openBulkInvoiceForm = () => {
    const items = selectedBillingItems.filter((item) => selectedInvoiceItemIds.includes(item.id));
    if (items.length === 0) {
      toast.error("Select at least one invoice item");
      return;
    }
    setInvoiceItem({ bulk: true, items, service: `${items.length} selected services` });
    setInvoiceForm(initialInvoiceForm);
  };

  const raiseInvoice = async (event) => {
    event.preventDefault();
    setSavingBilling(true);
    const res = invoiceItem.bulk
      ? await api.patch("/billing/raise-invoices", {
          ...invoiceForm,
          itemIds: invoiceItem.items.map((item) => item.id),
        })
      : await api.patch(`/billing/${invoiceItem.id}/raise-invoice`, invoiceForm);
    setSavingBilling(false);
    if (res.success) {
      toast.success(invoiceItem.bulk ? "Invoices raised" : "Invoice raised");
      setInvoiceItem(null);
      setInvoiceForm(initialInvoiceForm);
      setSelectedInvoiceItemIds([]);
      setSelectedBillingStatus("INVOICE_RAISED");
      loadBillingItems();
    } else {
      toast.error(res.message || "Unable to raise invoice");
    }
  };

  const toggleInvoiceService = (service) => {
    setSelectedInvoiceServices((current) =>
      current.some((item) => item.service === service.service && item.taskType === service.taskType)
        ? current.filter((item) => !(item.service === service.service && item.taskType === service.taskType))
        : [...current, service],
    );
  };

  const createInvoiceItems = async (event) => {
    event.preventDefault();
    if (selectedInvoiceServices.length === 0) {
      toast.error("Select at least one compliance or notice");
      return;
    }
    setSavingBilling(true);
    const res = await api.post("/billing", {
      client: id,
      services: selectedInvoiceServices,
    });
    setSavingBilling(false);
    if (res.success) {
      toast.success("Invoice items created");
      setBillingServicePickerOpen(false);
      setSelectedInvoiceServices([]);
      setSelectedBillingStatus("INVOICE_TO_BE_RAISED");
      loadBillingItems();
    } else {
      toast.error(res.message || "Unable to create invoice items");
    }
  };

  const toggleInvoiceItem = (itemId) => {
    setSelectedInvoiceItemIds((current) =>
      current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId],
    );
  };

  const markPaymentPending = async (item) => {
    setSavingBilling(true);
    const res = await api.patch(`/billing/${item.id}/payment-pending`, {});
    setSavingBilling(false);
    if (res.success) {
      toast.success("Moved to payment pending");
      setSelectedBillingStatus("PAYMENT_PENDING");
      loadBillingItems();
    } else {
      toast.error(res.message || "Unable to update payment status");
    }
  };

  const openPaymentForm = (item) => {
    setPaymentItem(item);
    setPaymentForm({
      amount: item.balanceAmount || "",
      note: "",
    });
  };

  const recordPayment = async (event) => {
    event.preventDefault();
    setSavingBilling(true);
    const res = await api.patch(`/billing/${paymentItem.id}/paid`, paymentForm);
    setSavingBilling(false);
    if (res.success) {
      toast.success("Payment recorded");
      setPaymentItem(null);
      setPaymentForm(initialPaymentForm);
      setSelectedBillingStatus(res.billingItem?.status === "PAID" ? "PAID" : "PAYMENT_PENDING");
      loadBillingItems();
    } else {
      toast.error(res.message || "Unable to record payment");
    }
  };

  const deleteRaisedInvoice = async () => {
    if (!deleteInvoiceItem) return;
    setSavingBilling(true);
    const res = await api.delete(`/billing/${deleteInvoiceItem.id}/invoice`);
    setSavingBilling(false);
    if (res.success) {
      toast.success("Invoice and related payments deleted");
      setDeleteInvoiceItem(null);
      setSelectedInvoiceItemIds([]);
      setSelectedBillingStatus("INVOICE_TO_BE_RAISED");
      loadBillingItems();
    } else {
      toast.error(res.message || "Unable to delete invoice");
    }
  };

  const taskMatchesService = (task, service, taskType) => {
    const sameService = normalizeServiceKey(task.service) === normalizeServiceKey(service);
    if (!sameService) return false;
    const normalizedTaskType = normalizeText(task.taskType || "Compliance");
    return taskType === "Notice"
      ? normalizedTaskType === "notice"
      : normalizedTaskType !== "notice";
  };
  const serviceTaskRows = (service, taskType = "Compliance") => {
    if (!service) return [];
    const rowsById = new Map();

    clientTasks
      .filter((task) => taskMatchesService(task, service, taskType))
      .forEach((task) => rowsById.set(String(task.id), task));

    billingItems
      .filter((item) => taskMatchesService(item, service, taskType))
      .forEach((item) => {
        const taskId = item.task?.id || item.id;
        if (rowsById.has(String(taskId))) return;
        rowsById.set(String(taskId), {
          id: taskId,
          service: item.task?.service || item.service,
          taskType: item.taskType || taskType,
          createdAt: item.createdAt,
          dueDate: "",
          assignedTo: null,
          workStatus: item.task?.workStatus || "Completed",
          workPreference: "-",
          description: item.service || "-",
          comments: [],
          updatedAt: item.task?.completedAt || item.updatedAt,
        });
      });

    return Array.from(rowsById.values()).sort(
      (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0),
    );
  };
  const selectedServiceTasks = serviceTaskRows(selectedComplianceService, "Compliance");
  const selectedNoticeTasks = serviceTaskRows(selectedNoticeService, "Notice");
  const hasMonthlyDataReminder = clientTasks.some(
    (task) =>
      normalizeServiceKey(task.service) === normalizeServiceKey(monthlyDataReminderService) &&
      task.recurrenceFrequency === "MONTHLY",
  );
  const showMonthlyDataReminderOption =
    client?.returnFrequency === "MONTHLY" && !hasMonthlyDataReminder;
  const assignableEmployees = employees.filter((employee) =>
    canAssignTaskTo(admin, employee),
  );
  const billingCounts = billingOptions.reduce(
    (counts, option) => ({
      ...counts,
      [option.key]:
        option.key === "PAID"
          ? billingItems.reduce((sum, item) => sum + (item.payments || []).length, 0)
          : billingItems.filter((item) =>
              option.key === "INVOICE_RAISED"
                ? Boolean(item.invoiceRaisedAt)
                : item.status === option.key,
            ).length,
    }),
    {},
  );
  const sumOf = (rows, pick) => rows.reduce((sum, row) => sum + Number(pick(row) || 0), 0);
  const billingAmounts = {
    INVOICE_TO_BE_RAISED: billingCounts.INVOICE_TO_BE_RAISED ? "ready to bill" : "",
    INVOICE_RAISED: (() => {
      const total = sumOf(billingItems.filter((item) => item.invoiceRaisedAt), (item) => item.amount);
      return total ? `${formatCurrency(total)} billed` : "";
    })(),
    PAYMENT_PENDING: (() => {
      const due = sumOf(
        billingItems.filter((item) => item.status === "PAYMENT_PENDING"),
        (item) => Math.max(Number(item.amount || 0) - Number(item.paidAmount || 0), 0),
      );
      return due ? `${formatCurrency(due)} due` : "";
    })(),
    PAID: (() => {
      const received = sumOf(billingItems.flatMap((item) => item.payments || []), (payment) => payment.amount);
      return received ? `${formatCurrency(received)} received` : "";
    })(),
  };
  const selectedBillingItems = billingItems.filter((item) =>
    selectedBillingStatus === "PAID"
      ? Number(item.paidAmount || 0) > 0
      : selectedBillingStatus === "INVOICE_RAISED"
        ? Boolean(item.invoiceRaisedAt)
      : item.status === selectedBillingStatus,
  );
  const selectedBillingOption = billingOptions.find(
    (item) => item.key === selectedBillingStatus,
  );
  const showingPaymentHistory = selectedBillingStatus === "PAID";
  const showingInvoicesRaised = selectedBillingStatus === "INVOICE_RAISED";
  const paymentHistoryRows = billingItems
    .flatMap((item) =>
      (item.payments || []).map((payment) => ({
        ...item,
        id: `${item.id}-${payment._id || payment.receivedAt}`,
        sourceInvoice: item,
        paidAmount: Number(payment.amount || 0),
        paymentNote: payment.note || "",
        paidAt: payment.receivedAt,
        balanceAmount: Math.max(Number(item.amount || 0) - Number(item.paidAmount || 0), 0),
      })),
    )
    .sort((a, b) => new Date(b.paidAt || 0) - new Date(a.paidAt || 0));
  const visibleBillingRows = showingPaymentHistory ? paymentHistoryRows : selectedBillingItems;
  const taskCountLabel = (count) => (count ? `${count} ${count === 1 ? "task" : "tasks"}` : "No tasks yet");

  // Task list for one selected service (compliance or notice): mobile cards + desktop table.
  const renderServiceTasks = (service, rows, kind) => (
    <ServiceDetailCard>
      <div className="detail-head">
        <div>
          <h4>{service}</h4>
          <p>
            {rows.length
              ? `${rows.length} ${rows.length === 1 ? "task" : "tasks"} · click a row to see its history`
              : `No ${kind === "Notice" ? "notice " : ""}tasks assigned yet`}
          </p>
        </div>
        <AddTaskBtn type="button" onClick={() => openTaskForm(service, kind === "Notice" ? "Notice" : undefined)}>
          + Assign Task
        </AddTaskBtn>
      </div>
      {rows.length === 0 ? (
        <div className="detail-empty">
          <b>Nothing to track yet</b>
          Assign a task for {service} to start tracking it here.
        </div>
      ) : (
        <div className="detail-body">
          <MobileServiceTasks>
            {rows.map((task) => (
              <MobileTaskCard key={`mobile-${task.id}`}>
                <TaskStatusTracker status={task.workStatus} />
                {taskMetricRows(task).map((row) => (
                  <MobileTaskMetric
                    key={`${task.id}-${row.label}`}
                    type="button"
                    onClick={(event) => {
                      if (row.reassign) {
                        event.stopPropagation();
                        openReassignTask(task);
                      } else {
                        setSelectedTaskHistory(task);
                      }
                    }}
                  >
                    <FontAwesomeIcon icon={row.icon} />
                    <div>
                      <span>{row.label}</span>
                      {row.badge ? <Badge $status={row.value}>{row.value}</Badge> : <strong>{row.value}</strong>}
                    </div>
                  </MobileTaskMetric>
                ))}
              </MobileTaskCard>
            ))}
          </MobileServiceTasks>
          <ModernTableWrap>
            <ModernTable>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Assigned</th>
                  <th>Due</th>
                  <th>Assigned to</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Last comment</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((task) => {
                  const lastComment = task.comments?.length ? task.comments[task.comments.length - 1] : null;
                  const overdue = isTaskOverdue(task);
                  const assignee = task.assignedTo?.name || task.assignedTo?.email || "";
                  return (
                    <tr key={task.id} className="clickable" onClick={() => setSelectedTaskHistory(task)} title="View task history">
                      <td>
                        <span className="strong">{task.service}</span>
                        {task.description && task.description !== "-" && task.description !== task.service && (
                          <span className="sub" title={task.description}>{task.description}</span>
                        )}
                      </td>
                      <td>
                        <DateCell>{niceDate(task.createdAt) || <span className="muted">—</span>}</DateCell>
                      </td>
                      <td>
                        {task.dueDate ? (
                          <DateCell $overdue={overdue}>
                            {niceDate(task.dueDate)}
                            {overdue && <small>Overdue</small>}
                          </DateCell>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        {task.needsReassignment ? (
                          <RowActions style={{ justifyContent: "flex-start" }}>
                            <button
                              type="button"
                              className="ghost"
                              onClick={(event) => {
                                event.stopPropagation();
                                openReassignTask(task);
                              }}
                            >
                              Reassign
                            </button>
                          </RowActions>
                        ) : assignee ? (
                          <Assignee>
                            <i>{personInitials(assignee)}</i>
                            {assignee}
                          </Assignee>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        {task.workPreference && task.workPreference !== "-" ? (
                          <PriorityPill $level={task.workPreference}>{task.workPreference}</PriorityPill>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        <Badge $status={task.workStatus}>{task.workStatus}</Badge>
                      </td>
                      <td>
                        {lastComment?.text ? (
                          <span className="comment" title={lastComment.text}>{lastComment.text}</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </ModernTable>
          </ModernTableWrap>
        </div>
      )}
    </ServiceDetailCard>
  );

  const createMonthlyDataReminder = async () => {
    setSavingTask(true);
    const res = await api.post(`/tasks/clients/${id}/monthly-data-reminder`, {});
    setSavingTask(false);
    if (res.success) {
      toast.success(
        res.alreadyExists
          ? "Monthly data request reminder already exists"
          : "Monthly data request reminder created",
      );
      loadClientTasks();
    } else {
      toast.error(res.message || "Unable to create monthly reminder");
    }
  };
  const taskHistoryRows = selectedTaskHistory
    ? [
        {
          date: selectedTaskHistory.createdAt,
          action: "Task Assigned",
          status: selectedTaskHistory.workStatus,
          by:
            selectedTaskHistory.assignedBy?.name ||
            selectedTaskHistory.assignedBy?.email ||
            "-",
          comment: selectedTaskHistory.description || "-",
        },
        ...(selectedTaskHistory.comments || []).map((comment, index) => ({
          date: comment.createdAt,
          action: index === 0 ? "Initial Comment" : "Status Updated",
          status: comment.status || "-",
          by: comment.authorName || "-",
          comment: comment.text || "-",
        })),
      ]
    : [];

  // Profile-only Active / Inactive switch; saves just the status.
  const toggleClientStatus = async (target, nextStatus) => {
    const previous = target.status;
    setStatusSaving(true);
    setClient((prev) => (prev ? { ...prev, status: nextStatus } : prev));
    setForm((prev) => ({ ...prev, status: nextStatus }));
    const res = await api.patch(`/clients/${target.id}/status`, { status: nextStatus });
    setStatusSaving(false);
    if (!res?.success) {
      setClient((prev) => (prev ? { ...prev, status: previous } : prev));
      setForm((prev) => ({ ...prev, status: previous }));
      toast.error(res?.message || "Unable to update client status");
      return;
    }
    toast.success(`${uppercaseCompany(target.companyName) || target.name} marked as ${nextStatus}`);
  };

  if (loading) {
    return (
      <DetailShell>
        <BackLink to="/admin/clients">
          <FontAwesomeIcon icon={faArrowLeft} />
          Back to clients
        </BackLink>
        <Panel>
          <Skeleton />
        </Panel>
      </DetailShell>
    );
  }

  if (!client) {
    return (
      <DetailShell>
        <BackLink to="/admin/clients">
          <FontAwesomeIcon icon={faArrowLeft} />
          Back to clients
        </BackLink>
        <Empty>
          <p>Client not found</p>
        </Empty>
      </DetailShell>
    );
  }

  return (
    <DetailShell>
      <BackLink to="/admin/clients">
        <FontAwesomeIcon icon={faArrowLeft} />
        Back to clients
      </BackLink>
      <PageHeader>
        <div>
          <h2>{uppercaseCompany(client.companyName) || client.name}</h2>
          <p>
            {client.name || "-"} {clientPhone(client) ? ` | ${clientPhone(client)}` : ""}
          </p>
        </div>
        {canEditClient ? (
          <ClientStatusSwitch client={client} saving={statusSaving} onToggle={toggleClientStatus} />
        ) : (
          <Badge $status={client.status}>{client.status}</Badge>
        )}
      </PageHeader>

      <Tabs>
        {[
          ["profile", "Client Profile"],
          ["services", "Services"],
          ["billing", "Billing & Payments"],
        ].map(([key, label]) => (
          <TabButton
            key={key}
            $active={activeTab === key}
            type="button"
            onClick={() => setActiveTab(key)}
          >
            {label}
          </TabButton>
        ))}
      </Tabs>

      {activeTab === "profile" && (
        <Panel>
          {editingProfile ? (
            <form onSubmit={saveProfile}>
              <ProfileGrid>
                <Field>
                  Name
                  <input
                    required
                    placeholder="Rahul Mehta"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </Field>
                <Field>
                  Company Name
                  <input
                    placeholder="Mehta Traders Pvt Ltd"
                    value={form.companyName}
                    onChange={(e) =>
                      setForm({ ...form, companyName: uppercaseCompany(e.target.value) })
                    }
                  />
                </Field>
                <Field>
                  Client Type
                  <select
                    value={form.clientType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        clientType: e.target.value,
                        partners: partnerList(form.partners),
                      })
                    }
                  >
                    {[
                      "Individual",
                      "Proprietorship",
                      "Partnership",
                      "LLP",
                      "Company",
                      "Trust",
                      "Other",
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </Field>
                {form.clientType !== "Partnership" && (
                  <>
                    <Field>
                      Phone Number
                      <input
                        placeholder="+91 98765 43210"
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: e.target.value })
                        }
                      />
                    </Field>
                    <Field>
                      Email
                      <input
                        type="email"
                        placeholder="rahul.mehta@example.com"
                        value={form.email}
                        onChange={(e) =>
                          setForm({ ...form, email: e.target.value })
                        }
                      />
                    </Field>
                  </>
                )}
                <Field>
                  PAN Number
                  <input
                    placeholder="ABCDE1234F"
                    value={form.pan}
                    onChange={(e) =>
                      setForm({ ...form, pan: e.target.value.toUpperCase() })
                    }
                  />
                </Field>
                <Field>
                  GST Number
                  <input
                    placeholder="07ABCDE1234F1Z5"
                    value={form.gstin}
                    onChange={(e) =>
                      setForm({ ...form, gstin: e.target.value.toUpperCase() })
                    }
                  />
                </Field>
                <Field>
                  Service
                  <input
                    placeholder="GST, Income Tax, Audit..."
                    value={form.service}
                    onChange={(e) =>
                      setForm({ ...form, service: e.target.value })
                    }
                  />
                </Field>
                <Field>
                  Return Frequency
                  <select
                    value={form.returnFrequency}
                    onChange={(e) =>
                      setForm({ ...form, returnFrequency: e.target.value })
                    }
                  >
                    {returnFrequencyOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field>
                  Status
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    {["Active", "Inactive"].map(
                      (item) => (
                        <option key={item}>{item}</option>
                      ),
                    )}
                  </select>
                </Field>
                {form.clientType !== "Partnership" && (
                  <Field>
                    Contact Person
                    <input
                      placeholder="Priya Mehta"
                      value={form.contactPerson}
                      onChange={(e) =>
                        setForm({ ...form, contactPerson: e.target.value })
                      }
                    />
                  </Field>
                )}
                <PartnershipFields form={form} setForm={setForm} />
                {form.clientType !== "Partnership" && (
                  <FullField>
                    Address
                    <textarea
                      placeholder="123 MG Road, Connaught Place, New Delhi"
                      value={form.address}
                      onChange={(e) =>
                        setForm({ ...form, address: e.target.value })
                      }
                    />
                  </FullField>
                )}
                <FullField>
                  Notes
                  <textarea
                    placeholder="Monthly GST filing and annual income tax return"
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                  />
                </FullField>
              </ProfileGrid>
              <ModalActions>
                <SecondaryBtn
                  type="button"
                  onClick={() => {
                    setForm(clientToForm(client));
                    setEditingProfile(false);
                  }}
                >
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={saving} type="submit">
                  {saving ? "Saving..." : "Save Changes"}
                </PrimaryBtn>
              </ModalActions>
            </form>
          ) : (
            <>
              <ProfileGrid $view>
                {[
                  ["Name", client.name],
                  ["Company", uppercaseCompany(client.companyName)],
                  ["Phone", clientPhone(client)],
                  ["Email", clientEmail(client)],
                  ["PAN", client.pan],
                  ["GST", client.gstin],
                  ["Client Type", client.clientType],
                  ["Service", client.service],
                  ["Return Frequency", returnFrequencyLabel(client.returnFrequency)],
                  ["Contact Person", client.contactPerson],
                  ["Address", client.clientType === "Partnership" ? clientAddress(client) : client.address],
                  ["Notes", client.notes],
                ].map(([label, value]) => (
                  <InfoItem
                    key={label}
                    $full={label === "Notes"}
                    $note={label === "Notes"}
                  >
                    <strong>{label}</strong>
                    <span>{value || "-"}</span>
                  </InfoItem>
                ))}
              </ProfileGrid>
              {client.clientType === "Partnership" && (
                <PartnerSection style={{ marginTop: 16 }}>
                  <h4>Partner Details</h4>
                  <PartnerGrid>
                    {partnerList(client.partners).filter((partner) => partner.name || partner.phone || partner.email || partner.address).map((partner, index) => (
                      <PartnerCard key={index}>
                        {[
                          [`Partner ${index + 1} Name`, partner.name],
                          ["Mobile", partner.phone],
                          ["Email", partner.email],
                          ["Address", partner.address],
                        ].map(([label, value]) => (
                          <InfoItem key={label} $full={label === "Address"}>
                            <strong>{label}</strong>
                            <span>{value || "-"}</span>
                          </InfoItem>
                        ))}
                      </PartnerCard>
                    ))}
                  </PartnerGrid>
                </PartnerSection>
              )}
              {canEditClient && (
                <ModalActions>
                  <ProfileEditBtn
                    type="button"
                    onClick={() => setEditingProfile(true)}
                  >
                    <FontAwesomeIcon icon={faPen} />
                    Edit Profile
                  </ProfileEditBtn>
                </ModalActions>
              )}
            </>
          )}
        </Panel>
      )}

      {activeTab === "services" && (
        <Panel>
          {showMonthlyDataReminderOption && (
            <TabSection>
              <ReminderCallout>
                <span className="icon">
                  <FontAwesomeIcon icon={faEnvelope} />
                </span>
                <div className="text">
                  <h4>Monthly Return Reminder</h4>
                  <p>
                    Create a repeating 1st-of-month reminder to email the client for bank statement,
                    sales data and expenses data.
                  </p>
                </div>
                <button type="button" disabled={savingTask} onClick={createMonthlyDataReminder}>
                  Request Bank Statement, Sales Data &amp; Expenses
                </button>
              </ReminderCallout>
            </TabSection>
          )}

          <TabSection>
            <SectionHead>
              <div className="title">
                <span className="icon">
                  <FontAwesomeIcon icon={faClipboardCheck} />
                </span>
                <div>
                  <h3>Compliance</h3>
                  <p>Pick a service to see its tasks or assign a new one.</p>
                </div>
              </div>
            </SectionHead>
            <ServiceTileGrid>
              {complianceOptionsFor(client).map((item) => {
                const isGstGroup =
                  item.label === "GST Return" && gstReturnServices.includes(selectedComplianceService);
                const active = selectedComplianceService === item.label || isGstGroup;
                const count =
                  item.label === "GST Return"
                    ? gstReturnServices.reduce((sum, label) => sum + serviceTaskRows(label, "Compliance").length, 0)
                    : serviceTaskRows(item.label, "Compliance").length;
                return (
                  <ServiceTile
                    key={item.label}
                    $active={active}
                    $busy={count > 0}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedComplianceService(item.label)}
                  >
                    <span className="icon">
                      <FontAwesomeIcon icon={item.icon} />
                    </span>
                    <span className="text">
                      <span className="name">{item.label}</span>
                      <span className="count">{taskCountLabel(count)}</span>
                    </span>
                  </ServiceTile>
                );
              })}
            </ServiceTileGrid>
            {gstReturnServices.includes(selectedComplianceService) && (
              <GstTypeBar role="tablist" aria-label="GST return type">
                <span>GST return type</span>
                <div>
                  {gstReturnTypes.map((type) => (
                    <GstTypeButton
                      key={type.label}
                      type="button"
                      role="tab"
                      aria-selected={selectedComplianceService === type.label}
                      $active={selectedComplianceService === type.label}
                      onClick={() => setSelectedComplianceService(type.label)}
                    >
                      <strong>{type.title}</strong>
                      <small>{type.hint}</small>
                    </GstTypeButton>
                  ))}
                </div>
              </GstTypeBar>
            )}
            {selectedComplianceService &&
              renderServiceTasks(selectedComplianceService, selectedServiceTasks, "Compliance")}
          </TabSection>

          <TabSection>
            <SectionHead $tone="notice">
              <div className="title">
                <span className="icon">
                  <FontAwesomeIcon icon={faTriangleExclamation} />
                </span>
                <div>
                  <h3>Notices</h3>
                  <p>Track replies to department notices received by this client.</p>
                </div>
              </div>
            </SectionHead>
            <ServiceTileGrid>
              {noticeOptions.map((item) => {
                const active = selectedNoticeService === item.label;
                const count = serviceTaskRows(item.label, "Notice").length;
                return (
                  <ServiceTile
                    key={item.label}
                    $active={active}
                    $busy={count > 0}
                    $tone="notice"
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedNoticeService(item.label)}
                  >
                    <span className="icon">
                      <FontAwesomeIcon icon={item.icon} />
                    </span>
                    <span className="text">
                      <span className="name">{item.label}</span>
                      <span className="count">{taskCountLabel(count)}</span>
                    </span>
                  </ServiceTile>
                );
              })}
            </ServiceTileGrid>
            {selectedNoticeService &&
              renderServiceTasks(selectedNoticeService, selectedNoticeTasks, "Notice")}
          </TabSection>
        </Panel>
      )}
      {activeTab === "billing" && (
        <Panel>
          <MobileBillingSummaryGrid>
            {billingOptions.map((item) => (
              <MobileBillingCard
                key={item.key}
                $active={selectedBillingStatus === item.key}
                type="button"
                onClick={() => {
                  setSelectedBillingStatus(item.key);
                  setSelectedInvoiceItemIds([]);
                }}
              >
                <FontAwesomeIcon icon={item.icon} />
                <span>
                  {item.label}
                  <strong>{billingCounts[item.key] || 0}</strong>
                </span>
              </MobileBillingCard>
            ))}
          </MobileBillingSummaryGrid>
          <BillingStatGrid>
            {billingOptions.map((item) => {
              const tone = billingTones[item.key];
              const amount = billingAmounts[item.key];
              return (
                <BillingStatCard
                  key={item.key}
                  type="button"
                  $tone={tone}
                  $active={selectedBillingStatus === item.key}
                  aria-pressed={selectedBillingStatus === item.key}
                  onClick={() => {
                    setSelectedBillingStatus(item.key);
                    setSelectedInvoiceItemIds([]);
                  }}
                >
                  <span className="icon">
                    <FontAwesomeIcon icon={item.icon} />
                  </span>
                  <span className="label">{item.label}</span>
                  <span className="value">
                    <strong>{billingCounts[item.key] || 0}</strong>
                    <small>{amount}</small>
                  </span>
                </BillingStatCard>
              );
            })}
          </BillingStatGrid>
          <SectionHead>
            <div className="title">
              <span className="icon">
                <FontAwesomeIcon icon={selectedBillingOption?.icon || faReceipt} />
              </span>
              <div>
                <h3>{selectedBillingOption?.label || "Billing"}</h3>
                <p>Completed tasks move here automatically, then flow through invoice and payment tracking.</p>
              </div>
            </div>
            <RowActions>
              <button type="button" className="ghost" onClick={() => setBillingServicePickerOpen(true)}>
                + Create Invoice Items
              </button>
              {selectedBillingStatus === "INVOICE_TO_BE_RAISED" && selectedInvoiceItemIds.length > 0 && (
                <button type="button" className="primary" onClick={openBulkInvoiceForm}>
                  Raise Selected ({selectedInvoiceItemIds.length})
                </button>
              )}
            </RowActions>
          </SectionHead>
          {visibleBillingRows.length === 0 ? (
            <BillingTableCard>
              <ServiceDetailCard style={{ margin: 0, border: 0 }}>
                <div className="detail-empty">
                  <b>No records in {selectedBillingOption?.label || "this section"}</b>
                  {selectedBillingStatus === "INVOICE_TO_BE_RAISED"
                    ? "Completed tasks will appear here, ready to be invoiced."
                    : "Records will appear here as invoices move through billing."}
                </div>
              </ServiceDetailCard>
            </BillingTableCard>
          ) : (
            <BillingTableCard>
            <MobileBillingRows>
              {visibleBillingRows.map((item) => (
                <MobileInvoiceCard key={`mobile-${item.id}`}>
                  <MobileInvoiceHead>
                    <FontAwesomeIcon icon={selectedBillingOption?.icon || faReceipt} />
                    <div>
                      <h4>
                        {item.services?.length > 1 ? item.service : item.service}
                      </h4>
                      <p>{item.taskType || "-"}</p>
                    </div>
                  </MobileInvoiceHead>
                  <MobileInvoiceMeta>
                    <MobileInvoiceLine>
                      <span>{showingPaymentHistory ? "Payment Date" : "Completed Date"}</span>
                      <strong>
                        {formatDate(
                          showingPaymentHistory
                            ? item.paidAt
                            : item.task?.completedAt || item.createdAt,
                        )}
                      </strong>
                    </MobileInvoiceLine>
                    <MobileInvoiceLine>
                      <span>Amount</span>
                      <strong>{item.amount ? formatCurrency(item.amount) : "-"}</strong>
                    </MobileInvoiceLine>
                    <MobileInvoiceLine>
                      <span>{showingPaymentHistory ? "Amount Paid" : "Paid"}</span>
                      <strong>{item.paidAmount ? formatCurrency(item.paidAmount) : "-"}</strong>
                    </MobileInvoiceLine>
                    {!showingPaymentHistory && (
                      <MobileInvoiceLine>
                        <span>Balance</span>
                        <strong>{item.balanceAmount ? formatCurrency(item.balanceAmount) : "-"}</strong>
                      </MobileInvoiceLine>
                    )}
                    <MobileInvoiceLine>
                      <span>Invoice No.</span>
                      <strong>{item.invoiceNumber || "-"}</strong>
                    </MobileInvoiceLine>
                    <MobileInvoiceLine>
                      <span>Status Date</span>
                      <strong>
                        {formatDate(
                          item.paidAt ||
                            item.paymentPendingAt ||
                            item.invoiceRaisedAt ||
                            item.createdAt,
                        )}
                      </strong>
                    </MobileInvoiceLine>
                  </MobileInvoiceMeta>
                  {!showingPaymentHistory && (
                    <>
                      {item.status === "INVOICE_TO_BE_RAISED" && (
                        <MobileFullBtn type="button" onClick={() => openInvoiceForm(item)}>
                          Raise Invoice
                        </MobileFullBtn>
                      )}
                      {showingInvoicesRaised && item.invoiceRaisedAt && (
                        <ActionGroup>
                          <SecondaryBtn type="button" onClick={() => openInvoiceForm(item)}>
                            Edit Invoice
                          </SecondaryBtn>
                          <IconAction
                            aria-label={`Delete invoice for ${item.service}`}
                            disabled={savingBilling}
                            title="Delete invoice"
                            type="button"
                            onClick={() => setDeleteInvoiceItem(item)}
                          >
                            <FontAwesomeIcon icon={faTrashCan} />
                          </IconAction>
                        </ActionGroup>
                      )}
                      {item.status === "INVOICE_RAISED" && (
                        <MobileFullBtn
                          disabled={savingBilling}
                          type="button"
                          onClick={() => markPaymentPending(item)}
                        >
                          Payment Pending
                        </MobileFullBtn>
                      )}
                      {item.status === "PAYMENT_PENDING" && (
                        <MobileFullBtn
                          disabled={savingBilling}
                          type="button"
                          onClick={() => openPaymentForm(item)}
                        >
                          Record Payment
                        </MobileFullBtn>
                      )}
                    </>
                  )}
                </MobileInvoiceCard>
              ))}
            </MobileBillingRows>
            <ModernTableWrap>
              <ModernTable $min="980px">
                <thead>
                  <tr>
                    {selectedBillingStatus === "INVOICE_TO_BE_RAISED" && (
                      <th style={{ width: 36 }}>
                        <input
                          aria-label="Select all invoice items"
                          checked={
                            selectedBillingItems.length > 0 &&
                            selectedBillingItems.every((item) => selectedInvoiceItemIds.includes(item.id))
                          }
                          type="checkbox"
                          onChange={(e) =>
                            setSelectedInvoiceItemIds(
                              e.target.checked ? selectedBillingItems.map((item) => item.id) : [],
                            )
                          }
                        />
                      </th>
                    )}
                    <th>Service</th>
                    <th>{showingPaymentHistory ? "Payment date" : "Completed"}</th>
                    <th>Invoice no.</th>
                    <th className="num">Amount</th>
                    <th className="num">{showingPaymentHistory ? "Amount paid" : "Paid"}</th>
                    {!showingPaymentHistory && <th className="num">Balance</th>}
                    {showingInvoicesRaised && <th>Status</th>}
                    {!showingPaymentHistory && <th>Status date</th>}
                    {!showingPaymentHistory && <th className="num">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibleBillingRows.map((item) => {
                    const balance = Number(item.balanceAmount ?? Math.max(Number(item.amount || 0) - Number(item.paidAmount || 0), 0));
                    return (
                      <tr key={item.id}>
                        {selectedBillingStatus === "INVOICE_TO_BE_RAISED" && (
                          <td>
                            <input
                              aria-label={`Select ${item.service}`}
                              checked={selectedInvoiceItemIds.includes(item.id)}
                              type="checkbox"
                              onChange={() => toggleInvoiceItem(item.id)}
                            />
                          </td>
                        )}
                        <td>
                          {item.services?.length > 1 ? (
                            <TextAction type="button" onClick={() => setGroupedInvoice(item)}>
                              {item.service}
                            </TextAction>
                          ) : (
                            <span className="strong">{item.service}</span>
                          )}
                          <span className="sub">
                            {item.services?.length > 1 ? `${item.services.length} services · ` : ""}
                            {item.taskType || "Compliance"}
                          </span>
                        </td>
                        <td>
                          <DateCell>
                            {niceDate(showingPaymentHistory ? item.paidAt : item.task?.completedAt || item.createdAt) || (
                              <span className="muted">—</span>
                            )}
                          </DateCell>
                        </td>
                        <td>{item.invoiceNumber ? <InvoiceChip>{item.invoiceNumber}</InvoiceChip> : <span className="muted">—</span>}</td>
                        <td className="num">
                          {item.amount ? <span className="strong">{formatCurrency(item.amount)}</span> : <span className="muted">—</span>}
                        </td>
                        <td className="num">
                          {item.paidAmount ? (
                            <span style={{ color: "#2f7a52" }}>{formatCurrency(item.paidAmount)}</span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        {!showingPaymentHistory && (
                          <td className="num">
                            {balance > 0 ? (
                              <span style={{ color: "#c2410c" }}>{formatCurrency(balance)}</span>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>
                        )}
                        {showingInvoicesRaised && (
                          <td>
                            <BillingStatusPill $status={item.status}>
                              {item.status === "PAID"
                                ? "Paid"
                                : item.status === "PAYMENT_PENDING"
                                  ? "Payment pending"
                                  : "Invoice raised"}
                            </BillingStatusPill>
                          </td>
                        )}
                        {!showingPaymentHistory && (
                          <td>
                            <DateCell>
                              {niceDate(item.paidAt || item.paymentPendingAt || item.invoiceRaisedAt || item.createdAt)}
                            </DateCell>
                          </td>
                        )}
                        {!showingPaymentHistory && (
                          <td>
                            <RowActions>
                              {item.status === "INVOICE_TO_BE_RAISED" && (
                                <button type="button" className="primary" onClick={() => openInvoiceForm(item)}>
                                  Raise Invoice
                                </button>
                              )}
                              {showingInvoicesRaised && item.invoiceRaisedAt && (
                                <>
                                  <button type="button" className="ghost" onClick={() => openInvoiceForm(item)}>
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="danger"
                                    aria-label={`Delete invoice for ${item.service}`}
                                    title="Delete invoice"
                                    disabled={savingBilling}
                                    onClick={() => setDeleteInvoiceItem(item)}
                                  >
                                    <FontAwesomeIcon icon={faTrashCan} />
                                  </button>
                                </>
                              )}
                              {item.status === "INVOICE_RAISED" && (
                                <button
                                  type="button"
                                  className="primary"
                                  disabled={savingBilling}
                                  onClick={() => markPaymentPending(item)}
                                >
                                  Mark Payment Pending
                                </button>
                              )}
                              {item.status === "PAYMENT_PENDING" && (
                                <button
                                  type="button"
                                  className="primary"
                                  disabled={savingBilling}
                                  onClick={() => openPaymentForm(item)}
                                >
                                  Record Payment
                                </button>
                              )}
                            </RowActions>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </ModernTable>
            </ModernTableWrap>
            </BillingTableCard>
          )}
        </Panel>
      )}

      {billingServicePickerOpen && (
        <ModalOverlay onClick={() => setBillingServicePickerOpen(false)}>
          <Modal onSubmit={createInvoiceItems} onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Create Invoice Items</h3>
              <button type="button" onClick={() => setBillingServicePickerOpen(false)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <FullField>
                <CompactGroup>
                  <h4>Compliance</h4>
                  <CompactCheckGrid>
                  {invoiceServiceOptions
                    .filter((item) => item.taskType === "Compliance")
                    .filter((item) => !item.companyOnly || isCompanyClient(client))
                    .map((item) => {
                      const checked = selectedInvoiceServices.some(
                        (selected) => selected.service === item.service && selected.taskType === item.taskType,
                      );
                      return (
                        <CompactCheck
                          $checked={checked}
                          key={`${item.taskType}-${item.service}`}
                        >
                          <input checked={checked} type="checkbox" onChange={() => toggleInvoiceService(item)} />
                          <FontAwesomeIcon icon={item.icon} />
                          <span>{item.service}</span>
                        </CompactCheck>
                      );
                    })}
                  </CompactCheckGrid>
                </CompactGroup>
              </FullField>
              <FullField>
                <CompactGroup>
                  <h4>Notices</h4>
                  <CompactCheckGrid>
                  {invoiceServiceOptions
                    .filter((item) => item.taskType === "Notice")
                    .map((item) => {
                      const checked = selectedInvoiceServices.some(
                        (selected) => selected.service === item.service && selected.taskType === item.taskType,
                      );
                      return (
                        <CompactCheck
                          $checked={checked}
                          key={`${item.taskType}-${item.service}`}
                        >
                          <input checked={checked} type="checkbox" onChange={() => toggleInvoiceService(item)} />
                          <FontAwesomeIcon icon={item.icon} />
                          <span>{item.service}</span>
                        </CompactCheck>
                      );
                    })}
                  </CompactCheckGrid>
                </CompactGroup>
              </FullField>
              <Hint style={{ gridColumn: "1/-1", margin: 0 }}>
                Selected services will appear under Invoices to be Raised.
              </Hint>
              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setBillingServicePickerOpen(false)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={savingBilling} type="submit">
                  {savingBilling ? "Creating..." : `Create ${selectedInvoiceServices.length || ""} Item${selectedInvoiceServices.length === 1 ? "" : "s"}`}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}

      {groupedInvoice && (
        <ModalOverlay onClick={() => setGroupedInvoice(null)}>
          <Modal as="div" onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Invoice Services</h3>
              <button type="button" onClick={() => setGroupedInvoice(null)}>
                ✕
              </button>
            </ModalHeader>
            <HistoryBody>
              <HistoryGrid>
                <HistoryItem>
                  <strong>Invoice Amount</strong>
                  {formatCurrency(groupedInvoice.amount)}
                </HistoryItem>
                <HistoryItem>
                  <strong>Invoice Number</strong>
                  {groupedInvoice.invoiceNumber || "-"}
                </HistoryItem>
              </HistoryGrid>
              <TableWrap>
                <TaskTable>
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(groupedInvoice.services || []).map((item, index) => (
                      <tr key={`${item.service}-${index}`}>
                        <td style={{ fontWeight: 700 }}>{item.service}</td>
                        <td>{item.taskType || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </TaskTable>
              </TableWrap>
            </HistoryBody>
          </Modal>
        </ModalOverlay>
      )}

      {invoiceItem && (
        <ModalOverlay onClick={() => setInvoiceItem(null)}>
          <Modal onSubmit={raiseInvoice} onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>{invoiceItem.invoiceRaisedAt ? "Edit Invoice" : "Raise Invoice"}</h3>
              <button type="button" onClick={() => setInvoiceItem(null)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <FullField>
                Service
                <input readOnly value={invoiceItem.service || ""} />
              </FullField>
              {invoiceItem.bulk && (
                <FullField>
                  Selected Services
                  <textarea
                    readOnly
                    value={invoiceItem.items.map((item) => `${item.taskType || "-"} - ${item.service}`).join("\n")}
                  />
                </FullField>
              )}
              <Field>
                Invoice Amount
                <input
                  required
                  min="1"
                  step="1"
                  type="number"
                  placeholder="Enter amount"
                  value={invoiceForm.amount}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, amount: e.target.value })
                  }
                />
              </Field>
              <Field>
                Invoice Number
                <input
                  placeholder="Optional invoice number"
                  value={invoiceForm.invoiceNumber}
                  onChange={(e) =>
                    setInvoiceForm({
                      ...invoiceForm,
                      invoiceNumber: e.target.value,
                    })
                  }
                />
              </Field>
              {invoiceItem.bulk && (
                <Hint style={{ gridColumn: "1/-1", margin: 0 }}>
                  This is one invoice total for all selected services.
                </Hint>
              )}
              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setInvoiceItem(null)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={savingBilling} type="submit">
                  {savingBilling
                    ? invoiceItem.invoiceRaisedAt
                      ? "Saving..."
                      : "Raising..."
                    : invoiceItem.invoiceRaisedAt
                      ? "Save Invoice"
                      : "Raise Invoice"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}

      {paymentItem && (
        <ModalOverlay onClick={() => setPaymentItem(null)}>
          <Modal onSubmit={recordPayment} onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Record Payment</h3>
              <button type="button" onClick={() => setPaymentItem(null)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <HistoryItem>
                <strong>Invoice Amount</strong>
                {formatCurrency(paymentItem.amount)}
              </HistoryItem>
              <HistoryItem>
                <strong>Already Paid</strong>
                {formatCurrency(paymentItem.paidAmount)}
              </HistoryItem>
              <HistoryItem>
                <strong>Pending Balance</strong>
                {formatCurrency(paymentItem.balanceAmount)}
              </HistoryItem>
              <Field>
                Received Amount
                <input
                  required
                  min="1"
                  max={paymentItem.balanceAmount || paymentItem.amount || 1}
                  step="1"
                  type="number"
                  placeholder="Enter received amount"
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, amount: e.target.value })
                  }
                />
              </Field>
              <FullField>
                Payment Note
                <textarea
                  placeholder="Optional payment note"
                  value={paymentForm.note}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, note: e.target.value })
                  }
                />
              </FullField>
              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setPaymentItem(null)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={savingBilling} type="submit">
                  {savingBilling ? "Recording..." : "Record Payment"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}

      {deleteInvoiceItem && (
        <ConfirmDialog
          title="Delete invoice?"
          message="This will remove the raised invoice and all payments recorded against it. The service will move back to Invoices to be Raised."
          confirmLabel={savingBilling ? "Deleting..." : "Delete"}
          onCancel={() => setDeleteInvoiceItem(null)}
          onConfirm={deleteRaisedInvoice}
        />
      )}

      {selectedTaskHistory && (
        <ModalOverlay onClick={() => setSelectedTaskHistory(null)}>
          <Modal as="div" onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>{selectedTaskHistory.service} History</h3>
              <button
                type="button"
                onClick={() => setSelectedTaskHistory(null)}
              >
                ✕
              </button>
            </ModalHeader>
            <HistoryBody>
              <HistoryGrid>
                <HistoryItem>
                  <strong>Task Type</strong>
                  {selectedTaskHistory.taskType || "Compliance"}
                </HistoryItem>
                <HistoryItem>
                  <strong>Assigned Date</strong>
                  {formatDate(selectedTaskHistory.createdAt)}
                </HistoryItem>
                <HistoryItem>
                  <strong>Due Date</strong>
                  {formatDate(selectedTaskHistory.dueDate)}
                </HistoryItem>
                <HistoryItem>
                  <strong>Assigned To</strong>
                  {selectedTaskHistory.assignedTo?.name ||
                    selectedTaskHistory.assignedTo?.email ||
                    "-"}
                </HistoryItem>
                <HistoryItem>
                  <strong>Assigned By</strong>
                  {selectedTaskHistory.assignedBy?.name ||
                    selectedTaskHistory.assignedBy?.email ||
                    "-"}
                </HistoryItem>
                <HistoryItem>
                  <strong>Work Preference</strong>
                  {selectedTaskHistory.workPreference || "-"}
                </HistoryItem>
              </HistoryGrid>
              <TableWrap>
                <TaskTable>
                  <thead>
                    <tr>
                      <th>Date & Time</th>
                      <th>Action</th>
                      <th>Status</th>
                      <th>By</th>
                      <th>Comment / Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taskHistoryRows.map((row, index) => (
                      <tr key={`${row.action}-${row.date || index}`}>
                        <td>{formatDateTime(row.date)}</td>
                        <td style={{ fontWeight: 700 }}>{row.action}</td>
                        <td>
                          {row.status && row.status !== "-" ? (
                            <Badge $status={row.status}>{row.status}</Badge>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td>{row.by}</td>
                        <td>{row.comment}</td>
                      </tr>
                    ))}
                  </tbody>
                </TaskTable>
              </TableWrap>
            </HistoryBody>
          </Modal>
        </ModalOverlay>
      )}

      {selectedService && (
        <ModalOverlay onClick={() => setSelectedService(null)}>
          <Modal
            onSubmit={createComplianceTask}
            onClick={(e) => e.stopPropagation()}
          >
            <ModalHeader>
              <h3>Assign {selectedService}</h3>
              <button type="button" onClick={() => setSelectedService(null)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <Field>
                Due Date
                <input
                  required
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, dueDate: e.target.value })
                  }
                />
              </Field>
              <Field>
                Assign
                <select
                  required
                  value={taskForm.assignedTo}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, assignedTo: e.target.value })
                  }
                >
                  <option value="">Select employee</option>
                  {assignableEmployees.length === 0 && (
                    <option disabled value="">
                      No eligible employees
                    </option>
                  )}
                  {assignableEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name || employee.email}
                    </option>
                  ))}
                </select>
              </Field>
              <Field>
                Work Status
                <select
                  value={taskForm.workStatus}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, workStatus: e.target.value })
                  }
                >
                  {[
                    "Pending",
                    "In Progress",
                    "Waiting for Client",
                    "Completed",
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <Field>
                Work Preference
                <select
                  value={taskForm.workPreference}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      workPreference: e.target.value,
                    })
                  }
                >
                  {["Low", "Medium", "High", "Urgent"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <FullField>
                Repeat
                <select
                  value={taskForm.recurrenceFrequency}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, recurrenceFrequency: e.target.value })
                  }
                >
                  <option value="NONE">Just this month</option>
                  <option value="MONTHLY">Repeat every month</option>
                  <option value="QUARTERLY">Quarterly repeat</option>
                  <option value="YEARLY">Yearly repeat</option>
                </select>
              </FullField>
              <FullField>
                Description
                <textarea
                  required
                  placeholder="Write what the employee needs to do for this task"
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, description: e.target.value })
                  }
                />
              </FullField>
              <FullField>
                Initial Comment
                <textarea
                  placeholder="Optional note for the assigned employee"
                  value={taskForm.comment}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, comment: e.target.value })
                  }
                />
              </FullField>
              <ModalActions>
                <SecondaryBtn
                  type="button"
                  onClick={() => setSelectedService(null)}
                >
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={savingTask} type="submit">
                  {savingTask ? "Assigning..." : "Assign Task"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}

      {reassignTask && (
        <ModalOverlay onClick={() => setReassignTask(null)}>
          <Modal onSubmit={submitReassignTask} onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>Reassign {reassignTask.service}</h3>
              <button type="button" onClick={() => setReassignTask(null)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody>
              <FullField>
                Employee
                <select
                  required
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                >
                  <option value="">Select active employee</option>
                  {assignableEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name || employee.email}
                    </option>
                  ))}
                </select>
              </FullField>
              <Hint style={{ gridColumn: "1/-1", margin: 0 }}>
                The original assignee is inactive, so this monthly task needs an active employee.
              </Hint>
              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setReassignTask(null)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={savingTask} type="submit">
                  {savingTask ? "Reassigning..." : "Reassign Task"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}
    </DetailShell>
  );
}

export default function ClientManagement() {
  const { admin } = useAuth();
  const navigate = useNavigate();
  const { id: clientId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const canCreateClient =
    ["SUPER_ADMIN", "ADMIN"].includes(admin?.role) ||
    hasPermission(admin, "clients.create");
  const canEditClient =
    ["SUPER_ADMIN", "ADMIN"].includes(admin?.role) ||
    hasPermission(admin, "clients.edit");
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    totalClients: 0,
    invoicesRaisedCount: 0,
    pendingInvoicesCount: 0,
    paymentPendingAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const billingFilter = searchParams.get("billing") || "";
  // "Payment Pending" and "Pending Invoices" list the same clients; separate URL values
  // keep only the card that was clicked highlighted.
  const serverBillingFilter = billingFilter === "PENDING_AMOUNT" ? "PAYMENT_PENDING" : billingFilter;

  // Each load gets a number; only the newest one may update the list, so a slow
  // response for an older search can never replace the results of a newer one.
  const loadSeq = useRef(0);
  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    setLoading(true);
    const q = new URLSearchParams({ page: 1, limit: "all" });
    const term = search.trim();
    if (term) q.set("search", term);
    if (status !== "All") q.set("status", status);
    if (serverBillingFilter) q.set("billing", serverBillingFilter);
    const res = await api.get(`/clients?${q}`);
    if (seq !== loadSeq.current) return;
    if (res.success) {
      setClients(res.clients || []);
      setTotal(res.total);
      setSummary({
        totalClients: res.summary?.totalClients ?? res.total ?? 0,
        invoicesRaisedCount: res.summary?.invoicesRaisedCount ?? 0,
        pendingInvoicesCount: res.summary?.pendingInvoicesCount ?? 0,
        paymentPendingAmount: res.summary?.paymentPendingAmount ?? 0,
      });
    }
    setLoading(false);
  }, [serverBillingFilter, search, status]);

  // Wait for a short pause in typing; an empty search box reloads all clients at once.
  useEffect(() => {
    const timer = setTimeout(load, search.trim() ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const groupCounts = useMemo(
    () =>
      clients.reduce((acc, c) => {
        const key = c.returnFrequency || "NONE";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {}),
    [clients]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(clientToForm());
    setModalOpen(true);
  };

  const openEdit = (client) => {
    setEditing(client);
    setForm(clientToForm(client));
    setModalOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    const res = editing
      ? await api.patch(`/clients/${editing.id}`, normalizeClientForm(form))
      : await api.post("/clients", normalizeClientForm(form));
    setSaving(false);
    if (res.success) {
      toast.success(editing ? "Client updated" : "Client added");
      setModalOpen(false);
      load();
    } else {
      toast.error(res.message || "Unable to save client");
    }
  };

  if (clientId) {
    return <ClientDetail canEditClient={canEditClient} />;
  }

  const clientStats = [
    {
      label: "Total Clients",
      filter: "",
      value: summary.totalClients || total || clients.length,
      icon: faUsers,
      bg: "#eef4fb",
      color: "#0254a0",
    },
    {
      label: "Invoices Raised",
      filter: "INVOICE_RAISED",
      value: summary.invoicesRaisedCount || 0,
      icon: faFileInvoiceDollar,
      bg: "#edf6f0",
      color: "#2f7a52",
    },
    {
      label: "Pending Invoices",
      filter: "PAYMENT_PENDING",
      value: summary.pendingInvoicesCount || 0,
      icon: faFileInvoice,
      bg: "#fbf3e8",
      color: "#9a5b16",
    },
    {
      label: "Payment Pending",
      filter: "PENDING_AMOUNT",
      value: formatCurrency(summary.paymentPendingAmount || 0),
      icon: faMoneyBillWave,
      bg: "#fff7ed",
      color: "#f97316",
    },
  ];
  const applyBillingFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === billingFilter) next.delete("billing");
    else next.set("billing", value);
    setSearchParams(next);
  };
  const billingFilterLabels = {
    INVOICE_RAISED: "Showing clients with invoices raised",
    PAID: "Showing clients with paid invoices",
    PAYMENT_PENDING: "Showing clients with pending invoice balances",
    PENDING_AMOUNT: "Showing clients with payment pending",
  };

  return (
    <div>
      <MobileClientsView>
        <MobileClientsHeader>
          <h2>Clients Overview</h2>
        </MobileClientsHeader>
        {billingFilterLabels[billingFilter] && (
          <ActiveFilterNote>
            {billingFilterLabels[billingFilter]}
            <button type="button" onClick={() => applyBillingFilter("")}>Clear filter</button>
          </ActiveFilterNote>
        )}
        <MobileSearchBox>
          <FontAwesomeIcon icon={faSearch} />
          <input
            placeholder="Search company, name, type, phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
          />
          {search && (
            <button type="button" className="clear" aria-label="Clear search" onClick={() => setSearch("")}>
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </MobileSearchBox>
        <MobileControlRow>
          <MobileSelect
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
            }}
          >
            {["All", "Active", "Inactive"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </MobileSelect>
          <MobileFilterBtn type="button" onClick={load}>
            <FontAwesomeIcon icon={faFilter} />
            Filter
          </MobileFilterBtn>
          {canCreateClient && (
            <MobileAddBtn type="button" onClick={openCreate}>
              + Add Client
            </MobileAddBtn>
          )}
        </MobileControlRow>
        <ClientSummaryGrid>
          {clientStats.map((item) => (
            <StatFilterCard
              key={item.label}
              $active={item.filter === billingFilter}
              aria-pressed={item.filter === billingFilter}
              title={item.filter ? `Show ${item.label.toLowerCase()}` : "Show all clients"}
              onClick={() => applyBillingFilter(item.filter)}
            >
              <MobileStatIcon $bg={item.bg} $color={item.color}>
                <FontAwesomeIcon icon={item.icon} />
              </MobileStatIcon>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </StatFilterCard>
          ))}
        </ClientSummaryGrid>
        {loading ? (
          <MobileClientList>
            {Array.from({ length: 3 }).map((_, index) => (
              <MobileClientCard key={index}>
                <Skeleton style={{ height: 92 }} />
                <Skeleton />
                <Skeleton />
              </MobileClientCard>
            ))}
          </MobileClientList>
        ) : clients.length === 0 ? (
          <EmptyState>No clients found.</EmptyState>
        ) : (
          <MobileClientList>
            {clients.map((client, index) => {
              const showGroup =
                index === 0 ||
                (clients[index - 1]?.returnFrequency || "NONE") !==
                  (client.returnFrequency || "NONE");
              const accent =
                index % 3 === 1
                  ? { bg: "#edf3f8", color: "#2f6690" }
                  : index % 3 === 2
                    ? { bg: "#edf6f0", color: "#2f7a52" }
                    : { bg: "#eef4fb", color: "#0254a0" };
              return (
                <Fragment key={client.id}>
                  {showGroup && (
                    <ClientGroupTitle>
                      {returnFrequencyLabel(client.returnFrequency)}
                    </ClientGroupTitle>
                  )}
                  <MobileClientCard
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/admin/clients/${client.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") navigate(`/admin/clients/${client.id}`);
                    }}
                  >
                    <MobileClientTop>
                      <MobileClientLogo $tone={accent.bg} $color={accent.color}>
                        <FontAwesomeIcon icon={faBuildingColumns} />
                      </MobileClientLogo>
                      <MobileClientTitle>
                        <h3>{uppercaseCompany(client.companyName) || client.name || "Unnamed Client"}</h3>
                        <p>
                          <FontAwesomeIcon icon={faUsers} />
                          {client.name || client.companyName || "-"}
                        </p>
                      </MobileClientTitle>
                      <Badge $status={client.status}>{client.status}</Badge>
                    </MobileClientTop>
                    <MobileClientDetails>
                      <MobileClientMeta>
                        <FontAwesomeIcon icon={faPhone} />
                        <span>{clientPhone(client) || "-"}</span>
                      </MobileClientMeta>
                      <MobileClientMeta>
                        <FontAwesomeIcon icon={faEnvelope} />
                        <span>{clientEmail(client) || "-"}</span>
                      </MobileClientMeta>
                      <MobileClientMeta>
                        <FontAwesomeIcon icon={faIdCard} />
                        <span>PAN: {client.pan || "-"}</span>
                      </MobileClientMeta>
                      <MobileClientMeta>
                        <FontAwesomeIcon icon={faFileInvoice} />
                        <span>GST: {client.gstin || "-"}</span>
                      </MobileClientMeta>
                    </MobileClientDetails>
                    <MobileBillingMiniGrid>
                      <MobileBillingMini>
                        <span>Invoices Raised</span>
                        <strong>{client.invoicesRaisedCount || 0}</strong>
                      </MobileBillingMini>
                      <MobileBillingMini $pending={Number(client.pendingInvoicesCount || 0) > 0}>
                        <span>Pending Invoices</span>
                        <strong>{client.pendingInvoicesCount || 0}</strong>
                      </MobileBillingMini>
                      <MobileBillingMini $pending={Number(client.paymentPendingAmount || 0) > 0}>
                        <span>Payment Pending</span>
                        <strong>{formatCurrency(client.paymentPendingAmount || 0)}</strong>
                      </MobileBillingMini>
                    </MobileBillingMiniGrid>
                    <MobileCardActions>
                      <MobileOutlineBtn
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/admin/clients/${client.id}`);
                        }}
                      >
                        <FontAwesomeIcon icon={faEye} />
                        View
                      </MobileOutlineBtn>
                      {canEditClient && (
                        <MobileOutlineBtn
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(client);
                          }}
                        >
                          <FontAwesomeIcon icon={faPen} />
                          Edit
                        </MobileOutlineBtn>
                      )}
                    </MobileCardActions>
                  </MobileClientCard>
                </Fragment>
              );
            })}
          </MobileClientList>
        )}
      </MobileClientsView>

      <DesktopClientsView>
        <PageHeader>
          <div>
            <h2>Client Management</h2>
            <p>Add and maintain client records manually.</p>
          </div>
          {canCreateClient && (
            <PrimaryBtn onClick={openCreate}>+ Add Client</PrimaryBtn>
          )}
        </PageHeader>

        <ClientSummaryGrid>
          {clientStats.map((item) => (
            <StatFilterCard
              key={item.label}
              $active={item.filter === billingFilter}
              aria-pressed={item.filter === billingFilter}
              title={item.filter ? `Show ${item.label.toLowerCase()}` : "Show all clients"}
              onClick={() => applyBillingFilter(item.filter)}
            >
              <MobileStatIcon $bg={item.bg} $color={item.color}>
                <FontAwesomeIcon icon={item.icon} />
              </MobileStatIcon>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </StatFilterCard>
          ))}
        </ClientSummaryGrid>

        <ListToolbar>
          <SearchField>
            <FontAwesomeIcon icon={faSearch} />
            <input
              placeholder="Search name, company, type, email, phone, PAN, GST..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setSearch("")}
            />
            {search && (
              <button type="button" className="clear" aria-label="Clear search" title="Clear search" onClick={() => setSearch("")}>
                <FontAwesomeIcon icon={faXmark} />
              </button>
            )}
          </SearchField>
          <StatusTabs role="tablist" aria-label="Filter by status">
            {["All", "Active", "Inactive"].map((item) => (
              <StatusTab
                key={item}
                type="button"
                role="tab"
                aria-selected={status === item}
                $active={status === item}
                onClick={() => setStatus(item)}
              >
                {item}
              </StatusTab>
            ))}
          </StatusTabs>
          <ResultCount>
            {loading ? "Loading…" : <><b>{clients.length}</b> {clients.length === 1 ? "client" : "clients"}</>}
          </ResultCount>
        </ListToolbar>
        {billingFilterLabels[billingFilter] && (
          <ActiveFilterNote>
            {billingFilterLabels[billingFilter]}
            <button type="button" onClick={() => applyBillingFilter("")}>Clear filter</button>
          </ActiveFilterNote>
        )}

        <ClientTableCard>
          <ClientTable>
            <thead>
              <tr>
                <th>Client</th>
                <th>Contact</th>
                <th>GSTIN</th>
                <th>Status</th>
                <th className="num">Invoices</th>
                <th className="num">Payment pending</th>
                <th aria-label="Open" style={{ width: 36 }} />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j}>
                        <Skeleton />
                      </td>
                    ))}
                  </tr>
                ))
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <Empty>
                      <p>No clients found</p>
                      {canCreateClient && (
                        <PrimaryBtn onClick={openCreate}>+ Add Client</PrimaryBtn>
                      )}
                    </Empty>
                  </td>
                </tr>
              ) : (
                clients.map((client, index) => {
                  const frequency = client.returnFrequency || "NONE";
                  const showGroup =
                    index === 0 || (clients[index - 1]?.returnFrequency || "NONE") !== frequency;
                  const displayName = uppercaseCompany(client.companyName) || client.name || "Unnamed Client";
                  const contactName = client.companyName ? client.name || client.contactPerson : client.contactPerson;
                  const phone = clientPhone(client);
                  const email = clientEmail(client);
                  const pendingAmount = Number(client.paymentPendingAmount || 0);
                  const pendingInvoices = Number(client.pendingInvoicesCount || 0);
                  return (
                    <Fragment key={client.id}>
                      {showGroup && (
                        <GroupRow>
                          <td colSpan={7}>
                            {returnFrequencyLabel(client.returnFrequency)}
                            <span>{groupCounts[frequency] || 0}</span>
                          </td>
                        </GroupRow>
                      )}
                      <ClientRow
                        tabIndex={0}
                        onClick={() => navigate(`/admin/clients/${client.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") navigate(`/admin/clients/${client.id}`);
                        }}
                      >
                        <td>
                          <ClientIdentity>
                            <ClientAvatar $tone={avatarTone(client)}>{clientInitials(client)}</ClientAvatar>
                            <ClientText>
                              <strong title={displayName}>{displayName}</strong>
                              <small>
                                {[contactName, client.clientType].filter(Boolean).join(" · ") || "—"}
                              </small>
                            </ClientText>
                          </ClientIdentity>
                        </td>
                        <td>
                          <ContactLines>
                            {phone && (
                              <span>
                                <FontAwesomeIcon icon={faPhone} />
                                <em>{phone}</em>
                              </span>
                            )}
                            {email && (
                              <span className="mail" title={email}>
                                <FontAwesomeIcon icon={faEnvelope} />
                                <em>{email}</em>
                              </span>
                            )}
                            {!phone && !email && <span style={{ color: "#a3aebd" }}>—</span>}
                          </ContactLines>
                        </td>
                        <td>
                          <GstText $empty={!client.gstin}>{client.gstin || "—"}</GstText>
                        </td>
                        <td>
                          <Badge $status={client.status}>{client.status}</Badge>
                        </td>
                        <td className="num">
                          <InvoiceCounts>
                            <span className="raised">
                              {client.invoicesRaisedCount || 0}
                              <small>raised</small>
                            </span>
                            {pendingInvoices > 0 && <span className="pending">{pendingInvoices} pending</span>}
                          </InvoiceCounts>
                        </td>
                        <td className="num">
                          <AmountText $pending={pendingAmount > 0}>
                            {pendingAmount > 0 ? formatCurrency(pendingAmount) : "Nil"}
                          </AmountText>
                        </td>
                        <td>
                          <FontAwesomeIcon className="go" icon={faChevronRight} />
                        </td>
                      </ClientRow>
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </ClientTable>
        </ClientTableCard>
      </DesktopClientsView>

      {modalOpen && (
        <ModalOverlay $top onClick={() => setModalOpen(false)}>
          <Modal $wide onSubmit={handleSave} onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>{editing ? "Edit Client" : "Add Client"}</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </ModalHeader>
            <ModalBody $threeColumns>
              <Field>
                Name
                <input
                  required
                  placeholder="Rahul Mehta"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field>
                Company Name
                <input
                  placeholder="Mehta Traders Pvt Ltd"
                  value={form.companyName}
                  onChange={(e) =>
                    setForm({ ...form, companyName: uppercaseCompany(e.target.value) })
                  }
                />
              </Field>
              <Field>
                Client Type
                <select
                  value={form.clientType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      clientType: e.target.value,
                      partners: partnerList(form.partners),
                    })
                  }
                >
                  {[
                    "Individual",
                    "Proprietorship",
                    "Partnership",
                    "LLP",
                    "Company",
                    "Trust",
                    "Other",
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              {form.clientType !== "Partnership" && (
                <>
                  <Field>
                    Phone Number
                    <input
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </Field>
                  <Field>
                    Email
                    <input
                      type="email"
                      placeholder="rahul.mehta@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </Field>
                </>
              )}
              <Field>
                PAN Number
                <input
                  placeholder="ABCDE1234F"
                  value={form.pan}
                  onChange={(e) =>
                    setForm({ ...form, pan: e.target.value.toUpperCase() })
                  }
                />
              </Field>
              <Field>
                GST Number
                <input
                  placeholder="07ABCDE1234F1Z5"
                  value={form.gstin}
                  onChange={(e) =>
                    setForm({ ...form, gstin: e.target.value.toUpperCase() })
                  }
                />
              </Field>
              <Field>
                Service
                <input
                  placeholder="GST, Income Tax, Audit..."
                  value={form.service}
                  onChange={(e) =>
                    setForm({ ...form, service: e.target.value })
                  }
                />
              </Field>
              <Field>
                Return Frequency
                <select
                  value={form.returnFrequency}
                  onChange={(e) =>
                    setForm({ ...form, returnFrequency: e.target.value })
                  }
                >
                  {returnFrequencyOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field>
                Status
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {["Active", "Inactive"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              {form.clientType !== "Partnership" && (
                <Field>
                  Contact Person
                  <input
                    placeholder="Priya Mehta"
                    value={form.contactPerson}
                    onChange={(e) =>
                      setForm({ ...form, contactPerson: e.target.value })
                    }
                  />
                </Field>
              )}
              <PartnershipFields form={form} setForm={setForm} />
              {form.clientType !== "Partnership" && (
                <FullField>
                  Address
                  <textarea
                    placeholder="123 MG Road, Connaught Place, New Delhi"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                  />
                </FullField>
              )}
              <FullField>
                Notes
                <textarea
                  placeholder="Monthly GST filing and annual income tax return"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </FullField>
              <ModalActions>
                <SecondaryBtn type="button" onClick={() => setModalOpen(false)}>
                  Cancel
                </SecondaryBtn>
                <PrimaryBtn disabled={saving} type="submit">
                  {saving ? "Saving..." : "Save Client"}
                </PrimaryBtn>
              </ModalActions>
            </ModalBody>
          </Modal>
        </ModalOverlay>
      )}
    </div>
  );
}
