import { SiteHeader } from '@/shared/ui/SiteHeader';
import { useHasCompletedAssessment } from '@/modules/assessment';
import { useSession } from '@/shared/session/session';
import {
  HomeHero,
  HomeChatPreview,
  HomeNarrativeAndSketch,
  HomeHollandChapter,
  HomeCareersAndPolaroids,
  HomeAdvisorShowcaseCard,
  HomeFooter,
} from '../components/HomeSections';
import { useHomeMotion } from '../hooks/useHomeMotion';
import styles from './HomePage.module.css';

export function HomePage() {
  const root = useHomeMotion();
  const { status } = useSession();
  const { hasCompleted, isLoading } = useHasCompletedAssessment();
  const advisorLocked = status === 'authenticated' && !isLoading && !hasCompleted;

  return (
    <div ref={root} className={styles.page} data-home-editorial="">
      <a href="#main-content" className="skip-link">
        Bỏ qua điều hướng
      </a>
      <SiteHeader variant="public" pageContext="Hướng nghiệp" advisorLocked={advisorLocked} />
      <main id="main-content" tabIndex={-1} className={styles.home}>
        <HomeHero />
        <HomeChatPreview />
        <HomeNarrativeAndSketch />
        <HomeHollandChapter />
        <HomeCareersAndPolaroids />
        <HomeAdvisorShowcaseCard />
      </main>
      <HomeFooter />
    </div>
  );
}
