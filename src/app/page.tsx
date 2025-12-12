"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

type HydrationTemplate = {
  id: string;
  time: string;
  note: string;
};

type HydrationSlot = HydrationTemplate & {
  completed: boolean;
};

type MovementRoutine = {
  id: string;
  title: string;
  focus: string;
  durationMinutes: number;
  steps: string[];
};

type DailyMoment = {
  time: string;
  title: string;
  detail: string;
};

const HYDRATION_TEMPLATE: HydrationTemplate[] = [
  { id: "wake", time: "07:00", note: "Wake-up glass to spark metabolism" },
  { id: "midmorning", time: "09:30", note: "Rehydrate after morning focus block" },
  { id: "prelunch", time: "11:45", note: "Glass before lunch to balance appetite" },
  { id: "postlunch", time: "14:30", note: "Reset energy dip and stay alert" },
  { id: "afternoon", time: "16:00", note: "Beat the slump with a tall glass" },
  { id: "preworkout", time: "17:30", note: "Prepare muscles before movement break" },
  { id: "dinner", time: "19:00", note: "Support digestion around dinner" },
  { id: "winddown", time: "21:00", note: "Final sips to finish the day" },
];

const MOVEMENT_ROUTINES: MovementRoutine[] = [
  {
    id: "mobility",
    title: "Mobility Boost",
    focus: "Full body reset",
    durationMinutes: 7,
    steps: [
      "1 min: Neck circles & shoulder rolls",
      "1 min: Cat/Cow stretch from seated or standing",
      "2 min: Standing hip swings + ankle rolls",
      "2 min: Alternating forward lunges with reach",
      "1 min: Deep squat hold with breathing",
    ],
  },
  {
    id: "energizer",
    title: "Desk Energizer",
    focus: "Circulation & posture",
    durationMinutes: 5,
    steps: [
      "45 sec: March in place with arm swings",
      "45 sec: Wall angels against a flat surface",
      "60 sec: Glute squeezes + calf raises",
      "90 sec: Alternating lateral lunges",
      "60 sec: Diaphragmatic breathing with tall posture",
    ],
  },
  {
    id: "core",
    title: "Core & Eyes Combo",
    focus: "Core wake + vision reset",
    durationMinutes: 6,
    steps: [
      "90 sec: Plank with gaze shifts (left/right/far)",
      "90 sec: Dead bug or seated knee lifts",
      "90 sec: Standing thoracic rotations",
      "90 sec: 20-20-20 eye pattern while walking slowly",
    ],
  },
];

const DAILY_RHYTHM: DailyMoment[] = [
  {
    time: "07:00",
    title: "Wake & Hydrate",
    detail: "Large glass of water, gentle stretch, 3 deep breaths.",
  },
  {
    time: "09:30",
    title: "Mid-morning Reset",
    detail: "Stand, shoulder roll, look outside at a distant point for 20 seconds.",
  },
  {
    time: "12:30",
    title: "Pre-Lunch Walk",
    detail: "5-minute hallway or outdoor walk before you eat.",
  },
  {
    time: "15:00",
    title: "Eye Care + Hydration",
    detail: "Splash water on face, sip water, follow the 20-20-20 eye rule.",
  },
  {
    time: "17:30",
    title: "Movement Snack",
    detail: "Choose a routine and keep posture tall afterwards.",
  },
  {
    time: "21:00",
    title: "Screen Wind Down",
    detail: "Lower brightness, gentle neck stretch, finish last water of the day.",
  },
];

const HYDRATION_TARGET_ML = 2400;
const WATER_STEP_ML = 250;
const EYE_BREAK_SECONDS = 20 * 60;

const createHydrationState = (): HydrationSlot[] =>
  HYDRATION_TEMPLATE.map((slot) => ({ ...slot, completed: false }));

const readStoredHydration = () => {
  if (typeof window === "undefined") {
    return { ml: 0, slots: createHydrationState() };
  }
  const stored = window.localStorage.getItem("hydration-coach");
  if (!stored) {
    return { ml: 0, slots: createHydrationState() };
  }
  try {
    const parsed = JSON.parse(stored) as {
      hydrationMl?: number;
      hydrationSlots?: HydrationSlot[];
    };
    const ml = typeof parsed.hydrationMl === "number" ? parsed.hydrationMl : 0;
    const slots = HYDRATION_TEMPLATE.map((slot) => {
      const saved = parsed.hydrationSlots?.find(
        (item) => item.id === slot.id,
      );
      return { ...slot, completed: saved?.completed ?? false };
    });
    return { ml, slots };
  } catch {
    return { ml: 0, slots: createHydrationState() };
  }
};

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const formatSeconds = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

export default function Home() {
  const hydrationInitial = useMemo(() => readStoredHydration(), []);
  const [hydrationMl, setHydrationMl] = useState<number>(hydrationInitial.ml);
  const [hydrationSlots, setHydrationSlots] = useState<HydrationSlot[]>(
    hydrationInitial.slots,
  );
  const [currentTime, setCurrentTime] = useState(() => new Date());

  const [activeRoutineId, setActiveRoutineId] = useState<string>(
    MOVEMENT_ROUTINES[0]?.id ?? "",
  );
  const [movementSecondsLeft, setMovementSecondsLeft] = useState<number>(
    (MOVEMENT_ROUTINES[0]?.durationMinutes ?? 0) * 60,
  );
  const [movementRunning, setMovementRunning] = useState<boolean>(false);

  const [eyeSecondsLeft, setEyeSecondsLeft] =
    useState<number>(EYE_BREAK_SECONDS);
  const [eyeRunning, setEyeRunning] = useState<boolean>(false);
  const [eyeBreaksCompleted, setEyeBreaksCompleted] = useState<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = JSON.stringify({ hydrationMl, hydrationSlots });
    window.localStorage.setItem("hydration-coach", payload);
  }, [hydrationMl, hydrationSlots]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!movementRunning) return;
    const interval = window.setInterval(() => {
      setMovementSecondsLeft((prev) => {
        if (prev <= 1) {
          setMovementRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [movementRunning]);

  useEffect(() => {
    if (!eyeRunning) return;
    const interval = window.setInterval(() => {
      setEyeSecondsLeft((prev) => {
        if (prev <= 1) {
          setEyeRunning(false);
          setEyeBreaksCompleted((count) => count + 1);
          return EYE_BREAK_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [eyeRunning]);

  const activeRoutine =
    MOVEMENT_ROUTINES.find((routine) => routine.id === activeRoutineId) ??
    MOVEMENT_ROUTINES[0];

  const hydrationProgress = Math.min(hydrationMl / HYDRATION_TARGET_ML, 1);
  const hydrationScheduleDone = hydrationSlots.filter(
    (slot) => slot.completed,
  ).length;

  const upcomingHydration = useMemo(() => {
    const nowMinutes =
      currentTime.getHours() * 60 + currentTime.getMinutes();
    const remaining = [...hydrationSlots]
      .filter((slot) => !slot.completed)
      .sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
    return (
      remaining.find((slot) => toMinutes(slot.time) >= nowMinutes) ??
      remaining[0] ??
      null
    );
  }, [currentTime, hydrationSlots]);

  const movementStatus =
    movementRunning && movementSecondsLeft > 0
      ? "In progress"
      : movementSecondsLeft === 0
        ? "Complete — great work!"
        : "Ready when you are";

  const hydrationStatus =
    hydrationProgress >= 1
      ? "Hydration goal met"
      : upcomingHydration
        ? `Next sip at ${upcomingHydration.time}`
        : "All hydration reminders checked off";

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(currentTime);

  const waterRemaining = Math.max(HYDRATION_TARGET_ML - hydrationMl, 0);

  const logWater = (amount: number) => {
    setHydrationMl((prev) => Math.min(prev + amount, HYDRATION_TARGET_ML));
  };

  const toggleHydration = (id: string) => {
    setHydrationSlots((slots) =>
      slots.map((slot) =>
        slot.id === id ? { ...slot, completed: !slot.completed } : slot,
      ),
    );
  };

  const resetHydrationDay = () => {
    setHydrationSlots(createHydrationState());
    setHydrationMl(0);
  };

  return (
    <div className={styles.page}>
      <main className={styles.wrapper}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <span className={styles.dateBadge}>{formattedDate}</span>
            <h1>Body Balance Coach</h1>
            <p className={styles.subtitle}>
              Stay energised with timely movement, hydration reminders, and eye
              rest cues that keep your body supported throughout the day.
            </p>
          </div>
          <div className={styles.summary}>
            <div className={styles.summaryCard}>
              <strong>Hydration</strong>
              <span>{Math.round(hydrationProgress * 100)}% to goal</span>
              <p>{hydrationStatus}</p>
            </div>
            <div className={styles.summaryCard}>
              <strong>Movement</strong>
              <span>{movementStatus}</span>
              <p>{activeRoutine?.focus}</p>
            </div>
            <div className={styles.summaryCard}>
              <strong>Eye Care</strong>
              <span>{eyeBreaksCompleted} breaks logged</span>
              <p>
                {eyeRunning
                  ? `Next pause in ${formatSeconds(eyeSecondsLeft)}`
                  : "Start a 20-20-20 break anytime"}
              </p>
            </div>
          </div>
        </header>

        <div className={styles.grid}>
          <section className={`${styles.card} ${styles.cardWide}`}>
            <div className={styles.cardHeader}>
              <h2>Hydration Planner</h2>
              <div className={styles.cardMeta}>Target {HYDRATION_TARGET_ML / 1000} L daily</div>
            </div>
            <p className={styles.cardIntro}>
              Use quick-add buttons as you sip and tick off each reminder to
              keep your hydration steady from morning to night.
            </p>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressValue}
                style={{
                  width: `${Math.min(hydrationProgress * 100, 100)}%`,
                }}
              />
            </div>
            <div className={styles.hydrationStats}>
              <div>
                <span className={styles.statLabel}>Logged today</span>
                <strong>{hydrationMl} ml</strong>
              </div>
              <div>
                <span className={styles.statLabel}>Remaining</span>
                <strong>{waterRemaining} ml</strong>
              </div>
              <div>
                <span className={styles.statLabel}>Schedule</span>
                <strong>
                  {hydrationScheduleDone}/{HYDRATION_TEMPLATE.length} done
                </strong>
              </div>
            </div>
            <div className={styles.buttonGroup}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => logWater(WATER_STEP_ML)}
              >
                + {WATER_STEP_ML} ml sip
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => logWater(500)}
              >
                + 500 ml bottle
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={resetHydrationDay}
              >
                Reset day
              </button>
            </div>
            <ul className={styles.scheduleList}>
              {hydrationSlots.map((slot) => (
                <li key={slot.id} className={styles.scheduleItem}>
                  <label className={styles.scheduleLabel}>
                    <input
                      type="checkbox"
                      className={styles.scheduleCheckbox}
                      checked={slot.completed}
                      onChange={() => toggleHydration(slot.id)}
                    />
                    <div>
                      <div className={styles.scheduleTime}>{slot.time}</div>
                      <div className={styles.scheduleNote}>{slot.note}</div>
                    </div>
                  </label>
                </li>
              ))}
            </ul>
            <div className={styles.nextReminder}>
              <span>Next reminder</span>
              <strong>
                {upcomingHydration
                  ? `${upcomingHydration.time} · ${upcomingHydration.note}`
                  : "All set — hydrate if you feel thirsty"}
              </strong>
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Movement Snacks</h2>
              <div className={styles.cardMeta}>Mini routines to restart energy</div>
            </div>
            <p className={styles.cardIntro}>
              Pick a routine that matches your focus and let the timer guide you
              through structured movement bursts.
            </p>
            <div className={styles.routineOptions}>
              {MOVEMENT_ROUTINES.map((routine) => {
                const isActive = routine.id === activeRoutineId;
                return (
                  <button
                    key={routine.id}
                    type="button"
                    className={
                      isActive
                        ? `${styles.routineButton} ${styles.routineActive}`
                        : styles.routineButton
                    }
                    onClick={() => {
                      setActiveRoutineId(routine.id);
                      setMovementRunning(false);
                      setMovementSecondsLeft(routine.durationMinutes * 60);
                    }}
                  >
                    <span>{routine.title}</span>
                    <small>{routine.durationMinutes} min · {routine.focus}</small>
                  </button>
                );
              })}
            </div>
            <div className={styles.timerPanel}>
              <div className={styles.timerDisplay}>
                <span>{formatSeconds(movementSecondsLeft)}</span>
                <small>Timer</small>
              </div>
              <div className={styles.timerActions}>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => {
                    if (movementSecondsLeft === 0) {
                      setMovementSecondsLeft(
                        (activeRoutine?.durationMinutes ?? 0) * 60,
                      );
                    }
                    setMovementRunning((prev) => !prev);
                  }}
                >
                  {movementRunning ? "Pause" : "Start"}
                </button>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => {
                    setMovementRunning(false);
                    setMovementSecondsLeft(
                      (activeRoutine?.durationMinutes ?? 0) * 60,
                    );
                  }}
                >
                  Reset
                </button>
              </div>
            </div>
            <ul className={styles.stepsList}>
              {activeRoutine?.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Eye Rest Coach</h2>
              <div className={styles.cardMeta}>Protect vision with 20-20-20</div>
            </div>
            <p className={styles.cardIntro}>
              Every 20 minutes, look 20 feet away for 20 seconds. Use this timer
              to stay accountable and log completed breaks.
            </p>
            <div className={styles.eyePanel}>
              <div className={styles.timerDisplay}>
                <span>{formatSeconds(eyeSecondsLeft)}</span>
                <small>Next glance-away</small>
              </div>
              <div className={styles.timerActions}>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => setEyeRunning((prev) => !prev)}
                >
                  {eyeRunning ? "Pause" : "Start loop"}
                </button>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => {
                    setEyeRunning(false);
                    setEyeSecondsLeft(EYE_BREAK_SECONDS);
                  }}
                >
                  Reset
                </button>
              </div>
            </div>
            <div className={styles.eyeStats}>
              <div>
                <span className={styles.statLabel}>Breaks completed</span>
                <strong>{eyeBreaksCompleted}</strong>
              </div>
              <div>
                <span className={styles.statLabel}>Tip</span>
                <strong>Cover eyes gently after the 20s gaze</strong>
              </div>
            </div>
            <ul className={styles.eyeTips}>
              <li>Blink intentionally while screens are open.</li>
              <li>Keep monitor at arm&apos;s length, top at eye level.</li>
              <li>Layer soft light behind the screen to reduce contrast.</li>
            </ul>
          </section>

          <section className={`${styles.card} ${styles.cardWide}`}>
            <div className={styles.cardHeader}>
              <h2>Daily Rhythm Blueprint</h2>
              <div className={styles.cardMeta}>Anchor points for balanced energy</div>
            </div>
            <p className={styles.cardIntro}>
              Drop these checkpoints into your calendar or task manager so your
              body gets consistent movement, water, and recovery prompts.
            </p>
            <ul className={styles.dailyList}>
              {DAILY_RHYTHM.map((moment) => (
                <li key={moment.time}>
                  <span className={styles.dailyTime}>{moment.time}</span>
                  <div>
                    <strong>{moment.title}</strong>
                    <p>{moment.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
