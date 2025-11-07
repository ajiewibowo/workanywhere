"use client";

import { useState } from "react";
import { DateTime, Interval } from "luxon";
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/app/components/ui/card";
import { Label } from "@/app/components/ui/label";
import { Input } from "@/app/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/select";
import { ArrowLeftRight, Clock, Globe2 } from "lucide-react";

const PRESET_ZONES = [
  // Americas
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Toronto",
  "America/Sao_Paulo",
  // Europe & Africa
  "Europe/London",
  "Europe/Dublin",
  "Europe/Amsterdam",
  "Europe/Berlin",
  "Europe/Paris",
  "Europe/Madrid",
  "Europe/Warsaw",
  "Europe/Moscow",
  "Africa/Johannesburg",
  // Middle East & Asia
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Bangkok",
  "Asia/Jakarta",
  "Asia/Singapore",
  "Asia/Hong_Kong",
  "Asia/Taipei",
  "Asia/Tokyo",
  "Asia/Seoul",
  // Oceania
  "Australia/Perth",
  "Australia/Brisbane",
  "Australia/Sydney",
  "Pacific/Auckland",
];

// Sort alphabetically for easier searching
const SORTED_ZONES = [...PRESET_ZONES].sort();

// Helper function to compute overlap between two time zones
type OverlapResult = {
  overlapHours: number;
  hasOverlap: boolean;
  overlapStartA: DateTime | null;
  overlapEndA: DateTime | null;
  overlapStartB: DateTime | null;
  overlapEndB: DateTime | null;
};

/**
 * computeOverlap:
 * Menghitung total jam overlap per hari antara dua jadwal kerja harian (mis. 9–17) di dua time zone.
 *
 * Penting:
 * - Tidak semua pasangan time zone dengan jam kerja 9–17 akan punya overlap.
 *   Contoh: Asia/Jakarta (UTC+7) dan America/Los_Angeles (UTC-8) dengan jam kerja 9–17 masing-masing
 *   TIDAK punya satu pun jam yang overlap secara natural.
 * - Tool ini menganggap jam kerja berulang setiap hari lokal, lalu menghitung overlap di domain UTC,
 *   termasuk kemungkinan hari yang bergeser (dengan shifting ±1 hari).
 */
function computeOverlap({
  zoneA,
  zoneB,
  startANum,
  endANum,
  startBNum,
  endBNum,
}: {
  zoneA: string;
  zoneB: string;
  startANum: number;
  endANum: number;
  startBNum: number;
  endBNum: number;
}): OverlapResult {
  const ref = { year: 2024, month: 1, day: 1 };

  const makeRangeUTC = (zone: string, startNum: number, endNum: number) => {
    const start = DateTime.fromObject(
      { ...ref, hour: startNum, minute: 0 },
      { zone }
    ).toUTC();
    let end = DateTime.fromObject(
      { ...ref, hour: endNum, minute: 0 },
      { zone }
    ).toUTC();
    if (end <= start) end = end.plus({ days: 1 });
    return { start, end };
  };

  const A = makeRangeUTC(zoneA, startANum, endANum);
  const B = makeRangeUTC(zoneB, startBNum, endBNum);

  // shift ranges ±1 day untuk A & B
  const shifts = [-1, 0, 1];
  let bestOverlap = 0;
  let overlapStart: DateTime | null = null;
  let overlapEnd: DateTime | null = null;

  for (const shiftA of shifts) {
    const Astart = A.start.plus({ days: shiftA });
    const Aend = A.end.plus({ days: shiftA });

    for (const shiftB of shifts) {
      const Bstart = B.start.plus({ days: shiftB });
      const Bend = B.end.plus({ days: shiftB });

      const start = Astart > Bstart ? Astart : Bstart;
      const end = Aend < Bend ? Aend : Bend;

      const diff = end.diff(start, "hours").hours;
      if (diff > bestOverlap && diff > 0) {
        bestOverlap = diff;
        overlapStart = start;
        overlapEnd = end;
      }
    }
  }

  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
    console.log("[Overlap Debug ULTIMATE]", {
      zoneA,
      zoneB,
      overlapHours: bestOverlap,
      overlapStartUTC: overlapStart?.toISO(),
      overlapEndUTC: overlapEnd?.toISO(),
    });
  }

  if (bestOverlap <= 0) {
    return {
      hasOverlap: false,
      overlapHours: 0,
      overlapStartA: null,
      overlapEndA: null,
      overlapStartB: null,
      overlapEndB: null,
    };
  }

  return {
    hasOverlap: true,
    overlapHours: bestOverlap,
    overlapStartA: overlapStart!.setZone(zoneA),
    overlapEndA: overlapEnd!.setZone(zoneA),
    overlapStartB: overlapStart!.setZone(zoneB),
    overlapEndB: overlapEnd!.setZone(zoneB),
  };
}

// Self-test for debugging (dev only)
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  // Test 1: Berlin vs Jakarta 9–17
  const test1 = computeOverlap({
    zoneA: "Europe/Berlin",
    startANum: 9,
    endANum: 17,
    zoneB: "Asia/Jakarta",
    startBNum: 9,
    endBNum: 17,
  });
  console.assert(
    test1.hasOverlap && test1.overlapHours > 1.5 && test1.overlapHours < 3.5,
    "[Time Zone Overlap] Expected ~2 hours overlap for Berlin 9–17 vs Jakarta 9–17, got",
    test1.overlapHours,
    test1
  );

  // Test 2: London vs New York 9–17
  const test2 = computeOverlap({
    zoneA: "Europe/London",
    startANum: 9,
    endANum: 17,
    zoneB: "America/New_York",
    startBNum: 9,
    endBNum: 17,
  });
  console.assert(
    test2.hasOverlap && test2.overlapHours > 2 && test2.overlapHours < 5,
    "[Time Zone Overlap] Expected ~3–4 hours overlap for London 9–17 vs New York 9–17, got",
    test2.overlapHours,
    test2
  );

  // Test 3: Jakarta vs Los Angeles 9–17 (should have NO overlap)
  const test3 = computeOverlap({
    zoneA: "Asia/Jakarta",
    startANum: 9,
    endANum: 17,
    zoneB: "America/Los_Angeles",
    startBNum: 9,
    endBNum: 17,
  });
  console.assert(
    !test3.hasOverlap && test3.overlapHours === 0,
    "[Time Zone Overlap] Expected NO overlap for Jakarta 9–17 vs Los Angeles 9–17, got",
    test3.overlapHours,
    test3
  );

  // Test 4: Tokyo vs Los Angeles 9–17 (should have ~1h overlap)
  const test4 = computeOverlap({
    zoneA: "Asia/Tokyo",
    startANum: 9,
    endANum: 17,
    zoneB: "America/Los_Angeles",
    startBNum: 9,
    endBNum: 17,
  });
  console.assert(
    test4.hasOverlap && test4.overlapHours > 0.5 && test4.overlapHours < 2,
    "[Time Zone Overlap] Expected ~1 hour overlap for Tokyo 9–17 vs Los Angeles 9–17, got",
    test4.overlapHours,
    test4
  );

  // Test 5: Jakarta vs Perth 9–17 (should have ~7h overlap)
  const test5 = computeOverlap({
    zoneA: "Asia/Jakarta",
    startANum: 9,
    endANum: 17,
    zoneB: "Australia/Perth",
    startBNum: 9,
    endBNum: 17,
  });
  console.assert(
    test5.hasOverlap && test5.overlapHours > 6 && test5.overlapHours < 8,
    "[Time Zone Overlap] Expected ~7 hours overlap for Jakarta 9–17 vs Perth 9–17, got",
    test5.overlapHours,
    test5
  );

  // Test 6: Jakarta vs Singapore 9–17 (should have ~7h overlap, same timezone offset)
  const test6 = computeOverlap({
    zoneA: "Asia/Jakarta",
    startANum: 9,
    endANum: 17,
    zoneB: "Asia/Singapore",
    startBNum: 9,
    endBNum: 17,
  });
  console.assert(
    test6.hasOverlap && test6.overlapHours > 6 && test6.overlapHours < 8,
    "[Time Zone Overlap] Expected ~7 hours overlap for Jakarta 9–17 vs Singapore 9–17, got",
    test6.overlapHours,
    test6
  );
}

export function TimeZoneOverlapCalculator() {
  const [zoneA, setZoneA] = useState("Asia/Jakarta");
  const [zoneB, setZoneB] = useState("America/Los_Angeles");
  const [startA, setStartA] = useState("9");
  const [endA, setEndA] = useState("17");
  const [startB, setStartB] = useState("9");
  const [endB, setEndB] = useState("17");
  const [hasCalculated, setHasCalculated] = useState(false);

  const startANum = Number(startA);
  const endANum = Number(endA);
  const startBNum = Number(startB);
  const endBNum = Number(endB);

  const isValidRange =
    startANum >= 0 &&
    startANum < 24 &&
    endANum > startANum &&
    endANum <= 24 &&
    startBNum >= 0 &&
    startBNum < 24 &&
    endBNum > startBNum &&
    endBNum <= 24;

  // Compute overlap using helper function
  const {
    overlapHours,
    hasOverlap,
    overlapStartA,
    overlapEndA,
    overlapStartB,
    overlapEndB,
  } = isValidRange
    ? computeOverlap({
        zoneA,
        zoneB,
        startANum,
        endANum,
        startBNum,
        endBNum,
      })
    : {
        overlapHours: 0,
        hasOverlap: false,
        overlapStartA: null,
        overlapEndA: null,
        overlapStartB: null,
        overlapEndB: null,
      };

  const formattedOverlapHours = overlapHours.toFixed(1);
  const timeFormat = "HH:mm";

  function handleCalculate() {
    if (!isValidRange) {
      setHasCalculated(false);
      return;
    }
    setHasCalculated(true);
  }

  function handleReset() {
    setZoneA("Asia/Jakarta");
    setZoneB("America/Los_Angeles");
    setStartA("9");
    setEndA("17");
    setStartB("9");
    setEndB("17");
    setHasCalculated(false);
  }

  function handleSwapZones() {
    const tempZone = zoneA;
    const tempStart = startA;
    const tempEnd = endA;
    setZoneA(zoneB);
    setZoneB(tempZone);
    setStartA(startB);
    setEndA(endB);
    setStartB(tempStart);
    setEndB(tempEnd);
    setHasCalculated(false);
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      {/* Card kiri: form */}
      <Card className="rounded-2xl border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base md:text-lg">Your time zones</CardTitle>
          <CardDescription>
            Pick two time zones and working hours to find your overlap window.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Zone A */}
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase tracking-wide">
              You
            </Label>
            <Select value={zoneA} onValueChange={(value) => setZoneA(value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a time zone" />
              </SelectTrigger>
              <SelectContent>
                {SORTED_ZONES.map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">Start</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={startA}
                  onChange={(e) => setStartA(e.target.value)}
                  className="h-9"
                  placeholder="9"
                />
              </div>
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">End</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={endA}
                  onChange={(e) => setEndA(e.target.value)}
                  className="h-9"
                  placeholder="17"
                />
              </div>
            </div>
          </div>

          {/* Zone B */}
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase tracking-wide">
              Teammate
            </Label>
            <Select value={zoneB} onValueChange={(value) => setZoneB(value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a time zone" />
              </SelectTrigger>
              <SelectContent>
                {SORTED_ZONES.map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">Start</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={startB}
                  onChange={(e) => setStartB(e.target.value)}
                  className="h-9"
                  placeholder="9"
                />
              </div>
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">End</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={endB}
                  onChange={(e) => setEndB(e.target.value)}
                  className="h-9"
                  placeholder="17"
                />
              </div>
            </div>
          </div>

          {/* Swap button */}
          <button
            type="button"
            onClick={handleSwapZones}
            className="cursor-pointer inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Swap time zones
          </button>

          {/* Action buttons */}
          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleCalculate}
              disabled={!isValidRange}
              className="cursor-pointer inline-flex w-full items-center justify-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              Find overlap
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer inline-flex w-full items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted sm:w-auto"
            >
              Reset
            </button>
          </div>

          {!isValidRange && (
            <p className="text-xs text-destructive">
              Make sure your end time is later than your start time in both time
              zones.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Card kanan: hasil */}
      <Card className="rounded-2xl border-border bg-card/90">
        <CardHeader className="space-y-1">
          <CardTitle className="text-base md:text-lg">
            Your overlap window
          </CardTitle>
          <CardDescription>
            Rough estimate of when you're both online based on a single day.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 md:space-y-5">
          {!hasCalculated || !isValidRange ? (
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                Start by choosing two time zones and working hours on the left,
                then click <span className="font-medium">"Find overlap"</span>.
              </p>
              <p>
                We'll show you how many hours per day you're online together —
                and when those hours actually happen.
              </p>
            </div>
          ) : hasOverlap ? (
            <>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium">
                  You share about{" "}
                  <span className="font-semibold">
                    {formattedOverlapHours} hours
                  </span>{" "}
                  of overlap per day.
                </p>
              </div>

              <div className="grid gap-4 rounded-xl border border-border/60 bg-background/40 p-3 text-sm md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    You ({zoneA})
                  </p>
                  <p className="mt-1 font-medium">
                    {overlapStartA?.toFormat(timeFormat)} –{" "}
                    {overlapEndA?.toFormat(timeFormat)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Inside your {startANum}:00–{endANum}:00 workday.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Teammate ({zoneB})
                  </p>
                  <p className="mt-1 font-medium">
                    {overlapStartB?.toFormat(timeFormat)} –{" "}
                    {overlapEndB?.toFormat(timeFormat)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Inside their {startBNum}:00–{endBNum}:00 workday.
                  </p>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                This is your most humane daily meeting window. Anything outside
                this overlap pushes someone into early mornings or late nights.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-destructive">
                There's no natural overlap between these working hours.
              </p>
              <p className="text-sm text-muted-foreground">
                Try shifting one schedule by a couple of hours, or consider an
                async-first workflow so nobody has to join meetings at 2 AM.
              </p>
            </>
          )}

          <div className="pt-2">
            <Link
              href="/"
              className="cursor-pointer inline-flex items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
            >
              Find remote jobs that respect time zones
              <Globe2 className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

