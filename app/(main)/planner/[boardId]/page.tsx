import MainPageClient from '@/app/(main)/MainPageClient';

/**
 * Доска без спринта в адресе: у неё ещё нет спринтов, или спринт подберётся по списку доски.
 * Заголовок вкладки ставит сам планер (`usePlannerDocumentTitle`).
 */
export default function PlannerBoardPage() {
  return <MainPageClient />;
}
