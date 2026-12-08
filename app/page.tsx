import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LearningPlatform } from '@/components/LearningPlatform';

export default function HomePage() {
  return (
    <ErrorBoundary>
      <LearningPlatform />
    </ErrorBoundary>
  );
}
