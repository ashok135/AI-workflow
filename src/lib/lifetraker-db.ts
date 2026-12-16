/**
 * LifeTraker (`gymplaner-e45e0`) Firestore schema specification and routing helpers
 * shared across NilaTrack HUD, Nila (Oracle coordinator), and Personal Assistant (VM1).
 */

export const LIFETRAKER_PROJECT_ID = "gymplaner-e45e0";

export const LIFETRAKER_SYSTEM_SCHEMA = [
  "LifeTraker Database (Firebase project: gymplaner-e45e0):",
  "- Main user document: users/<LIFETRAKER_UID>; shared split groups: splitGroups/<groupId>.",
  "- Calendar keys: dateKey=YYYY-MM-DD, monthKey=YYYY-MM, weekday dow=0(Sun)..6(Sat).",
  "- Active split resolution: schedule.thisWeek[YYYY-MM-DD] ?? schedule.fullTime[String(dow)] ?? dow -> workoutPlans[splitId].",
  "- Logged exercises: workouts[YYYY-MM-DD]['<Muscle>_<idx>' | 'Abs_<idx>' | 'Progressive_<idx>' | 'FullBodyMuscle_<Muscle>_<idx>'] = { s, r, w, done, customName } (volume = s*r*w).",
  "- Workout session meta: meta[YYYY-MM-DD] = { status, start, end, bw, mood(0-100), energy(0-100), notes, timerRunning, timerStartedAt, timerElapsedSeconds, autoCheckedIn, autoFinishedOnExit }.",
  "- Diet: food[YYYY-MM-DD] = { water, sleep, junk, items: { itemId: 0..3 }, custom }; dietPlan[dow] holds meals + protein grams (score/3 * item.p).",
  "- Finance: budget[YYYY-MM] = { entries, extraIncome, debts, lends, rolloverClaimed }; budgetSettings = { income, currency, categories }.",
  "- Study: study[YYYY-MM-DD].sessions = [{ id, subjectId, hours, learned, time }]; studySettings = { dailyTarget, subjects }.",
  "- Profile/UI: profileInfo, activeTheme, budgetSettings, studySettings, dietPlan, gymSettings, moodEnergyConfig, reminders, timezone.",
  "- Settings commands on VM1 lifetraker_client.py: get-settings, update-profile, set-theme, update-budget-settings, update-study-settings, update-schedule, update-split, update-diet-plan, update-gym-settings.",
  "- CRITICAL WRITE RULE: Always use partial updates (updateMask / merge:true), never overwrite the full users/{uid} document.",
].join("\n");

const LIFETRAKER_KEYWORDS = [
  "gym",
  "workout",
  "exercise",
  "split",
  "bench",
  "squat",
  "deadlift",
  "muscle",
  "protein",
  "diet",
  "meal",
  "water",
  "sleep",
  "calorie",
  "budget",
  "expense",
  "spent",
  "debt",
  "lend",
  "loan",
  "study",
  "lifetraker",
  "fitness",
  "bodyweight",
  "weight",
  "timer",
  "calories",
  "theme",
  "setting",
  "settings",
  "target",
  "income",
  "currency",
  "geofence",
  "subject",
  "profile",
  "check-in",
  "checkin",
];

export function isLifeTrakerIntent(text: string): boolean {
  const low = text.toLowerCase();
  return LIFETRAKER_KEYWORDS.some((kw) => low.includes(kw));
}
