// Groq AI Service
// Handles text generation using Groq's LLM API.

const groqService = {
  generateQuestion: async (systemPrompt, userPrompt) => {
    let apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn('[groqService] Warning: GROQ_API_KEY is not configured in .env. Falling back to mock test key.');
      apiKey = 'gsk_mock_key_for_testing';
    }

    // Simulating API failure for robust testing
    if (apiKey === 'gsk_mock_error_trigger') {
      throw new Error('Groq API rate limit or network timeout reached (simulated error).');
    }

    // Mock response support for testing and local environment verification when real keys are not configured
    if (apiKey === 'gsk_mock_key_for_testing') {
      // 1. Analyze candidate's response in userPrompt for trigger patterns to simulate engine scenarios
      if (userPrompt.includes('trigger follow-up about Docker')) {
        let followUpType = 'technical_deep_dive';
        if (userPrompt.includes('trigger followUpType: decision_analysis')) {
          followUpType = 'decision_analysis';
        }

        // If the second Docker question has already been asked, return a third distinct follow-up question
        if (userPrompt.includes('difference between Docker images and containers')) {
          return {
            question: "Got it. What are the best practices for managing persistent data and volume mounts in Docker?",
            stage: "project_discussion",
            topic: "Docker persistent data",
            difficulty: "Medium",
            reasoning: "Third follow-up question about managing volume mounts and persistent data.",
            followUpEligible: true,
            followUpType: 'decision_analysis',
            parentQuestion: "Interesting. Can you detail how Docker containers share the host OS kernel compared to VMs?",
            extractedMetadata: {
              technologies: ["Docker"],
              projects: [],
              behavioralThemes: []
            }
          };
        }

        // If the first Docker question has already been asked, return a second distinct follow-up question
        if (userPrompt.includes('share the host OS kernel compared to VMs')) {
          return {
            question: "That makes sense. Can you explain the difference between Docker images and containers, and how layering works?",
            stage: "project_discussion",
            topic: "Docker images vs containers",
            difficulty: "Medium",
            reasoning: "Second follow-up question about container layering and images.",
            followUpEligible: true,
            followUpType: 'project_exploration',
            parentQuestion: "Interesting. Can you detail how Docker containers share the host OS kernel compared to VMs?",
            extractedMetadata: {
              technologies: ["Docker"],
              projects: [],
              behavioralThemes: []
            }
          };
        }

        // Otherwise return the first follow-up question
        return {
          question: "Interesting. Can you detail how Docker containers share the host OS kernel compared to VMs?",
          stage: "project_discussion",
          topic: "Docker sharing kernel",
          difficulty: "Medium",
          reasoning: "Follow-up question about container virtualization.",
          followUpEligible: true,
          followUpType: followUpType,
          parentQuestion: "What is the most challenging technical decision you had to make in that project, and how did you resolve it?",
          extractedMetadata: {
            technologies: ["Docker"],
            projects: [],
            behavioralThemes: []
          }
        };
      }

      if (userPrompt.includes('trigger duplicate question')) {
        return {
          question: "Tell me about yourself and your journey as a developer.",
          stage: "introduction",
          topic: "developer introduction",
          difficulty: "Easy",
          reasoning: "Attempting to ask warm-up question again (duplicate error simulation).",
          followUpEligible: false,
          extractedMetadata: {
            technologies: [],
            projects: [],
            behavioralThemes: []
          }
        };
      }

      if (userPrompt.includes('trigger validation failure')) {
        return {
          question: "short", // too short, validation will fail!
          stage: "wrong_stage_invalid",
          topic: "invalid",
          difficulty: "Easy",
          reasoning: "Invalid question data format (validation error simulation).",
          followUpEligible: false,
          extractedMetadata: {
            technologies: [],
            projects: [],
            behavioralThemes: []
          }
        };
      }

      const mockQuestions = {
        "introduction": {
          "question": "Tell me about yourself and your journey as a developer.",
          "stage": "introduction",
          "reasoning": "Standard warm-up question to establish candidate context.",
          "topic": "developer introduction",
          "difficulty": "Easy",
          "followUpEligible": false,
          "extractedMetadata": {
            technologies: [],
            projects: [],
            behavioralThemes: []
          }
        },
        "resume_discussion": {
          "question": "I see you have MERN stack experience. Can you tell me about the architecture of a complex project you built?",
          "stage": "resume_discussion",
          "reasoning": "Verify project experience listed on candidate background.",
          "topic": "MERN architecture",
          "difficulty": "Medium",
          "followUpEligible": false,
          "extractedMetadata": {
            technologies: ["MERN"],
            projects: [],
            behavioralThemes: []
          }
        },
        "project_discussion": {
          "question": "What is the most challenging technical decision you had to make in that project, and how did you resolve it?",
          "stage": "project_discussion",
          "reasoning": "Assess problem-solving and architectural choices.",
          "topic": "engineering decisions",
          "difficulty": "Hard",
          "followUpEligible": false,
          "extractedMetadata": {
            technologies: [],
            projects: ["MERN Project"],
            behavioralThemes: []
          }
        },
        "technical_concepts": {
          "question": "How does React state virtualization work, and when would you use it over standard pagination?",
          "stage": "technical_concepts",
          "reasoning": "Evaluate deep frontend technical concept knowledge.",
          "topic": "React rendering performance",
          "difficulty": "Medium",
          "followUpEligible": false,
          "extractedMetadata": {
            technologies: ["React"],
            projects: [],
            behavioralThemes: []
          }
        },
        "scenario_questions": {
          "question": "If your MERN application is suffering from high CPU load on the Node server, how would you profile and identify the bottleneck?",
          "stage": "scenario_questions",
          "reasoning": "Test practical troubleshooting and profiling abilities.",
          "topic": "Node performance profiling",
          "difficulty": "Hard",
          "followUpEligible": false,
          "extractedMetadata": {
            technologies: ["Node.js"],
            projects: [],
            behavioralThemes: []
          }
        },
        "closing": {
          "question": "What is your main motivation for this role, and do you have any questions for me?",
          "stage": "closing",
          "reasoning": "Standard closing wrap-up question.",
          "topic": "closing discussion",
          "difficulty": "Easy",
          "followUpEligible": false,
          "extractedMetadata": {
            technologies: [],
            projects: [],
            behavioralThemes: []
          }
        }
      };

      // Stage lookup in user prompt to pick matching mock response
      let stage = 'introduction';
      if (userPrompt.includes('Requested Next Stage: project_discussion')) stage = 'project_discussion';
      else if (userPrompt.includes('Requested Next Stage: resume_discussion')) stage = 'resume_discussion';
      else if (userPrompt.includes('Requested Next Stage: technical_concepts')) stage = 'technical_concepts';
      else if (userPrompt.includes('Requested Next Stage: scenario_questions')) stage = 'scenario_questions';
      else if (userPrompt.includes('Requested Next Stage: closing')) stage = 'closing';

      console.log(`[groqService Mock] stage: ${stage}, includes trigger: ${userPrompt.includes('trigger exceptional performance')}`);

      if (stage === 'resume_discussion' && userPrompt.includes('trigger exceptional performance')) {
        return {
          question: "I see you have MERN stack experience. Can you tell me about the architecture of a complex project you built?",
          stage: "resume_discussion",
          reasoning: "Verify project experience listed on candidate background.",
          topic: "MERN architecture",
          difficulty: "Medium",
          followUpEligible: true,
          extractedMetadata: {
            technologies: ["React", "Node", "MongoDB", "Express", "Docker"],
            projects: ["MERN Project"],
            behavioralThemes: []
          }
        };
      }

      return mockQuestions[stage] || mockQuestions.introduction;
    }

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API returned status ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from Groq API.');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('[groqService.generateQuestion] Error:', error);
      throw error;
    }
  },

  evaluateAnswer: async (role, question, answer, stage, difficulty) => {
    let apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn('[groqService] Warning: GROQ_API_KEY is not configured in .env. Falling back to mock key for evaluation.');
      apiKey = 'gsk_mock_key_for_testing';
    }

    if (apiKey === 'gsk_mock_error_trigger') {
      throw new Error('Groq API rate limit or network timeout reached (simulated error).');
    }

    if (apiKey === 'gsk_mock_key_for_testing') {
      const lowerAnswer = (answer || '').toLowerCase();
      if (lowerAnswer.includes('restart')) {
        return {
          score: 40,
          accuracy: 50,
          completeness: 20,
          communication: 60,
          reasoning: 30,
          tradeoffAwareness: 10,
          problemSolving: 30,
          confidence: 60,
          strengths: ["Attempted remediation"],
          weaknesses: ["No log analysis", "No root cause investigation", "No rollback strategy", "No monitoring discussion"],
          missingConcepts: ["Metrics", "Alerts", "Incident response"],
          interviewerNotes: "Candidate jumped immediately to restarting the server without systematic diagnostics."
        };
      }

      return {
        score: 80,
        accuracy: 85,
        completeness: 75,
        communication: 85,
        reasoning: 80,
        tradeoffAwareness: 70,
        problemSolving: 80,
        confidence: 80,
        strengths: ["Demonstrated foundational logic", "Spoke clearly about the core approach"],
        weaknesses: ["Lacked coverage of potential database write overhead limits"],
        missingConcepts: ["B-Trees write overhead", "Isolation levels"],
        interviewerNotes: "Good solid baseline. Focus on trade-offs next."
      };
    }

    try {
      const systemPrompt = `You are an elite technical evaluator and interviewer. Your job is to rigorously evaluate a candidate's response to an interview question.
You must analyze the candidate's answer based on the following seven criteria:
1. Technical Accuracy
2. Completeness
3. Communication
4. Reasoning
5. Tradeoff Awareness
6. Problem Solving
7. Confidence

You must output a single JSON object in this exact format, with no extra text:
{
  "score": number (overall score from 0 to 100),
  "accuracy": number (0 to 100),
  "completeness": number (0 to 100),
  "communication": number (0 to 100),
  "reasoning": number (0 to 100),
  "tradeoffAwareness": number (0 to 100),
  "problemSolving": number (0 to 100),
  "confidence": number (0 to 100),
  "strengths": ["string citing specific strengths shown in their answer"],
  "weaknesses": ["string citing specific weaknesses or omissions in their answer"],
  "missingConcepts": ["specific technical or behavioral concepts that were missing"],
  "interviewerNotes": "summary notes about candidate's delivery, communication, or logical gaps"
}

Rigor Rules:
- If the candidate's answer is extremely short, one-line, low effort, or evades the question, assign a low score (e.g. 15-35) and list missing concepts and weaknesses clearly.
- Citations must be based on actual candidate text. Do NOT invent strengths or weaknesses.
- The evaluation must be fair, direct, and objective.`;

      const userPrompt = `Selected Role: ${role || 'Software Engineer'}
Interview Stage: ${stage || 'technical_concepts'}
Difficulty Level: ${difficulty || 'medium'}
Question: ${question}
Candidate's Answer: ${answer || '[No response provided]'}`;

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.2
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API returned status ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from Groq API.');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('[groqService.evaluateAnswer] Error:', error);
      throw error;
    }
  },
};

module.exports = groqService;
