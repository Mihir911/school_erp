import { Prisma } from "../generated/prisma/client.js";

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigits(value: number): string {
  if (value < 20) return ONES[value];

  const tens = Math.floor(value / 10);
  const ones = value % 10;

  return [TENS[tens], ONES[ones]].filter(Boolean).join(" ");
}

function threeDigits(value: number): string {
  const hundreds = Math.floor(value / 100);
  const remainder = value % 100;
  const parts: string[] = [];

  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`);
  }

  if (remainder > 0) {
    parts.push(twoDigits(remainder));
  }

  return parts.join(" ");
}

function rupeesToWords(value: bigint): string {
  if (value === 0n) return "Zero";

  const crore = value / 10000000n;
  const lakh = (value % 10000000n) / 100000n;
  const thousand = (value % 100000n) / 1000n;
  const hundreds = value % 1000n;
  const parts: string[] = [];

  if (crore > 0n) {
    parts.push(`${rupeesToWords(crore)} Crore`);
  }

  if (lakh > 0n) {
    parts.push(`${threeDigits(Number(lakh))} Lakh`);
  }

  if (thousand > 0n) {
    parts.push(`${threeDigits(Number(thousand))} Thousand`);
  }

  if (hundreds > 0n) {
    parts.push(threeDigits(Number(hundreds)));
  }

  return parts.join(" ");
}

export function amountInIndianWords(
  value: Prisma.Decimal | string,
): string {
  const amount = new Prisma.Decimal(value).toDecimalPlaces(2);
  const paiseTotal = BigInt(amount.times(100).toFixed(0));
  const rupees = paiseTotal / 100n;
  const paise = Number(paiseTotal % 100n);

  const rupeeWords = rupeesToWords(rupees);
  const paiseWords = paise > 0 ? `${twoDigits(paise)} Paise` : "";

  if (rupeeWords === "Zero" && paiseWords) {
    return `Zero Rupees and ${paiseWords} Only`;
  }

  return paiseWords
    ? `Rupees ${rupeeWords} and ${paiseWords} Only`
    : `Rupees ${rupeeWords} Only`;
}
