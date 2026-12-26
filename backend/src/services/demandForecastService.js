import { getStore } from '../data/store.js';

const MIN_RECORDS_FOR_FORECAST = 5;

export const generateDemandForecast = async () => {
  const store = getStore();
  const requests = store.serviceRequests;
  const bookings = store.bookings;
  const workers = store.workerProfiles.filter((w) => w.verificationStatus === 'verified');

  const demandEvents = [
    ...requests.map((r) => ({
      category: r.categoryName || 'Other Household Services',
      city: r.location?.city || 'Unspecified',
      area: r.location?.area || '',
      date: new Date(r.preferredDate || r.createdAt),
      value: r.budget || 0,
    })),
    ...bookings
      .filter((b) => !b.serviceRequest)
      .map((b) => ({
        category: b.categoryName || 'Other Household Services',
        city: b.location?.city || 'Unspecified',
        area: b.location?.area || '',
        date: new Date(b.scheduledDate || b.createdAt),
        value: b.price || 0,
      })),
  ];

  const totalHistoricalRecords = demandEvents.length;

  if (totalHistoricalRecords < MIN_RECORDS_FOR_FORECAST) {
    return {
      sufficientData: false,
      totalHistoricalRecords,
      minimumRequired: MIN_RECORDS_FOR_FORECAST,
      message: `Insufficient historical service data (${totalHistoricalRecords}/${MIN_RECORDS_FOR_FORECAST} records). Collect more service requests or bookings to generate reliable AI demand forecasts.`,
      popularCategories: [],
      monthlyDemand: [],
      highDemandLocations: [],
      nextMonthProjection: null,
      planningSuggestions: [],
    };
  }

  const categoryMap = new Map();
  for (const ev of demandEvents) {
    const current = categoryMap.get(ev.category) || { category: ev.category, count: 0, totalValue: 0 };
    current.count += 1;
    current.totalValue += ev.value;
    categoryMap.set(ev.category, current);
  }

  const popularCategories = Array.from(categoryMap.values())
    .map((item) => ({
      category: item.category,
      requestsCount: item.count,
      sharePercent: Number(((item.count / totalHistoricalRecords) * 100).toFixed(1)),
      avgValue: Number((item.totalValue / item.count).toFixed(2)),
    }))
    .sort((a, b) => b.requestsCount - a.requestsCount);

  const monthMap = new Map();
  for (const ev of demandEvents) {
    if (Number.isNaN(ev.date.getTime())) continue;
    const ym = `${ev.date.getFullYear()}-${String(ev.date.getMonth() + 1).padStart(2, '0')}`;
    const current = monthMap.get(ym) || { month: ym, requests: 0, revenuePotential: 0 };
    current.requests += 1;
    current.revenuePotential += ev.value;
    monthMap.set(ym, current);
  }

  const monthlyDemand = Array.from(monthMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m, idx, arr) => {
      const windowStart = Math.max(0, idx - 2);
      const slice = arr.slice(windowStart, idx + 1);
      const movingAvg = slice.reduce((acc, s) => acc + s.requests, 0) / slice.length;
      return { ...m, movingAverage: Number(movingAvg.toFixed(1)) };
    });

  let nextMonthProjection = null;
  if (monthlyDemand.length >= 2) {
    const n = monthlyDemand.length;
    const last = monthlyDemand[n - 1];
    const prev = monthlyDemand[n - 2];
    const delta = last.requests - prev.requests;
    const projectedRequests = Math.max(1, Math.round(last.movingAverage + delta * 0.5));
    const [yearStr, monthStr] = last.month.split('-');
    let nextYear = Number(yearStr);
    let nextMonth = Number(monthStr) + 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    nextMonthProjection = {
      month: `${nextYear}-${String(nextMonth).padStart(2, '0')}`,
      projectedRequests,
      trendDirection: delta > 0 ? 'increasing' : delta < 0 ? 'decreasing' : 'stable',
      changePercent: prev.requests > 0 ? Number(((delta / prev.requests) * 100).toFixed(1)) : 0,
    };
  }

  const locationMap = new Map();
  for (const ev of demandEvents) {
    const key = ev.city;
    const current = locationMap.get(key) || { city: key, requestsCount: 0, topCategories: {} };
    current.requestsCount += 1;
    current.topCategories[ev.category] = (current.topCategories[ev.category] || 0) + 1;
    locationMap.set(key, current);
  }

  const highDemandLocations = Array.from(locationMap.values())
    .map((loc) => {
      const cityWorkers = workers.filter(
        (w) => (w.location?.city || '').toLowerCase() === loc.city.toLowerCase()
      );
      const availableWorkers = cityWorkers.filter((w) => w.availability === 'available').length;
      const topCategory = Object.entries(loc.topCategories).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
      return {
        city: loc.city,
        requestsCount: loc.requestsCount,
        verifiedWorkers: cityWorkers.length,
        availableWorkers,
        demandSupplyRatio:
          cityWorkers.length > 0 ? Number((loc.requestsCount / cityWorkers.length).toFixed(2)) : loc.requestsCount,
        topCategory,
      };
    })
    .sort((a, b) => b.requestsCount - a.requestsCount);

  const planningSuggestions = [];

  for (const cat of popularCategories.slice(0, 4)) {
    const skilledWorkers = workers.filter((w) =>
      (w.skills || []).some((s) => s.toLowerCase().includes(cat.category.toLowerCase()))
    );
    const ratio = skilledWorkers.length > 0 ? cat.requestsCount / skilledWorkers.length : cat.requestsCount;
    if (skilledWorkers.length === 0) {
      planningSuggestions.push({
        priority: 'high',
        category: cat.category,
        message: `No verified workers currently cover "${cat.category}" (${cat.requestsCount} requests recorded). Prioritize onboarding specialists.`,
      });
    } else if (ratio >= 2.5) {
      planningSuggestions.push({
        priority: 'medium',
        category: cat.category,
        message: `High demand-to-worker ratio (${ratio.toFixed(1)} requests/worker) in "${cat.category}". Recommend onboarding ${Math.ceil(ratio / 2)} additional cooperative workers.`,
      });
    }
  }

  for (const loc of highDemandLocations.slice(0, 3)) {
    if (loc.verifiedWorkers === 0) {
      planningSuggestions.push({
        priority: 'high',
        category: loc.city,
        message: `${loc.city} recorded ${loc.requestsCount} service requests with 0 verified local workers.`,
      });
    }
  }

  if (planningSuggestions.length === 0) {
    planningSuggestions.push({
      priority: 'low',
      category: 'Balanced Workforce',
      message: 'Verified worker capacity aligns well with recorded demand across active categories and cities.',
    });
  }

  return {
    sufficientData: true,
    totalHistoricalRecords,
    minimumRequired: MIN_RECORDS_FOR_FORECAST,
    popularCategories,
    monthlyDemand,
    highDemandLocations,
    nextMonthProjection,
    planningSuggestions,
  };
};
