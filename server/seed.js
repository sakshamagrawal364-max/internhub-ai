const bcrypt = require('bcryptjs');
const { db, initializeDatabase } = require('./database');

const DEMO_INTERNSHIPS = [
  {
    company: 'NovaStack Labs (Demo)',
    title: 'Full-Stack Web Development Intern',
    description: 'Build responsive SaaS dashboards and RESTful APIs using HTML5, CSS3, JavaScript, Node.js, and SQLite/PostgreSQL. Work closely with senior engineers on sprint deliverables.',
    domain: 'Web Development',
    skills: ['JavaScript', 'HTML', 'CSS', 'Node.js', 'Express', 'SQL'],
    location: 'Bengaluru, India',
    work_mode: 'Remote',
    is_paid: 1,
    stipend: '$600/mo',
    stipend_amount: 600,
    duration: '3 Months',
    duration_months: 3,
    experience_level: 'Beginner',
    deadline: '2026-12-28',
    logo_initials: 'NS',
    logo_color: '#6366f1'
  },
  {
    company: 'AetherAI Systems (Demo)',
    title: 'Machine Learning & NLP Intern',
    description: 'Assist the applied AI team in data preprocessing, embedding evaluation, prompt benchmarking, and lightweight classification pipelines in Python.',
    domain: 'AI & Machine Learning',
    skills: ['Python', 'Machine Learning', 'NLP', 'Pandas', 'Scikit-learn'],
    location: 'San Francisco, USA',
    work_mode: 'Remote',
    is_paid: 1,
    stipend: '$1,500/mo',
    stipend_amount: 1500,
    duration: '6 Months',
    duration_months: 6,
    experience_level: 'Intermediate',
    deadline: '2027-01-15',
    logo_initials: 'AA',
    logo_color: '#8b5cf6'
  },
  {
    company: 'PixelCraft Studio (Demo)',
    title: 'UI/UX Product Design Intern',
    description: 'Design wireframes, interactive prototypes, and design system components in Figma for consumer mobile and web applications.',
    domain: 'UI/UX Design',
    skills: ['Figma', 'UI/UX Design', 'Wireframing', 'Prototyping', 'Design Systems'],
    location: 'London, UK',
    work_mode: 'Hybrid',
    is_paid: 1,
    stipend: '$850/mo',
    stipend_amount: 850,
    duration: '3 Months',
    duration_months: 3,
    experience_level: 'Beginner',
    deadline: '2026-12-22',
    logo_initials: 'PC',
    logo_color: '#ec4899'
  },
  {
    company: 'CloudPulse Infra (Demo)',
    title: 'DevOps & Cloud Engineering Intern',
    description: 'Automate CI/CD workflows, containerize microservices with Docker, and monitor Linux cloud environments.',
    domain: 'Cloud & DevOps',
    skills: ['Docker', 'Linux', 'AWS', 'Git', 'CI/CD', 'Bash'],
    location: 'Austin, USA',
    work_mode: 'Hybrid',
    is_paid: 1,
    stipend: '$1,400/mo',
    stipend_amount: 1400,
    duration: '4 Months',
    duration_months: 4,
    experience_level: 'Intermediate',
    deadline: '2027-01-20',
    logo_initials: 'CP',
    logo_color: '#0ea5e9'
  },
  {
    company: 'QuantEdge Analytics (Demo)',
    title: 'Data Science & BI Intern',
    description: 'Analyze product telemetry, write optimized SQL queries, and create interactive executive dashboards.',
    domain: 'Data Science',
    skills: ['Python', 'SQL', 'Data Analysis', 'Excel', 'Tableau'],
    location: 'New York, USA',
    work_mode: 'On-site',
    is_paid: 1,
    stipend: '$1,300/mo',
    stipend_amount: 1300,
    duration: '3 Months',
    duration_months: 3,
    experience_level: 'Intermediate',
    deadline: '2027-01-10',
    logo_initials: 'QE',
    logo_color: '#14b8a6'
  },
  {
    company: 'SwiftForge Mobile (Demo)',
    title: 'Mobile App Development Intern',
    description: 'Develop cross-platform mobile features, integrate REST APIs, and optimize app startup performance.',
    domain: 'App Development',
    skills: ['Flutter', 'Dart', 'JavaScript', 'REST APIs', 'Firebase'],
    location: 'Toronto, Canada',
    work_mode: 'Remote',
    is_paid: 1,
    stipend: '$950/mo',
    stipend_amount: 950,
    duration: '4 Months',
    duration_months: 4,
    experience_level: 'Beginner',
    deadline: '2027-01-05',
    logo_initials: 'SF',
    logo_color: '#3b82f6'
  },
  {
    company: 'VanguardSec (Demo)',
    title: 'Cybersecurity Analyst Intern',
    description: 'Perform vulnerability scanning, review OWASP Top 10 findings, and assist with security audit documentation.',
    domain: 'Cybersecurity',
    skills: ['Cybersecurity', 'Linux', 'Networking', 'Python', 'OWASP'],
    location: 'Berlin, Germany',
    work_mode: 'Hybrid',
    is_paid: 1,
    stipend: '$1,100/mo',
    stipend_amount: 1100,
    duration: '6 Months',
    duration_months: 6,
    experience_level: 'Intermediate',
    deadline: '2027-02-01',
    logo_initials: 'VS',
    logo_color: '#f43f5e'
  },
  {
    company: 'GrowthLoop Media (Demo)',
    title: 'Digital Marketing & SEO Intern',
    description: 'Execute SEO keyword audits, manage social media campaigns, and track conversion funnels using Google Analytics.',
    domain: 'Digital Marketing',
    skills: ['SEO', 'Digital Marketing', 'Content Writing', 'Google Analytics', 'Social Media'],
    location: 'Mumbai, India',
    work_mode: 'Remote',
    is_paid: 1,
    stipend: '$400/mo',
    stipend_amount: 400,
    duration: '2 Months',
    duration_months: 2,
    experience_level: 'Beginner',
    deadline: '2026-12-18',
    logo_initials: 'GL',
    logo_color: '#f59e0b'
  },
  {
    company: 'OpenSource Civic Foundation (Demo)',
    title: 'Frontend Accessibility Intern',
    description: 'Improve WCAG 2.1 AA compliance, semantic HTML5, and keyboard navigation across open-source civic web tools.',
    domain: 'Web Development',
    skills: ['HTML', 'CSS', 'JavaScript', 'Accessibility', 'Git'],
    location: 'Remote',
    work_mode: 'Remote',
    is_paid: 0,
    stipend: 'Unpaid (Certificate + Mentorship)',
    stipend_amount: 0,
    duration: '2 Months',
    duration_months: 2,
    experience_level: 'Beginner',
    deadline: '2027-01-12',
    logo_initials: 'OC',
    logo_color: '#10b981'
  },
  {
    company: 'TensorFlow Community Lab (Demo)',
    title: 'Computer Vision Research Intern',
    description: 'Train and benchmark lightweight object detection models on edge datasets and document reproducible experiments.',
    domain: 'AI & Machine Learning',
    skills: ['Python', 'PyTorch', 'Computer Vision', 'OpenCV', 'Deep Learning'],
    location: 'Singapore',
    work_mode: 'On-site',
    is_paid: 1,
    stipend: '$1,600/mo',
    stipend_amount: 1600,
    duration: '6 Months',
    duration_months: 6,
    experience_level: 'Advanced',
    deadline: '2027-02-10',
    logo_initials: 'TC',
    logo_color: '#6366f1'
  },
  {
    company: 'FinSight Technologies (Demo)',
    title: 'Backend Node.js Engineering Intern',
    description: 'Design secure authentication endpoints, database migrations, and automated integration tests for fintech APIs.',
    domain: 'Web Development',
    skills: ['Node.js', 'Express', 'SQLite', 'REST APIs', 'JavaScript'],
    location: 'Hyderabad, India',
    work_mode: 'Hybrid',
    is_paid: 1,
    stipend: '$750/mo',
    stipend_amount: 750,
    duration: '3 Months',
    duration_months: 3,
    experience_level: 'Intermediate',
    deadline: '2027-01-25',
    logo_initials: 'FS',
    logo_color: '#06b6d4'
  },
  {
    company: 'LaunchPad Ventures (Demo)',
    title: 'Product Management Intern',
    description: 'Conduct user interviews, write PRDs, prioritize backlog items, and collaborate with engineering and design.',
    domain: 'Product Management',
    skills: ['Product Management', 'User Research', 'Figma', 'Data Analysis', 'SQL'],
    location: 'San Francisco, USA',
    work_mode: 'Hybrid',
    is_paid: 1,
    stipend: '$1,250/mo',
    stipend_amount: 1250,
    duration: '3 Months',
    duration_months: 3,
    experience_level: 'Beginner',
    deadline: '2027-01-18',
    logo_initials: 'LV',
    logo_color: '#a855f7'
  },
  {
    company: 'EduSpark Non-Profit (Demo)',
    title: 'Technical Content & Docs Intern',
    description: 'Create beginner-friendly developer tutorials, API guides, and interactive coding examples for students.',
    domain: 'Content & Technical Writing',
    skills: ['Technical Writing', 'Content Writing', 'Markdown', 'Git', 'JavaScript'],
    location: 'Remote',
    work_mode: 'Remote',
    is_paid: 0,
    stipend: 'Unpaid (Stipend-free Fellowship)',
    stipend_amount: 0,
    duration: '3 Months',
    duration_months: 3,
    experience_level: 'Beginner',
    deadline: '2027-01-30',
    logo_initials: 'ES',
    logo_color: '#22c55e'
  },
  {
    company: 'OrbitCommerce (Demo)',
    title: 'Frontend Performance & UI Intern',
    description: 'Build fast e-commerce storefronts with vanilla JavaScript, modern CSS Grid/Flexbox, and Core Web Vitals optimization.',
    domain: 'Web Development',
    skills: ['HTML', 'CSS', 'JavaScript', 'UI/UX Design', 'Performance'],
    location: 'Pune, India',
    work_mode: 'On-site',
    is_paid: 1,
    stipend: '$550/mo',
    stipend_amount: 550,
    duration: '4 Months',
    duration_months: 4,
    experience_level: 'Beginner',
    deadline: '2026-12-30',
    logo_initials: 'OC',
    logo_color: '#3b82f6'
  },
  {
    company: 'SynthWave Robotics (Demo)',
    title: 'Embedded & AI Systems Intern',
    description: 'Prototype sensor fusion scripts and edge inference pipelines for autonomous indoor robots.',
    domain: 'AI & Machine Learning',
    skills: ['Python', 'C++', 'Linux', 'Machine Learning', 'ROS'],
    location: 'Boston, USA',
    work_mode: 'On-site',
    is_paid: 1,
    stipend: '$1,800/mo',
    stipend_amount: 1800,
    duration: '6 Months',
    duration_months: 6,
    experience_level: 'Advanced',
    deadline: '2027-02-15',
    logo_initials: 'SR',
    logo_color: '#7c3aed'
  },
  {
    company: 'BrightByte Studio (Demo)',
    title: 'Junior Brand & Motion Design Intern',
    description: 'Produce social graphics, product launch animations, and pitch deck visuals for early-stage tech startups.',
    domain: 'UI/UX Design',
    skills: ['Graphic Design', 'Figma', 'Illustrator', 'Motion Graphics', 'Branding'],
    location: 'Remote',
    work_mode: 'Remote',
    is_paid: 1,
    stipend: '$500/mo',
    stipend_amount: 500,
    duration: '2 Months',
    duration_months: 2,
    experience_level: 'Beginner',
    deadline: '2026-12-20',
    logo_initials: 'BB',
    logo_color: '#e11d48'
  }
];

const DEMO_FREELANCE = [
  {
    title: 'SaaS Landing Page & Waitlist Backend (Demo)',
    client: 'Kinetix Cloud',
    description: 'Build a dark-themed responsive landing page with email waitlist capture, Node.js/Express endpoint, and SQLite storage.',
    category: 'Web Development',
    skills: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'Express'],
    budget: '$450',
    budget_amount: 450,
    duration: '2 Weeks',
    experience_level: 'Beginner',
    posted_date: '2026-11-28'
  },
  {
    title: 'Cross-Platform Habit Tracker MVP (Demo)',
    client: 'MindFlow Wellness',
    description: 'Develop a clean 4-screen mobile habit tracker with streak charts, local notifications, and Firebase auth.',
    category: 'App Development',
    skills: ['Flutter', 'Dart', 'Firebase', 'UI/UX Design'],
    budget: '$900',
    budget_amount: 900,
    duration: '1 Month',
    experience_level: 'Intermediate',
    posted_date: '2026-11-27'
  },
  {
    title: 'Tech Startup Brand Identity & Logo Kit (Demo)',
    client: 'Helios Robotics',
    description: 'Design a modern geometric logo, color palette, typography guide, and social media banner templates.',
    category: 'Graphic Design',
    skills: ['Graphic Design', 'Illustrator', 'Branding', 'Figma'],
    budget: '$350',
    budget_amount: 350,
    duration: '10 Days',
    experience_level: 'Beginner',
    posted_date: '2026-11-29'
  },
  {
    title: 'YouTube Product Launch Explainer Edit (Demo)',
    client: 'DevTools Weekly',
    description: 'Edit a 4-minute software walkthrough video with clean motion callouts, background music ducking, and captions.',
    category: 'Video Editing',
    skills: ['Video Editing', 'Premiere Pro', 'After Effects', 'Motion Graphics'],
    budget: '$300',
    budget_amount: 300,
    duration: '1 Week',
    experience_level: 'Beginner',
    posted_date: '2026-11-26'
  },
  {
    title: '5 Technical Blog Posts on REST APIs (Demo)',
    client: 'APIForge Docs',
    description: 'Write 5 well-researched, SEO-friendly developer tutorials (1,200 words each) covering Node.js, auth, and caching.',
    category: 'Content Writing',
    skills: ['Technical Writing', 'Content Writing', 'SEO', 'Node.js'],
    budget: '$400',
    budget_amount: 400,
    duration: '3 Weeks',
    experience_level: 'Beginner',
    posted_date: '2026-11-25'
  },
  {
    title: 'SEO Audit & Launch Campaign Setup (Demo)',
    client: 'GreenCart Eco',
    description: 'Audit on-page SEO for 25 product pages, set up Google Analytics 4 conversion events, and plan a 30-day ad funnel.',
    category: 'Digital Marketing',
    skills: ['SEO', 'Digital Marketing', 'Google Analytics', 'Social Media'],
    budget: '$550',
    budget_amount: 550,
    duration: '2 Weeks',
    experience_level: 'Intermediate',
    posted_date: '2026-11-28'
  },
  {
    title: 'Fintech Mobile App UI Redesign in Figma (Demo)',
    client: 'PayPulse App',
    description: 'Redesign 10 core screens (dashboard, transfers, cards, analytics) with a sleek dark-mode component library.',
    category: 'UI/UX Design',
    skills: ['Figma', 'UI/UX Design', 'Prototyping', 'Design Systems'],
    budget: '$750',
    budget_amount: 750,
    duration: '3 Weeks',
    experience_level: 'Intermediate',
    posted_date: '2026-11-29'
  },
  {
    title: 'Customer Support Ticket Classifier (Demo)',
    client: 'HelpDesk Pro',
    description: 'Build a Python NLP pipeline that classifies incoming support emails into 6 urgency/topic buckets with evaluation metrics.',
    category: 'AI and Machine Learning',
    skills: ['Python', 'Machine Learning', 'NLP', 'Scikit-learn'],
    budget: '$1,100',
    budget_amount: 1100,
    duration: '3 Weeks',
    experience_level: 'Intermediate',
    posted_date: '2026-11-30'
  },
  {
    title: 'Portfolio Website with Admin CMS (Demo)',
    client: 'Dr. Elena Vance',
    description: 'Create a fast academic & consulting portfolio site with a simple password-protected admin panel to add publications.',
    category: 'Web Development',
    skills: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'SQLite'],
    budget: '$500',
    budget_amount: 500,
    duration: '2 Weeks',
    experience_level: 'Beginner',
    posted_date: '2026-11-24'
  },
  {
    title: 'Interactive Data Dashboard for E-Commerce (Demo)',
    client: 'StyleVault Retail',
    description: 'Build a clean web dashboard visualizing monthly revenue, SKU returns, and customer cohorts from CSV uploads.',
    category: 'Web Development',
    skills: ['JavaScript', 'HTML', 'CSS', 'Data Analysis', 'REST APIs'],
    budget: '$650',
    budget_amount: 650,
    duration: '2 Weeks',
    experience_level: 'Intermediate',
    posted_date: '2026-11-27'
  },
  {
    title: 'Podcast Short-Form Reels Package (10 Clips) (Demo)',
    client: 'FounderCast',
    description: 'Cut 10 vertical 45-second clips from 2-hour podcast episodes with animated subtitles and hook titles.',
    category: 'Video Editing',
    skills: ['Video Editing', 'CapCut', 'Premiere Pro', 'Social Media'],
    budget: '$250',
    budget_amount: 250,
    duration: '1 Week',
    experience_level: 'Beginner',
    posted_date: '2026-11-26'
  },
  {
    title: 'RAG Knowledge Base Prototype for Docs (Demo)',
    client: 'DocuMind AI',
    description: 'Prototype a Python document search and Q&A service over markdown files using local embeddings and clean REST endpoints.',
    category: 'AI and Machine Learning',
    skills: ['Python', 'NLP', 'Machine Learning', 'REST APIs'],
    budget: '$1,400',
    budget_amount: 1400,
    duration: '1 Month',
    experience_level: 'Advanced',
    posted_date: '2026-11-29'
  },
  {
    title: 'SaaS Onboarding UX Flow & Wireframes (Demo)',
    client: 'Metricly',
    description: 'Design a frictionless 4-step user onboarding flow and empty-state illustrations in Figma.',
    category: 'UI/UX Design',
    skills: ['Figma', 'UI/UX Design', 'Wireframing', 'User Research'],
    budget: '$480',
    budget_amount: 480,
    duration: '10 Days',
    experience_level: 'Beginner',
    posted_date: '2026-11-25'
  },
  {
    title: 'Android Event Check-In Companion App (Demo)',
    client: 'CampusFest',
    description: 'Build a lightweight Android QR-code scanner app for student event check-ins synced to a REST backend.',
    category: 'App Development',
    skills: ['Kotlin', 'Android', 'REST APIs', 'Firebase'],
    budget: '$700',
    budget_amount: 700,
    duration: '3 Weeks',
    experience_level: 'Intermediate',
    posted_date: '2026-11-23'
  },
  {
    title: 'Pitch Deck Visual Design (15 Slides) (Demo)',
    client: 'AquaSense IoT',
    description: 'Transform a raw Google Slides seed-round deck into a cohesive, investor-ready visual presentation.',
    category: 'Graphic Design',
    skills: ['Graphic Design', 'Figma', 'Branding', 'Presentation Design'],
    budget: '$280',
    budget_amount: 280,
    duration: '5 Days',
    experience_level: 'Beginner',
    posted_date: '2026-11-30'
  },
  {
    title: 'B2B LinkedIn Content & Newsletter Ghostwriting (Demo)',
    client: 'CloudScale Advisors',
    description: 'Write 8 LinkedIn thought-leadership posts and 2 bi-weekly newsletters focused on cloud cost optimization.',
    category: 'Content Writing',
    skills: ['Content Writing', 'Digital Marketing', 'Technical Writing'],
    budget: '$380',
    budget_amount: 380,
    duration: '1 Month',
    experience_level: 'Beginner',
    posted_date: '2026-11-22'
  }
];

async function seedDatabase() {
  await initializeDatabase();

  const existingInternships = Number((await db.prepare('SELECT COUNT(*) AS count FROM internships').get()).count);
  if (existingInternships === 0) {
    const insertInternship = db.prepare(`
      INSERT INTO internships (
        company, title, description, domain, skills, location, work_mode,
        is_paid, stipend, stipend_amount, duration, duration_months,
        experience_level, deadline, logo_initials, logo_color, is_demo, status
      ) VALUES (
        @company, @title, @description, @domain, @skills, @location, @work_mode,
        @is_paid, @stipend, @stipend_amount, @duration, @duration_months,
        @experience_level, @deadline, @logo_initials, @logo_color, 1, 'active'
      )
    `);
    const insertManyInternships = db.transaction(async (items) => {
      for (const item of items) {
        await insertInternship.run({ ...item, skills: JSON.stringify(item.skills) });
      }
    });
    await insertManyInternships(DEMO_INTERNSHIPS);
  }

  const existingFreelance = Number((await db.prepare('SELECT COUNT(*) AS count FROM freelance_projects').get()).count);
  if (existingFreelance === 0) {
    const insertFreelance = db.prepare(`
      INSERT INTO freelance_projects (
        title, client, description, category, skills, budget, budget_amount,
        duration, experience_level, posted_date, is_demo, status
      ) VALUES (
        @title, @client, @description, @category, @skills, @budget, @budget_amount,
        @duration, @experience_level, @posted_date, 1, 'active'
      )
    `);
    const insertManyFreelance = db.transaction(async (items) => {
      for (const item of items) {
        await insertFreelance.run({ ...item, skills: JSON.stringify(item.skills) });
      }
    });
    await insertManyFreelance(DEMO_FREELANCE);
  }

  const existingUsers = Number((await db.prepare('SELECT COUNT(*) AS count FROM users').get()).count);
  if (existingUsers === 0) {
    const studentHash = bcrypt.hashSync('Student123!', 10);
    const adminHash = bcrypt.hashSync('Admin123!', 10);

    const insertUser = db.prepare(`
      INSERT INTO users (
        name, email, password_hash, college, course, graduation_year,
        skills, interests, experience_level, bio, portfolio_url, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const studentRes = await insertUser.run(
      'Aarav Sharma',
      'student@internhub.ai',
      studentHash,
      'National Institute of Technology',
      'B.Tech Computer Science',
      2027,
      JSON.stringify(['JavaScript', 'HTML', 'CSS', 'Node.js', 'Python', 'SQL', 'Figma']),
      JSON.stringify(['Web Development', 'AI & Machine Learning', 'UI/UX Design']),
      'Beginner',
      'CS undergraduate passionate about building full-stack web apps and practical AI tools.',
      'https://github.com/demo-student',
      'student'
    );

    await insertUser.run(
      'Platform Admin',
      'admin@internhub.ai',
      adminHash,
      'INTERNHUB AI HQ',
      'Administration',
      2024,
      JSON.stringify(['Management', 'Operations']),
      JSON.stringify(['Web Development', 'AI & Machine Learning']),
      'Advanced',
      'INTERNHUB AI platform administrator.',
      '',
      'admin'
    );

    const studentId = studentRes.lastInsertRowid;

    await db.prepare(`
      INSERT INTO applications (user_id, opportunity_id, application_type, proposal, status)
      VALUES (?, 1, 'internship', 'Excited to contribute my JavaScript, Node.js, and SQL skills to NovaStack Labs.', 'Shortlisted')
    `).run(studentId);

    await db.prepare(`
      INSERT INTO applications (user_id, opportunity_id, application_type, proposal, bid_amount, estimated_timeline, status)
      VALUES (?, 1, 'freelance', 'I can build the responsive dark-themed landing page and Express/SQLite waitlist endpoint within 12 days.', '$420', '12 Days', 'Under Review')
    `).run(studentId);

    await db.prepare(`INSERT INTO bookmarks (user_id, opportunity_id, opportunity_type) VALUES (?, 2, 'internship')`).run(studentId);
    await db.prepare(`INSERT INTO bookmarks (user_id, opportunity_id, opportunity_type) VALUES (?, 7, 'freelance')`).run(studentId);

    const insertNotif = db.prepare(`
      INSERT INTO notifications (user_id, title, message, type, link, is_read)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    await insertNotif.run(
      studentId,
      'Application Shortlisted',
      'Your application for Full-Stack Web Development Intern at NovaStack Labs (Demo) moved to Shortlisted!',
      'status',
      '/applications.html',
      0
    );
    await insertNotif.run(
      studentId,
      'New AI Match Found',
      'Full-Stack Web Development Intern matches your skills (JavaScript, HTML, CSS, Node.js, SQL) with 92%+ compatibility.',
      'match',
      '/dashboard.html',
      0
    );
    await insertNotif.run(
      studentId,
      'Upcoming Deadline',
      'Digital Marketing & SEO Intern at GrowthLoop Media (Demo) closes on 2026-12-18.',
      'deadline',
      '/internships.html',
      0
    );
    await insertNotif.run(
      studentId,
      'New Freelance Project',
      'Customer Support Ticket Classifier (Demo) was posted in AI and Machine Learning ($1,100).',
      'freelance',
      '/freelance.html',
      1
    );
  }
}

if (require.main === module) {
  seedDatabase().then(() => {
    console.log('Database initialized and seeded successfully.');
  });
}

module.exports = { seedDatabase };
