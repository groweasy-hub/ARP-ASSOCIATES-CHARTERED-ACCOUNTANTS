import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { roleLabel } from "../permissions";
import EnableNotifications from "./EnableNotifications";

/*
 * Admin shell modelled on the Sita Shelters workspace: a solid brand sidebar
 * grouped into titled sections and collapsible to an icon rail, a quiet
 * sticky header with breadcrumbs, and flat bordered content on an
 * off-white canvas. Colours come from adminTheme (ARP navy/blue).
 */

const SIDEBAR_WIDTH = "16.5rem";
const SIDEBAR_COLLAPSED = "4.75rem";
const COLLAPSE_KEY = "arp-admin-sidebar-collapsed";

const fadeUp = keyframes`from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}`;

const Shell = styled.div`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.canvas};
  color: ${({ theme }) => theme.colors.ink};
  font-family: ${({ theme }) => theme.typography.fontBody};

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    height: 100vh;
    overflow: hidden;
    background: ${({ theme }) => theme.colors.sidebar};
  }
`;

const Sidebar = styled.aside`
  position: fixed;
  inset: 0 auto 0 0;
  z-index: ${({ theme }) => theme.zIndex.header};
  display: flex;
  width: ${({ $collapsed }) => ($collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH)};
  flex-direction: column;
  color: ${({ theme }) => theme.colors.sidebarForeground};
  background: ${({ theme }) => theme.colors.sidebar};
  border-right: 1px solid ${({ theme }) => theme.colors.sidebarBorder};
  transition:
    width 200ms ease,
    transform 200ms ease;

  @media (max-width: ${({ theme }) => theme.breakpoints.laptop}) {
    width: ${SIDEBAR_WIDTH};
    transform: ${({ $open }) => ($open ? "translateX(0)" : "translateX(-100%)")};
    box-shadow: ${({ $open, theme }) => ($open ? theme.shadows.xl : "none")};
  }

  /* Phones: opened from the bottom bar's "More" as a drawer above the header and bar */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    z-index: ${({ theme }) => theme.zIndex.overlay + 1};
    max-width: 86vw;
    visibility: ${({ $open }) => ($open ? "visible" : "hidden")};
    transition:
      transform 200ms ease,
      visibility 200ms;
  }
`;

const Brand = styled.div`
  display: flex;
  height: 4.5rem;
  flex: 0 0 auto;
  align-items: center;
  justify-content: ${({ $collapsed }) => ($collapsed ? "center" : "flex-start")};
  gap: 0.75rem;
  padding: ${({ $collapsed }) => ($collapsed ? "0 0.75rem" : "0 1.25rem")};
  border-bottom: 1px solid ${({ theme }) => theme.colors.sidebarBorder};
`;

const BrandMark = styled.span`
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.md};
  background: #ffffff;

  img {
    width: 82%;
    height: 82%;
    object-fit: contain;
  }
`;

const BrandText = styled.div`
  min-width: 0;

  strong {
    display: block;
    overflow: hidden;
    color: ${({ theme }) => theme.colors.sidebarForeground};
    font-size: 0.9rem;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    display: block;
    margin-top: 0.2rem;
    color: ${({ theme }) => theme.colors.sidebarMuted};
    font-size: 0.6rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
`;

const Nav = styled.nav`
  min-height: 0;
  flex: 1;
  padding: 1rem 0.75rem;
  overflow-y: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Section = styled.div`
  margin-top: ${({ $first }) => ($first ? 0 : "1.25rem")};
  padding-top: ${({ $first }) => ($first ? 0 : "1rem")};
  border-top: ${({ $first, theme }) =>
    $first ? 0 : `1px solid ${theme.colors.sidebarBorder}`};
`;

const SectionTitle = styled.p`
  margin: 0 0 0.5rem;
  padding: 0 0.5rem;
  color: ${({ theme }) => theme.colors.sidebarMuted};
  font-size: 0.61rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

const NavList = styled.div`
  display: grid;
  gap: 0.125rem;
`;

const NavItem = styled(NavLink)`
  position: relative;
  display: flex;
  min-height: 2.25rem;
  align-items: center;
  justify-content: ${({ $collapsed }) => ($collapsed ? "center" : "flex-start")};
  gap: ${({ $collapsed }) => ($collapsed ? 0 : "0.75rem")};
  padding: ${({ $collapsed }) => ($collapsed ? "0 0.5rem" : "0 0.625rem")};
  border-radius: ${({ theme }) => theme.radius.sm};
  color: ${({ theme }) => theme.colors.sidebarMuted};
  font-size: 0.8rem;
  text-decoration: none;
  transition:
    color 150ms ease,
    background 150ms ease;

  &:hover {
    color: ${({ theme }) => theme.colors.sidebarForeground};
    background: ${({ theme }) => theme.colors.sidebarHover};
  }

  &.active {
    color: ${({ theme }) => theme.colors.sidebarForeground};
    background: ${({ theme }) => theme.colors.sidebarAccent};
  }

  &.active::before {
    content: "";
    position: absolute;
    inset: 0.5rem auto 0.5rem 0;
    width: 2px;
    background: ${({ theme }) => theme.colors.sidebarHighlight};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.sidebarForeground};
    outline-offset: 1px;
  }

  svg {
    width: 16px;
    height: 16px;
    flex: 0 0 auto;
    stroke-width: 1.75;
  }
`;

const NavLabel = styled.span`
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CountBadge = styled.span`
  display: inline-flex;
  min-width: 1.15rem;
  height: 1.15rem;
  align-items: center;
  justify-content: center;
  padding: 0 0.35rem;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ theme }) => theme.colors.sidebarHighlight};
  color: ${({ theme }) => theme.colors.sidebar};
  font-size: 0.62rem;
  line-height: 1;
`;

const RailDot = styled.span`
  position: absolute;
  top: 0.4rem;
  right: 0.55rem;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.sidebarHighlight};
`;

const SidebarFooter = styled.div`
  display: grid;
  flex: 0 0 auto;
  gap: 0.125rem;
  padding: 0.75rem;
  border-top: 1px solid ${({ theme }) => theme.colors.sidebarBorder};
`;

const FooterButton = styled.button`
  display: flex;
  width: 100%;
  height: 2.25rem;
  align-items: center;
  justify-content: ${({ $collapsed }) => ($collapsed ? "center" : "flex-start")};
  gap: 0.75rem;
  padding: 0 0.625rem;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: transparent;
  color: ${({ theme }) => theme.colors.sidebarMuted};
  font: inherit;
  font-size: 0.75rem;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.sidebarHover};
    color: ${({ theme }) => theme.colors.sidebarForeground};
  }

  svg {
    width: 16px;
    height: 16px;
    flex: 0 0 auto;
  }
`;

const CollapseButton = styled(FooterButton)`
  @media (max-width: ${({ theme }) => theme.breakpoints.laptop}) {
    display: none;
  }
`;

const Main = styled.div`
  display: flex;
  min-width: 0;
  min-height: 100vh;
  flex-direction: column;
  padding-left: ${({ $collapsed }) => ($collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH)};
  transition: padding-left 200ms ease;

  @media (max-width: ${({ theme }) => theme.breakpoints.laptop}) {
    padding-left: 0;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    height: 100vh;
    overflow: hidden;
  }
`;

const Header = styled.header`
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  height: 4.5rem;
  align-items: center;
  gap: 0.75rem;
  padding: 0 1.5rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  background: rgba(246, 248, 251, 0.95);
  backdrop-filter: blur(12px);

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    padding-inline: 2rem;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: none;
  }
`;

const MenuBtn = styled.button`
  display: none;
  width: 2rem;
  height: 2rem;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: none;
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.surfaceHover};
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.laptop}) {
    display: inline-flex;
  }
`;

const Crumbs = styled.nav`
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.8rem;

  span[aria-current] {
    overflow: hidden;
    color: ${({ theme }) => theme.colors.ink};
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  svg {
    width: 14px;
    height: 14px;
    flex: 0 0 auto;
    color: ${({ theme }) => theme.colors.subtle};
  }
`;

const IconButton = styled(NavLink)`
  position: relative;
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border-radius: ${({ theme }) => theme.radius.sm};
  color: ${({ theme }) => theme.colors.text};
  text-decoration: none;

  &:hover,
  &.active {
    background: ${({ theme }) => theme.colors.surfaceHover};
    color: ${({ theme }) => theme.colors.ink};
  }

  svg {
    width: 16px;
    height: 16px;
  }
`;

const UnreadDot = styled.span`
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.warning};
  box-shadow: 0 0 0 2px ${({ theme }) => theme.colors.canvas};
`;

const Divider = styled.div`
  width: 1px;
  height: 1.25rem;
  margin: 0 0.25rem;
  background: ${({ theme }) => theme.colors.border};
`;

const UserChip = styled(NavLink)`
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.625rem;
  padding: 0.25rem 0.5rem 0.25rem 0.25rem;
  border-radius: ${({ theme }) => theme.radius.md};
  color: inherit;
  text-decoration: none;

  &:hover {
    background: ${({ theme }) => theme.colors.surfaceHover};
  }
`;

const Avatar = styled.span`
  display: flex;
  width: 2rem;
  height: 2rem;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme }) => theme.colors.primary};
  color: #ffffff;
  font-size: 0.75rem;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const UserText = styled.span`
  display: grid;
  min-width: 0;
  line-height: 1.2;

  strong {
    overflow: hidden;
    max-width: 11rem;
    color: ${({ theme }) => theme.colors.ink};
    font-size: 0.8rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${({ theme }) => theme.colors.muted};
    font-size: 0.7rem;
  }
`;

const MobileHeader = styled.header`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    position: fixed;
    inset: 0 0 auto 0;
    z-index: ${({ theme }) => theme.zIndex.header};
    display: flex;
    min-height: 88px;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 12px 18px 14px;
    background: ${({ theme }) => theme.colors.sidebar};
    color: ${({ theme }) => theme.colors.sidebarForeground};
  }
`;

const MobileTitle = styled.div`
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.75rem;

  h1 {
    margin: 0;
    color: ${({ theme }) => theme.colors.sidebarForeground};
    font-size: 1.05rem;
    line-height: 1.2;
  }

  p {
    margin: 0.2rem 0 0;
    color: ${({ theme }) => theme.colors.sidebarMuted};
    font-size: 0.72rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
`;

const MobileActions = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;

  ${IconButton} {
    color: ${({ theme }) => theme.colors.sidebarForeground};
    border: 1px solid ${({ theme }) => theme.colors.sidebarBorder};

    &:hover,
    &.active {
      background: ${({ theme }) => theme.colors.sidebarHover};
      color: ${({ theme }) => theme.colors.sidebarForeground};
    }
  }

  ${UnreadDot} {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.colors.sidebar};
  }
`;

const MobileAvatar = styled(NavLink)`
  display: flex;
  width: 2rem;
  height: 2rem;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme }) => theme.colors.sidebarHighlight};
  color: ${({ theme }) => theme.colors.sidebar};
  font-size: 0.8rem;
  text-decoration: none;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const Overlay = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.laptop}) {
    display: ${({ $open }) => ($open ? "block" : "none")};
    position: fixed;
    inset: 0;
    z-index: ${({ theme }) => theme.zIndex.overlay - 101};
    background: ${({ theme }) => theme.colors.overlay};
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    z-index: ${({ theme }) => theme.zIndex.overlay};
  }
`;

const Content = styled.main`
  width: 100%;
  max-width: 100rem;
  min-width: 0;
  margin: 0 auto;
  padding: 1.5rem;
  font-size: ${({ theme }) => theme.typography.size.sm};

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    padding: 2rem;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    position: fixed;
    inset: 94px 0 0 0;
    z-index: ${({ theme }) => theme.zIndex.sticky};
    max-width: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 16px 12px 106px;
    border-radius: ${({ theme }) => theme.radius.xxl} ${({ theme }) => theme.radius.xxl} 0 0;
    background: ${({ theme }) => theme.colors.adminCanvas};
  }
`;

const AnimatedPage = styled.div`
  animation: ${fadeUp} 0.35s ease backwards;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const MobileBottomNav = styled.nav`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    position: fixed;
    left: 10px;
    right: 10px;
    bottom: 8px;
    z-index: ${({ theme }) => theme.zIndex.header};
    display: grid;
    grid-template-columns: repeat(${({ $count }) => $count || 5}, minmax(0, 1fr));
    gap: 2px;
    padding: 8px 6px;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radius.xl};
    background: rgba(255, 255, 255, 0.97);
    box-shadow: ${({ theme }) => theme.shadows.lg};
    backdrop-filter: blur(16px);
  }
`;

const bottomItemStyles = css`
  position: relative;
  display: grid;
  min-width: 0;
  place-items: center;
  gap: 4px;
  padding: 4px 0;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.subtle};
  font: inherit;
  font-size: 0.68rem;
  text-decoration: none;
  cursor: pointer;

  svg {
    width: 20px;
    height: 20px;
  }

  > span:last-child {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &.active,
  &[aria-expanded="true"] {
    color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => theme.colors.primarySoft};
  }
`;

const BottomNavItem = styled(NavLink)`
  ${bottomItemStyles}
`;

const BottomNavButton = styled.button`
  ${bottomItemStyles}
`;

const BottomIconWrap = styled.span`
  position: relative;
  display: inline-flex;

  ${CountBadge} {
    position: absolute;
    top: -7px;
    right: -10px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border: 2px solid #ffffff;
    background: ${({ theme }) => theme.colors.primary};
    color: #ffffff;
    font-size: 0.56rem;
  }
`;

const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>
  ),
  leads: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
  ),
  clients: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
  ),
  tasks: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
  ),
  employees: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M15 8h3M15 12h3M7 16h4" /></svg>
  ),
  invoices: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M8 13h8M8 17h5" /></svg>
  ),
  reminders: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 21a2 2 0 0 0 3.4 0" /><path d="M18 8A6 6 0 0 0 6 8c0 7-3 7-3 7h18s-3 0-3-7" /></svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.2.36.3.75.3 1.15V10.3A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z" /></svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
  ),
  chevron: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
  ),
  collapse: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m11 17-5-5 5-5" /><path d="m18 17-5-5 5-5" /></svg>
  ),
  expand: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 17 5-5-5-5" /><path d="m13 17 5-5-5-5" /></svg>
  ),
  logout: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
  ),
};

const navSections = [
  {
    title: "Overview",
    items: [
      { to: "/admin/dashboard", label: "Dashboard", icon: icons.dashboard },
      { to: "/admin/notifications", label: "Notifications", icon: icons.bell },
    ],
  },
  {
    title: "Client work",
    items: [
      { to: "/admin/leads", label: "Leads", icon: icons.leads },
      { to: "/admin/clients", label: "Client Management", icon: icons.clients },
      { to: "/admin/tasks", label: "Tasks", icon: icons.tasks },
      { to: "/admin/reminders", label: "Reminders", icon: icons.reminders },
      { to: "/admin/invoices", label: "Invoices", icon: icons.invoices },
    ],
  },
  {
    title: "Administration",
    items: [
      { to: "/admin/employees", label: "Employees", icon: icons.employees },
      { to: "/admin/settings", label: "Settings", icon: icons.settings },
    ],
  },
];

const navLinks = navSections.flatMap((section) => section.items);

// Phone bottom bar. Everything else (Reminders, Notifications, Employees, Settings,
// Sign out) is in the drawer opened by the bar's "More" button.
const MOBILE_BAR_PATHS = ["/admin/dashboard", "/admin/leads", "/admin/clients", "/admin/tasks", "/admin/invoices"];
const mobileLinks = MOBILE_BAR_PATHS.map((to) => navLinks.find((item) => item.to === to)).filter(Boolean);
const MOBILE_LABELS = { Dashboard: "Home", "Client Management": "Clients" };

const pageTitle = (pathname) => {
  const path = pathname.replace(/\/+$/, "") || "/";
  const under = (base) => path === base || path.startsWith(`${base}/`);
  const match = navLinks.find((link) => under(link.to));
  if (match) return match.label;
  if (under("/admin/messages")) return "Messages";
  if (under("/admin/team")) return "Employees";
  if (under("/admin/profile")) return "Profile";
  if (under("/admin/change-password")) return "Change password";
  if (under("/admin/unauthorized")) return "Access restricted";
  if (path === "/admin") return "Dashboard";
  return "Page not found";
};

const readCollapsed = () => {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [navCounts, setNavCounts] = useState({ leads: 0, tasks: 0, reminders: 0, notifications: 0 });
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const adminIdentity = admin?.id || admin?._id || admin?.email || "";
  const touchStartRef = useRef(null);
  const title = pageTitle(location.pathname);
  // The drawer (tablet menu, phone "More") always shows labels, even if the desktop rail is collapsed.
  const railCollapsed = collapsed && !sidebarOpen;

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setSidebarOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);
  const initial =
    admin?.name?.[0]?.toUpperCase() || admin?.email?.[0]?.toUpperCase() || "A";

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* storage unavailable: keep the in-memory state */
    }
  }, [collapsed]);

  useEffect(() => {
    let mounted = true;
    const loadCounts = async () => {
      try {
        const [leadStats, taskRes, reminderRes, notificationRes] = await Promise.allSettled([
          api.get("/leads/stats"),
          api.get("/tasks"),
          api.get("/tasks/reminders"),
          api.get("/notifications"),
        ]);
        if (!mounted) return;
        const leads =
          leadStats.status === "fulfilled" && leadStats.value?.success
            ? Number(leadStats.value.stats?.unread ?? leadStats.value.stats?.pending ?? 0)
            : 0;
        const tasks =
          taskRes.status === "fulfilled" && taskRes.value?.success
            ? (taskRes.value.tasks || []).filter((task) => task.workStatus !== "Completed").length
            : 0;
        const reminders =
          reminderRes.status === "fulfilled" && reminderRes.value?.success
            ? (reminderRes.value.reminders || []).filter((task) => {
                const dueDate = new Date(task.dueDate);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                dueDate.setHours(0, 0, 0, 0);
                const days = Math.round((dueDate.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
                return days <= 3;
              }).length
            : 0;
        const notifications =
          notificationRes.status === "fulfilled" && notificationRes.value?.success
            ? (notificationRes.value.notifications || []).length
            : 0;
        setNavCounts({ leads, tasks, reminders, notifications });
      } catch {
        if (mounted) setNavCounts({ leads: 0, tasks: 0, reminders: 0, notifications: 0 });
      }
    };

    if (adminIdentity) {
      loadCounts();
    }
    // Pages fire this event after something that changes a sidebar count (e.g. a lead is opened).
    const refresh = () => adminIdentity && loadCounts();
    window.addEventListener("arp:refresh-nav-counts", refresh);
    return () => {
      mounted = false;
      window.removeEventListener("arp:refresh-nav-counts", refresh);
    };
  }, [adminIdentity, location.pathname]);

  const badgeFor = (path) => {
    if (path === "/admin/leads") return navCounts.leads;
    if (path === "/admin/tasks") return navCounts.tasks;
    if (path === "/admin/reminders") return navCounts.reminders;
    if (path === "/admin/notifications") return navCounts.notifications;
    return 0;
  };

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const handleTouchStart = (event) => {
    if (window.innerWidth > 760) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, width: window.innerWidth };
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || window.innerWidth > 760) return;

    const target = event.target;
    if (target?.closest?.("input, textarea, select, button, a")) return;

    const touch = event.changedTouches?.[0];
    if (!touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    const edgeSize = 28;
    const isLeftEdgeBack = start.x <= edgeSize && deltaX > 72;
    const isRightEdgeBack = start.x >= start.width - edgeSize && deltaX < -72;

    if (Math.abs(deltaY) < 55 && (isLeftEdgeBack || isRightEdgeBack)) {
      navigate(-1);
    }
  };

  const avatarContent = admin?.profileImage ? (
    <img src={admin.profileImage} alt={admin?.name || "Admin"} />
  ) : (
    initial
  );

  return (
    <Shell onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <Overlay $open={sidebarOpen} onClick={() => setSidebarOpen(false)} />
      <Sidebar $open={sidebarOpen} $collapsed={railCollapsed} aria-label="Primary navigation">
        <Brand $collapsed={railCollapsed}>
          <BrandMark>
            <img src="/images/ca-logo.png" alt="" />
          </BrandMark>
          {!railCollapsed && (
            <BrandText>
              <strong>ARP Associates</strong>
              <span>Admin workspace</span>
            </BrandText>
          )}
        </Brand>

        <Nav>
          {navSections.map((section, index) => (
            <Section $first={index === 0} key={section.title}>
              {!railCollapsed && <SectionTitle>{section.title}</SectionTitle>}
              <NavList>
                {section.items.map((item) => {
                  const count = badgeFor(item.to);
                  return (
                    <NavItem
                      key={item.to}
                      to={item.to}
                      $collapsed={railCollapsed}
                      title={railCollapsed ? item.label : undefined}
                      onClick={() => setSidebarOpen(false)}
                    >
                      {item.icon}
                      {!railCollapsed && <NavLabel>{item.label}</NavLabel>}
                      {count > 0 && (railCollapsed ? <RailDot /> : <CountBadge>{count}</CountBadge>)}
                    </NavItem>
                  );
                })}
              </NavList>
            </Section>
          ))}
        </Nav>

        <SidebarFooter>
          <FooterButton
            type="button"
            $collapsed={railCollapsed}
            onClick={handleLogout}
            title={railCollapsed ? "Sign out" : undefined}
          >
            {icons.logout}
            {!railCollapsed && "Sign out"}
          </FooterButton>
          <CollapseButton
            type="button"
            $collapsed={railCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? icons.expand : icons.collapse}
            {!railCollapsed && "Collapse navigation"}
          </CollapseButton>
        </SidebarFooter>
      </Sidebar>

      <Main $collapsed={collapsed}>
        <MobileHeader>
          <MobileTitle>
            <BrandMark>
              <img src="/images/ca-logo.png" alt="" />
            </BrandMark>
            <div>
              <h1>ARP Admin</h1>
              <p>{title}</p>
            </div>
          </MobileTitle>
          <MobileActions>
            <IconButton to="/admin/notifications" title="Notifications" aria-label="Notifications">
              {icons.bell}
              {navCounts.notifications > 0 && <UnreadDot />}
            </IconButton>
            <MobileAvatar to="/admin/settings" title="Open profile" aria-label="Open profile">
              {avatarContent}
            </MobileAvatar>
          </MobileActions>
        </MobileHeader>

        <Header>
          <MenuBtn type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}>
            {icons.menu}
          </MenuBtn>
          <Crumbs aria-label="Breadcrumb">
            <span>Admin</span>
            {icons.chevron}
            <span aria-current="page">{title}</span>
          </Crumbs>
          <IconButton to="/admin/notifications" title="Notifications" aria-label="Notifications">
            {icons.bell}
            {navCounts.notifications > 0 && <UnreadDot />}
          </IconButton>
          <Divider />
          <UserChip to="/admin/settings" title="Open profile">
            <Avatar>{avatarContent}</Avatar>
            <UserText>
              <strong>{admin?.name || admin?.email || "Admin"}</strong>
              <small>{roleLabel(admin?.role)}</small>
            </UserText>
          </UserChip>
        </Header>

        <Content data-page-scroll-container>
          <AnimatedPage key={`${location.pathname}${location.search}`}>
            <EnableNotifications />
            <Outlet />
          </AnimatedPage>
        </Content>
      </Main>

      <MobileBottomNav $count={mobileLinks.length + 1} aria-label="Quick navigation">
        {mobileLinks.map((link) => (
          <BottomNavItem key={link.to} to={link.to}>
            <BottomIconWrap>
              {link.icon}
              {badgeFor(link.to) > 0 && <CountBadge>{badgeFor(link.to)}</CountBadge>}
            </BottomIconWrap>
            <span>{MOBILE_LABELS[link.label] || link.label}</span>
          </BottomNavItem>
        ))}
        <BottomNavButton
          type="button"
          aria-label="More: reminders, notifications, employees, settings"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((open) => !open)}
        >
          <BottomIconWrap>
            {icons.menu}
            {navCounts.reminders > 0 && <CountBadge>{navCounts.reminders}</CountBadge>}
          </BottomIconWrap>
          <span>More</span>
        </BottomNavButton>
      </MobileBottomNav>
    </Shell>
  );
}
