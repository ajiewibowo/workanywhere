// lib/tools/templates/remote-savings-calculator.ts
// Template for Remote Savings Calculator Tool (v1)

import type { ToolDefinition } from "../engine";

export const remoteSavingsCalculator: ToolDefinition = {
  slug: "remote-savings-calculator",
  name: "Remote Savings Calculator",
  description:
    "Calculate how much money you can save by working remotely versus working onsite. Compare monthly costs and see your potential yearly savings.",
  instructions: [
    "Enter your current monthly cost (onsite work)",
    "Enter your estimated remote monthly cost",
    "Select your currency",
    "See monthly and yearly savings breakdown",
  ],
  async generate(input: string) {
    if (!input) return "Please provide cost information.";

    try {
      const parsed = JSON.parse(input);
      const {
        currentMonthlyCost = 0,
        remoteMonthlyCost = 0,
        currency = "USD",
      } = parsed;

      if (
        typeof currentMonthlyCost !== "number" ||
        typeof remoteMonthlyCost !== "number"
      ) {
        return "Invalid input: costs must be numbers.";
      }

      if (currentMonthlyCost < 0 || remoteMonthlyCost < 0) {
        return "Invalid input: costs cannot be negative.";
      }

      const monthlySavings = currentMonthlyCost - remoteMonthlyCost;
      const yearlySavings = monthlySavings * 12;

      // Format currency output
      const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency,
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(amount);
      };

      const result = [
        `💰 Remote Savings Analysis`,
        ``,
        `Current Monthly Cost (Onsite): ${formatCurrency(currentMonthlyCost)}`,
        `Remote Monthly Cost: ${formatCurrency(remoteMonthlyCost)}`,
        ``,
        `📊 Your Savings:`,
        `Monthly: ${formatCurrency(monthlySavings)}`,
        `Yearly: ${formatCurrency(yearlySavings)}`,
        ``,
        monthlySavings > 0
          ? `✅ You could save ${formatCurrency(monthlySavings)} per month by working remotely!`
          : monthlySavings < 0
            ? `⚠️ Your remote costs are higher by ${formatCurrency(Math.abs(monthlySavings))} per month.`
            : `Your costs are the same for both remote and onsite work.`,
      ];

      return result;
    } catch {
      return "Invalid input format. Please provide valid cost data.";
    }
  },
};
