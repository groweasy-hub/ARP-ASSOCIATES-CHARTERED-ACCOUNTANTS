import { createGlobalStyle } from "styled-components";

const GlobalStyles = createGlobalStyle`
  * {
    box-sizing: border-box;
  }

  /* Public site: the header floats transparently over the top of each page. */
  :root {
    --site-header-h: 80px;

    @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
      --site-header-h: 76px;
    }

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      --site-header-h: 64px;
    }
  }

  /* A page's top section reaches up behind the header so its colour shows through.
     The transparent border adds exactly the header's height without moving content. */
  [data-page-hero] {
    border-top: var(--site-header-h) solid transparent;
    /* !important: each hero sets "background" shorthand, which would reset the origin. */
    background-origin: border-box !important;
  }

  html {
    min-width: ${({ theme }) => theme.breakpoints.lg};
    scroll-behavior: smooth;

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      min-width: 0;
    }
  }

  body {
    margin: 0;
    color: #0d2244;
    background: #ffffff;
    font-family: ${({ theme }) => theme.typography.fontBody};
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      overflow-x: hidden;
    }
  }

  html.admin-route {
    min-width: 0;
    width: 100%;
    max-width: 100%;
    overflow-x: clip;
  }

  html.admin-route,
  html.admin-route body,
  html.admin-route #root {
    width: 100%;
    max-width: 100%;
    margin: 0;
    padding: 0;
  }

  html.admin-route body {
    overflow-x: hidden;
  }

  html.admin-route *,
  html.admin-route *::before,
  html.admin-route *::after {
    font-weight: 400 !important;
  }

  /* Sita-style hierarchy: body copy stays regular, headings and labels semibold. */
  html.admin-route h1,
  html.admin-route h2,
  html.admin-route h3,
  html.admin-route h4,
  html.admin-route th,
  html.admin-route strong,
  html.admin-route b,
  html.admin-route [data-weight="semibold"] {
    font-weight: 600 !important;
    letter-spacing: -0.01em;
  }

  html.admin-route body {
    background: #f6f8fb;
    color: #0d2244;
  }

  html.admin-route,
  html.admin-route body,
  html.admin-route [data-page-scroll-container] {
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  html.admin-route::-webkit-scrollbar,
  html.admin-route body::-webkit-scrollbar,
  html.admin-route [data-page-scroll-container]::-webkit-scrollbar {
    width: 0;
    height: 0;
    display: none;
  }

  html.admin-route img,
  html.admin-route svg,
  html.admin-route canvas,
  html.admin-route video,
  html.admin-route input,
  html.admin-route select,
  html.admin-route textarea,
  html.admin-route button {
    max-width: 100%;
  }

  code {
    font-family: ${({ theme }) => theme.typography.fontMono};
  }

  body.reveal-enabled [data-reveal] {
    opacity: 0;
    transform: translateY(34px);
    transition:
      opacity 760ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 760ms cubic-bezier(0.22, 1, 0.36, 1);
    transition-delay: var(--reveal-delay, 0ms);
    will-change: opacity, transform;
  }

  body.reveal-enabled [data-reveal].is-visible {
    opacity: 1;
    transform: translateY(0);
  }

  @media (prefers-reduced-motion: reduce) {
    html {
      scroll-behavior: auto;
    }

    body.reveal-enabled [data-reveal] {
      opacity: 1;
      transform: none;
      transition: none;
    }
  }
`;

export default GlobalStyles;
