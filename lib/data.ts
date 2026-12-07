export const profile = {
  name: "Utkarsh Sharma",
  handle: "utkarsh",
  tagline: "Computer Science Undergrad — Research Software Engineer aligned",
  location: "Chandigarh, India",
  email: "sharmautkarsh.main@gmail.com",
  linkedin: "https://linkedin.com/in/sharmautkarsh07",
  // Add a URL to your own photo here to replace the placeholder used in the
  // About section's ASCII reveal panel. Any publicly reachable image URL
  // works — leave empty to keep the placeholder.
  photoUrl: "/me.jpg",
  summary:
    "Computer Science undergraduate with Research Software Engineer-aligned strengths in Python, C/C++, Java, data structures, algorithms, Big-O analysis, mathematical reasoning, and scalable software systems. I build across backend, AI, and full-stack surfaces — usually with REST APIs, Docker-based workflows, and containerized services — and I like taking a problem from a whiteboard sketch to a working, documented system under real time pressure.",
  education: {
    school: "Chitkara University, Himachal Pradesh",
    degree: "B.E. in Computer Science and Engineering (Full Stack)",
    date: "Expected Jun 2027",
  },
};

export const terminalLines = [
  { prompt: "whoami", output: "Utkarsh Sharma — backend, AI tooling, and DSA-sharp software." },
  { prompt: "cat focus.txt", output: "systems that scale, code that's reviewed, problems that are proven." },
];

export const skills = [
  {
    group: "Languages",
    items: ["C++", "C", "Java", "Python", "Go"],
  },
  {
    group: "CS Fundamentals",
    items: [
      "Data Structures",
      "Algorithm Design",
      "Big-O Analysis",
      "Dynamic Programming",
      "Graphs",
      "Trees",
      "Scalability",
      "Benchmarking",
    ],
  },
  {
    group: "AI & Machine Learning",
    items: [
      "Scikit-learn",
      "Text Classification",
      "ROC-AUC",
      "Neural Networks (foundational)",
      "Knowledge Graphs (foundational)",
      "OpenAI API",
    ],
  },
  {
    group: "Backend & Databases",
    items: ["Spring Boot", "Node.js", "Express.js", "REST APIs", "PostgreSQL", "MongoDB", "FastAPI"],
  },
  {
    group: "Tools & Platforms",
    items: ["Docker", "Maven", "Git", "GitHub", "Linux"],
  },
];

export type Project = {
  slug: string;
  name: string;
  date: string;
  role: string;
  stack: string[];
  bullets: string[];
  link?: string;
};

export const projects: Project[] = [
  {
    slug: "assureasign",
    name: "AssureAsign",
    date: "Oct 2025",
    role: "Role-based document approval platform",
    stack: ["React", "Node.js", "Go", "MongoDB", "PostgreSQL"],
    bullets: [
      "Engineered 5 approval workflows covering uploads, multi-level reviews, status tracking, notifications, and approval history.",
      "Designed JWT authentication and OTP verification for secure access across role-based users.",
    ],
  },
  {
    slug: "prepwise",
    name: "PrepWise",
    date: "Feb 2026",
    role: "AI-powered mock interview platform",
    stack: ["React", "Express.js", "FastAPI", "Python", "Groq"],
    bullets: [
      "Built configurable interview workflows across 4 inputs: role, mode, difficulty level, and question count.",
      "Integrated React, Express.js, FastAPI, and Groq into a 3-service AI pipeline for question generation and response evaluation.",
    ],
  },
  {
    slug: "code-review-agent",
    name: "Code Review Agent",
    date: "Nov 2025",
    role: "AI-powered command-line code review tool",
    stack: ["Node.js", "OpenAI API"],
    bullets: [
      "Built a CLI tool that scans project folders, filters source files, and generates structured AI code review reports.",
      "Implemented file chunking and review coverage across 6 areas: bugs, security, performance, maintainability, refactoring, and tests.",
    ],
  },
  {
    slug: "news-classification",
    name: "News Classification Model",
    date: "Aug 2025",
    role: "Machine learning text classification pipeline",
    stack: ["Python", "Scikit-learn"],
    bullets: [
      "Built a 5-stage pipeline covering preprocessing, training, cross-validation, benchmarking, and ROC-AUC evaluation.",
    ],
  },
  {
    slug: "textdb",
    name: "TextDB",
    date: "Sept 2025",
    role: "Console-based record management system",
    stack: ["C++"],
    bullets: ["Built a C++ record management system with JSON-based storage, retrieval, and lightweight file operations."],
  },
];

export const certifications = [
  {
    name: "IBM Machine Learning Professional Certificate",
    issuer: "IBM on Coursera",
    date: "Sep 2026",
    detail: "6 courses: regression, classification, unsupervised, deep and reinforcement learning, capstone.",
  },
  {
    name: "IBM AI Enterprise Workflow Specialization",
    issuer: "IBM on Coursera",
    date: "Aug 2026",
    detail: "6 courses: data ingestion through model deployment and AI in production.",
  },
  {
    name: "Azure AI Fundamentals",
    issuer: "Microsoft",
    date: "Oct 2025",
    detail: "Covers AI workloads, machine learning concepts, and Azure AI services.",
  },
  {
    name: "Design Thinking, DBMS, Networking, Red Hat Linux",
    issuer: "Infosys Springboard",
    date: "",
    detail: "",
  },
];

export type Certificate = {
  group: "ml" | "ai" | "azure";
  name: string;
  issuer: string;
  kind: string;
  date: string;
  image: string;
  verify: string; // verification link, empty if the issuer only gives a code
  code: string;
};

// Gallery order. To add one: drop an image in public/certificates and add a line here.
export const certificates: Certificate[] = [
  { group: "ml", name: "IBM Machine Learning", issuer: "IBM on Coursera", kind: "Professional Certificate", date: "Sep 2026", image: "/certificates/ml-professional.webp", verify: "https://coursera.org/verify/professional-cert/IZPHJEB90QPR", code: "" },
  { group: "ml", name: "Exploratory Data Analysis for Machine Learning", issuer: "IBM on Coursera", kind: "Course 1 of 6", date: "Aug 2026", image: "/certificates/ml-eda.webp", verify: "https://coursera.org/verify/U0HEL3FJO369", code: "" },
  { group: "ml", name: "Supervised Machine Learning: Regression", issuer: "IBM on Coursera", kind: "Course 2 of 6", date: "Aug 2026", image: "/certificates/ml-regression.webp", verify: "https://coursera.org/verify/C393IS4AUA0C", code: "" },
  { group: "ml", name: "Supervised Machine Learning: Classification", issuer: "IBM on Coursera", kind: "Course 3 of 6", date: "Aug 2026", image: "/certificates/ml-classification.webp", verify: "https://coursera.org/verify/FYTEJJWRK4YI", code: "" },
  { group: "ml", name: "Unsupervised Machine Learning", issuer: "IBM on Coursera", kind: "Course 4 of 6", date: "Aug 2026", image: "/certificates/ml-unsupervised.webp", verify: "https://coursera.org/verify/AFVFUVWMIXOA", code: "" },
  { group: "ml", name: "Deep Learning and Reinforcement Learning", issuer: "IBM on Coursera", kind: "Course 5 of 6", date: "Sep 2026", image: "/certificates/ml-deep.webp", verify: "https://coursera.org/verify/NU1OTLZVJENW", code: "" },
  { group: "ml", name: "Machine Learning Capstone", issuer: "IBM on Coursera", kind: "Course 6 of 6", date: "Sep 2026", image: "/certificates/ml-capstone.webp", verify: "https://coursera.org/verify/EWLL1WULY1FR", code: "" },
  { group: "ai", name: "IBM AI Enterprise Workflow", issuer: "IBM on Coursera", kind: "Specialization", date: "Aug 2026", image: "/certificates/ai-specialization.webp", verify: "https://coursera.org/verify/specialization/2ROFXMAZDT2U", code: "" },
  { group: "ai", name: "Business Priorities and Data Ingestion", issuer: "IBM on Coursera", kind: "Course 1 of 6", date: "Aug 2026", image: "/certificates/ai-ingestion.webp", verify: "https://coursera.org/verify/JZGHE0R79MUQ", code: "" },
  { group: "ai", name: "Data Analysis and Hypothesis Testing", issuer: "IBM on Coursera", kind: "Course 2 of 6", date: "Aug 2026", image: "/certificates/ai-hypothesis.webp", verify: "https://coursera.org/verify/AKZS3NZHKSOD", code: "" },
  { group: "ai", name: "Feature Engineering and Bias Detection", issuer: "IBM on Coursera", kind: "Course 3 of 6", date: "Aug 2026", image: "/certificates/ai-features.webp", verify: "https://coursera.org/verify/IXUF6P90NSL4", code: "" },
  { group: "ai", name: "Machine Learning, Visual Recognition and NLP", issuer: "IBM on Coursera", kind: "Course 4 of 6", date: "Aug 2026", image: "/certificates/ai-nlp.webp", verify: "https://coursera.org/verify/01E5PE71T9RP", code: "" },
  { group: "ai", name: "Enterprise Model Deployment", issuer: "IBM on Coursera", kind: "Course 5 of 6", date: "Aug 2026", image: "/certificates/ai-deployment.webp", verify: "https://coursera.org/verify/Q9HM6BYBYVP1", code: "" },
  { group: "ai", name: "AI in Production", issuer: "IBM on Coursera", kind: "Course 6 of 6", date: "Aug 2026", image: "/certificates/ai-production.webp", verify: "https://coursera.org/verify/PG0CKHWXIRZV", code: "" },
  { group: "azure", name: "Azure AI Fundamentals", issuer: "Microsoft", kind: "Certification", date: "Oct 2025", image: "/certificates/azure-ai.webp", verify: "", code: "F9CK-XMpE" },
];

export const achievements = [
  {
    name: "HackIndia Hackathon Participant",
    detail:
      "Built working prototypes in national-level hackathons through team planning, technical collaboration, debugging, and final presentations. Practiced DSA across arrays, linked lists, trees, graphs, and dynamic programming.",
  },
];
