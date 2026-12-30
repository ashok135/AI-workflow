import { caption } from "@/lib/letterContext";
import { connection } from "next/server";
import { recentEvents } from "@/lib/ssh-prober";

// Read the local event buffer without initiating a new SSH status sweep.
export async function GET() {
  await connection();
  return Response.json(
    recentEvents().map(
      ({ id, dir, seq, from, to, failed, inferred, task, time }) => ({
        task: task || caption({ dir, task, failed }),
        id,
        dir,
        seq,
        from,
        to,
        failed,
        inferred,
        time,
      }),
    ),
    { headers: { "Cache-Control": "no-store" } },
  );
}
