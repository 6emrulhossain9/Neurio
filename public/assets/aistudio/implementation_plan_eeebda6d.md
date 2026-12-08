# Neurio — Joyful Material-Inspired Redesign Plan

Transform the existing technical learning interface into **Neurio**, a warm, playful, Material-inspired Python and Machine Learning platform that feels joyful and inviting from the first click—starting from a clean zero-progress Welcome Hub with an illustrated mascot, interactive goal picker, starter quest, expressive animations, and a dedicated left side menu bar.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All four core redesign choices below were confirmed during discovery. Please review the complete architecture, visual system, and interaction plan and click **Proceed** to begin implementation (or request any tweaks).

- **Confirmed Brand Identity**: **Neurio** — playful, approachable Machine Learning brand identity replacing the previous technical branding across the interface, page title, and Study Tutor persona.
- **Confirmed Palette**: **Soft Botanical** — gentle, colorful, non-blinding Material 3 tonal palette combining **Sage Green**, **Warm Coral**, and **Muted Indigo** on a warm off-white paper canvas, paired with soft tinted tonal containers rather than harsh neon or flat monochrome gray.
- **Confirmed Typography**: **Fredoka** (friendly rounded display headings & interactive labels) paired with **Nunito** (warm, highly legible body copy) and **JetBrains Mono** (clean code blocks and tabular numbers).
- **Confirmed Homescreen Experience**: **Playful Welcome Hub** starting at **true zero progress** (0% completed, 0 lessons done, 0 streak) with an illustrated Neurio mascot, an interactive goal picker, a guided Starter Quest, and playful previews of the 6 ML worlds instead of dropping straight into pre-completed coursework.
- **Navigation Shift**: Replaces the top navigation bar with a **Left Side Menu Bar** (Material 3 tonal navigation drawer on desktop, smooth collapsible slide-out drawer + compact header bar on mobile) housing navigation, sound mute toggle, and quick access to the Gemini Tutor.

---

## 1. Overview & Core Concept

- **What It Does**: **Neurio** guides absolute beginners through Python fundamentals, data handling, statistics, machine learning, deep learning, and hands-on projects using bite-sized interactive lessons, tactile visual ML playgrounds, runnable Python coding challenges, SM-2 spaced repetition flashcards, real-time skill diagnostics, an adaptive study scheduler, and a multi-turn Gemini Study Tutor.
- **Target Audience**: Everyday learners, students, and career switchers who want to learn Python and Machine Learning joyfully—without feeling intimidated by rigid academic walls of text or austere developer consoles.
- **Key Value**: Combines the depth of real Python execution, interactive mathematical simulations, and adaptive scheduling with the warmth, tactile feedback, and delight of a modern Material 3 playful learning studio.

---

## 2. User Experience & Visual Design

### Key User Flows (From True Zero State to Mastery)

1. **First-Time Arrival (Zero-Progress Welcome Hub)**:
   - The learner lands on a clean, welcoming **Home** screen with **zero pre-filled progress** (fresh learner state, plus a subtle "Reset Progress" option in Preferences/Schedule if they ever want to start fresh again).
   - **Hero Welcome Card**: Features the custom illustrated **Neurio mascot**, a warm greeting, and an **Interactive 1-Tap Goal Picker** (*Python Explorer*, *Data Storyteller*, *ML Builder*, *Deep Learning Maker*) that immediately tailors the Starter Quest and weekly plan with smooth spring transitions.
   - **Starter Quest Strip**: Three cheerful, bite-sized first steps (*1. Pick your goal*, *2. Try your first 3-minute interactive playground*, *3. Run your first Python function*) with live animated checkmarks as the learner completes them.
   - **Interactive Taste-Test Card**: A playful, no-pressure mini interactive widget right on Home (drag a slider to fit a line or trigger a neuron and watch the mascot celebrate) so newcomers immediately feel how fun ML is before even opening Lesson 1.
   - **Six ML Worlds Preview**: Soft botanical tonal tiles showcasing the six learning worlds waiting to be explored, each with its own gentle botanical color accent and hover lift.

2. **Left Side Menu Navigation**:
   - Persistent left sidebar (`256px` on desktop, smooth slide-over drawer on mobile) organized into three clean zones:
     - **Brand Crest**: Neurio emblem + friendly mascot avatar badge.
     - **Primary Destinations**: *Home*, *Learning Map* (Curriculum), *Skill Check* (Assessments), *Memory Deck* (Spaced Review with live due count), and *Study Plan* (Adaptive Schedule). The active item uses a Material 3 tonal pill indicator with smooth `layoutId` spring sliding animation.
     - **Bottom Utility Dock**: Tactile **Sound On / Muted** toggle switch and a prominent **Ask Neurio Tutor** tonal floating action button.

3. **Joyful Interactive Lesson Studio**:
   - Bite-sized concept cards with soft tonal headers, plain-language explanations, styled inline code chips, and smooth collapsible "Quick Insight" disclosures.
   - **Tactile Interactive Playgrounds**: Upgraded versions of all 7 live ML simulations (Linear Regression, Gradient Descent, Neural Activations, Distributions, Decision Boundaries, Vector Scaling, Loop Tracer) restyled in Soft Botanical Sage/Coral/Indigo colors with spring-animated readouts, chunky Material sliders, and cheerful live feedback captions.
   - **Playful Python Exercise Runner**: Soft dark-indigo code surface with immediate test-by-test check animations, gentle celebratory spring confetti/sparkle burst on passing all tests, helpful hint reveal, and one-click "Ask Neurio Tutor" help.
   - **Interactive Knowledge Check**: Tactile Material choice cards with animated press scale, instant friendly explanation cards, and subtle Web Audio chime feedback (respecting the mute control).

4. **Assessments, Spaced Review, Schedule & Gemini Tutor**:
   - **Skill Check**: Animated step progress bar, tactile radio cards, and a cheerful Strengths & Growth Areas summary card that updates domain meters and recommends the next quest.
   - **Memory Deck**: Smooth 3D/spring card-flip reveal animation with 4 color-coded Material rating buttons (*Again*, *Hard*, *Good*, *Easy*) and live interval previews.
   - **Study Plan**: Tactile Material segmented chips for Goal, Daily Minutes, and Weekly Days, updating the 7-day plan cards with animated reordering and check-off micro-celebrations.
   - **Neurio Tutor Drawer**: Multi-turn Gemini chat slide-over (`gemini-4-hydrogen` for full tutoring, `gemini-3.1-flash-lite` for Quick Hint) with friendly Neurio mascot avatar, Markdown rendering, and live context awareness of the current lesson and code editor.

### Visual Identity & Theme

- **Aesthetic Direction**: Tactile, joyful **Material 3 Soft Botanical** — friendly rounded geometry, layered tonal surfaces, spring physics, and calm colorful warmth without visual clutter or harsh saturation.
- **Color Palette & Mood (Soft Botanical — Colorful Yet Calm, Zero Gradients)**:
  - `--surface-canvas`: Warm Botanical Mist (`#F7F6F1` / soft oat-cream tint) — calm, inviting main canvas.
  - `--surface-card`: Soft Warm Paper (`#FFFEFA`) — elevated primary cards with subtle Material elevation shadow + delicate hairline.
  - `--surface-rail`: Soft Sage-Tinted Surface (`#EFF3EE`) — left side menu bar backdrop separating navigation cleanly from content.
  - **Botanical Role Accents (Muted, Gentle, High-Contrast Paired)**:
    - *Primary (Muted Indigo)*: `#4F5D95` (hover `#3F4C80`, tonal container `#E8ECF7`) — primary actions, active navigation pill, focused states.
    - *Secondary (Soft Sage)*: `#4D7C68` (tonal container `#E4F0EA`) — success states, progress fills, growth highlights, Python & Data tracks.
    - *Playful Accent (Warm Coral)*: `#D9735B` (tonal container `#FCEBE6`) — celebratory moments, streaks, interactive highlights, ML & Deep Learning sparks.
    - *Warm Sand / Ochre*: `#C58B3B` (tonal container `#FBF3E2`) — review reminders, hints, and project badges.
  - *Ink Hierarchy*: Deep Charcoal-Plum (`#23262F`) primary ink, Muted Slate (`#555C6E`) secondary ink — all text pairs verified for WCAG AA contrast (≥ 4.5:1).
- **Typography & Hierarchy**:
  - **Display & Headings**: `Fredoka` (weights 500, 600, 700) — cheerful, rounded, warm character for headings, world titles, buttons, and metric callouts.
  - **Body & UI Copy**: `Nunito` (weights 400, 600, 700) — friendly, open-aperture readability at 16px base with ~65ch max measure.
  - **Code & Numerals**: `JetBrains Mono` with `tabular-nums` for Python editors, inline code chips, formulas, and counters.
- **Material UX Elements & Motion Craft**:
  - **Material 3 Tonal Cards & Elevated Chips**: Distinct `rounded-2xl` / `rounded-xl` surface hierarchy, subtle hover elevation lift (`-translate-y-0.5`), and active press compression (`scale(0.98)`).
  - **Spring Navigation Indicator**: Shared `motion` `layoutId` pill smoothly gliding between items in the left side menu bar.
  - **Purposeful Delight**: Animated progress rings, spring-based flashcard flips, staggered card entrances, gentle micro-celebration animations when passing exercises or completing starter steps, all strictly guarded by `prefers-reduced-motion`.
  - **Custom Illustrated Assets**: High-craft soft-3D/clay Material illustrations generated via `generate_image` (Neurio's friendly botanical-indigo ML mascot + compact decorative emblem) with resilient styled fallbacks.

---

## 3. Key Product Decisions & Trade-Offs

- **True Zero-Progress Fresh Start**:
  - *Chosen Approach*: Initialize fresh learners with `0` completed lessons, `0` streak days, `0` minutes studied, and unassessed (`0%`) skill bars—paired with a dedicated zero-state Welcome Hub (mascot, goal picker, starter quest, mini interactive playground). Once the learner completes their first lesson or assessment, Home smoothly transitions to reflect their real earned progress while keeping the warm, joyful feel.
  - *Why*: Matches the exact feeling of opening a fresh, inviting learning app rather than inheriting fake completed history.
  - *Alternatives Considered*: Pre-seeding 2 completed lessons and a 4-day streak (rejected because the user explicitly asked for a newly opened platform without fake done progress).

- **Persistent Left Side Menu Bar Instead of Top Navbar**:
  - *Chosen Approach*: Fixed desktop side rail (`256px`) with a warm botanical tint, tonal active pill, sound mute control, and Tutor button; collapses cleanly into a lightweight mobile top bar (brand + menu drawer trigger + Tutor button) and slide-over side drawer on small viewports.
  - *Why*: Keeps vertical space generous for interactive ML canvases and code editors, organizes all 5 sections cleanly, and directly fulfills the side-menu architecture request.

- **Material 3 Tonal Color System Over Flat Monochrome or Bright Neon**:
  - *Chosen Approach*: Use soft desaturated botanical tones (Sage, Warm Coral, Muted Indigo, Warm Sand) applied via Material 3 container/on-container pairs with zero gradients.
  - *Why*: Delivers a colorful, joyful, material-tactile feel while remaining calm on the eyes during long coding sessions and maintaining strict WCAG AA legibility.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Hierarchy

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       Neurio Application Shell                          │
│                                                                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │   Left Side Menu     │   │          Main Content Canvas           │  │
│  │  (Material 3 Rail)   │   │       (Animated View Transitions)      │  │
│  │                      │   │                                        │  │
│  │  • Neurio Brand &    │   │  ┌──────────────────────────────────┐  │  │
│  │    Mascot Emblem     │   │  │ Home Welcome Hub (Zero-State &   │  │  │
│  │  • Home              │───┼─▶│ Adaptive Progress Overview)      │  │  │
│  │  • Learning Map      │   │  │ • Mascot + 1-Tap Goal Picker     │  │  │
│  │  • Skill Check       │   │  │ • Starter Quest + Mini ML Toy    │  │  │
│  │  • Memory Deck (N)   │   │  │ • 6 Botanical ML Worlds          │  │  │
│  │  • Study Plan        │   │  └──────────────────────────────────┘  │  │
│  │                      │   │                                        │  │
│  │  ──────────────────  │   │  • Learning Map ──▶ Lesson Studio      │  │
│  │  • Sound On / Muted  │   │    (Concepts + Live Lab + Python IDE   │  │
│  │  • Ask Neurio Tutor  │   │     + Knowledge Check + Celebration)   │  │
│  └──────────┬───────────┘   │  • Skill Check (Quick / Full Report)   │  │
│             │               │  • Memory Deck (SM-2 Flip Cards)       │  │
│             │               │  • Study Plan (7-Day Adaptive Builder) │  │
│             ▼               └────────────────────┬───────────────────┘  │
│  ┌──────────────────────┐                        │                      │
│  │  Neurio Tutor Drawer │◀───────────────────────┘                      │
│  │ (Multi-turn Chat UI) │   Live lesson, code buffer & gap context      │
│  └──────────┬───────────┘                                               │
└─────────────┼───────────────────────────────────────────────────────────┘
              │ POST /api/tutor
              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Server-Side Gemini API Route                         │
│     @google/genai · gemini-4-hydrogen (Tutor) / 3.1-flash-lite (Fast)   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State Strategy

- **Fresh Initial Learner State (`localStorage` persisted under versioned key)**:
  - Starts cleanly at zero: `completedLessonIds: []`, `passedExerciseIds: []`, `passedQuizIds: []`, `streakDays: 0`, `minutesStudied: 0`, `skillScores` initialized to `0` (unassessed until the learner practices or takes a Skill Check), `hasSelectedGoal: false`, and `starterPlaygroundTried: false`.
  - Includes a **Starter Quest** tracker derived live from real user actions (picking a goal, interacting with the Home mini ML playground, passing the first Python exercise) so every checkmark reflects genuine user progress.
  - Preserves all verified pure-logic engines (deterministic Python exercise evaluator, SM-2 spaced repetition scheduler, adaptive skill assessment evaluator, automated 7-day study planner, and Web Audio cue synthesizer) with updated unit tests verifying zero-state behavior alongside progression states.

### Interactive Component & State Mapping

- **Goal Picker & Starter Quest**: Selecting a goal on the Home Hub updates `preferences.goal`, marks `hasSelectedGoal = true`, immediately regenerates the 7-day Study Plan, and animates Quest Step 1 complete.
- **Home Mini ML Playground**: Dragging the interactive slope slider to match the target line marks `starterPlaygroundTried = true`, triggers a gentle mascot celebration and optional chime, and checks off Quest Step 2.
- **Lesson Studio**: Running Python code evaluates all test cases deterministically; passing updates `passedExerciseIds`, `completedLessonIds`, `minutesStudied`, `streakDays`, track mastery, and triggers an accessible spring success celebration banner.
- **Spaced Repetition & Skill Checks**: Rating flashcards mutates SM-2 intervals/ease factors and decrements the live sidebar badge count; completing a Skill Check updates all 6 domain scores and surfaces personalized next-lesson recommendations across Home and Study Plan.
- **Gemini Study Tutor**: Opens smoothly from the side menu or any coding exercise, sends multi-turn history plus current lesson/code context to the server route, and renders streamed/formatted Markdown responses with explicit error states and retry handling.
