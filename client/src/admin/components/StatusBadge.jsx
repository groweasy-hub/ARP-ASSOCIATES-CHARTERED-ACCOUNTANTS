import styled from "styled-components";

const colors = {
  New: { bg: "#eef4fb", color: "#0254a0", border: "#c9dbef" },
  Contacted: { bg: "#edf6f0", color: "#2f7a52", border: "#c6e0cf" },
  "Follow Up": { bg: "#fbf3e8", color: "#9a5b16", border: "#ead3b1" },
  Closed: { bg: "#f2f4f7", color: "#4a5568", border: "#dde2e8" },
};

const fallback = colors.Closed;

const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px solid ${({ $s }) => (colors[$s] || fallback).border};
  border-radius: ${({ theme }) => theme.radius?.sm || "4px"};
  background: ${({ $s }) => (colors[$s] || fallback).bg};
  color: ${({ $s }) => (colors[$s] || fallback).color};
  font-size: 0.68rem;
  line-height: 1.4;
  white-space: nowrap;

  &::before {
    content: "";
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
    flex-shrink: 0;
  }
`;

export default function StatusBadge({ status }) {
  return <Badge $s={status}>{status}</Badge>;
}
