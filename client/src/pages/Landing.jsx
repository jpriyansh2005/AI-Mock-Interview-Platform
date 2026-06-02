import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  RiBriefcaseLine, 
  RiArrowRightLine, 
  RiCheckLine,
  RiMicLine,
  RiPulseLine,
  RiPlayLine,
  RiTerminalBoxLine,
  RiSettings3Line,
  RiLineChartLine,
  RiShieldCheckLine,
  RiVolumeUpLine
} from 'react-icons/ri';
import Button from '../components/ui/Button';
import Footer from '../components/layout/Footer';
import useAuth from '../hooks/useAuth';

const trustSignals = [
  'Technical + HR Interviews',
  'Voice-first Experience',
  'Real Follow-up Questions',
  'Detailed Interview Reports',
];

const steps = [
  {
    num: '01',
    title: 'Configure Your Session',
    description: 'Select technical or HR categories, target target roles, and choose time limits. Optionally attach a resume to customize questions.',
    icon: <RiSettings3Line className="text-xl text-emerald-700" />,
  },
  {
    num: '02',
    title: 'Calibrate Audio diagnostics',
    description: 'Verify browser permissions and complete an interactive voice check with our AI assistant to ensure sound accuracy.',
    icon: <RiVolumeUpLine className="text-xl text-emerald-700" />,
  },
  {
    num: '03',
    title: 'Converse & Review Reports',
    description: 'Speak naturally to answer adaptive, project-based follow-ups. Review speech metrics, fluency grades, and suggestions.',
    icon: <RiLineChartLine className="text-xl text-emerald-700" />,
  },
];

const featuresList = [
  {
    title: 'Adaptive Question Flow',
    description: 'Our AI interviewer monitors your responses, adjusting technical depth and phrasing based on prior answers.',
    icon: <RiTerminalBoxLine className="text-lg text-emerald-700" />,
  },
  {
    title: 'Resume Customization',
    description: 'Simulate realistic assessments by importing your resume structure to prompt project-specific and trivia questions.',
    icon: <RiShieldCheckLine className="text-lg text-emerald-700" />,
  },
  {
    title: 'Vocal Fluency Metrics',
    description: 'Gain feedback on articulation pacing, vocabulary density, and keyword match parameters to build speaking clarity.',
    icon: <RiPulseLine className="text-lg text-emerald-700" />,
  },
  {
    title: 'Professional Calibrations',
    description: 'Sit in a quiet space, configure voice-input diagnostic calibrators, and practice realistic assessment rounds.',
    icon: <RiMicLine className="text-lg text-emerald-700" />,
  },
];

/**
 * SimulatedRoomMockup — Simulated visual representation of the voice room.
 */
const SimulatedRoomMockup = () => {
  return (
    <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-5 text-left font-sans select-none relative overflow-hidden">
      {/* Self-contained CSS keyframes for wave bars */}
      <style>{`
        @keyframes waveScale1 {
          0%, 100% { height: 12px; }
          50% { height: 32px; }
        }
        @keyframes waveScale2 {
          0%, 100% { height: 18px; }
          50% { height: 42px; }
        }
        @keyframes waveScale3 {
          0%, 100% { height: 24px; }
          50% { height: 14px; }
        }
        @keyframes waveScale4 {
          0%, 100% { height: 8px; }
          50% { height: 28px; }
        }
        @keyframes waveScale5 {
          0%, 100% { height: 16px; }
          50% { height: 36px; }
        }
        .anim-wave-1 { animation: waveScale1 1.2s ease-in-out infinite; }
        .anim-wave-2 { animation: waveScale2 1.0s ease-in-out infinite; }
        .anim-wave-3 { animation: waveScale3 1.4s ease-in-out infinite; }
        .anim-wave-4 { animation: waveScale4 0.9s ease-in-out infinite; }
        .anim-wave-5 { animation: waveScale5 1.1s ease-in-out infinite; }
      `}</style>

      {/* Background radial accent glow */}
      <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
        <span className="flex items-center gap-1.5 text-gray-300">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping flex-shrink-0" />
          Technical Assessment
        </span>
        <span className="text-gray-400">Question 3 of 10</span>
      </div>

      {/* Active Question */}
      <div className="space-y-1.5 mb-5">
        <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest leading-none">Active Prompt</span>
        <h4 className="text-xs font-semibold text-gray-100 leading-relaxed">
          "How do you optimize a React component to prevent unnecessary re-renders? Explain the differences between useMemo and useCallback."
        </h4>
      </div>

      {/* Voice diagnostic container */}
      <div className="bg-gray-950/70 border border-gray-800/80 rounded-xl p-4 flex flex-col items-center justify-center gap-3">
        <span className="text-[8px] font-bold text-gray-500 uppercase tracking-wider">Simulated Audio Feed</span>
        
        {/* Waveform graphic */}
        <div className="flex items-end justify-center gap-1.5 h-12 w-full pr-1">
          <span className="w-1 bg-emerald-500/40 rounded-full anim-wave-1" />
          <span className="w-1 bg-emerald-500/60 rounded-full anim-wave-2" style={{ animationDelay: '0.1s' }} />
          <span className="w-1 bg-emerald-500/85 rounded-full anim-wave-3" style={{ animationDelay: '0.2s' }} />
          <span className="w-1 bg-emerald-500 rounded-full anim-wave-5" style={{ animationDelay: '0.3s' }} />
          <span className="w-1 bg-emerald-500/85 rounded-full anim-wave-2" style={{ animationDelay: '0.4s' }} />
          <span className="w-1 bg-emerald-500/60 rounded-full anim-wave-4" style={{ animationDelay: '0.5s' }} />
          <span className="w-1 bg-emerald-500/40 rounded-full anim-wave-1" style={{ animationDelay: '0.6s' }} />
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">
          <RiPulseLine className="animate-pulse text-sm" />
          <span>Listening for response...</span>
        </div>
      </div>

      {/* Small floating status tags */}
      <div className="mt-4 flex items-center justify-between text-[9px] text-gray-500 font-bold uppercase tracking-wider">
        <span className="flex items-center gap-1 text-gray-400">
          <RiMicLine className="text-emerald-500" />
          Mic Level: 84%
        </span>
        <span className="flex items-center gap-1 text-gray-400">
          Fluency check: OK
        </span>
      </div>
    </div>
  );
};

/**
 * Landing — Public home page completely redesigned under premium SaaS layouts.
 */
const Landing = () => {
  const { isAuthenticated } = useAuth();

  const handleScrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* ── NAVBAR REDESIGN ── */}
      <header className="h-16 border-b border-gray-100 sticky top-0 bg-white/95 backdrop-blur-sm z-40">
        <div className="container-app h-full flex items-center justify-between select-none">
          
          {/* Logo Left */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center">
              <RiBriefcaseLine className="text-white text-lg" />
            </span>
            <span className="font-semibold text-gray-900 text-sm tracking-tight">InterviewAI</span>
          </Link>

          {/* Navigation Center/Right */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-gray-500">
            <button 
              onClick={() => handleScrollTo('features')} 
              className="hover:text-gray-950 transition-colors cursor-pointer"
            >
              Features
            </button>
            <button 
              onClick={() => handleScrollTo('how-it-works')} 
              className="hover:text-gray-950 transition-colors cursor-pointer"
            >
              How it Works
            </button>
            {isAuthenticated && (
              <Link to="/dashboard" className="hover:text-gray-950 transition-colors">
                Dashboard
              </Link>
            )}
          </nav>

          {/* Auth CTA Right */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Sign in</Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>

        </div>
      </header>

      {/* ── HERO SECTION ── */}
      <section className="flex-grow flex flex-col justify-center py-16 md:py-24 bg-gray-50/20 w-full border-b border-gray-100">
        <div className="container-app w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Side (55% on desktop -> col-span-7) */}
          <div className="lg:col-span-7 space-y-6 md:space-y-8 text-left max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-4 md:space-y-5"
            >
              {/* Trust Badge */}
              <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-100/50 px-2.5 py-1 rounded-md leading-none select-none">
                AI Mock Interview Platform
              </span>

              {/* Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 leading-[1.12] tracking-tight max-w-[600px]">
                Practice Real Interviews.<br />
                <span className="text-emerald-700">Not Just Random Questions.</span>
              </h1>

              {/* Subheadline */}
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-[580px]">
                Voice-first AI mock interviews for technical and HR preparation. 
                Experience realistic follow-up questions, scenario-based discussions, and detailed performance reports.
              </p>
            </motion.div>

            {/* Trust Signals */}
            <motion.div 
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.4 }}
            >
              {trustSignals.map((signal) => (
                <div key={signal} className="flex items-center gap-2.5 text-xs font-semibold text-gray-600 select-none">
                  <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0 text-emerald-700">
                    <RiCheckLine className="stroke-2 text-xs" />
                  </span>
                  <span>{signal}</span>
                </div>
              ))}
            </motion.div>

            {/* CTA Buttons */}
            <motion.div 
              className="flex flex-wrap items-center gap-3 pt-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.3 }}
            >
              <Link to="/signup">
                <Button size="lg" className="px-6 flex items-center gap-1.5">
                  Start Interview Practice
                  <RiArrowRightLine className="text-base" />
                </Button>
              </Link>
              <button 
                onClick={() => handleScrollTo('how-it-works')}
                className="inline-flex items-center justify-center h-11 px-6 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 bg-white hover:bg-gray-50 hover:text-gray-900 active:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
              >
                <RiPlayLine className="text-base mr-1" />
                See How It Works
              </button>
            </motion.div>
          </div>

          {/* Right Side (45% on desktop -> col-span-5) */}
          <motion.div 
            className="lg:col-span-5 flex justify-center lg:justify-end"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
          >
            <SimulatedRoomMockup />
          </motion.div>

        </div>
      </section>

      {/* ── SECTION: HOW IT WORKS ── */}
      <section id="how-it-works" className="py-16 md:py-24 bg-white border-b border-gray-100 scroll-mt-16">
        <div className="container-app text-center space-y-12">
          
          {/* Header */}
          <div className="space-y-2 max-w-xl mx-auto">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Workflow</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Structured Readiness Experience</h2>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              We guide you through preparation steps to calibrate diagnostics and replicate actual waits.
            </p>
          </div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((st) => (
              <div key={st.num} className="bg-gray-50/30 border border-gray-200/80 rounded-2xl p-6 text-left space-y-4 relative">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                    {st.icon}
                  </div>
                  <span className="text-xs font-bold text-gray-300 font-mono">{st.num}</span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-gray-800">{st.title}</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">{st.description}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── SECTION: FEATURES ── */}
      <section id="features" className="py-16 md:py-24 bg-gray-50/10 scroll-mt-16">
        <div className="container-app text-center space-y-12">
          
          {/* Header */}
          <div className="space-y-2 max-w-xl mx-auto">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Capabilities</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Engineered for Interview Realism</h2>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Our core features ensure you focus on building technical depth and behavioral coherence.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuresList.map((feat) => (
              <div key={feat.title} className="bg-white border border-gray-200/85 rounded-2xl p-5 text-left space-y-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                  {feat.icon}
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold text-gray-800">{feat.title}</h3>
                  <p className="text-[11px] text-gray-400 leading-relaxed">{feat.description}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── FOOTER ── */}
      <Footer />
    </div>
  );
};

export default Landing;
