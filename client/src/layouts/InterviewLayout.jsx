import { Link } from 'react-router-dom';
import { RiBriefcaseLine } from 'react-icons/ri';

/**
 * InterviewLayout — Distraction-free full-screen shell for the interview room.
 *
 * Design intent:
 *   - Dark background to reduce eye strain during sessions
 *   - Minimal top bar: brand + session status only
 *   - Full remaining space handed to the interview content
 *   - No sidebar, no nav links, no footer
 *
 * Logic/content deferred to Module 3.
 */
const InterviewLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-gray-950">

    {/* Minimal top bar */}
    <header className="h-14 flex-shrink-0 border-b border-gray-800 flex items-center justify-between px-6">
      {/* Brand */}
      <Link
        to="/"
        className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
        aria-label="InterviewAI home"
      >
        <span className="w-6 h-6 rounded-md bg-emerald-700 flex items-center justify-center">
          <RiBriefcaseLine className="text-white text-xs" aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold text-gray-100 tracking-tight">
          InterviewAI
        </span>
      </Link>

      {/* Session indicator */}
      <div className="flex items-center gap-2" aria-live="polite">
        <span
          className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"
          aria-hidden="true"
        />
        <span className="text-xs text-gray-400 font-medium">
          Interview in progress
        </span>
      </div>
    </header>

    {/* Interview content area — full remaining height */}
    <main className="flex-1 flex overflow-hidden">
      {children}
    </main>
  </div>
);

export default InterviewLayout;
