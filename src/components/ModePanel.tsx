import { useStore } from '../store';
import TourPanel from './modes/TourPanel';
import QuizPanel from './modes/QuizPanel';
import FlashcardPanel from './modes/FlashcardPanel';
import ComparePanel from './modes/ComparePanel';

export default function ModePanel() {
  const mode = useStore((s) => s.mode);
  const hasLevel = useStore((s) => !!s.level);
  if (!hasLevel) return null;
  return (
    <div className="p-3">
      {mode === 'tour' && <TourPanel />}
      {mode === 'quiz' && <QuizPanel />}
      {mode === 'flashcards' && <FlashcardPanel />}
      {mode === 'compare' && <ComparePanel />}
    </div>
  );
}
