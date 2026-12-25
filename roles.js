// Job roles for "Search by role" and for the India job fetch (Adzuna / Jooble). Shared by index.html and scripts/fetch.js.
// q = search keywords, slug = Naukri/Shine URL slug, re = regex that marks a post as this role.
const ROLES = [
  // Frontend — every level, mid-level to leadership (searches are PAN India / anywhere, no city)
  { id: 'fe-mid', group: 'Frontend (all levels)', name: 'Frontend / React Developer (mid-level)', q: 'react developer', slug: 'react-developer', re: 'react(?! native)|front ?-?end|ui developer|web developer' },
  { id: 'fe', group: 'Frontend (all levels)', name: 'Senior React / Frontend Engineer', q: 'senior react developer', slug: 'frontend-developer', re: '(senior|sr\\.?) (react|front ?-?end|ui)' },
  { id: 'lead', group: 'Frontend (all levels)', name: 'Lead Frontend Engineer / Tech Lead', q: 'lead frontend engineer', slug: 'tech-lead', re: 'tech(nical)? lead|lead (frontend|front end|react|ui|software)' },
  { id: 'fe-staff', group: 'Frontend (all levels)', name: 'Staff Frontend Engineer', q: 'staff frontend engineer', slug: 'staff-engineer', re: 'staff (frontend|front end|software|ui|react|engineer)' },
  { id: 'fe-principal', group: 'Frontend (all levels)', name: 'Principal Frontend Engineer', q: 'principal frontend engineer', slug: 'principal-engineer', re: 'principal (frontend|front end|software|ui|engineer)' },
  { id: 'fe-arch', group: 'Frontend (all levels)', name: 'Frontend / UI Architect', q: 'frontend architect', slug: 'frontend-architect', re: '(front ?-?end|ui|react|web|javascript) architect' },
  { id: 'rn-arch', group: 'Frontend (all levels)', name: 'React Native / Mobile Architect', q: 'react native architect', slug: 'mobile-architect', re: '(react native|mobile) (architect|lead)' },
  { id: 'fe-head', group: 'Frontend (all levels)', name: 'Head of Frontend / Director of Engineering', q: 'head of frontend engineering', slug: 'head-engineering', re: 'head of (front ?-?end|engineering|web|mobile|ui)|director.{0,20}engineering' },
  { id: 'cto', group: 'Frontend (all levels)', name: 'VP Engineering / CTO', q: 'vp engineering', slug: 'cto', re: '\\bcto\\b|chief technology|vp (of )?engineering|vice president.{0,20}engineering' },
  // Tech — your core (7+ years React / React Native / TypeScript)
  { id: 'rn', group: 'Tech', name: 'React Native Developer', q: 'react native developer', slug: 'react-native-developer', re: 'react native' },
  { id: 'fs', group: 'Tech', name: 'Senior Full Stack Engineer (React + Node)', q: 'senior full stack engineer', slug: 'full-stack-developer', re: 'full ?-?stack|mern' },
  { id: 'mob', group: 'Tech', name: 'Mobile App Developer', q: 'mobile app developer', slug: 'mobile-application-developer', re: 'mobile|android|ios developer' },
  { id: 'em', group: 'Tech', name: 'Engineering Manager', q: 'engineering manager', slug: 'engineering-manager', re: 'engineering manager|head of engineering|delivery manager' },
  { id: 'fde', group: 'Tech', name: 'Forward Deployed Engineer (FDE)', q: 'forward deployed engineer', slug: 'forward-deployed-engineer', re: 'forward deployed|\\bfde\\b|solutions engineer|deployment strategist' },
  { id: 'ai', group: 'Tech', name: 'GenAI Engineer', q: 'genai engineer', slug: 'generative-ai', re: 'gen ?ai|generative' },
  { id: 'aisr', group: 'Tech', name: 'Senior AI Engineer', q: 'senior ai engineer', slug: 'ai-engineer', re: '\\bai engineer|machine learning engineer|\\bml engineer' },
  { id: 'llm', group: 'Tech', name: 'LLM Engineer', q: 'llm engineer', slug: 'llm-engineer', re: '\\bllm|large language' },
  { id: 'rag', group: 'Tech', name: 'RAG Engineer', q: 'rag engineer', slug: 'rag-engineer', re: '\\brag\\b|retrieval|langchain|llamaindex|vector' },
  { id: 'agent', group: 'Tech', name: 'AI Agent Developer', q: 'ai agent developer', slug: 'ai-agent-developer', re: 'ai agents?|agentic|agents? (developer|engineer)|\\bmcp\\b' },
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
const EXPERIENCE = [['', 'Any experience'], ['0', 'Fresher (0–1 yr)'], ['2', '1–3 years'], ['4', '3–5 years (mid-level)'], ['7', '5–10 years (you: 7+)'],
  ['10', '10–15 years'], ['15', '15–20 years'], ['20', '20–30 years'], ['30', '30–40 years']];
if (typeof module !== 'undefined') module.exports = { ROLES, EXPERIENCE };
