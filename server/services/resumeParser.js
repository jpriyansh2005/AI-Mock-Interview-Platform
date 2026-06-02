/**
 * Resume Parser Service — Text extraction + AI-powered structured parsing + intelligence generation.
 *
 * Pipeline:
 *   1. extractText(buffer, mimeType)       → raw text string
 *   2. parseResumeText(text)               → structured { skills, projects, experience, ... }
 *   3. generateResumeIntelligence(parsed)  → interview-ready { keyTopics, highlightedProjects, ... }
 *
 * Uses:
 *   - pdf-parse   for PDF extraction
 *   - mammoth     for DOCX extraction
 *   - Groq API    for structured parsing (fetch-based, with deterministic regex fallback)
 */

const pdfParse = require('pdf-parse');
const mammoth  = require('mammoth');

// ─────────────────────────────────────────────────────────────
// Internal: call Groq REST API
// ─────────────────────────────────────────────────────────────

/**
 * Make a Groq chat completion call using fetch (same pattern as groqService.js).
 *
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {number} maxTokens
 * @returns {Promise<Object>} parsed JSON response
 */
const callGroq = async (systemPrompt, userPrompt, maxTokens = 2000) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt   }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
      max_tokens: maxTokens
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Groq API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from Groq API');

  return JSON.parse(content);
};

// ─────────────────────────────────────────────────────────────
// STEP 1: Text Extraction
// ─────────────────────────────────────────────────────────────

/**
 * Extract plain text from a PDF or DOCX file buffer.
 *
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {Promise<string>} raw text
 */
const extractText = async (buffer, mimeType) => {
  if (mimeType === 'application/pdf') {
    const result = await pdfParse(buffer);
    return (result.text || '').trim();
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/docx'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || '').trim();
  }

  throw new Error(`Unsupported file type: ${mimeType}`);
};

// ─────────────────────────────────────────────────────────────
// STEP 2: Structured Parsing
// ─────────────────────────────────────────────────────────────

const PARSE_SYSTEM_PROMPT = `You are a resume parsing engine. Extract structured information from the resume text below and return ONLY a valid JSON object — no markdown, no explanation, no extra text.

Return exactly this structure:
{
  "summary": "1-2 sentence professional summary or objective",
  "skills": ["skill1", "skill2"],
  "technologies": ["tech1", "tech2"],
  "tools": ["tool1", "tool2"],
  "certifications": ["cert1"],
  "achievements": ["achievement1"],
  "projects": [
    {
      "name": "Project Name",
      "description": "What it does and your role",
      "technologies": ["React", "Node.js"],
      "role": "Developer / Lead / Creator",
      "impact": "measurable result if mentioned"
    }
  ],
  "experience": [
    {
      "company": "Company Name",
      "role": "Job Title",
      "duration": "Jan 2023 – Present",
      "description": "Brief description of responsibilities"
    }
  ],
  "education": [
    {
      "institution": "University Name",
      "degree": "B.Tech / B.S. / M.S.",
      "field": "Computer Science",
      "year": "2024"
    }
  ]
}

Rules:
- skills: hard skills only (e.g. JavaScript, SQL, REST APIs)
- technologies: frameworks and platforms (e.g. React, Docker, AWS)
- tools: dev tools (e.g. Git, Jira, Postman)
- If a field has no data, return an empty array [] or empty string "".
- Extract ALL projects mentioned, even side projects.
- Limit descriptions to 1-2 sentences.`;

/**
 * Parse raw resume text into structured data using the Groq LLM.
 * Falls back to a deterministic regex parser if the API fails.
 */
const parseResumeText = async (text) => {
  const truncatedText = text.slice(0, 8000);

  try {
    const parsed = await callGroq(PARSE_SYSTEM_PROMPT, `Resume text:\n\n${truncatedText}`, 2000);
    return sanitizeParsedData(parsed);
  } catch (err) {
    console.warn('[resumeParser] Groq parsing failed — using fallback parser:', err.message);
    return fallbackParse(truncatedText);
  }
};

/**
 * Sanitize and normalize the parsed data structure.
 */
const sanitizeParsedData = (data) => {
  const ensureArray  = (val) => (Array.isArray(val) ? val.filter(Boolean) : []);
  const ensureString = (val) => (typeof val === 'string' ? val : '');

  return {
    summary:        ensureString(data.summary),
    skills:         ensureArray(data.skills),
    technologies:   ensureArray(data.technologies),
    tools:          ensureArray(data.tools),
    certifications: ensureArray(data.certifications),
    achievements:   ensureArray(data.achievements),
    projects: ensureArray(data.projects).map(p => ({
      name:         ensureString(p.name),
      description:  ensureString(p.description),
      technologies: ensureArray(p.technologies),
      role:         ensureString(p.role),
      impact:       ensureString(p.impact)
    })),
    experience: ensureArray(data.experience).map(e => ({
      company:     ensureString(e.company),
      role:        ensureString(e.role),
      duration:    ensureString(e.duration),
      description: ensureString(e.description)
    })),
    education: ensureArray(data.education).map(edu => ({
      institution: ensureString(edu.institution),
      degree:      ensureString(edu.degree),
      field:       ensureString(edu.field),
      year:        ensureString(edu.year)
    }))
  };
};

/**
 * Deterministic fallback parser using regex heuristics.
 */
const fallbackParse = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const TECH_KEYWORDS = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP',
    'React', 'Vue', 'Angular', 'Next.js', 'Node.js', 'Express', 'Django', 'Flask', 'Spring',
    'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Firebase', 'Supabase',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Git', 'GraphQL', 'REST', 'SQL',
    'HTML', 'CSS', 'Tailwind', 'Bootstrap', 'SASS', 'Webpack', 'Vite',
    'TensorFlow', 'PyTorch', 'Machine Learning', 'Deep Learning', 'NLP'
  ];

  const foundTech = TECH_KEYWORDS.filter(kw =>
    new RegExp(`\\b${kw}\\b`, 'i').test(text)
  );

  const projectNames = [];
  let inProjects = false;
  for (const line of lines) {
    if (/^projects?$/i.test(line)) { inProjects = true; continue; }
    if (inProjects && /^(experience|education|skills|work|employment)/i.test(line)) { inProjects = false; }
    if (inProjects && line.length > 3 && line.length < 60 && /^[A-Z]/.test(line)) {
      projectNames.push(line);
    }
  }

  return {
    summary: lines[0] || '',
    skills: foundTech.slice(0, 15),
    technologies: foundTech.filter(t =>
      ['React', 'Node.js', 'Express', 'Next.js', 'Django', 'Spring', 'Angular', 'Vue'].includes(t)
    ),
    tools: foundTech.filter(t => ['Git', 'Docker', 'Kubernetes', 'Webpack', 'Vite'].includes(t)),
    certifications: [],
    achievements: [],
    projects: projectNames.map(name => ({ name, description: '', technologies: [], role: '', impact: '' })),
    experience: [],
    education: []
  };
};

// ─────────────────────────────────────────────────────────────
// STEP 3: Interview Intelligence Generation
// ─────────────────────────────────────────────────────────────

const INTELLIGENCE_SYSTEM_PROMPT = `You are an expert technical interview coach.
Given the structured resume data below, generate interview intelligence for an AI interviewer.
Return ONLY a valid JSON object — no markdown, no explanation.

Return exactly:
{
  "keyTopics": ["topic1", "topic2", "topic3"],
  "highlightedProjects": ["ProjectName1", "ProjectName2"],
  "focusTechnologies": ["tech1", "tech2"],
  "interviewReadySummary": "2-3 sentence summary of the candidate focused on interview angles",
  "suggestedStages": ["resume_discussion", "project_discussion", "technical_concepts"]
}

Rules:
- keyTopics: 5-8 specific topics the interviewer MUST explore (e.g. "CourtSync architecture", "React state management")
- highlightedProjects: all project names, ordered by complexity (most impressive first)
- focusTechnologies: top 5 technologies to deeply probe
- interviewReadySummary: written from the interviewer's perspective, referencing specific projects and skills
- suggestedStages: which interview stages make most sense given the resume`;

/**
 * Generate interview-ready intelligence context from parsed resume data.
 */
const generateResumeIntelligence = async (parsedData) => {
  try {
    const intel = await callGroq(
      INTELLIGENCE_SYSTEM_PROMPT,
      `Parsed resume data:\n\n${JSON.stringify(parsedData, null, 2)}`,
      800
    );
    return sanitizeIntelligence(intel);
  } catch (err) {
    console.warn('[resumeParser] Intelligence generation failed — using fallback:', err.message);
    return fallbackIntelligence(parsedData);
  }
};

const sanitizeIntelligence = (intel) => {
  const ensureArray  = (val) => (Array.isArray(val) ? val.filter(Boolean) : []);
  const ensureString = (val) => (typeof val === 'string' ? val : '');

  return {
    keyTopics:             ensureArray(intel.keyTopics),
    highlightedProjects:   ensureArray(intel.highlightedProjects),
    focusTechnologies:     ensureArray(intel.focusTechnologies),
    interviewReadySummary: ensureString(intel.interviewReadySummary),
    suggestedStages:       ensureArray(intel.suggestedStages)
  };
};

const fallbackIntelligence = (parsedData) => {
  const projectNames = (parsedData.projects || []).map(p => p.name).filter(Boolean);
  const techs = [
    ...(parsedData.technologies || []),
    ...(parsedData.skills || [])
  ].slice(0, 5);

  const keyTopics = [
    ...projectNames.slice(0, 3).map(n => `${n} project details`),
    ...techs.slice(0, 3).map(t => `${t} proficiency`),
    'system design',
    'problem-solving approach'
  ].slice(0, 8);

  return {
    keyTopics,
    highlightedProjects: projectNames,
    focusTechnologies: techs,
    interviewReadySummary: parsedData.summary
      || `The candidate has experience with ${techs.slice(0, 3).join(', ')}. They have worked on ${projectNames.slice(0, 2).join(' and ') || 'multiple projects'}.`,
    suggestedStages: ['introduction', 'resume_discussion', 'project_discussion', 'technical_concepts', 'closing']
  };
};

// ─────────────────────────────────────────────────────────────
// Full Pipeline (convenience function)
// ─────────────────────────────────────────────────────────────

/**
 * Run the complete resume parsing pipeline.
 *
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {Promise<{ originalText, parsedData, intelligenceContext }>}
 */
const processResume = async (buffer, mimeType) => {
  const originalText = await extractText(buffer, mimeType);

  if (!originalText || originalText.length < 50) {
    throw new Error('Resume appears to be empty or unreadable. Please upload a different file.');
  }

  const parsedData = await parseResumeText(originalText);
  const intelligenceContext = await generateResumeIntelligence(parsedData);

  return { originalText, parsedData, intelligenceContext };
};

module.exports = {
  extractText,
  parseResumeText,
  generateResumeIntelligence,
  processResume
};
