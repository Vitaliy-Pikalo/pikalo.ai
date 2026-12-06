import { createUsageHandler } from "@/lib/analytics/handler";
import { persistUsage } from "@/lib/analytics/storage";
import { after } from "next/server";

export const maxDuration = 10;
export const POST = createUsageHandler((row) => {
  console.log(JSON.stringify(row));
  after(async () => {
    await persistUsage(row);
  });
});
