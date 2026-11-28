export function buildDemoWeather(locationName = 'Bhubaneswar, Odisha') {
  const now = new Date();
  const days = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date(now);
    d.setDate(now.getDate() + idx);
    const iso = d.toISOString().split('T')[0];
    const presets = [
      { max: 31, min: 23, rainProb: 65, conditionKey: 'partlyCloudy', wind: 14 },
      { max: 29, min: 22, rainProb: 75, conditionKey: 'rain', wind: 18 },
      { max: 30, min: 22, rainProb: 45, conditionKey: 'cloudy', wind: 12 },
      { max: 33, min: 24, rainProb: 20, conditionKey: 'clear', wind: 10 },
      { max: 32, min: 23, rainProb: 35, conditionKey: 'partlyCloudy', wind: 13 }
    ];
    return {
      date: iso,
      ...presets[idx]
    };
  });

  return {
    source: 'demo',
    locationLabel: locationName,
    updatedAt: now.toISOString(),
    current: {
      temperature: 30,
      feelsLike: 33,
      humidity: 78,
      windSpeed: 14,
      rainProbability: 65,
      conditionKey: 'partlyCloudy'
    },
    daily: days
  };
}
