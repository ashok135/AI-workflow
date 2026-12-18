import type { FlowEvent } from "@/types/workforce";

// Only short task captions cross into the animation, never a whole chat transcript.
export function caption(event: Pick<FlowEvent, "task" | "failed" | "dir">) {
  if (event.failed) return "Request failed. Please check chat.";
  const task = (event.task || "")
    .replace(/https?:\/\/\S+/gi, "(link in chat)")
    .replace(/^(?:Ashok|Boss):\s*/i, "")
    .replace(/^@\w+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!task || task === "Task update")
    return event.dir === "to_worker" ? "New assignment" : "New message";
  if (/Response received; completion unverified/i.test(task))
    return "Reply received. Check the result.";
  if (/worker responses received/i.test(task))
    return "Team replied. Review the results.";
  if (
    /recent company group chat|skill_view|lifetraker-db|\/data\/workspace/i.test(
      task,
    )
  )
    return "New assignment. Check chat.";
  if (
    /password|secret|token|api[ _-]?key|https?:\/\/|[\w.-]+@[\w.-]+/i.test(task)
  )
    return "New message. Check chat.";
  if (task.length <= 48) return task;
  const phrase = task.slice(0, 47).replace(/\s+\S*$/, "");
  return (phrase.length > 18 ? phrase : task.slice(0, 44)) + "…";
}
