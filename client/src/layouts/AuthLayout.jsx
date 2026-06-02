import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RiBriefcaseLine } from 'react-icons/ri';

/**
 * AuthLayout — Centered two-column layout for login and signup.
 *
 * Left panel: brand, value proposition, and social proof.
 * Right panel: form slot (children).
 *
 * Responsive: left panel hidden on mobile — shows only the form.
 */
const AuthLayout = ({ children }) => (
  <div className="min-h-screen flex bg-white">

    {/* ── Left branding panel (desktop only) ── */}
    <div className="hidden lg:flex lg:w-[44%] bg-emerald-700 flex-col justify-between p-12 flex-shrink-0">

      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 w-fit">
        <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
          <RiBriefcaseLine className="text-white text-lg" aria-hidden="true" />
        </span>
        <span className="font-semibold text-white text-sm tracking-tight">
          InterviewAI
        </span>
      </Link>

      {/* Tagline */}
      <div>
        <h1 className="text-3xl font-bold text-white leading-snug mb-3">
          Practice interviews.<br />
          Land your dream role.
        </h1>
        <p className="text-emerald-100 text-sm leading-relaxed max-w-xs">
          AI-powered mock interviews that simulate real Technical and HR sessions.
          Get instant feedback and detailed performance reports.
        </p>
      </div>

      {/* Social proof numbers */}
      <div className="flex gap-10">
        {[
          { value: '10,000+', label: 'Interview sessions' },
          { value: '87%',     label: 'Reported improvement' },
        ].map((stat) => (
          <div key={stat.label}>
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-emerald-200 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>

    {/* ── Right form panel ── */}
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gray-50 min-h-screen">
      {/* Mobile brand */}
      <Link
        to="/"
        className="flex items-center gap-2 mb-10 lg:hidden"
        aria-label="InterviewAI home"
      >
        <span className="w-7 h-7 rounded-lg bg-emerald-700 flex items-center justify-center">
          <RiBriefcaseLine className="text-white text-sm" aria-hidden="true" />
        </span>
        <span className="font-semibold text-gray-900 text-sm tracking-tight">
          InterviewAI
        </span>
      </Link>

      {/* Form card */}
      <motion.div
        className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-8"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        {children}
      </motion.div>
    </div>
  </div>
);

export default AuthLayout;
