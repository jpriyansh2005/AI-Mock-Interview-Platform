/**
 * Question Engine & Stage Orchestrator
 *
 * Implements the Semi-Structured Interview Engine. Orchestrates stages, builds question queues
 * based on interview type, duration, and resume uploads, and structures natural transitions.
 */

// Centralised Mock Question Pools
const TECHNICAL_QUESTION_BANK = {
  introduction: [
    "Tell me about yourself and your journey as a developer.",
    "Walk me through your professional background and core focus areas.",
    "What got you interested in software engineering/technology, and what drives you today?",
    "Walk me through the most significant milestone in your development career so far.",
    "How do you keep up with changing tech stacks and continuous learning?"
  ],
  resume_discussion: [
    "Looking at your profile, could you detail a complex project you worked on and the technologies you selected?",
    "You have listed several tools and technologies. Which ones do you feel most comfortable with, and why?",
    "Describe a time when you had to optimize performance or resource utilization in a project listed on your resume. What was the impact?",
    "For one of the systems mentioned in your resume, how did you handle data consistency, error handling, and reliability?",
    "If you had to scale the core architecture of one of your resume projects by 100x, where would the bottleneck be and how would you redesign it?"
  ],
  project_discussion: [
    "Tell me about a challenging project you built recently. What architectural decisions are you most proud of?",
    "Can you describe a technical challenge you faced during development and how you went about solving it?"
  ],
  technical_concepts: {
    // Role-specific concept questions
    default: [
      "Explain how REST APIs compare to GraphQL and the trade-offs of both.",
      "How do you manage complex application state across multiple components or views?",
      "What are the main security vulnerabilities in modern web applications, and how do you mitigate them?",
      "Explain the difference between SQL and NoSQL databases, and when you would use each.",
      "How do you handle asynchronous operations and error logging in production code?"
    ],
    mern: [
      "What happens behind the scenes when a state change occurs in a React component?",
      "How do you optimize render performance in React? Explain useMemo, useCallback, and virtualization.",
      "What is Node.js's event loop, and how does it handle non-blocking asynchronous I/O?",
      "How do you design database indexes in MongoDB to optimize slow query performance?",
      "How does JWT-based stateless authentication work, and how do you secure user credentials?"
    ],
    frontend: [
      "What is rendering performance optimization? Explain browser paint cycles, layout reflows, and GPU acceleration.",
      "How does React's Virtual DOM work, and how does reconciliation compare to raw DOM operations?",
      "Explain CSS container queries and modern responsive layout paradigms (Flexbox vs Grid).",
      "How do you structure global state management using Context API, Redux Toolkit, or Zustand?",
      "What are Web Vitals, and how do you optimize Core Web Vitals like LCP, FID, and CLS?"
    ],
    backend: [
      "How does Node.js handle CPU-intensive tasks without blocking the main event loop?",
      "Explain database normalization vs. denormalization, and when to use MongoDB embedding vs. referencing.",
      "What are the best practices for structuring backend RESTful APIs, routing layers, and controllers?",
      "How do you implement scalable microservice architectures and manage service-to-service communication?",
      "Explain transaction management, ACID properties, and how MongoDB handles multi-document transactions."
    ]
  },
  scenario_questions: [
    "Suppose your backend API suddenly experiences a massive traffic spike and becomes slow in production. How would you diagnose and scale it?",
    "A user reports that they are unable to log in after your team pushed a new deployment. What is your step-by-step debugging flow?",
    "Imagine you are refactoring a legacy codebase and find severe security exploits. How do you communicate this risk to management and schedule fixes?",
    "Your database latency has spiked, and query threads are backing up. Walk me through your diagnostics and recovery plan.",
    "You detect that your system's cache is serving stale data to a subset of users. How do you identify the cause and guarantee cache consistency?",
    "A third-party API that your service depends on becomes sluggish and starts failing intermittently. How do you handle this defensively."
  ],
  cs_fundamentals: [
    "Explain abstraction vs encapsulation with a real-world software design example.",
    "Can you share a scenario where you practically utilized polymorphism to write clean, extensible code?",
    "How would you design a simple class hierarchy for a payment processing system supporting Credit Card, PayPal, and Crypto?",
    "Explain the difference between a process and a thread. How does multi-threading work under CPU-bound tasks?",
    "What is database normalization? When and why would you denormalize a schema for performance?",
    "How do database indexes work internally (e.g. B-Trees), and how do they optimize slow query lookups?",
    "Describe step-by-step what happens behind the scenes when a client visits google.com.",
    "Compare TCP and UDP. In what engineering scenarios would you choose one over the other?",
    "Walk me through the complete security handshake and data transfer flow in an HTTPS request.",
    "Explain how you would select a data structure to optimize lookups in a real-time leaderboard system with millions of active users."
  ],
  behavioral_questions: [
    "Describe a time when you had to make a critical technical decision under tight deadline pressure. How did you navigate the tradeoffs?",
    "Tell me about a time when you had a disagreement with another developer or team member regarding software architecture. How did you resolve it?",
    "Can you share an experience where you had to adapt quickly to a major shift in product requirements midway through development?",
    "Describe a project scenario where you had to debug an issue under pressure or handle an unexpected production outage.",
    "Tell me about a time when you had to take ownership of a poorly documented or legacy component. How did you handle it?",
    "Describe a situation where you had to explain a complex technical concept to a non-technical stakeholder.",
    "Tell me about a project that failed or didn't meet expectations. What did you learn?",
    "Describe a time when you received critical feedback on your code. How did you react and improve?"
  ],
  frontend_concepts: [
    "Why does React re-render? Walk me through state/props changes and rendering optimization.",
    "Explain how browser paint and reflow cycles work, and how to optimize layout shifts.",
    "How do you manage complex global state using context, Redux, or Zustand?",
    "Explain the difference between client-side rendering (CSR), server-side rendering (SSR), and static site generation (SSG).",
    "How does the browser's event loop relate to frontend UI rendering and thread blocking?",
    "Explain the concept of Web Vitals and how to optimize Largest Contentful Paint (LCP) and Cumulative Layout Shift (CLS).",
    "How does the browser's Garbage Collector handle memory management for JavaScript heap allocations?",
    "What is the difference between Shadow DOM, Virtual DOM, and the real DOM?",
    "Explain cross-origin resource sharing (CORS) and how you configure/handle it on the client side.",
    "What are HTTP/2 and HTTP/3 multiplexing, and how do they impact frontend resource loading strategies?"
  ],
  ui_scenarios: [
    "Suppose a page in your React app has heavy list items and scrolls sluggishly. How do you diagnose and fix it?",
    "How do you implement accessible keyboard navigation and ARIA attributes for a complex modal component?",
    "You need to build a dynamic form builder where field inputs depend on other fields' values. How do you structure the state to avoid unnecessary renders?",
    "A user reports that a styled UI layout breaks completely on Safari but works on Chrome. How do you debug and resolve it?",
    "You are tasked with building a real-time collaborative rich-text editor frontend. How would you handle synchronization and rendering updates smoothly?",
    "Describe how you would design and implement an image lazy-loading component from scratch without using third-party packages.",
    "Your application has a large dashboard with charts that update every second, causing CPU usage to spike. How do you optimize it?",
    "How would you build a micro-frontend shell application that dynamically loads and displays independent sub-apps?"
  ],
  backend_fundamentals: [
    "Design an authentication flow using stateless JWTs. How do you handle token revocation and expiration safely?",
    "Compare SQL databases against NoSQL databases, detailing when to use embedding vs referencing in MongoDB.",
    "How does Node.js's event loop handle asynchronous non-blocking operations without multi-threading?",
    "Explain the difference between horizontal and vertical database scaling, and when to use sharding.",
    "What are database transactions, and how does your database ensure ACID compliance?",
    "Explain standard API security practices, specifically mitigating XSS, CSRF, and SQL Injection.",
    "How does a connection pooler like PgBouncer or generic database connection pools optimize database connections?",
    "Explain the difference between TCP/UDP-based protocols, and in what backend scenarios you would choose WebSockets over gRPC.",
    "What are database lock levels (e.g. row-level vs table-level locks), and how do you prevent deadlocks in high-concurrency systems?",
    "Explain how Redis clustering works and how you handle cache stampede and cache penetration."
  ],
  scalability_scenarios: [
    "Design a backend architecture for a service scaling up to 1 million daily active users. What caching and scaling strategies do you use?",
    "A database becomes sluggish under heavy write operations. How do you handle replica lagging and implement write scaling?",
    "Your system needs to process millions of webhook notifications from a third party. How do you buffer the load and guarantee processing?",
    "You need to prevent double-charging users in a payment system when they double-click the buy button. How do you design this idempotency?",
    "Describe how you design a rate limiter to protect public API endpoints from DDoS and abuse.",
    "How would you design a distributed unique ID generator (like Snowflake) that works at scale without central coordination?",
    "Your distributed transaction across three microservices has failed halfway. How do you ensure eventual consistency (e.g., Saga pattern)?",
    "Describe how you would architect a search autocomplete system for a high-traffic e-commerce site.",
    "A cache invalidation bug causes your database to receive 10x traffic suddenly. How do you design a system to survive cache stampede/misses?",
    "Explain how you would design a notification service capable of sending millions of push, email, and SMS messages per minute."
  ],
  system_integration: [
    "Explain the security and integration flow when connecting a frontend web client with a payment gateway service.",
    "How do you implement real-time bidirectional messaging between a client and server? Compare WebSockets vs polling.",
    "Describe how you coordinate schema migrations between backend databases and frontend client deployments without downtime.",
    "How do you design a secure API gateway that handles authentication, rate limiting, and request routing for multiple internal microservices?",
    "How do you integrate a third-party OAuth provider (e.g., Google or GitHub Sign-In) into your custom user database?",
    "Describe the integration and validation flow when processing large multi-part file uploads directly to S3 from a client application."
  ],
  machine_learning: [
    "Explain the Random Forest algorithm. Why and when would you choose it over a single Decision Tree?",
    "How do you handle severe class imbalance in a classification dataset?",
    "Compare Precision vs Recall. In what business scenarios would you optimize for one over the other?",
    "Explain the bias-variance tradeoff in Machine Learning models.",
    "What is regularization in machine learning? Compare L1 (Lasso) vs L2 (Ridge) regularization.",
    "How do you perform feature selection and feature engineering for a high-dimensional dataset?",
    "What is the difference between bagging and boosting? Give examples of algorithms that use each.",
    "Explain how Support Vector Machines (SVM) find the optimal hyperplane, and how the kernel trick works.",
    "How do you handle missing values and categorical features in data preprocessing for linear vs tree-based models?",
    "Explain the mathematical formulation and intuition behind Logistic Regression."
  ],
  statistics: [
    "Explain the Central Limit Theorem and its significance in statistical hypothesis testing.",
    "What is the bias-variance tradeoff in Machine Learning models?",
    "Explain p-values and Type I vs Type II errors in hypothesis testing.",
    "What is A/B testing, and how do you determine statistical significance and sample size?",
    "How does the law of large numbers apply to statistical inference in experimental design?",
    "Explain covariance and correlation. What is the difference between Pearson and Spearman correlation?",
    "Describe how you check for multicollinearity in regression models, and why it is problematic.",
    "What is Bayesian inference, and how does it differ from Frequentist statistical approach?"
  ],
  problem_solving: [
    "Walk me through how you select an optimal data structure to solve a real-time leaderboard lookup problem.",
    "How would you optimize search and retrieval times in a large, unindexed dataset?",
    "You are given a stream of numbers and need to find the median at any point in time. Explain your approach.",
    "How would you design an algorithm to detect cycles in a large dependency graph (e.g., package manager resolving imports)?"
  ],
  ml_concepts: [
    "Explain gradient descent and how learning rate adjustments affect model convergence.",
    "How do you identify and mitigate overfitting during the model training phase?",
    "Explain cross-validation and why it is essential for model validation.",
    "What is the difference between supervised, unsupervised, and semi-supervised learning?",
    "Explain the architecture of a multi-layer perceptron (MLP) and how backpropagation works.",
    "What are activation functions, and why is ReLU preferred over Sigmoid in deep neural networks?",
    "Explain the transformer self-attention mechanism and how it differs from recurrent networks.",
    "How do generative models (like GANs or Diffusion models) differ from discriminative models?"
  ],
  deployment: [
    "How do you design a model serving pipeline that supports real-time inference with sub-50ms latency?",
    "Explain green/blue vs canary deployments for machine learning models in production.",
    "How do you package and containerize an ML model with its dependencies for cloud serving.",
    "Explain model quantization and pruning, and how they optimize inference speed.",
    "How do you architect a batch inference pipeline for scoring millions of customer profiles daily?",
    "What is the role of Triton Inference Server or TorchServe in maximizing GPU utilization during ML serving?",
    "How would you handle cold starts and autoscaling for ML model hosting in serverless functions?",
    "Explain the architectural tradeoffs of running ML model inference on the edge (device) vs in the cloud."
  ],
  mlops: [
    "How do you build a monitoring pipeline to detect data and concept drift in a deployed model?",
    "Describe the components of an automated ML training and evaluation pipeline.",
    "How do you track experiments, model metadata, and model registry configurations in an ML pipeline?",
    "What are feature stores, and how do they prevent training-serving skew in machine learning?",
    "How do you design a CI/CD system that triggers model retraining when new training data becomes available?"
  ],
  production_scenarios: [
    "A production deployment has just failed and users are seeing 500 errors. Walk me through your diagnostics and recovery flow.",
    "An API's response latency doubles overnight. How do you approach root cause analysis?",
    "Your server memory usage is steadily climbing until the process crashes. How do you profile and debug this memory leak?",
    "A third-party authentication provider goes down intermittently. How do you design your login flow to handle this gracefully?",
    "Your background queue tasks are failing because of database lock contention. How do you diagnose and resolve this lockup?",
    "Your production logs show a massive spike in database deadlocks. How do you track down the queries causing them and fix the code?",
    "A service suffers from sudden, high CPU load. Profiling shows it is spending 80% of its time on garbage collection. How do you troubleshoot this?",
    "You notice an S3 storage bucket billing is skyrocketing. How do you investigate the usage pattern and optimize the costs?"
  ],
  infrastructure: [
    "How does Kubernetes manage self-healing for containerized applications when a pod crashes?",
    "Compare containerization via Docker with virtual machines, focusing on kernel sharing and resource overhead.",
    "What is Infrastructure as Code (IaC)? What are the advantages of using Terraform over manual cloud setups?",
    "Explain how a Load Balancer distributes traffic, and the differences between Layer 4 and Layer 7 load balancing.",
    "How do you set up an automated CI/CD pipeline that safely builds, tests, and deploys to production?",
    "Explain the concept of GitOps and how tools like ArgoCD reconcile target cluster state with git repositories.",
    "How do you design a multi-region highly available infrastructure database cluster that can tolerate the outage of an entire AWS region?",
    "What is the difference between secret management in HashiCorp Vault versus environment variables, and why does it matter?"
  ],
  testing_concepts: [
    "Explain the testing pyramid. How do you balance unit, integration, and end-to-end tests?",
    "What is your test strategy when refactoring a mission-critical legacy backend API?",
    "What is Test-Driven Development (TDD)? What are its benefits and drawbacks in a fast-paced product cycle?",
    "Explain regression testing and how you choose which test suites to run on hotfix deployments.",
    "How do you test for concurrency, race conditions, and thread safety in your application code?",
    "Explain the difference between mock, stub, and spy in unit testing, and when to use each.",
    "What is contract testing (e.g., Pact), and how does it prevent integration failures in microservices?",
    "How do you measure and analyze test coverage? Is 100% code coverage always a desirable goal?",
    "Explain chaos engineering (e.g., Chaos Monkey) and how you test the resilience of your systems in production.",
    "How do you test database migration scripts to ensure they don't break existing data structures or lock tables?"
  ],
  automation: [
    "How do you design a robust, flaky-resistant automation framework using Selenium or Playwright?",
    "Describe how you integrate automated testing gates into a production CI/CD pipeline.",
    "How do you automate API testing to verify status codes, JSON response schemas, and latency baselines?",
    "Explain Page Object Model (POM) and how it improves automation test suite maintainability.",
    "How would you implement automated visual regression testing to capture UI pixel diffs?",
    "How do you set up dynamic mock servers in your end-to-end test automation suites to decouple third-party API dependencies?"
  ],
  data_interpretation: [
    "Explain how you would write a SQL query to find the second highest salary in an employee table.",
    "Describe the difference between inner join, left join, and outer join, and when to use each.",
    "Imagine you have a dashboard with a high bounce rate. How do you analyze user behavior to determine the root cause?",
    "What is the difference between A/B testing and multivariate testing? How do you calculate statistical significance?",
    "How do you handle null values, duplicates, and outliers during the data cleaning phase?",
    "Explain how you would use Excel formulas or pandas functions to pivot a dataset for monthly metrics reporting.",
    "Describe a time when you had to explain a complex data insight or metric trend to a business stakeholder.",
    "What is cohort analysis, and how would you design a dashboard to track customer retention over time?",
    "Explain the concept of KPI (Key Performance Indicator). How do you select which metrics to track for a new product launch?",
    "How do you identify correlation vs. causation when analyzing user engagement metrics?"
  ],
  security_concepts: [
    "Explain the difference between authentication and authorization. Give real-world examples of how they are implemented.",
    "What are the top security risks in modern web applications according to the OWASP Top 10?",
    "How do you secure user passwords before storing them in a database? Compare hashing vs encryption and salt.",
    "Explain how Cross-Site Scripting (XSS) works, and what secure coding practices prevent it.",
    "Describe a Cross-Site Request Forgery (CSRF) attack, and how CSRF tokens mitigate this risk.",
    "What is SQL Injection, and how do parameterized queries or ORMs protect against it?",
    "Explain the Principle of Least Privilege and how it applies to cloud IAM policies or service account permissions.",
    "What is the difference between symmetric and asymmetric encryption? In what scenarios do you use each?",
    "How do you secure transmission of sensitive data over HTTPS? Describe the role of SSL/TLS certificates.",
    "What are CORS (Cross-Origin Resource Sharing) policies, and how do you configure them securely to prevent unauthorized API requests?"
  ],
  closing: [
    "Why do you believe you are the most suitable fit for this engineering role?",
    "Do you have any questions for me regarding our team, product stack, or engineering culture?"
  ]
};

const HR_QUESTION_BANK = {
  introduction: [
    "Tell me about yourself and walk me through your professional background.",
    "Could you share what motivated you to pursue this career path?",
    "Walk me through your resume highlights and what brings you to this interview today.",
    "How would you summarize your professional journey and key areas of expertise?",
    "What are some of the most rewarding aspects of your professional career so far?"
  ],
  behavioral_questions: [
    "Tell me about a challenging situation you faced at work and how you went about navigating it.",
    "Describe a time when you had to work under intense pressure or facing a tight project deadline.",
    "Can you share an example of a goal you set for yourself and the steps you took to achieve it?",
    "Describe a time when you made a mistake at work. How did you handle it, and what did you learn?",
    "Tell me about a time when you had to work closely with someone whose working style was very different from yours.",
    "Describe a situation where you had to persuade others to adopt your point of view or architectural direction.",
    "Can you share an experience where you had to quickly adapt to a major change in a project's scope or timeline?",
    "Describe a time when you went above and beyond your regular duties to ensure a project's success.",
    "Tell me about a time when you had to manage conflicting priorities. How did you decide what to focus on first?",
    "Describe a situation where you had to deliver bad news or difficult feedback to a colleague or manager.",
    "Tell me about a time when you had to learn a completely new tool or domain very quickly to resolve a project issue.",
    "Describe a conflict you had within a team environment. How did you address it, and what was the outcome?"
  ],
  situational_questions: [
    "How would you handle a conflict of opinions with a team member during a critical project stage?",
    "What would you do if your manager assigned you unrealistic deadlines for a new deliverable?",
    "Imagine you are in a team project and a key member is underperforming. How do you handle it?"
  ],
  strengths_weaknesses: [
    "What do you consider to be your core professional strengths?",
    "What is one weakness or area of improvement you are actively working on?"
  ],
  career_motivation: [
    "Why are you interested in joining our company, and what do you hope to get out of this role?",
    "Where do you see yourself professionally in the next three to five years?",
    "What makes our company stand out to you compared to other opportunities you might be considering?",
    "What kind of team culture or environment allows you to do your best work?",
    "What are your long-term career goals, and how does this role align with those aspirations?",
    "What specific value or unique perspective do you hope to bring to our engineering organization?"
  ],
  closing: [
    "Why should we hire you for this role? What makes you stand out?",
    "Do you have any questions for us about the team structure, expectations, or company culture?"
  ]
};

// Conversational Stage Transition Messages
const STAGE_TRANSITION_MESSAGES = {
  resume_discussion: "Great start. Let's look over your profile and discuss some of your resume background.",
  project_discussion: "Excellent. I'd like to shift our focus and talk about your practical project experience.",
  cs_fundamentals: "Excellent. Let's now shift to Computer Science fundamentals to probe your understanding of core concepts.",
  technical_concepts: "Perfect. Let's move into some technical core concepts and fundamental knowledge.",
  scenario_questions: "Very interesting. Now, let's go over a few practical scenario-based problems to see how you think on your feet.",
  behavioral_questions: "Thank you. Let's transition into some behavioral questions to talk about how you work in team environments.",
  situational_questions: "Great. Now I'd like to walk through a few situational scenarios you might encounter.",
  strengths_weaknesses: "Let's touch upon your working style and talk about your strengths and areas of growth.",
  career_motivation: "Excellent. Finally, let's talk a bit about your career goals and what motivates you.",
  frontend_concepts: "Excellent. Let's shift our focus to core Frontend concepts and UI architecture.",
  ui_scenarios: "Great. Now let's explore some UI engineering and user interface troubleshooting scenarios.",
  backend_fundamentals: "Perfect. Let's move into backend fundamentals and core server-side architectures.",
  scalability_scenarios: "Excellent. Now, let's go over some scalability and distributed system design scenarios.",
  system_integration: "Very interesting. Let's look at system integration and connecting frontend and backend systems.",
  machine_learning: "Great. Let's transition to Machine Learning algorithms and core ML model architectures.",
  statistics: "Perfect. Let's dive into statistical methods, probability, and evaluations.",
  problem_solving: "Excellent. Let's work through a logical or math problem solving scenario.",
  ml_concepts: "Excellent. Let's now explore ML concepts and training methodologies.",
  deployment: "Great. Let's shift to ML model deployment and serving setups.",
  mlops: "Very good. Let's touch upon MLOps, drift detection, and monitoring.",
  production_scenarios: "Perfect. Now let's work through some real-world production incidents and system debugging.",
  infrastructure: "Excellent. Let's move into infrastructure design, containers, and cloud orchestrators.",
  testing_concepts: "Perfect. Let's shift to testing concepts, strategies, and methodologies.",
  automation: "Great. Let's discuss automation frameworks and end-to-end testing systems.",
  data_interpretation: "Excellent. Let's move into data interpretation, statistics, and business metrics analysis.",
  security_concepts: "Perfect. Let's shift our focus to security concepts, authorization, and secure coding practices.",
  closing: "We're wrapping up. I have a couple of final questions to close out our conversation."
};

/**
 * Classify role string to one of the universal blueprints.
 */
const classifyRole = (role = "", interviewType = "technical") => {
  if (interviewType === 'hr') return 'hr';
  
  const r = role.toLowerCase();
  if (r.includes('data analyst') || r.includes('business analyst') || r.includes('systems analyst')) {
    return 'data_analyst';
  }
  if (r.includes('security') || r.includes('cyber') || r.includes('infosec')) {
    return 'security';
  }
  if (r.includes('frontend') || r.includes('front-end') || r.includes('ui') || r.includes('react') || r.includes('vue')) {
    return 'frontend';
  }
  if (r.includes('backend') || r.includes('back-end') || r.includes('node') || r.includes('express') || r.includes('django') || r.includes('spring')) {
    return 'backend';
  }
  if (r.includes('fullstack') || r.includes('full-stack') || r.includes('full stack')) {
    return 'fullstack';
  }
  if (r.includes('machine learning') || r.includes('ml engineer') || r.includes('mle')) {
    return 'mle';
  }
  if (r.includes('data science') || r.includes('data scientist') || r.includes('ml scientist')) {
    return 'data_science';
  }
  if (r.includes('devops') || r.includes('sre') || r.includes('site reliability') || r.includes('infrastructure')) {
    return 'devops';
  }
  if (r.includes('qa') || r.includes('sdet') || r.includes('testing') || r.includes('test engineer')) {
    return 'qa';
  }
  return 'sde';
};

/**
 * Identify if the role is a Software Engineer (SDE) role.
 */
const isSdeRole = (role = "") => {
  const r = role.toLowerCase();
  return r.includes('software engineer') || r.includes('sde') || r.includes('software developer');
};

/**
 * Build dynamic questions queue based on type, duration, and optional resume.
 */
const generateQuestionsQueue = ({ interviewType, role = "", duration, hasResume = false }) => {
  const queue = [];
  const durationMin = parseInt(duration, 10) || 20;
  const classifiedRole = classifyRole(role, interviewType);
  const bank = interviewType === 'technical' ? TECHNICAL_QUESTION_BANK : HR_QUESTION_BANK;

  // Helper to slice question pool
  const addQuestions = (stageName, pool, count) => {
    const questions = (pool || []).slice(0, count);
    questions.forEach((qText) => {
      queue.push({
        questionText: qText,
        stage: stageName
      });
    });
  };

  if (interviewType === 'technical') {
    let sdeDist = {};
    if (classifiedRole === 'sde') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, cs_fundamentals: 2, scenario_questions: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, cs_fundamentals: 4, scenario_questions: 2, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, cs_fundamentals: 5, scenario_questions: 4, behavioral_questions: 1 };
      }
    } else if (classifiedRole === 'frontend') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, frontend_concepts: 2, ui_scenarios: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, frontend_concepts: 4, ui_scenarios: 2, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, frontend_concepts: 5, ui_scenarios: 3, behavioral_questions: 2 };
      }
    } else if (classifiedRole === 'backend') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, backend_fundamentals: 2, scalability_scenarios: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, backend_fundamentals: 4, scalability_scenarios: 2, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, backend_fundamentals: 5, scalability_scenarios: 4, behavioral_questions: 1 };
      }
    } else if (classifiedRole === 'fullstack') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, frontend_concepts: 1, backend_fundamentals: 1, system_integration: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, frontend_concepts: 2, backend_fundamentals: 2, system_integration: 1, scenario_questions: 1, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, frontend_concepts: 3, backend_fundamentals: 3, system_integration: 2, scenario_questions: 1, behavioral_questions: 1 };
      }
    } else if (classifiedRole === 'data_science') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, machine_learning: 2, statistics: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, machine_learning: 3, statistics: 2, problem_solving: 1, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, machine_learning: 5, statistics: 3, problem_solving: 1, behavioral_questions: 1 };
      }
    } else if (classifiedRole === 'mle') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, ml_concepts: 2, deployment: 1, mlops: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, ml_concepts: 2, deployment: 2, mlops: 2, production_scenarios: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, ml_concepts: 3, deployment: 3, mlops: 2, production_scenarios: 2 };
      }
    } else if (classifiedRole === 'devops') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, infrastructure: 2, production_scenarios: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, infrastructure: 3, production_scenarios: 3, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, infrastructure: 4, production_scenarios: 4, behavioral_questions: 2 };
      }
    } else if (classifiedRole === 'qa') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, testing_concepts: 2, automation: 1, scenario_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, testing_concepts: 4, automation: 2, scenario_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, testing_concepts: 5, automation: 3, scenario_questions: 2 };
      }
    } else if (classifiedRole === 'data_analyst') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, data_interpretation: 2, statistics: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, data_interpretation: 3, statistics: 2, problem_solving: 1, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, data_interpretation: 5, statistics: 3, problem_solving: 1, behavioral_questions: 1 };
      }
    } else if (classifiedRole === 'security') {
      if (durationMin <= 10) {
        sdeDist = { introduction: 1, resume_discussion: 1, security_concepts: 2, scenario_questions: 1, behavioral_questions: 1 };
      } else if (durationMin <= 20) {
        sdeDist = { introduction: 1, resume_discussion: 2, security_concepts: 4, scenario_questions: 2, behavioral_questions: 1 };
      } else {
        sdeDist = { introduction: 2, resume_discussion: 3, security_concepts: 5, scenario_questions: 4, behavioral_questions: 1 };
      }
    }

    for (const [stageName, count] of Object.entries(sdeDist)) {
      addQuestions(stageName, bank[stageName], count);
    }
  } else {
    let hrDist = {};
    if (durationMin <= 10) {
      hrDist = { introduction: 1, behavioral_questions: 4, career_motivation: 1 };
    } else if (durationMin <= 20) {
      hrDist = { introduction: 2, behavioral_questions: 6, career_motivation: 2 };
    } else {
      hrDist = { introduction: 3, behavioral_questions: 9, career_motivation: 3 };
    }

    for (const [stageName, count] of Object.entries(hrDist)) {
      addQuestions(stageName, bank[stageName], count);
    }
  }
  return queue;
};

/**
 * Generate transition statement when moving to a new stage to enhance flow realism.
 */
const getTransitionStatement = (nextStage) => {
  return STAGE_TRANSITION_MESSAGES[nextStage] || "";
};

/**
 * Retrieve stage-specific and role-specific fallback question.
 * Filters out previously asked questions to avoid duplication.
 */
const getFallbackQuestion = (interviewType, role, stage, previousQuestions = []) => {
  const bank = interviewType === 'technical' ? TECHNICAL_QUESTION_BANK : HR_QUESTION_BANK;
  let pool = [];
  
  if (interviewType === 'technical' && stage === 'technical_concepts') {
    const roleCat = getRoleCategory(role);
    pool = bank.technical_concepts[roleCat] || bank.technical_concepts.default;
  } else {
    pool = bank[stage] || [];
  }

  // Filter out already asked questions
  const cleanedPrev = previousQuestions.map(q => q.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const available = pool.filter(qText => {
    const cleanedQ = qText.toLowerCase().replace(/[^a-z0-9]/g, '');
    return !cleanedPrev.includes(cleanedQ);
  });

  const selectedQuestionText = available.length > 0 ? available[0] : (pool[0] || "Could you share a bit more detail about that area?");

  return {
    question: selectedQuestionText,
    stage: stage,
    topic: `${stage} fallback`,
    difficulty: "Medium",
    reasoning: "Groq API validation/request failure fallback activated.",
    followUpEligible: false,
    extractedMetadata: {
      technologies: [],
      projects: [],
      behavioralThemes: []
    }
  };
};

module.exports = {
  generateQuestionsQueue,
  getTransitionStatement,
  getFallbackQuestion,
  isSdeRole,
  classifyRole,
  TECHNICAL_QUESTION_BANK,
  HR_QUESTION_BANK
};
