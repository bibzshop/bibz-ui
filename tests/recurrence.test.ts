/** The small RRULE engine behind `recurrence-picker`. */
import { describe, expect, it } from "vitest";

import { describeRule, formatRule, occurrences, parseRule } from "../registry/base/lib/recurrence";

const START = new Date(2027, 0, 11, 10, 0); // Monday
const days = (rule: string, limit = 5, start = START) =>
  occurrences(parseRule(rule)!, start, { limit }).map((d) => `${d.getMonth() + 1}/${d.getDate()}`);

describe("recurrence engine", () => {
  it("round-trips the presets", () => {
    for (const text of [
      "FREQ=DAILY",
      "FREQ=WEEKLY;BYDAY=MO,WE",
      "FREQ=MONTHLY;BYMONTHDAY=31",
      "FREQ=MONTHLY;BYDAY=-1TU;COUNT=6",
      "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29",
      "FREQ=DAILY;INTERVAL=3;UNTIL=20270215T235959",
    ]) {
      expect(formatRule(parseRule(text)!)).toBe(text);
    }
  });

  it("refuses what it cannot expand", () => {
    expect(parseRule("FREQ=HOURLY")).toBeNull();
    expect(parseRule("FREQ=WEEKLY;BYHOUR=9")).toBeNull();
    expect(parseRule("nonsense")).toBeNull();
  });

  it("expands weekly days, keeping the start's time", () => {
    expect(days("FREQ=WEEKLY;BYDAY=MO,WE")).toEqual(["1/11", "1/13", "1/18", "1/20", "1/25"]);
    expect(occurrences(parseRule("FREQ=DAILY")!, START, { limit: 1 })[0]?.getHours()).toBe(10);
  });

  it("skips months without the day, finds the last weekday", () => {
    expect(days("FREQ=MONTHLY;BYMONTHDAY=31", 3)).toEqual(["1/31", "3/31", "5/31"]);
    expect(days("FREQ=MONTHLY;BYDAY=-1TU", 3)).toEqual(["1/26", "2/23", "3/30"]);
    // 8 January is the second Friday but comes before the start.
    expect(days("FREQ=MONTHLY;BYDAY=2FR", 2)).toEqual(["2/12", "3/12"]);
  });

  it("stops at COUNT and UNTIL", () => {
    expect(days("FREQ=DAILY;COUNT=2")).toEqual(["1/11", "1/12"]);
    expect(days("FREQ=WEEKLY;UNTIL=20270125T235959")).toEqual(["1/11", "1/18", "1/25"]);
  });

  it("describes in English", () => {
    expect(describeRule(parseRule("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=10")!, START)).toBe(
      "Every 2 weeks on Monday and Wednesday, 10 times",
    );
    expect(describeRule(parseRule("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR")!, START)).toBe("Every weekday");
    expect(describeRule(parseRule("FREQ=MONTHLY;BYDAY=-1TU")!, START)).toBe("Every month on the last Tuesday");
  });
});
