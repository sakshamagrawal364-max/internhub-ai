/**
 * Local Deterministic AI Skill-Matching Engine
 * Transparently scores opportunities based on:
 * - Skill overlap (60% weight)
 * - Interest / domain alignment (20% weight)
 * - Experience level fit (20% weight)
 */

const SKILL_ALIASES = {
  js: 'javascript',
  'node': 'node.js',
  nodejs: 'node.js',
  html5: 'html',
  css3: 'css',
  ml: 'machine learning',
  ai: 'artificial intelligence',
  'ui/ux': 'ui/ux design',
  ux: 'ui/ux design',
  ui: 'ui/ux design',
  postgres: 'sql',
  postgresql: 'sql',
  mysql: 'sql',
  sqlite: 'sql',
  'rest api': 'rest apis',
  api: 'rest apis'
};

const LEVEL_INDEX = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3
};

function normalizeSkill(skill) {
  const cleaned = String(skill || '').trim().toLowerCase();
  return SKILL_ALIASES[cleaned] || cleaned;
}

function calculateMatch(user, opportunity, opportunityType = 'internship') {
  const userSkillsRaw = Array.isArray(user.skills) ? user.skills : [];
  const userInterestsRaw = Array.isArray(user.interests) ? user.interests : [];
  const oppSkillsRaw = Array.isArray(opportunity.skills)
    ? opportunity.skills
    : JSON.parse(opportunity.skills || '[]');

  const userSkillsMap = new Map();
  for (const s of userSkillsRaw) {
    const norm = normalizeSkill(s);
    if (norm) userSkillsMap.set(norm, s.trim());
  }

  const matchedSkills = [];
  const missingSkills = [];

  for (const reqSkill of oppSkillsRaw) {
    const normReq = normalizeSkill(reqSkill);
    let isMatch = userSkillsMap.has(normReq);
    if (!isMatch) {
      // Partial token match (e.g., "Python" matches "Python 3")
      for (const normUser of userSkillsMap.keys()) {
        if (normUser.includes(normReq) || normReq.includes(normUser)) {
          isMatch = true;
          break;
        }
      }
    }
    if (isMatch) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const skillRatio = oppSkillsRaw.length > 0 ? matchedSkills.length / oppSkillsRaw.length : 0.5;
  const skillScore = skillRatio * 60;

  // Domain / Interest alignment (20%)
  const oppDomain = String(
    opportunityType === 'internship' ? opportunity.domain : opportunity.category
  ).toLowerCase();
  const userCourse = String(user.course || '').toLowerCase();
  const normalizedInterests = userInterestsRaw.map((i) => String(i).toLowerCase());

  let interestMatched = false;
  for (const interest of normalizedInterests) {
    if (oppDomain.includes(interest) || interest.includes(oppDomain)) {
      interestMatched = true;
      break;
    }
    // Check shared keywords like "web", "ai", "design", "data", "marketing"
    const words = interest.split(/[\s/&]+/).filter((w) => w.length > 2);
    if (words.some((w) => oppDomain.includes(w))) {
      interestMatched = true;
      break;
    }
  }

  const courseBonus =
    !interestMatched &&
    ((userCourse.includes('computer') && (oppDomain.includes('web') || oppDomain.includes('ai') || oppDomain.includes('data'))) ||
      (userCourse.includes('design') && oppDomain.includes('design')) ||
      (userCourse.includes('business') && (oppDomain.includes('marketing') || oppDomain.includes('product'))));

  const interestScore = interestMatched ? 20 : courseBonus ? 12 : 5;

  // Experience level fit (20%)
  const userLvl = LEVEL_INDEX[user.experience_level] || 1;
  const oppLvl = LEVEL_INDEX[opportunity.experience_level] || 1;
  const diff = Math.abs(userLvl - oppLvl);
  let levelScore = 20;
  if (diff === 1) levelScore = 12;
  else if (diff >= 2) levelScore = 4;

  const totalScore = Math.min(99, Math.max(15, Math.round(skillScore + interestScore + levelScore)));

  // Build transparent explanation
  const reasons = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length}/${oppSkillsRaw.length} required skills (${matchedSkills.slice(0, 4).join(', ')})`);
  } else if (oppSkillsRaw.length > 0) {
    reasons.push(`0 direct skill matches yet — learning ${oppSkillsRaw.slice(0, 2).join(', ')} will boost this score`);
  }

  if (interestMatched) {
    reasons.push(`aligns with your ${opportunityType === 'internship' ? opportunity.domain : opportunity.category} interest`);
  } else if (courseBonus) {
    reasons.push(`relevant to your ${user.course} background`);
  }

  if (diff === 0) {
    reasons.push(`fits your ${user.experience_level} experience level`);
  } else if (userLvl < oppLvl) {
    reasons.push(`stretch ${opportunity.experience_level}-level role`);
  } else {
    reasons.push(`accessible ${opportunity.experience_level}-level role`);
  }

  return {
    score: totalScore,
    matchedSkills,
    missingSkills,
    explanation: reasons.join(' • '),
    breakdown: {
      skillPoints: Math.round(skillScore),
      interestPoints: Math.round(interestScore),
      experiencePoints: Math.round(levelScore)
    }
  };
}

function calculateProfileCompletion(user) {
  if (!user) return 0;
  let score = 0;
  if (user.name && user.name.trim()) score += 15;
  if (user.email && user.email.trim()) score += 10;
  if (user.college && user.college.trim()) score += 15;
  if (user.course && user.course.trim()) score += 15;
  if (user.graduation_year) score += 10;
  if (Array.isArray(user.skills) && user.skills.length > 0) score += 15;
  if (Array.isArray(user.interests) && user.interests.length > 0) score += 10;
  if (user.bio && user.bio.trim()) score += 5;
  if (user.portfolio_url && user.portfolio_url.trim()) score += 5;
  return Math.min(100, score);
}

module.exports = { calculateMatch, calculateProfileCompletion };
