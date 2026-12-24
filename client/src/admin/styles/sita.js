import { css } from "styled-components";

/*
 * Shared admin surface styles, following the Sita Shelters workspace:
 * flat white surfaces with 1px neutral borders, a large page title over a
 * muted description with a rule underneath, and compact uppercase table heads.
 */

export const pageHeaderCss = css`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin: 0 0 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  h2 {
    margin: 0;
    color: ${({ theme }) => theme.colors.ink};
    font-size: clamp(1.35rem, 2vw, 1.6rem);
    line-height: 1.15;
    letter-spacing: -0.025em !important;
  }

  p {
    max-width: 48rem;
    margin: 0.375rem 0 0;
    color: ${({ theme }) => theme.colors.muted};
    font-size: 0.85rem;
    line-height: 1.5;
  }

  /* When title and description are direct children, stack them. */
  & > h2 + p {
    flex-basis: 100%;
    margin-top: calc(0.375rem - 1rem);
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    align-items: center;
    gap: 0.625rem;
    margin-bottom: 0.875rem;
    padding-bottom: 0.75rem;

    h2 {
      font-size: 1.25rem;
    }

    p {
      font-size: 0.8rem;
    }
  }
`;
