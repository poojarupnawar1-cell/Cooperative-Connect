import { getStore, populateWorker } from '../data/store.js';

export const rankWorkersForFairAllocation = async (societyId, { skill = '', city = '' } = {}) => {
  const store = getStore();
  const activeWorkers = store.workerProfiles
    .filter(
      (w) =>
        w.cooperativeSociety === societyId &&
        w.verificationStatus === 'verified' &&
        w.availability !== 'offline'
    )
    .map((w) => populateWorker(w, store))
    .filter((w) => w.user && w.user.isActive !== false);

  const avgCompleted =
    activeWorkers.length > 0
      ? activeWorkers.reduce((sum, w) => sum + (w.completedJobs || 0), 0) / activeWorkers.length
      : 0;

  return activeWorkers
    .map((worker) => {
      let fairnessScore = 0;
      const reasons = [];

      if (worker.availability === 'available') {
        fairnessScore += 30;
        reasons.push('Available now');
      } else {
        fairnessScore += 10;
        reasons.push('Busy');
      }

      const activeJobs = worker.activeJobsCount || 0;
      fairnessScore += Math.max(0, 25 - activeJobs * 8);
      if (activeJobs === 0) reasons.push('0 active jobs');

      const completedDiff = avgCompleted - (worker.completedJobs || 0);
      fairnessScore += Math.min(20, Math.max(5, 12 + completedDiff * 2));
      if (completedDiff > 0.5) reasons.push('Prioritized for fair job rotation');

      if (skill) {
        const hasSkill = (worker.skills || []).some((s) =>
          s.toLowerCase().includes(skill.toLowerCase())
        );
        if (hasSkill) {
          fairnessScore += 15;
          reasons.push(`Matches "${skill}"`);
        }
      } else {
        fairnessScore += 10;
      }

      if (city && worker.location?.city?.toLowerCase() === city.toLowerCase()) {
        fairnessScore += 5;
      }
      fairnessScore += Math.min(5, Number(worker.ratingAverage || 3.5));

      return {
        worker,
        fairnessScore: Math.round(fairnessScore),
        reasons,
      };
    })
    .sort((a, b) => b.fairnessScore - a.fairnessScore);
};
