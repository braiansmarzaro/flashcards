
# Project Specification: FluxFlash (Deep Focus SRS)

## 1. Vision & Vibe

FluxFlash is a high-performance, mobile-first flashcard application designed for "Deep Focus" study sessions. The interface should feel invisible, allowing the user to enter a flow state through rhythmic swiping and tactile feedback.

* **The Vibe:** Zen-like, dark-mode, minimalist.
* **The Aesthetic:** "Midnight Studio" — Deep charcoal backgrounds (`#121212`), high-legibility sans-serif typography, and soft-glow accents (Emerald for success, Amber for warning).

## 2. Technical Stack

* **Framework:** Next.js (App Router).
* **Styling:** Tailwind CSS.
* **Animations:** Framer Motion (Essential for gesture-based swiping and 3D flips).
* **State:** React `useState` (managing the session queue).
* **Icons:** Lucide React (Minimalist style).

## 3. Core Component Architecture

### A. The Focus Arena (`/study`)

A full-screen, distraction-free environment.

* **Stack View:** Cards are stacked visually. The "Current" card is on top, with 1-2 "upcoming" cards visible underneath with reduced scale and opacity.
* **Progress Glow:** A thin, glowing line at the top of the screen that fills as the session progresses.

### B. The Gesture-Ready Card (`/components/Flashcard.tsx`)

* **States:** `Front` (Question), `Back` (Answer/Explanation).
* **Interactions:**
  * **Tap/Click:** 3D Flip animation (using `rotateY`).
  * **Swipe Right:** "Good" — Card flies off-screen right with a green trail.
  * **Swipe Left:** "Hard" — Card flies off-screen left with an orange trail.
  * **Swipe Up:** "Easy/Mastered" — Card flies off-screen top with a blue sparkle effect.
* **Visuals:** Rounded corners (`3xl`), subtle border-glow, and high contrast text.

### C. The Control Dock

For users who prefer buttons or are on desktop:

* Three minimalist glassmorphism buttons at the bottom: `Hard`, `Good`, `Easy`.
* Keyboard mappings: `1` (Hard), `2` (Good), `3` (Easy), `Space` (Flip).

## 4. Simplified SRS Logic (POC)

Since the backend will handle the heavy lifting later, use a "Session Queue" logic:

* **Hard:** Move the card to the end of the current session queue (see it again soon).
* **Good:** Remove from the current session queue.
* **Easy:** Remove from the current session queue and flag as "Mastered" for the summary.

## 5. Animation & "Vibe" Details

* **The Shuffle:** When starting, cards should animate in like a deck being dealt.
* **Spring Physics:** Swiping should use high-damping spring physics so the cards feel "heavy" and tactile.
* **Haptic Feedback:** Trigger a `vibrate(10)` (if supported) on card flip and a distinct vibration on swipe completion.
* **The Void:** When the deck is empty, transition to a "Session Complete" screen with soft, pulsing ambient lights and study stats.

## 6. Management & Persistence

* **Quick-Add:** A minimalist form to create new cards (Front/Back).
* **Data Store:** Use `localStorage` to persist card states and session history for the POC.
* **Undo:** A 5-second window to reverse the last swipe/rating.

## 7. Edge Cases

* **Empty Deck:** A unique "Empty State" view with a "Back to Dashboard" or "Add Cards" CTA.
* **Markdown Support:** Ensure the card content renders Markdown (useful for code blocks or bold text).
