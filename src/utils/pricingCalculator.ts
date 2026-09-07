export interface PricingInputs {
  monthlyIncome: number;
  monthlyExpenses: number;
  billableHours: number;
  projectHours: number;
  feesPercent: number;
  profitMarginPercent: number;
}

export interface PricingResult {
  minimumHourlyRate: number;
  recommendedHourlyRate: number;
  minimumProjectPrice: number;
  recommendedProjectPrice: number;
  estimatedFees: number;
  estimatedProfit: number;
}

export function calculatePricing(inputs: PricingInputs): PricingResult | null {
  const values = Object.values(inputs);
  if (values.some((value) => !Number.isFinite(value) || value < 0)) return null;
  if (inputs.billableHours <= 0 || inputs.projectHours <= 0) return null;
  if (inputs.feesPercent >= 100 || inputs.profitMarginPercent >= 100) return null;

  const feesRate = inputs.feesPercent / 100;
  const profitMargin = inputs.profitMarginPercent / 100;
  const monthlyOperatingRequirement = inputs.monthlyIncome + inputs.monthlyExpenses;
  const operatingCostPerHour = monthlyOperatingRequirement / inputs.billableHours;
  const minimumHourlyRate = operatingCostPerHour / (1 - feesRate);
  const recommendedHourlyRate = operatingCostPerHour / ((1 - feesRate) * (1 - profitMargin));
  const minimumProjectPrice = minimumHourlyRate * inputs.projectHours;
  const recommendedProjectPrice = recommendedHourlyRate * inputs.projectHours;
  const estimatedFees = recommendedProjectPrice * feesRate;
  const projectOperatingCost = operatingCostPerHour * inputs.projectHours;
  const estimatedProfit = recommendedProjectPrice - estimatedFees - projectOperatingCost;

  return {
    minimumHourlyRate,
    recommendedHourlyRate,
    minimumProjectPrice,
    recommendedProjectPrice,
    estimatedFees,
    estimatedProfit,
  };
}
