// Job roles for "Search by role" and for the India job fetch (Adzuna / Jooble). Shared by index.html and scripts/fetch.js.
// q = search keywords, slug = Naukri/Shine URL slug, re = regex that marks a post as this role.
const ROLES = [
  // Tech — your core (7+ years React / React Native / TypeScript)
  { id: 'rn', group: 'Tech', name: 'React Native Developer', q: 'react native developer', slug: 'react-native-developer', re: 'react native' },
  { id: 'fe', group: 'Tech', name: 'Senior Frontend Engineer (React)', q: 'senior frontend engineer react', slug: 'frontend-developer', re: 'front ?-?end|react(?! native)|ui developer' },
  { id: 'fs', group: 'Tech', name: 'Full Stack Developer (React + Node)', q: 'full stack developer react node', slug: 'full-stack-developer', re: 'full ?-?stack|mern' },
  { id: 'mob', group: 'Tech', name: 'Mobile App Developer', q: 'mobile app developer', slug: 'mobile-application-developer', re: 'mobile|android|ios developer' },
  { id: 'lead', group: 'Tech', name: 'Frontend Tech Lead / Staff Engineer', q: 'frontend tech lead', slug: 'tech-lead', re: 'tech(nical)? lead|staff engineer|principal engineer|lead (frontend|front end|react)' },
  { id: 'em', group: 'Tech', name: 'Engineering Manager', q: 'engineering manager', slug: 'engineering-manager', re: 'engineering manager|head of engineering|delivery manager' },
  { id: 'fde', group: 'Tech', name: 'Forward Deployed Engineer (FDE)', q: 'forward deployed engineer', slug: 'forward-deployed-engineer', re: 'forward deployed|\\bfde\\b|solutions engineer|deployment strategist' },
  { id: 'ai', group: 'Tech', name: 'AI Engineer / GenAI Developer', q: 'generative ai engineer', slug: 'generative-ai', re: '\\bai engineer|gen ?ai|llm|machine learning engineer|generative' },
  { id: 'rag', group: 'Tech', name: 'LLM / RAG Engineer', q: 'llm rag engineer', slug: 'llm-engineer', re: '\\brag\\b|retrieval|llm|langchain|vector|\\bmcp\\b|agentic' },
  { id: 'nextjs', group: 'Tech', name: 'Next.js / React Developer', q: 'next.js developer', slug: 'nextjs-developer', re: 'next\\.?js' },
  { id: 'py', group: 'Tech', name: 'Python Backend Developer', q: 'python developer', slug: 'python-developer', re: 'python|django|fastapi|flask' },
  { id: 'prompt', group: 'Tech', name: 'Prompt Engineer', q: 'prompt engineer', slug: 'prompt-engineer', re: 'prompt' },
  { id: 'aitrain', group: 'Tech', name: 'AI Trainer / Data Annotation', q: 'ai trainer', slug: 'data-annotation', re: 'ai trainer|annotat|rlhf|ai tutor|ai training' },
  { id: 'qa', group: 'Tech', name: 'QA / Test Automation', q: 'qa automation engineer', slug: 'automation-testing', re: '\\bqa\\b|test automation|sdet|quality assurance' },
  // Support & BPO
  { id: 'techsup', group: 'Support & BPO', name: 'Technical Support Engineer', q: 'technical support engineer', slug: 'technical-support-engineer', re: 'tech(nical)? support|support engineer|application support|l1 support|l2 support' },
  { id: 'itsup', group: 'Support & BPO', name: 'IT Helpdesk / Desktop Support', q: 'it helpdesk', slug: 'it-helpdesk', re: 'help ?desk|service desk|desktop support|it support' },
  { id: 'bpo', group: 'Support & BPO', name: 'BPO / Customer Service (Voice)', q: 'bpo customer service', slug: 'bpo', re: '\\bbpo\\b|call cent(er|re)|voice process|customer service|telecaller|tele ?sales' },
  { id: 'chat', group: 'Support & BPO', name: 'Chat & Email Support (Non-voice)', q: 'chat process email support', slug: 'non-voice-process', re: 'chat (process|support)|email support|non ?-?voice|customer support' },
  // Writing
  { id: 'email', group: 'Writing', name: 'Email Writer / Business Correspondence', q: 'email writing', slug: 'email-writing', re: 'email (writ|market|copy)|correspondence' },
  { id: 'content', group: 'Writing', name: 'Content Writer / Copywriter', q: 'content writer', slug: 'content-writer', re: 'content writ|copywrit|\\bwriter\\b|editor|blog' },
  { id: 'techwrite', group: 'Writing', name: 'Technical Writer', q: 'technical writer', slug: 'technical-writer', re: 'technical writ|documentation' },
  // MBA Finance
  { id: 'fa', group: 'MBA Finance', name: 'Financial Analyst', q: 'financial analyst', slug: 'financial-analyst', re: 'financial analyst|finance analyst' },
  { id: 'fpa', group: 'MBA Finance', name: 'FP&A Analyst', q: 'fp&a analyst', slug: 'fpa', re: 'fp&a|fp & a|financial planning' },
  { id: 'credit', group: 'MBA Finance', name: 'Credit / Risk Analyst', q: 'credit analyst', slug: 'credit-analyst', re: 'credit|risk analyst|underwrit' },
  { id: 'equity', group: 'MBA Finance', name: 'Equity Research / Investment Analyst', q: 'equity research analyst', slug: 'equity-research', re: 'equity research|investment analyst|investment banking|valuation' },
  { id: 'rm', group: 'MBA Finance', name: 'Relationship Manager (Banking / Wealth)', q: 'relationship manager banking', slug: 'relationship-manager', re: 'relationship manager|wealth manager' },
  { id: 'fintech', group: 'MBA Finance', name: 'FinTech Product / Business Analyst', q: 'fintech business analyst', slug: 'business-analyst', re: 'business analyst|product analyst|fintech' },
  { id: 'acct', group: 'MBA Finance', name: 'Accounts / Finance Executive', q: 'accounts executive', slug: 'accounts-executive', re: 'account(s|ant|ing)|finance executive|tally|gst' },
  // Other part-time / WFH friendly
  { id: 'pm', group: 'Other', name: 'Project / Delivery Manager', q: 'project manager it', slug: 'project-manager', re: 'project manager|program manager|scrum master' },
  { id: 'va', group: 'Other', name: 'Virtual Assistant', q: 'virtual assistant', slug: 'virtual-assistant', re: 'virtual assistant|executive assistant' },
  { id: 'data', group: 'Other', name: 'Data Entry / Back Office', q: 'data entry', slug: 'data-entry', re: 'data entry|back office|typing' },
  { id: 'tutor', group: 'Other', name: 'Online Tutor (Coding / Computer)', q: 'online coding tutor', slug: 'online-tutor', re: 'tutor|teacher|trainer|instructor' },
];
const EXPERIENCE = [['', 'Any experience'], ['0', 'Fresher (0–1 yr)'], ['2', '1–3 years'], ['4', '3–5 years'], ['7', '5–10 years (you: 7+)'], ['10', '10+ years']];
if (typeof module !== 'undefined') module.exports = { ROLES, EXPERIENCE };
