// src/data/mockData.ts

// A simplified list of French department codes for mocking purposes.
const departmentCodes = [
  '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '2A', '2B', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75', '76', '77', '78', '79', '80', '81', '82', '83', '84', '85', '86', '87', '88', '89', '90', '91', '92', '93', '94', '95'
];

// --- Mock Data Generation ---

// 1. Flu Activity Data
export const fluActivityData: { [key: string]: { cases: number; trend: number } } = {};
departmentCodes.forEach(code => {
  fluActivityData[code] = {
    cases: Math.floor(Math.random() * 100), // Cases per 100k
    trend: parseFloat((Math.random() * 40 - 20).toFixed(1)), // Trend in %
  };
});

// 2. Vaccination Coverage Data
export const vaccinationCoverageData: { [key: string]: { adults: number; adolescents: number } } = {};
departmentCodes.forEach(code => {
  vaccinationCoverageData[code] = {
    adults: parseFloat((Math.random() * 60 + 20).toFixed(1)), // Coverage in %
    adolescents: parseFloat((Math.random() * 50 + 10).toFixed(1)),
  };
});

// 3. Hospital Pressure Data (IAS)
export const hospitalPressureData: { [key: string]: { ias: number; trend: number } } = {};
departmentCodes.forEach(code => {
  hospitalPressureData[code] = {
    ias: Math.floor(Math.random() * 100),
    trend: parseFloat((Math.random() * 30 - 15).toFixed(1)),
  };
});

// 4. Vaccine Stock Data (Simplified)
export const vaccineStockData: { [key: string]: { distributed: number, acts: number, stock: number } } = {};
departmentCodes.forEach(code => {
  const distributed = Math.floor(Math.random() * 80000) + 5000;
  const acts = Math.floor(distributed * (Math.random() * 0.4 + 0.55));
  const stock = distributed - acts;
  vaccineStockData[code] = {
    distributed,
    acts,
    stock,
  };
});

// 5. Historical Vaccine Stock Data
const generateYearData = () => {
  let stock = 0;
  const yearData = [];
  for (let week = 40; week <= 52; week++) {
    const deliveries = Math.random() > 0.7 ? Math.floor(Math.random() * 20000) : 0;
    stock += deliveries;
    const acts = Math.floor(Math.random() * (stock * 0.3));
    stock -= acts;
    const fluActivity = Math.floor(Math.random() * 200) + (52 - week) * 10;
    yearData.push({ week: `W${week}`, deliveries, acts, stock, fluActivity });
  }
  for (let week = 1; week <= 5; week++) {
    const deliveries = Math.random() > 0.9 ? Math.floor(Math.random() * 5000) : 0;
    stock += deliveries;
    const acts = Math.floor(Math.random() * (stock * 0.5));
    stock -= acts;
    const fluActivity = Math.floor(Math.random() * 200) + (5 - week) * 50;
    yearData.push({ week: `W0${week}`, deliveries, acts, stock, fluActivity });
  }
  return yearData;
};

export const historicalStockData: { [depCode: string]: { [year: string]: any[] } } = {};
departmentCodes.forEach(code => {
  historicalStockData[code] = {
    '2022': generateYearData(),
    '2023': generateYearData(),
    '2024': generateYearData(),
  };
});
