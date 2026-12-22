import { describe, expect, it } from "vitest";
import {
  formatMoney,
  sanitizeSearchQuery,
  stripHtml,
} from "@/lib/format";

describe("formatMoney", () => {
  it("formats standard USD MoneyV2 values", () => {
    expect(formatMoney({ amount: "29.99", currencyCode: "USD" })).toBe("$29.99");
    expect(formatMoney({ amount: 0, currencyCode: "USD" })).toBe("$0.00");
  });

  it("formats non-USD currencies and defaults missing currencyCode to USD", () => {
    expect(formatMoney({ amount: "100", currencyCode: "EUR" })).toContain("100.00");
    expect(formatMoney({ amount: "15.5" })).toBe("$15.50");
  });

  it("returns empty string for null, undefined, or non-numeric amounts", () => {
    expect(formatMoney(null)).toBe("");
    expect(formatMoney(undefined)).toBe("");
    expect(formatMoney({})).toBe("");
    expect(formatMoney({ amount: null, currencyCode: "USD" })).toBe("");
    expect(formatMoney({ amount: "not-a-number", currencyCode: "USD" })).toBe("");
  });

  it("falls back gracefully when currencyCode is invalid", () => {
    expect(formatMoney({ amount: "12.5", currencyCode: "INVALID" })).toBe(
      "INVALID 12.50"
    );
  });
});

describe("stripHtml", () => {
  it("strips HTML tags and collapses whitespace", () => {
    expect(stripHtml("<p>Hello <strong>world</strong>!</p>")).toBe(
      "Hello world !"
    );
    expect(stripHtml("<div>Line 1</div>\n<p>  Line   2  </p>")).toBe(
      "Line 1 Line 2"
    );
  });

  it("handles empty or nullish inputs", () => {
    expect(stripHtml("")).toBe("");
    expect(stripHtml(null)).toBe("");
    expect(stripHtml(undefined)).toBe("");
  });
});

describe("sanitizeSearchQuery", () => {
  it("strips operator punctuation and quotes boolean keywords", () => {
    expect(sanitizeSearchQuery('title:hoodie OR jacket (blue) "sale"')).toBe(
      'title hoodie "OR" jacket blue sale'
    );
    expect(sanitizeSearchQuery("NOT wool AND cotton")).toBe(
      '"NOT" wool "AND" cotton'
    );
  });

  it("handles empty or non-string inputs", () => {
    expect(sanitizeSearchQuery("   ")).toBe("");
    expect(sanitizeSearchQuery(null)).toBe("");
    expect(sanitizeSearchQuery(undefined)).toBe("");
  });
});
