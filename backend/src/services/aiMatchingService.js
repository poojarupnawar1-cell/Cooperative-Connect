import { getStore, populateWorker } from '../data/store.js';

export const MATCH_WEIGHTS = {
  skills: 30,
  location: 20,
  availability: 20,
  experience: 10,
  rating: 10,
  workload: 10,
};

const toRad = (deg) => (deg * Math.PI) / 180;

const calculateDistanceKm = (coordA, coordB) => {
  if (
    !coordA ||
    !coordB ||
    coordA.lat == null ||
    coordA.lng == null ||
    coordB.lat == null ||
    coordB.lng == null
  ) {
    return null;
  }
  const R = 6371;
  const dLat = toRad(coordB.lat - coordA.lat);
  const dLng = toRad(coordB.lng - coordA.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(coordA.lat)) * Math.cos(toRad(coordB.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const normalizeToken = (val = '') => val.toString().trim().toLowerCase();

const computeSkillsScore = (workerSkills = [], targetSkills = [], categoryName = '') => {
  const required = [...new Set([...targetSkills, categoryName].map(normalizeToken).filter(Boolean))];
  if (required.length === 0) return MATCH_WEIGHTS.skills * 0.5;

  const normalizedWorker = workerSkills.map(normalizeToken).filter(Boolean);
  if (normalizedWorker.length === 0) return 0;

  let matchedCount = 0;
  for (const reqSkill of required) {
    const exactOrPartial = normalizedWorker.some(
      (ws) => ws === reqSkill || ws.includes(reqSkill) || reqSkill.includes(ws)
    );
    if (exactOrPartial) matchedCount += 1;
  }

  return Number(((matchedCount / required.length) * MATCH_WEIGHTS.skills).toFixed(2));
};

const computeLocationScore = (workerLocation = {}, requestLocation = {}) => {
  const distKm = calculateDistanceKm(workerLocation.coordinates, requestLocation.coordinates);
  if (distKm !== null) {
    if (distKm <= 3) return MATCH_WEIGHTS.location;
    if (distKm <= 8) return 17;
    if (distKm <= 15) return 13;
    if (distKm <= 30) return 8;
    return 3;
  }

  const wCity = normalizeToken(workerLocation.city);
  const rCity = normalizeToken(requestLocation.city);
  const wArea = normalizeToken(workerLocation.area);
  const rArea = normalizeToken(requestLocation.area);

  if (!rCity && !rArea) return 10;

  if (wCity && rCity && wCity === rCity) {
    if (wArea && rArea && (wArea === rArea || wArea.includes(rArea) || rArea.includes(wArea))) {
      return MATCH_WEIGHTS.location;
    }
    return 15;
  }

  if (wCity && rCity && (wCity.includes(rCity) || rCity.includes(wCity))) {
    return 12;
  }

  return 3;
};

const computeAvailabilityScore = (worker, preferredDate) => {
  let base = 0;
  if (worker.availability === 'available') base = MATCH_WEIGHTS.availability;
  else if (worker.availability === 'busy') base = 8;
  else base = 0;

  if (base > 0 && preferredDate && Array.isArray(worker.availableDays) && worker.availableDays.length > 0) {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = dayNames[new Date(preferredDate).getDay()];
    if (dayName && !worker.availableDays.includes(dayName)) {
      base = Math.max(4, base - 6);
    }
  }
  return base;
};

const computeExperienceScore = (experienceYears = 0) => {
  const capped = Math.min(Math.max(Number(experienceYears) || 0, 0), 10);
  return Number(((capped / 10) * MATCH_WEIGHTS.experience).toFixed(2));
};

const computeRatingScore = (ratingAverage = 0, totalReviews = 0) => {
  if (!totalReviews || totalReviews === 0) return 6;
  return Number(((Math.min(ratingAverage, 5) / 5) * MATCH_WEIGHTS.rating).toFixed(2));
};

const computeWorkloadScore = (activeJobsCount = 0) => {
  const active = Math.max(Number(activeJobsCount) || 0, 0);
  if (active === 0) return MATCH_WEIGHTS.workload;
  if (active === 1) return 7.5;
  if (active === 2) return 5;
  if (active === 3) return 2.5;
  return 1;
};

const buildMatchExplanation = (worker, request, breakdown) => {
  const reasons = [];

  if (breakdown.skillsScore >= 20) {
    reasons.push(`strong skill alignment for ${request.categoryName}`);
  } else if (breakdown.skillsScore >= 10) {
    reasons.push(`relevant experience in ${request.categoryName}`);
  }

  if (breakdown.locationScore >= 15) {
    const areaText = worker.location?.area ? ` (${worker.location.area})` : '';
    reasons.push(`located nearby in ${worker.location?.city || 'your area'}${areaText}`);
  }

  if (breakdown.availabilityScore >= 16) {
    reasons.push('currently available for immediate scheduling');
  } else if (worker.availability === 'busy') {
    reasons.push('currently handling a job but open for upcoming slots');
  }

  if (worker.totalReviews > 0 && worker.ratingAverage >= 4.2) {
    reasons.push(`high customer rating (${worker.ratingAverage.toFixed(1)}/5 from ${worker.totalReviews} reviews)`);
  }

  if (breakdown.workloadScore >= 7.5) {
    reasons.push('low active workload for fair allocation');
  }

  if (reasons.length === 0) {
    return 'General profile match based on cooperative service directory criteria.';
  }

  const formatted = reasons[0].charAt(0).toUpperCase() + reasons[0].slice(1);
  return `${formatted}${reasons.length > 1 ? `; ${reasons.slice(1).join(', ')}` : ''}.`;
};

export const scoreWorkerForRequest = (worker, request) => {
  const skillsScore = computeSkillsScore(
    worker.skills,
    request.requiredSkills || [],
    request.categoryName || ''
  );
  const locationScore = computeLocationScore(worker.location, request.location);
  const availabilityScore = computeAvailabilityScore(worker, request.preferredDate);
  const experienceScore = computeExperienceScore(worker.experienceYears);
  const ratingScore = computeRatingScore(worker.ratingAverage, worker.totalReviews);
  const workloadScore = computeWorkloadScore(worker.activeJobsCount);

  const totalScore = Math.round(
    skillsScore + locationScore + availabilityScore + experienceScore + ratingScore + workloadScore
  );

  const breakdown = {
    skillsScore,
    locationScore,
    availabilityScore,
    experienceScore,
    ratingScore,
    workloadScore,
  };

  return {
    worker,
    score: Math.min(100, Math.max(0, totalScore)),
    breakdown,
    explanation: buildMatchExplanation(worker, request, breakdown),
  };
};

export const findBestWorkersForRequest = async (request, { limit = 6, onlyVerified = true } = {}) => {
  const store = getStore();
  const candidates = store.workerProfiles
    .filter((w) => {
      if (w.availability === 'offline') return false;
      if (onlyVerified && w.verificationStatus !== 'verified') return false;
      return true;
    })
    .map((w) => populateWorker(w, store))
    .filter((w) => w.user && w.user.isActive !== false);

  return candidates
    .map((worker) => scoreWorkerForRequest(worker, request))
    .filter((entry) => entry.breakdown.skillsScore > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.worker.ratingAverage || 0) - (a.worker.ratingAverage || 0);
    })
    .slice(0, limit);
};
