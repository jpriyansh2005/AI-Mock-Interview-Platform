import { RiCodeSSlashLine, RiUserVoiceLine, RiFileList3Line } from 'react-icons/ri';

/**
 * Mock Data Configurations for Dashboard Foundation
 * Centralized here to avoid hardcoded values inside page components.
 * Structured to facilitate future API integrations.
 */

export const MOCK_DASHBOARD_STATS = [
  {
    id: 'interviews-taken',
    label: 'Interviews Taken',
    value: '0',
    type: 'number',
    accentColor: 'text-emerald-700',
  },
  {
    id: 'average-score',
    label: 'Average Score',
    value: '--',
    type: 'percentage',
    accentColor: 'text-emerald-700',
  },
  {
    id: 'readiness-score',
    label: 'Interview Readiness',
    value: 'Not Available',
    type: 'status',
    accentColor: 'text-amber-600',
  },
  {
    id: 'strongest-skill',
    label: 'Strongest Skill',
    value: 'No Data Yet',
    type: 'string',
    accentColor: 'text-gray-500',
  },
];

export const MOCK_QUICK_ACTIONS = [
  {
    id: 'technical',
    title: 'Technical Interview',
    description: 'Practice programming, system design, and algorithmic coding questions.',
    icon: 'technical',
    to: '/dashboard/interviews',
    badge: 'Coding',
  },
  {
    id: 'hr',
    title: 'HR Interview',
    description: 'Simulate behavioural questions, situational checks, and cultural fitment.',
    icon: 'hr',
    to: '/dashboard/interviews',
    badge: 'Behavioural',
  },
  {
    id: 'reports',
    title: 'Review Performance',
    description: 'Analyze detailed feedback reports from past interview attempts.',
    icon: 'reports',
    to: '/dashboard/reports',
    badge: 'Analytics',
  },
];

export const MOCK_INSIGHTS = [
  {
    id: 'insight-1',
    title: 'Interview Preparation Tip',
    description: 'Structure behavioral answers using the STAR method (Situation, Task, Action, Result) for clarity.',
  },
  {
    id: 'insight-2',
    title: 'System Performance Recommendation',
    description: 'Make sure your microphone is configured properly before entering technical rooms.',
  },
];

export const MOCK_RECENT_INTERVIEWS = []; // Starts empty to display empty states

export const MOCK_TECHNICAL_ROLES = [
  'Software Engineer (SDE)',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Analyst',
  'Data Scientist',
  'Machine Learning Engineer',
  'DevOps Engineer',
  'QA Engineer / SDET',
  'Security Engineer',
  'Software Engineering Intern',
  'Frontend Intern',
  'Backend Intern',
  'Full Stack Intern',
  'Data Science Intern',
  'Machine Learning Intern',
];
