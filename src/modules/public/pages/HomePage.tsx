import { SiteHeader } from '@/shared/ui/SiteHeader';
import { TravellingPencil } from '../components/TravellingPencil';
import {
  HomeHero,
  HomeMethod,
  HomeDemoQuiz,
  HomeRiasec,
  HomeMatches,
  HomeRoadmap,
  HomeAdvisor,
  HomeFinalCta,
  HomeFooter,
} from '../components/HomeSections';
import { useHomeMotion } from '../hooks/useHomeMotion';
import styles from './HomePage.module.css';
import './HomeFonts.css';

export function HomePage() {
  const root = useHomeMotion();
  return (
    <div ref={root} className={styles.page} data-home-editorial="">
      <a href="#main-content" className={styles.skipLink}>Bỏ qua điều hướng</a>
      <SiteHeader variant="public" />
      <main id="main-content" tabIndex={-1} className={styles.home}>
        <HomeHero />
        <HomeMethod />
        <HomeDemoQuiz />
        <HomeRiasec />
        <HomeMatches />
        <HomeRoadmap />
        <HomeAdvisor />
        <HomeFinalCta />
      </main>
      <TravellingPencil />
      <HomeFooter />
    </div>
  );
}
