/**
 * The title corpus.
 *
 * Each category owns a keyword set and a pool of titles. `weight` breaks ties
 * when a stack matches several categories — more specific disciplines score
 * higher than broad ones so "React + Node + AI" resolves to the AI/full-stack
 * combo rather than plain "frontend".
 */
export interface TitleCategory {
  id: string;
  weight: number;
  keywords: string[];
  titles: string[];
}

export const TITLE_CATEGORIES: TitleCategory[] = [
  {
    id: 'ai',
    weight: 3.2,
    keywords: [
      'ai', 'a.i', 'ml', 'machine learning', 'deep learning', 'llm', 'gpt', 'claude',
      'genai', 'gen ai', 'nlp', 'pytorch', 'tensorflow', 'keras', 'huggingface',
      'transformer', 'diffusion', 'stable diffusion', 'langchain', 'rag', 'agents',
      'agentic', 'computer vision', 'cv', 'openai', 'fine-tun', 'embedding',
    ],
    titles: [
      'THE AI ALCHEMIST',
      'THE MODEL WHISPERER',
      'THE NEURAL ARCHITECT',
      'THE PROMPT ENGINEER',
      'THE AGENT ARCHITECT',
      'THE INFERENCE ENGINEER',
      'THE LATENT SPACE EXPLORER',
      'THE MACHINE TEACHER',
      'THE SIGNAL SEEKER',
      'THE SYNTHETIC MIND BUILDER',
    ],
  },
  {
    id: 'data',
    weight: 2.6,
    keywords: [
      'data', 'analytics', 'sql', 'pandas', 'spark', 'etl', 'warehouse', 'bigquery',
      'snowflake', 'airflow', 'dbt', 'pipeline', 'statistics', 'bi', 'tableau',
      'powerbi', 'data science', 'scientist',
    ],
    titles: [
      'THE DATA EXPLORER',
      'THE PATTERN HUNTER',
      'THE PIPELINE ARCHITECT',
      'THE INSIGHT MINER',
      'THE QUERY SORCERER',
      'THE SIGNAL CARTOGRAPHER',
      'THE DATA NAVIGATOR',
    ],
  },
  {
    id: 'frontend',
    weight: 2.2,
    keywords: [
      'frontend', 'front-end', 'front end', 'react', 'next', 'nextjs', 'vue', 'nuxt',
      'svelte', 'angular', 'tailwind', 'css', 'html', 'ui engineer', 'web ui',
      'framer', 'gsap', 'three.js', 'threejs', 'webgl', 'shader', 'animation',
    ],
    titles: [
      'THE PIXEL ARCHITECT',
      'THE INTERFACE BUILDER',
      'THE FRONTEND ARTISAN',
      'THE MOTION CRAFTSMAN',
      'THE VIEWPORT VIRTUOSO',
      'THE COMPONENT COMPOSER',
      'THE RENDER MAGICIAN',
      'THE SURFACE ENGINEER',
    ],
  },
  {
    id: 'backend',
    weight: 2.2,
    keywords: [
      'backend', 'back-end', 'back end', 'node', 'nodejs', 'express', 'django',
      'flask', 'fastapi', 'spring', 'laravel', 'rails', 'golang', 'go lang', 'java',
      'php', '.net', 'dotnet', 'api', 'rest', 'graphql', 'grpc', 'microservice',
      'postgres', 'mysql', 'mongodb', 'redis', 'server',
    ],
    titles: [
      'THE SYSTEM BUILDER',
      'THE BACKEND ENGINEER',
      'THE API ARCHITECT',
      'THE THROUGHPUT ENGINEER',
      'THE SERVICE SMITH',
      'THE LOGIC ENGINEER',
      'THE CORE SYSTEMS BUILDER',
    ],
  },
  {
    id: 'fullstack',
    weight: 2.8,
    keywords: [
      'full stack', 'fullstack', 'full-stack', 'mern', 'mean', 'pern', 't3',
      'end to end', 'end-to-end', 'generalist',
    ],
    titles: [
      'THE FULL-STACK ARCHITECT',
      'THE SYSTEM ARCHITECT',
      'THE END-TO-END BUILDER',
      'THE STACK COMMANDER',
      'THE COMPLETE ENGINEER',
      'THE FULL-SPECTRUM BUILDER',
    ],
  },
  {
    id: 'devops',
    weight: 3.0,
    keywords: [
      'devops', 'sre', 'infra', 'infrastructure', 'kubernetes', 'k8s', 'docker',
      'terraform', 'aws', 'gcp', 'azure', 'ci/cd', 'cicd', 'jenkins', 'ansible',
      'platform engineer', 'cloud', 'observability', 'monitoring',
    ],
    titles: [
      'THE INFRA WIZARD',
      'THE CLOUD ARCHITECT',
      'THE UPTIME GUARDIAN',
      'THE DEPLOYMENT SORCERER',
      'THE PLATFORM ENGINEER',
      'THE SCALE ENGINEER',
      'THE CONTAINER CONDUCTOR',
    ],
  },
  {
    id: 'security',
    weight: 3.2,
    keywords: [
      'security', 'cyber', 'cybersecurity', 'infosec', 'appsec', 'pentest',
      'penetration', 'ethical hack', 'red team', 'blue team', 'forensics', 'malware',
      'ctf', 'soc', 'threat', 'vulnerability', 'cryptography',
    ],
    titles: [
      'THE DIGITAL GUARDIAN',
      'THE THREAT HUNTER',
      'THE ZERO-TRUST ARCHITECT',
      'THE EXPLOIT ANALYST',
      'THE PERIMETER KEEPER',
      'THE CIPHER KEEPER',
      'THE BREACH BREAKER',
    ],
  },
  {
    id: 'blockchain',
    weight: 3.2,
    keywords: [
      'blockchain', 'web3', 'solidity', 'ethereum', 'evm', 'smart contract',
      'defi', 'nft', 'solana', 'rust chain', 'zk', 'zero knowledge', 'crypto',
      'onchain', 'on-chain',
    ],
    titles: [
      'THE PROTOCOL BUILDER',
      'THE ONCHAIN ARCHITECT',
      'THE CONSENSUS ENGINEER',
      'THE TRUSTLESS BUILDER',
      'THE LEDGER SMITH',
      'THE CONTRACT ARCHITECT',
    ],
  },
  {
    id: 'mobile',
    weight: 2.8,
    keywords: [
      'mobile', 'android', 'ios', 'swift', 'swiftui', 'kotlin', 'flutter', 'dart',
      'react native', 'expo', 'app dev',
    ],
    titles: [
      'THE MOBILE BUILDER',
      'THE POCKET ENGINEER',
      'THE APP ARCHITECT',
      'THE TOUCH INTERFACE BUILDER',
      'THE NATIVE CRAFTSMAN',
    ],
  },
  {
    id: 'design',
    weight: 2.8,
    keywords: [
      'design', 'designer', 'ux', 'ui/ux', 'figma', 'product design', 'visual',
      'brand', 'illustration', 'typography', 'motion design', 'graphic',
    ],
    titles: [
      'THE INTERFACE ALCHEMIST',
      'THE EXPERIENCE ARCHITECT',
      'THE FORM GIVER',
      'THE DETAIL OBSESSIVE',
      'THE TASTE ENGINEER',
      'THE VISUAL SYSTEMS BUILDER',
    ],
  },
  {
    id: 'product',
    weight: 2.4,
    keywords: [
      'product', 'pm', 'product manager', 'founder', 'co-founder', 'ceo', 'cto',
      'growth', 'gtm', 'strategy', 'startup', 'entrepreneur', 'bizdev',
    ],
    titles: [
      'THE PRODUCT HACKER',
      'THE ZERO-TO-ONE OPERATOR',
      'THE VISION SHIPPER',
      'THE OUTCOME ARCHITECT',
      'THE MOMENTUM BUILDER',
      'THE PROBLEM HUNTER',
    ],
  },
  {
    id: 'systems',
    weight: 3.0,
    keywords: [
      'rust', 'c++', 'cpp', 'c lang', 'embedded', 'firmware', 'kernel', 'os dev',
      'compiler', 'assembly', 'iot', 'robotics', 'hardware', 'fpga', 'low level',
      'low-level',
    ],
    titles: [
      'THE LOW-LEVEL LEGEND',
      'THE METAL WHISPERER',
      'THE SYSTEMS ENGINEER',
      'THE COMPILER CRAFTSMAN',
      'THE HARDWARE HACKER',
      'THE BARE-METAL BUILDER',
    ],
  },
  {
    id: 'game',
    weight: 3.0,
    keywords: ['game', 'gamedev', 'unity', 'unreal', 'godot', 'shader art', 'xr', 'ar', 'vr'],
    titles: [
      'THE WORLD BUILDER',
      'THE REALITY ARCHITECT',
      'THE PLAY ENGINEER',
      'THE SIMULATION SMITH',
    ],
  },
  {
    id: 'student',
    weight: 1.2,
    keywords: [
      'student', 'learning', 'beginner', 'fresher', 'undergrad', 'college', 'intern',
      'aspiring', 'newbie', 'self taught', 'self-taught',
    ],
    titles: [
      'THE NEXT-GEN BUILDER',
      'THE RELENTLESS LEARNER',
      'THE RISING BUILDER',
      'THE FIRST-COMMIT PIONEER',
      'THE CURIOUS ENGINEER',
    ],
  },
];

/**
 * Combo titles fire when two disciplines both score strongly. Keys are sorted
 * category-id pairs so lookup order never matters.
 */
export const COMBO_TITLES: Record<string, string[]> = {
  'ai|fullstack': ['THE FULL-STACK ALCHEMIST', 'THE AI SYSTEMS ARCHITECT'],
  'ai|frontend': ['THE INTELLIGENT INTERFACE BUILDER', 'THE AI EXPERIENCE ARCHITECT'],
  'ai|backend': ['THE INFERENCE ARCHITECT', 'THE AI SYSTEMS ENGINEER'],
  'ai|data': ['THE INTELLIGENCE ENGINEER', 'THE DATA ALCHEMIST'],
  'ai|devops': ['THE MLOPS WIZARD', 'THE MODEL DEPLOYMENT ENGINEER'],
  'ai|design': ['THE GENERATIVE DESIGNER', 'THE CREATIVE AI BUILDER'],
  'ai|product': ['THE AI PRODUCT HACKER', 'THE APPLIED AI OPERATOR'],
  'ai|security': ['THE AI SAFETY GUARDIAN', 'THE ADVERSARIAL ENGINEER'],
  'backend|frontend': ['THE FULL-STACK ARCHITECT', 'THE END-TO-END BUILDER'],
  'backend|devops': ['THE PLATFORM ARCHITECT', 'THE BACKBONE ENGINEER'],
  'backend|data': ['THE DATA PLATFORM BUILDER', 'THE PIPELINE ENGINEER'],
  'blockchain|frontend': ['THE DAPP ARCHITECT', 'THE ONCHAIN INTERFACE BUILDER'],
  'blockchain|security': ['THE PROTOCOL GUARDIAN', 'THE AUDIT ARCHITECT'],
  'design|frontend': ['THE DESIGN ENGINEER', 'THE PIXEL-PERFECT BUILDER'],
  'design|product': ['THE EXPERIENCE OPERATOR', 'THE PRODUCT CRAFTSMAN'],
  'devops|security': ['THE DEVSECOPS GUARDIAN', 'THE HARDENED INFRA WIZARD'],
  'frontend|mobile': ['THE CROSS-PLATFORM BUILDER', 'THE MULTI-SCREEN ARCHITECT'],
  'fullstack|devops': ['THE SHIP-IT ARCHITECT', 'THE END-TO-END OPERATOR'],
  'fullstack|product': ['THE FOUNDING ENGINEER', 'THE BUILD-AND-SHIP OPERATOR'],
  'game|systems': ['THE ENGINE ARCHITECT', 'THE REALTIME ENGINEER'],
  'mobile|backend': ['THE APP SYSTEMS BUILDER', 'THE MOBILE PLATFORM ENGINEER'],
  'product|student': ['THE FUTURE FOUNDER', 'THE EARLY OPERATOR'],
  'systems|security': ['THE KERNEL GUARDIAN', 'THE DEEP STACK DEFENDER'],
};

/**
 * Last resort when nothing matches. Still specific enough to feel earned,
 * never gimmicky or embarrassing.
 */
export const FALLBACK_TITLES = [
  'THE NEXT-GEN BUILDER',
  'THE IDEA SHIPPER',
  'THE CRAFT OBSESSIVE',
  'THE MIDNIGHT BUILDER',
  'THE SIGNAL BUILDER',
  'THE RELENTLESS MAKER',
  'THE PROTOTYPE PIONEER',
  'THE GOA GRID BUILDER',
];

/** Short line printed under the title on the ID card. */
export const CATEGORY_TAGLINES: Record<string, string> = {
  ai: 'TRAINS MACHINES TO THINK',
  data: 'FINDS THE STORY IN THE NUMBERS',
  frontend: 'BUILDS WHAT PEOPLE TOUCH',
  backend: 'BUILDS WHAT HOLDS IT UP',
  fullstack: 'BUILDS THE WHOLE THING',
  devops: 'KEEPS IT RUNNING AT SCALE',
  security: 'BREAKS IT BEFORE THEY DO',
  blockchain: 'BUILDS TRUST WITHOUT MIDDLEMEN',
  mobile: 'SHIPS TO EVERY POCKET',
  design: 'MAKES IT WORTH LOOKING AT',
  product: 'TURNS PROBLEMS INTO PRODUCTS',
  systems: 'WORKS CLOSE TO THE METAL',
  game: 'BUILDS WORLDS FROM SCRATCH',
  student: 'BUILDING IN PUBLIC, STARTING NOW',
  default: 'BUILDING SOMETHING IN GOA',
};
