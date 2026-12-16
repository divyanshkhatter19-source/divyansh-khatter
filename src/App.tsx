import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { projects, type Project } from './content';
import { useReveal } from './hooks/useReveal';
import { useScroll } from './hooks/useScroll';
import { useStageMode } from './hooks/useStageMode';
import { motionCss } from './motion';
import { About } from './sections/About';
import { CaseStudy } from './sections/CaseStudy';
import { Contact } from './sections/Contact';
import { Divora } from './sections/Divora';
import { Hackathons } from './sections/Hackathons';
import { Hero } from './sections/Hero';
import { Skills } from './sections/Skills';
import { useStage } from './state/stage';
import { ArchDefs } from './ui/Arch';
import { BuildInfo } from './ui/BuildInfo';
import { Cursor } from './ui/Cursor';
import { Header } from './ui/Header';
import { ScreensDialog } from './ui/ScreensDialog';
import { Sunrise } from './ui/Sunrise';
import { WorldBoundary } from './ui/WorldBoundary';

const World = lazy(() => import('./scene/World'));

/** Empty stretch between rooms. The camera flies while it passes. */
const Flight = () => <div className="flight" aria-hidden="true" />;

export function App() {
  const [openProject, setOpenProject] = useState<Project | null>(null);
  const [showBuildInfo, setShowBuildInfo] = useState(false);
  const wantsWorld = useStageMode();
  const { restarts } = useStage();
  useScroll();
  useReveal();

  const closeScreens = useCallback(() => setOpenProject(null), []);
  const toggleBuildInfo = useCallback(() => setShowBuildInfo((v) => !v), []);
  const openById = useCallback((id: string) => setOpenProject(projects.find((p) => p.id === id) ?? null), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'b' && !e.metaKey && !e.ctrlKey && !e.altKey) toggleBuildInfo();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [toggleBuildInfo]);

  return (
    <>
      <style>{motionCss}</style>
      <ArchDefs />
      <a className="skip" href="#bake-hugs">
        Skip to projects
      </a>
      <Sunrise />
      {wantsWorld && (
        <WorldBoundary>
          <Suspense fallback={null}>
            <World key={restarts} onOpenProject={openById} />
          </Suspense>
        </WorldBoundary>
      )}
      <Header />
      <main>
        <Hero />
        <section aria-labelledby="work-heading">
          <div className="flight flight--work">
            <h2 id="work-heading" className="flight__title" data-reveal="lines">
              Three projects. Each one has its own gate.
            </h2>
          </div>
          {projects.map((p, i) => (
            <Project key={p.id} project={p} first={i === 0} onShowScreens={setOpenProject} />
          ))}
        </section>
        <Flight />
        <Skills />
        <Flight />
        <Divora />
        <Flight />
        <Hackathons />
        <Flight />
        <About />
        <Flight />
        <Contact onToggleBuildInfo={toggleBuildInfo} />
      </main>
      <ScreensDialog project={openProject} onClose={closeScreens} />
      {showBuildInfo && <BuildInfo onClose={toggleBuildInfo} />}
      <Cursor />
    </>
  );
}

interface ProjectProps {
  project: Project;
  first: boolean;
  onShowScreens: (p: Project) => void;
}

/** The first project follows the titled flight above it, so only later ones bring their own. */
const Project = ({ project, first, onShowScreens }: ProjectProps) => (
  <>
    {!first && <Flight />}
    <CaseStudy project={project} onShowScreens={onShowScreens} />
  </>
);
