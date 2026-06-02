/**
 * Question Template Library Engine — Module 18
 */

const { classifyRole } = require('../interviewEngine');

const TEMPLATE_LIBRARY = {
  sde: {
    oop: {
      competency: "OOP",
      ask: "What OOP principles did you apply in your project?",
      followUp: "Which of those principles was most useful in organizing your codebase or managing complexity?",
      challenge: "What would happen to the project's maintainability or extensibility if you ignored that principle?"
    },
    dbms: {
      competency: "DBMS",
      ask: "What was the most expensive query or database operation in your system?",
      followUp: "How did you identify it as the most expensive query, and what metrics did you analyze?",
      challenge: "What database optimization or architectural change would you implement if traffic increased 10x?"
    },
    debugging: {
      competency: "Debugging",
      ask: "Imagine a critical production issue occurs. How would you investigate and resolve it?",
      followUp: "What logs, metrics, or diagnostic data would you collect first?",
      challenge: "What if the logs show nothing useful and there are no active alerts? How would you proceed?"
    },
    api_design: {
      competency: "API Design",
      ask: "When designing a new backend API, what endpoints would you create and how would you structure the resources?",
      followUp: "How would you secure those endpoints and handle authentication and rate limiting?",
      challenge: "How would your API design and data transmission strategy change if you had to support 1 million active users?"
    }
  },
  data_science: {
    business_metrics: {
      competency: "Business Metrics",
      ask: "A key business metric changes unexpectedly. How would you investigate and identify the root cause?",
      followUp: "What statistical hypotheses would you formulate and test first?",
      challenge: "What if the high-level data looks normal and shows no obvious anomalies? How do you dig deeper?"
    },
    experiment_design: {
      competency: "Experiment Design",
      ask: "The product team wants to test a new feature. How would you design the A/B experiment?",
      followUp: "What guardrail and primary metrics would you track during the test?",
      challenge: "How would you determine statistical significance and ensure there is no sample ratio mismatch?"
    },
    model_failure: {
      competency: "Model Failure",
      ask: "A machine learning model in production starts to degrade in accuracy or performance. What would you investigate?",
      followUp: "How would you verify the root cause of this degradation (e.g. data drift vs concept drift)?",
      challenge: "How would you design a feedback loop or system fallback to prevent this from happening again?"
    },
    sql_reasoning: {
      competency: "SQL Reasoning",
      ask: "The business needs to answer a complex question from our raw user logs. How would you retrieve the data using SQL?",
      followUp: "How would you optimize that query if it was scanning massive tables?",
      challenge: "What happens to your retrieval strategy if the table grows 100x and query latency must stay under 500ms?"
    }
  },
  frontend: {
    performance: {
      competency: "Performance",
      ask: "A page in your application becomes slow or unresponsive. How would you diagnose the performance bottleneck?",
      followUp: "How would you optimize it (e.g., rendering cycles, layout shifts, or bundle size)?",
      challenge: "What if your performance optimization makes the code significantly harder to read or maintain?"
    },
    state_management: {
      competency: "State Management",
      ask: "As your frontend application grows, state becomes highly complex. How would you structure and manage it?",
      followUp: "Why did you choose that specific state management pattern over alternatives?",
      challenge: "In what scenarios or scaling limits would this state management approach become problematic?"
    }
  },
  backend: {
    scaling: {
      competency: "Scaling",
      ask: "If traffic to your backend services grows dramatically, what component or layer breaks first?",
      followUp: "How would you fix it or configure safeguards to handle that scale?",
      challenge: "What engineering tradeoffs or complexity does your proposed scaling solution introduce?"
    },
    authentication: {
      competency: "Authentication",
      ask: "How would you design a secure user authentication and authorization system?",
      followUp: "How would you secure it against token forgery, session hijacking, or brute force attacks?",
      challenge: "How would your auth system handle token compromise or secret rotation without forcing all users to log out?"
    }
  },
  mle: {
    deployment: {
      competency: "Deployment",
      ask: "A machine learning model is ready for production. How would you deploy and serve it?",
      followUp: "How would you monitor the model's latency, throughput, and predictions in real time?",
      challenge: "How would you detect model drift and trigger automated retraining?"
    }
  },
  behavioral: {
    conflict: {
      competency: "Conflict Resolution",
      ask: "Tell me about a time you faced a difficult situation or conflict with a colleague.",
      followUp: "How did you handle the situation and work to find a resolution?",
      challenge: "If you could go back, what would you do differently to handle or prevent that conflict?"
    },
    deadline: {
      competency: "Deadline Pressure",
      ask: "Describe a scenario where you faced intense pressure or a tight deadline to deliver a project.",
      followUp: "How did you manage priorities and communicate progress under that pressure?",
      challenge: "What did you sacrifice in terms of code quality or scope, and how did you repay that technical debt?"
    }
  }
};

/**
 * Retrieve templates for a specific role category.
 */
const getTemplatesForRole = (roleCategory) => {
  const libraries = [];
  
  if (roleCategory === 'sde') {
    libraries.push(TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'frontend') {
    libraries.push(TEMPLATE_LIBRARY.frontend, TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'backend') {
    libraries.push(TEMPLATE_LIBRARY.backend, TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'fullstack') {
    libraries.push(TEMPLATE_LIBRARY.frontend, TEMPLATE_LIBRARY.backend, TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'data_science') {
    libraries.push(TEMPLATE_LIBRARY.data_science);
  } else if (roleCategory === 'mle') {
    libraries.push(TEMPLATE_LIBRARY.mle, TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'devops') {
    libraries.push(TEMPLATE_LIBRARY.backend, TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'qa') {
    libraries.push(TEMPLATE_LIBRARY.sde);
  } else if (roleCategory === 'data_analyst') {
    libraries.push(TEMPLATE_LIBRARY.data_science);
  } else if (roleCategory === 'security') {
    libraries.push(TEMPLATE_LIBRARY.backend, TEMPLATE_LIBRARY.sde);
  } else {
    libraries.push(TEMPLATE_LIBRARY.sde); // default fallback
  }

  const merged = {};
  libraries.forEach(lib => {
    Object.assign(merged, lib);
  });
  return merged;
};

/**
 * Select a matching template for the active stage.
 */
const selectTemplateForStage = (interview, stage) => {
  if (['introduction', 'closing'].includes(stage)) {
    return null; // Free-form questions are used here
  }

  const { role, interviewType } = interview;
  const classifiedRole = classifyRole(role, interviewType);

  let templates = {};
  if (stage === 'behavioral_questions') {
    templates = TEMPLATE_LIBRARY.behavioral;
  } else {
    templates = getTemplatesForRole(classifiedRole);
  }

  const usedTemplates = interview.usedTemplates || [];
  const availableKeys = Object.keys(templates).filter(key => !usedTemplates.includes(key));

  let selectedKey = null;
  if (availableKeys.length > 0) {
    const stageLower = stage.toLowerCase();
    selectedKey = availableKeys.find(key => {
      const temp = templates[key];
      return stageLower.includes(temp.competency.toLowerCase()) || stageLower.includes(key);
    });

    if (!selectedKey) {
      selectedKey = availableKeys[0]; // pick first available
    }
  } else {
    // Recycle templates if all are used
    const allKeys = Object.keys(templates);
    selectedKey = allKeys[0] || null;
  }

  if (selectedKey) {
    return {
      templateId: selectedKey,
      ...templates[selectedKey]
    };
  }
  return null;
};

module.exports = {
  TEMPLATE_LIBRARY,
  getTemplatesForRole,
  selectTemplateForStage
};
