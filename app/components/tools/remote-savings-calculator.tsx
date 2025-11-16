"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import CountUp from "react-countup";
import { Clock, Wallet, Leaf, Twitter } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";

type EmissionMode = "car" | "public-transport" | "motorbike";

const EMISSION_FACTORS: Record<EmissionMode, number> = {
  car: 0.171, // kg CO₂ per km
  "public-transport": 0.089, // kg CO₂ per km
  motorbike: 0.103, // kg CO₂ per km
};

function formatNumber(value: number, decimals: number = 1): string {
  return value.toFixed(decimals);
}

export function RemoteSavingsCalculator() {
  const [commuteDistanceKm, setCommuteDistanceKm] = useState<string>("");
  const [commuteTimeMinutes, setCommuteTimeMinutes] = useState<string>("");
  const [commuteDaysPerWeek, setCommuteDaysPerWeek] = useState<string>("");
  const [weeksPerYear, setWeeksPerYear] = useState<string>("");
  const [dailyCommuteCost, setDailyCommuteCost] = useState<string>("");
  const [emissionMode, setEmissionMode] = useState<EmissionMode>("car");
  const [hasCalculated, setHasCalculated] = useState(false);

  // Parse string values to numbers
  const distanceNum = Number(commuteDistanceKm) || 0;
  const timeNum = Number(commuteTimeMinutes) || 0;
  const daysNum = Number(commuteDaysPerWeek) || 0;
  const weeksNum = Number(weeksPerYear) || 0;
  const costNum = Number(dailyCommuteCost) || 0;

  // Check if all required fields have values
  const isReadyToCalculate =
    distanceNum > 0 &&
    timeNum > 0 &&
    daysNum > 0 &&
    weeksNum > 0 &&
    costNum > 0;

  const results = useMemo(() => {
    if (!isReadyToCalculate) {
      return {
        yearlyCommuteHours: 0,
        workDays: 0,
        yearlyCommuteCost: 0,
        yearlyCo2Kg: 0,
      };
    }

    // Calculations
    const tripsPerWeek = daysNum * 2; // round trip
    const tripsPerYear = tripsPerWeek * weeksNum;

    const dailyCommuteMinutes = timeNum * 2;
    const yearlyCommuteMinutes = dailyCommuteMinutes * daysNum * weeksNum;
    const yearlyCommuteHours = yearlyCommuteMinutes / 60;

    const yearlyCommuteCost = costNum * daysNum * weeksNum;

    const distanceRoundTripKm = distanceNum * 2;
    const yearlyDistanceKm = distanceRoundTripKm * daysNum * weeksNum;
    const emissionPerKm = EMISSION_FACTORS[emissionMode];
    const yearlyCo2Kg = yearlyDistanceKm * emissionPerKm;

    const workDays = yearlyCommuteHours / 8;

    return {
      yearlyCommuteHours,
      workDays,
      yearlyCommuteCost,
      yearlyCo2Kg,
    };
  }, [isReadyToCalculate, distanceNum, timeNum, daysNum, weeksNum, costNum, emissionMode]);

  function handleCalculate() {
    if (!isReadyToCalculate) {
      setHasCalculated(false);
      return;
    }
    setHasCalculated(true);
  }

  function handleReset() {
    setCommuteDistanceKm("");
    setCommuteTimeMinutes("");
    setCommuteDaysPerWeek("");
    setWeeksPerYear("");
    setDailyCommuteCost("");
    setEmissionMode("car");
    setHasCalculated(false);
  }

  function handleTweetResults() {
    if (!isReadyToCalculate) return;

    const hours = results.yearlyCommuteHours.toFixed(1);
    const money = Math.round(results.yearlyCommuteCost).toLocaleString("en-US");
    const co2 = results.yearlyCo2Kg.toFixed(1);

    const text = `I'm saving around ${hours} hours, $${money} and ${co2} kg CO₂ every year by working remotely — calculated with the Remote Savings Calculator from WorkAnywhere.pro.`;

    const url =
      typeof window !== "undefined"
        ? window.location.href
        : "https://workanywhere.pro/tools/remote-savings-calculator";

    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text,
    )}&url=${encodeURIComponent(url)}`;

    if (typeof window !== "undefined") {
      window.open(twitterUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      {/* Left: Form */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base md:text-lg">Your old commute</CardTitle>
          <CardDescription>
            Adjust the numbers to match your previous office commute.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Commute distance */}
          <div className="space-y-2">
            <label
              htmlFor="distance"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Commute distance (one way)
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="distance"
                type="number"
                min="0"
                step="0.1"
                value={commuteDistanceKm}
                onChange={(e) => setCommuteDistanceKm(e.target.value)}
                placeholder="e.g. 15"
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground whitespace-nowrap">km</span>
            </div>
          </div>

          {/* Commute time */}
          <div className="space-y-2">
            <label
              htmlFor="time"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Commute time (one way)
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="time"
                type="number"
                min="0"
                step="1"
                value={commuteTimeMinutes}
                onChange={(e) => setCommuteTimeMinutes(e.target.value)}
                placeholder="e.g. 45"
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground whitespace-nowrap">minutes</span>
            </div>
          </div>

          {/* Commute days per week */}
          <div className="space-y-2">
            <label
              htmlFor="days"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Commute days per week
            </label>
            <Input
              id="days"
              type="number"
              min="1"
              max="7"
              step="1"
              value={commuteDaysPerWeek}
              onChange={(e) => setCommuteDaysPerWeek(e.target.value)}
              placeholder="e.g. 5"
            />
          </div>

          {/* Weeks per year */}
          <div className="space-y-2">
            <label
              htmlFor="weeks"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Weeks per year
            </label>
            <Input
              id="weeks"
              type="number"
              min="1"
              max="52"
              step="1"
              value={weeksPerYear}
              onChange={(e) => setWeeksPerYear(e.target.value)}
              placeholder="e.g. 48"
            />
          </div>

          {/* Daily commute cost */}
          <div className="space-y-2">
            <label
              htmlFor="cost"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Daily commute cost
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">$</span>
              <Input
                id="cost"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 8"
                value={dailyCommuteCost}
                onChange={(e) => setDailyCommuteCost(e.target.value)}
                className="flex-1"
              />
            </div>
          </div>

          {/* Emission mode */}
          <div className="space-y-2">
            <label
              htmlFor="emission"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Emission mode
            </label>
            <select
              id="emission"
              value={emissionMode}
              onChange={(e) => setEmissionMode(e.target.value as EmissionMode)}
              className="flex h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="car">Car</option>
              <option value="public-transport">Public transport</option>
              <option value="motorbike">Motorbike</option>
            </select>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleCalculate}
              disabled={!isReadyToCalculate}
              className="cursor-pointer inline-flex w-full items-center justify-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              Count your savings
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer inline-flex w-full items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted sm:w-auto"
            >
              Reset
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Right: Results */}
      <Card className="border-border bg-card/90 backdrop-blur-sm rounded-2xl shadow-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-base md:text-lg">
            Your yearly savings as a remote worker
          </CardTitle>
          <CardDescription>
            Rough estimates based on your previous commute.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 md:space-y-5">
          {!hasCalculated ? (
            <p className="text-sm text-muted-foreground">
              Start by entering your old commute on the left, then click{" "}
              <span className="font-medium">"Count your savings"</span> to see how
              much time, money, and CO₂ you save by working remotely.
            </p>
          ) : (
            isReadyToCalculate && (
              <>
                <div key={hasCalculated ? "calculated" : "initial"} className="grid gap-4 sm:grid-cols-3">
                  {/* Time saved */}
                  <div className="flex flex-col items-center justify-center space-y-1 text-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-lg font-semibold">
                      <CountUp
                        end={results.yearlyCommuteHours}
                        decimals={1}
                        duration={1}
                        preserveValue={false}
                      />{" "}
                      hours
                    </div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">
                      hours saved
                    </div>
                    <div className="text-xs text-muted-foreground">
                      ~{formatNumber(results.workDays)} work days
                    </div>
                  </div>

                  {/* Money saved */}
                  <div className="flex flex-col items-center justify-center space-y-1 text-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                      <Wallet className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-lg font-semibold">
                      $
                      <CountUp
                        end={results.yearlyCommuteCost}
                        decimals={0}
                        duration={1}
                        separator=","
                        preserveValue={false}
                      />
                    </div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">
                      per year
                    </div>
                  </div>

                  {/* CO₂ saved */}
                  <div className="flex flex-col items-center justify-center space-y-1 text-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                      <Leaf className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-lg font-semibold">
                      <CountUp
                        end={results.yearlyCo2Kg}
                        decimals={1}
                        duration={1}
                        separator=","
                        preserveValue={false}
                      />{" "}
                      kg
                    </div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">
                      kg CO₂ per year
                    </div>
                  </div>
                </div>

                {/* Summary line */}
                <p className="text-sm text-muted-foreground pt-2 border-t border-border">
                  Working remotely just {daysNum} days a week saves you about{" "}
                  <span className="font-medium">{formatNumber(results.yearlyCommuteHours)} hours</span> a year — that's nearly{" "}
                  <span className="font-medium">{formatNumber(results.workDays)}</span> extra days of your life.
                </p>

                {/* Motivational copy */}
                <div className="pt-4 space-y-1 text-center">
                  <p className="text-sm text-muted-foreground">
                    Every minute you take back from traffic is a minute you can live.
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    Remote work isn't just convenient — it's taking your time, money, and freedom back. 🌍
                  </p>
                </div>

                {/* Action buttons */}
                <div className="pt-4 flex flex-col items-center justify-center gap-2 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={handleTweetResults}
                    className="cursor-pointer inline-flex items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Twitter className="mr-2 h-4 w-4" />
                    Tweet your results
                  </button>

                  <Link
                    href="/"
                    className="cursor-pointer inline-flex items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
                  >
                    Find your next remote job on WorkAnywhere.pro →
                  </Link>
                </div>
              </>
            )
          )}

          <p className="text-[11px] text-muted-foreground">
            These numbers are rough estimates only — not financial or environmental advice.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
