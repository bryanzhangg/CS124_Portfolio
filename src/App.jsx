import { useCallback, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Hero from "./components/sections/Hero";
import Home from "./pages/Home";
import TLDR from "./pages/TLDR";
import ProjectDetail from "./pages/ProjectDetail";
import Footer from "./components/Footer";
import ErrorBoundary from "./components/ErrorBoundary";
import ErrorPage from "./pages/ErrorPage";
import { motion } from "./scroll";

export default function App() {
  const { pathname, hash } = useLocation();
  // Decide once per document. Router history keys survive browser reloads.
  const [intro, setIntro] = useState(() => {
    const reload = performance.getEntriesByType("navigation")[0]?.type === "reload";
    return reload || (pathname === "/" && !hash && !motion.matches);
  });
  const [homeReady, setHomeReady] = useState(false);
  const onHomeReady = useCallback(() => setHomeReady(true), []);
  const dismiss = useCallback(() => setIntro(false), []);

  return (
    <>
      <ErrorBoundary>
        <Navbar />
        {intro && <Hero ready={pathname !== "/" || homeReady} dismiss={dismiss} />}
        <Routes>
          <Route path="/" element={<Home loading={intro} onReady={onHomeReady} />} />
          <Route path="/tldr" element={<TLDR />} />
          <Route path="/projects/:slug" element={<ProjectDetail />} />
          <Route path="*" element={<ErrorPage />} />
        </Routes>
      </ErrorBoundary>
      {pathname !== "/" && <Footer />}
    </>
  );
}
