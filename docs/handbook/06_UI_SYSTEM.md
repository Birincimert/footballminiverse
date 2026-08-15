# FootballMiniverse

> **The Universe of Football Minigames.**

---

# UI System

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Design System & User Interface Architecture |
| Owner | Founder |
| Audience | Designers, Developers, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the visual language, interaction principles, component conventions and user experience standards of FootballMiniverse.

The purpose of the UI System is to ensure that every part of FootballMiniverse feels like part of the same product.

FootballMiniverse may eventually contain:

- dozens of minigames,
- football databases,
- squad builders,
- player profiles,
- collections,
- achievements,
- social features,
- leaderboards,
- challenges,
- pack opening,
- and community-generated content.

Despite this diversity, the user should always recognize the same product.

The core principle is:

> **Different experiences. One visual universe.**

---

# 2. Design Vision

FootballMiniverse should feel:

- modern,
- energetic,
- premium,
- playful,
- competitive,
- football-focused,
- fast,
- accessible,
- clean,
- trustworthy,
- and highly shareable.

The interface should avoid feeling like:

- a generic admin dashboard,
- an ordinary sports news website,
- a mobile game advertisement,
- an overly childish gaming website,
- or a template-generated SaaS application.

The visual identity should sit between:

```text
Football Culture
       +
Modern Gaming
       +
Premium Web Product
```

---

# 3. Design Personality

FootballMiniverse's personality can be summarized as:

> **Playful competition with premium execution.**

The UI may be fun.

The UI may be animated.

The UI may celebrate victories.

But it should never become visually chaotic.

---

# 4. Design Principles

Every interface decision should follow these principles.

## 4.1 Clarity

Users should understand what they can do immediately.

---

## 4.2 Hierarchy

Important information must visually dominate secondary information.

---

## 4.3 Consistency

The same interaction should look and behave the same throughout the product.

---

## 4.4 Feedback

Every meaningful user action should receive appropriate feedback.

Examples:

```text
Click
Hover
Selection
Correct Answer
Wrong Answer
Loading
Success
Failure
Locked State
Completed State
```

---

## 4.5 Personality

The product should feel like FootballMiniverse rather than a collection of generic components.

---

## 4.6 Restraint

Animation, color and decoration should enhance understanding rather than compete with it.

---

# 5. Design System Hierarchy

The UI system follows this hierarchy:

```text
Design Tokens
      ↓
Primitives
      ↓
Shared Components
      ↓
Football Components
      ↓
Feature Components
      ↓
Game Interfaces
      ↓
Complete Experiences
```

This prevents individual games from inventing completely independent visual systems.

---

# 6. Design Tokens

Design tokens are the foundation of the visual system.

Tokens should be defined centrally and consumed throughout the application.

Examples include:

```text
Color
Typography
Spacing
Radius
Shadow
Border
Motion
Breakpoints
Z-Index
```

Components should not repeatedly invent arbitrary values.

---

# 7. Color Philosophy

FootballMiniverse should use a restrained primary palette with semantic colors.

The visual system should not depend on dozens of unrelated colors.

The recommended conceptual palette is:

```text
Primary
Secondary
Background
Surface
Elevated Surface
Text
Muted Text
Border
Success
Warning
Danger
Info
```

---

# 8. Primary Brand Color

The primary brand color represents FootballMiniverse identity.

It should be used for:

- primary actions,
- active navigation,
- important highlights,
- selected states,
- brand elements,
- key interactive elements.

The exact value must be defined as a design token rather than hard-coded throughout the application.

---

# 9. Semantic Colors

Semantic colors communicate meaning.

## Success

Used for:

- correct answers,
- successful actions,
- completed objectives,
- positive confirmation.

## Danger

Used for:

- incorrect answers,
- destructive actions,
- errors,
- critical warnings.

## Warning

Used for:

- caution,
- incomplete actions,
- expiring challenges.

## Info

Used for:

- neutral information,
- hints,
- explanations.

Semantic colors must not be used merely for decoration.

---

# 10. Dark Mode

Dark mode is a first-class design requirement.

FootballMiniverse should support:

```text
Light
Dark
System
```

where technically appropriate.

Dark mode must not simply invert the light theme.

Surfaces, borders, text contrast and elevation must be intentionally designed for dark environments.

---

# 11. Background Layers

The interface should use multiple surface levels.

Conceptually:

```text
Background
    ↓
Surface
    ↓
Elevated Surface
    ↓
Overlay
```

This creates visual hierarchy without requiring excessive borders.

---

# 12. Contrast

Text and interactive elements must maintain sufficient contrast.

Do not sacrifice accessibility for visual subtlety.

Muted text must remain readable.

Disabled elements should communicate disabled state without becoming completely illegible.

---

# 13. Typography

Typography should communicate:

```text
Modern
Athletic
Confident
Readable
```

The typography system should contain defined levels rather than arbitrary font sizes.

Conceptual hierarchy:

```text
Display
H1
H2
H3
H4
Body Large
Body
Body Small
Caption
Label
```

---

# 14. Typography Rules

Headings should be concise and visually strong.

Body text should prioritize readability.

Game interfaces may use larger typography for:

- scores,
- timers,
- player names,
- game states,
- results.

Do not use decorative fonts for large amounts of content.

---

# 15. Number Typography

Numbers are particularly important in FootballMiniverse.

Examples:

```text
Score
Timer
Player Rating
Market Value
Statistics
Leaderboard Position
Collection Count
```

Numerical content should use consistent typography and alignment.

When appropriate, use tabular numerals to prevent layout shifts.

---

# 16. Spacing System

Spacing should use a consistent scale.

The system should be based on a small spacing unit rather than arbitrary values.

Conceptually:

```text
4
8
12
16
20
24
32
40
48
64
80
96
```

The exact implementation should use design tokens.

---

# 17. Spacing Philosophy

Use spacing to establish hierarchy.

Prefer:

```text
Section
    ↓
Subsection
    ↓
Content
```

rather than excessive borders and separators.

Whitespace is part of the design.

---

# 18. Border Radius

The product should use a consistent radius system.

Conceptual values:

```text
Small
Medium
Large
Extra Large
Full
```

Examples:

```text
Inputs       → Small / Medium
Cards        → Medium / Large
Game Panels  → Large
Avatars      → Full
Pills        → Full
```

Avoid arbitrary radius values throughout the codebase.

---

# 19. Elevation

Elevation should communicate hierarchy.

Use shadows carefully.

Preferred hierarchy:

```text
Flat
Subtle
Elevated
Overlay
Modal
```

Avoid excessive shadows on every component.

---

# 20. Borders

Borders should primarily communicate:

- separation,
- interactive boundaries,
- selected states,
- input boundaries,
- containment.

Borders should not be used to outline every element.

---

# 21. Icons

Icons should use a consistent icon library.

Do not mix multiple unrelated icon styles.

Icons should communicate function rather than decoration.

Examples:

```text
Search
Close
Arrow
Play
Pause
Settings
Share
Lock
Check
X
```

---

# 22. Icon + Text Rule

When an icon accompanies text, the icon should reinforce meaning.

Avoid:

```text
Icon
+
Decorative
+
Unnecessary
```

Every icon should have a purpose.

---

# 23. Buttons

Buttons are one of the most important interaction primitives.

The system should define:

```text
Primary
Secondary
Tertiary
Ghost
Destructive
Icon
```

Every button should have states:

```text
Default
Hover
Focus
Active
Disabled
Loading
```

---

# 24. Primary Button

Primary buttons represent the main action.

Examples:

```text
Play
Start Game
Submit Guess
Save Squad
Open Pack
Challenge
```

A screen should generally have one visually dominant primary action.

---

# 25. Secondary Button

Secondary actions should remain visually available without competing with the primary action.

Examples:

```text
View Details
Customize
Cancel
Share
```

---

# 26. Loading Buttons

Actions involving asynchronous operations should provide loading feedback.

Example:

```text
Submit
   ↓
Submitting...
```

The UI should prevent accidental duplicate submissions where appropriate.

---

# 27. Inputs

Inputs should have clear:

```text
Label
Placeholder
Value
Focus
Error
Disabled
Loading
```

states.

Placeholder text must not replace labels when the meaning of the input needs to remain visible after typing.

---

# 28. Search

Search is central to FootballMiniverse.

Players, clubs and countries may need to be searched frequently.

Search interfaces should support:

- fast feedback,
- keyboard interaction,
- clear empty states,
- loading states,
- result highlighting,
- accessible selection.

---

# 29. Player Search

Player search should be football-aware.

Results may display:

```text
Player Name
Position
Current Club
Country
Player Image
```

Example:

```text
┌─────────────────────────────────┐
│ 🔎 Search player...             │
├─────────────────────────────────┤
│ [IMG] Player Name               │
│       Position · Club           │
│       Country                   │
├─────────────────────────────────┤
│ [IMG] Player Name               │
│       Position · Club           │
└─────────────────────────────────┘
```

The search experience must remain usable on mobile.

---

# 30. Cards

Cards are a major visual primitive.

They should represent a meaningful unit of information.

Examples:

```text
Game Card
Player Card
Club Card
Challenge Card
Achievement Card
Pack Card
Squad Card
```

A card should not become a container for unrelated information.

---

# 31. Player Card

Player cards are core FootballMiniverse components.

A player card may contain:

```text
Player Image
Player Name
Position
Club
Country
Rating
Optional Metadata
```

Different contexts may expose different amounts of information.

Do not force the full player database onto every card.

---

# 32. Player Detail Modal

Player details may be presented in a modal or dedicated page.

Potential information:

```text
Name
Age
Nationality
Position
Current Club
Market Value
Career
Statistics
```

The information shown should depend on the available data source.

The UI must gracefully handle missing information.

---

# 33. Club Components

Club-related components may include:

```text
ClubLogo
ClubCard
ClubBadge
ClubHeader
ClubSelector
```

Club logos should maintain consistent sizing and visual alignment.

Transparent logo assets should be handled carefully against both light and dark surfaces.

---

# 34. Country Components

Country-related components may include:

```text
CountryFlag
CountrySelector
CountryBadge
CountryCard
```

Flags should not be the sole representation of nationality.

Text should remain available when necessary for accessibility and clarity.

---

# 35. Game UI

Every game should have a recognizable structure.

Conceptually:

```text
Game Header
      ↓
Game Context
      ↓
Game Board / Interaction
      ↓
Feedback
      ↓
Game Actions
      ↓
Progress / Score
```

Not every game must follow this exact layout.

The structure is a design convention, not a rigid template.

---

# 36. Game Header

A game header may contain:

```text
Game Name
Difficulty
Mode
Timer
Score
Progress
Exit
```

Only relevant information should be displayed.

Do not overload the header.

---

# 37. Game Board

The primary game interaction should dominate the viewport.

Examples:

```text
Tic-Tac-Toe
    → Board

Wordle
    → Guess Grid

Lineup Guess
    → Formation

Pack Opening
    → Pack / Reveal Area
```

The game should not be buried beneath unnecessary navigation or promotional content.

---

# 38. Game State

Games should visually communicate state.

Examples:

```text
Not Started
Ready
Playing
Paused
Correct
Incorrect
Completed
Failed
Timeout
Loading
Unavailable
```

States should be communicated through multiple signals:

```text
Color
Text
Icon
Animation
```

Never rely solely on color.

---

# 39. Correct Answer Feedback

Correct answers should feel rewarding.

Possible feedback:

```text
Visual Highlight
Short Animation
Sound (optional)
Score Update
Progress Update
```

Feedback should be fast.

Do not interrupt gameplay unnecessarily.

---

# 40. Incorrect Answer Feedback

Incorrect answers should communicate failure without frustrating the player.

Use:

- clear explanation,
- subtle animation,
- appropriate color,
- remaining attempts or progress.

Avoid excessive punishment animations.

---

# 41. Timer

Timers should be visually prominent when time is a core mechanic.

Conceptual states:

```text
Normal
Warning
Critical
Expired
```

The timer should never create unnecessary layout shifts.

---

# 42. Score

Scores should be easy to locate.

Score updates may use subtle animation.

Do not animate every numerical change excessively.

---

# 43. Game Results

Completed games should have a dedicated result state.

Example:

```text
┌──────────────────────────────┐
│          YOU WON              │
│                               │
│            850                │
│            POINTS             │
│                               │
│      8 / 10 CORRECT           │
│                               │
│  [ Play Again ] [ Share ]     │
└──────────────────────────────┘
```

The result screen should prioritize:

1. Outcome
2. Score
3. Performance
4. Replay
5. Share

---

# 44. Shareability

Sharing is a first-class product principle.

Game results should be designed to produce visually attractive shareable states.

Potential outputs:

```text
Result Card
Challenge Link
Daily Result
Squad Share
Collection Progress
Achievement
```

Shareable content should not expose private information.

---

# 45. Social Proof

Public achievements and results may display:

```text
Score
Difficulty
Game
Date
Achievement
```

Avoid exposing sensitive user information.

---

# 46. Squad Builder UI

The squad builder is a major product experience.

The conceptual structure is:

```text
Team Selection
      ↓
Formation
      ↓
Pitch
      ↓
Starting XI
      ↓
Bench
      ↓
Player Search
      ↓
Player Selection
      ↓
Squad Management
```

---

# 47. Formation Interface

The pitch should visually dominate the squad builder.

Players should be represented as interactive football cards or player nodes.

Example:

```text
             [ ST ]

       [ LW ]       [ RW ]

          [ CAM ]

      [ CM ]    [ CM ]

[ LB ] [ CB ] [ CB ] [ RB ]

             [ GK ]
```

The actual formation system must support dynamic formations.

---

# 48. Drag and Drop

Drag-and-drop may be used for squad building where it improves usability.

However:

> Drag-and-drop must never be the only way to perform an action.

An accessible alternative must exist.

For example:

```text
Select Player
    ↓
Select Position
```

---

# 49. Transfer Planning

Users may search for players from other clubs and add them to a dream squad.

The UI should clearly distinguish:

```text
Current Squad
Planned Transfer
Unavailable
Already Selected
```

The system must never make a planned transfer appear as a real current squad transaction.

---

# 50. Responsive Design

FootballMiniverse is mobile-first.

The experience must work across:

```text
Mobile
Tablet
Laptop
Desktop
Large Desktop
```

Responsive design should adapt the interaction model, not simply shrink desktop UI.

---

# 51. Mobile Principle

Mobile is not:

```text
Desktop × smaller
```

Mobile may require:

- different navigation,
- stacked layouts,
- bottom sheets,
- touch-friendly controls,
- simplified information density,
- alternative interactions.

---

# 52. Touch Targets

Interactive elements should provide sufficiently large touch targets.

Small icons must not become frustratingly difficult to tap.

This is especially important for:

- game boards,
- player selection,
- formation placement,
- navigation,
- modal controls.

---

# 53. Responsive Game Design

Games must remain playable on narrow screens.

If a game requires a large horizontal area:

```text
Horizontal scrolling
```

may be used deliberately.

However, horizontal scrolling should not become the default solution for poor responsive design.

---

# 54. Navigation

The global navigation should remain simple.

Potential primary areas:

```text
Home
Games
Squad Builder
Challenges
Profile
```

Additional features should not automatically become top-level navigation items.

---

# 55. Home Page

The home page should communicate the product immediately.

Potential structure:

```text
Hero
   ↓
Featured Game
   ↓
Game Categories
   ↓
Daily Challenge
   ↓
Popular Games
   ↓
Squad Builder
   ↓
Community / Social
```

The exact layout may evolve.

The core principle is:

> Get the user into a game quickly.

---

# 56. Game Discovery

Games should be discoverable through:

```text
Categories
Search
Featured
Popular
New
Daily
Recommended
```

Game cards should communicate:

```text
Name
Short Description
Mode
Difficulty
Estimated Duration
```

Only useful metadata should be shown.

---

# 57. Modals

Modals should be used for focused tasks.

Good use cases:

```text
Player Details
Confirmation
Quick Selection
Share
Settings
```

Avoid putting complete pages inside modals.

---

# 58. Mobile Modals

On mobile, some modals should become:

```text
Bottom Sheets
```

when this produces a more natural interaction.

The component API should allow responsive presentation where appropriate.

---

# 59. Toasts

Toasts are appropriate for lightweight feedback.

Examples:

```text
Squad saved.
Copied to clipboard.
Achievement unlocked.
```

Do not use toasts for information that requires sustained attention.

---

# 60. Empty States

Empty states should explain:

1. What is missing?
2. Why it matters?
3. What the user can do next?

Example:

```text
No saved squads yet.

Build your dream team and save it here.

[ Create Squad ]
```

Avoid empty screens with no explanation.

---

# 61. Loading States

Loading states should preserve layout whenever possible.

Prefer:

```text
Skeleton
```

for content-heavy areas.

Use:

```text
Spinner
```

for short actions.

Avoid unnecessary full-screen loading states.

---

# 62. Error States

Errors should be understandable.

Avoid:

```text
Error 500
```

as the only message.

Prefer:

```text
We couldn't load this player right now.

[ Try Again ]
```

Technical details may be logged separately.

---

# 63. Accessibility

Accessibility is a core product requirement.

The UI should support:

- keyboard navigation,
- screen readers,
- visible focus,
- sufficient contrast,
- semantic HTML,
- accessible labels,
- reduced motion,
- logical tab order.

Accessibility is not a final-stage task.

---

# 64. Keyboard Navigation

All important interactions should be keyboard accessible.

Especially:

```text
Search
Player Selection
Game Controls
Modals
Navigation
Forms
```

---

# 65. Focus States

Focus must remain visible.

Do not remove browser focus indicators without providing an accessible replacement.

---

# 66. Reduced Motion

Users who prefer reduced motion should receive a reduced-animation experience.

Animations must not be required to understand state.

---

# 67. Animation Philosophy

Animation exists to communicate:

```text
Change
Feedback
Hierarchy
Reward
Transition
```

It does not exist simply because an animation library is available.

---

# 68. Animation Categories

Use three broad categories:

## Micro Interaction

Examples:

```text
Button hover
Card hover
Toggle
Selection
```

---

## State Transition

Examples:

```text
Modal opening
Page transition
Game state change
Tab switch
```

---

## Celebration

Examples:

```text
Game victory
Achievement
Rare pack
Milestone
```

Celebration animations may be more expressive.

---

# 69. Animation Restraint

Avoid:

- excessive bouncing,
- constant floating,
- unnecessary parallax,
- long transitions,
- animation on every component.

The interface should remain fast.

---

# 70. Performance

Visual quality must not destroy performance.

Avoid unnecessary:

- large images,
- huge client bundles,
- continuous animations,
- expensive re-renders,
- excessive DOM nodes.

A beautiful UI that performs poorly is not considered successful.

---

# 71. Image Handling

Football images are central to the product.

Images should use appropriate optimization strategies.

Consider:

- responsive sizing,
- lazy loading,
- caching,
- proper aspect ratios,
- fallback images,
- error handling.

Player faces should not cause layout shifts.

---

# 72. Player Image Fallback

If a player image is unavailable, the UI should provide a consistent fallback.

Example:

```text
[ Football Player Icon ]
```

or:

```text
[ Initials ]
```

The fallback must remain visually consistent with the design system.

---

# 73. Club Logo Fallback

If a club logo is unavailable:

```text
Generic Club Badge
```

should be used.

Broken image icons must not appear in production UI.

---

# 74. Data Uncertainty

Football data may be incomplete.

The UI must handle:

```text
Unknown Age
Unknown Value
Missing Position
Missing Image
Missing Club
Unknown Statistics
```

Never display misleading fabricated values.

---

# 75. Internationalization

The application is expected to support multiple languages.

The UI must therefore avoid hard-coded user-facing strings where internationalization is required.

Text should be structured so that translation can occur without redesigning components.

---

# 76. Localization

Localization must account for:

- text length,
- number formats,
- dates,
- currencies,
- pluralization,
- language direction where relevant.

UI components must not assume that every language has the same text length.

---

# 77. Content Density

Football fans may consume large amounts of information.

The interface should support information density without becoming cluttered.

Use:

```text
Hierarchy
Grouping
Tabs
Progressive Disclosure
Tooltips
Modals
```

rather than displaying everything simultaneously.

---

# 78. Progressive Disclosure

Show essential information first.

Allow additional information to be opened when needed.

Example:

```text
Player Card
    ↓
Basic Information
    ↓
View Details
    ↓
Statistics / Career / Market Data
```

This keeps the default interface clean.

---

# 79. Design Consistency Across Games

Every game may have its own visual identity within the game experience.

For example:

```text
Wordle
    → Letter-oriented interaction

Tic-Tac-Toe
    → Grid-oriented interaction

Pack Opening
    → Reveal-oriented interaction
```

However, all games must share:

```text
Typography
Core Colors
Buttons
Cards
Spacing
Navigation
Feedback Patterns
Modal Behavior
Accessibility
```

This creates:

> **Different game identities inside one FootballMiniverse identity.**

---

# 80. Theming

The design system should be token-based so that future seasonal or event themes can be introduced without rewriting components.

Potential future themes:

```text
World Cup Event
Champions League Event
Summer Transfer Window
Winter Event
Football Anniversary
Special Challenges
```

Themes must remain compatible with accessibility requirements.

---

# 81. Seasonal UI

Seasonal content may change:

- accents,
- backgrounds,
- illustrations,
- promotional cards,
- game decorations.

Core interaction components should remain consistent.

---

# 82. Brand Mark

FootballMiniverse branding should be recognizable but not intrusive.

The brand identity consists conceptually of:

```text
FootballMiniverse
The Universe of Football Minigames
```

The slogan may be used in:

- landing pages,
- splash sections,
- social cards,
- metadata,
- promotional materials.

It should not appear unnecessarily on every screen.

---

# 83. Logo Usage

The logo must maintain:

- adequate clear space,
- sufficient contrast,
- appropriate sizing.

Do not distort or recolor the logo arbitrarily.

---

# 84. Game Identity

Individual games may have:

- unique accent treatment,
- unique illustrations,
- unique board layouts,
- unique celebration effects.

However, they must remain inside the FootballMiniverse design language.

---

# 85. Design System Implementation

The design system should eventually be represented through:

```text
Design Tokens
        ↓
CSS Variables
        ↓
UI Primitives
        ↓
Shared Components
        ↓
Feature Components
```

Do not hard-code design values repeatedly.

---

# 86. Component Variants

Components should use explicit variants.

Example:

```text
Button
├── primary
├── secondary
├── ghost
└── destructive
```

Avoid creating separate components for tiny visual differences.

---

# 87. Component API Philosophy

Component APIs should be:

- predictable,
- composable,
- typed,
- minimal,
- accessible.

Avoid enormous components with dozens of boolean props.

Bad:

```text
<Card
  compact
  dark
  rounded
  bordered
  elevated
  small
  interactive
  football
  game
  ...
/>
```

Prefer composable primitives and clear variants.

---

# 88. Composition

Prefer composition over deeply configurable components.

Example:

```text
<Card>
    <CardHeader />
    <CardContent />
    <CardFooter />
</Card>
```

rather than a single component controlling every possible layout.

---

# 89. Responsive Components

Components should adapt to context where appropriate.

For example:

```text
PlayerDetailsModal
```

may render as:

```text
Desktop → Modal
Mobile  → Bottom Sheet
```

without changing the feature API.

---

# 90. Design Tokens: Conceptual Example

The actual values will be implemented later.

Conceptually:

```text
--color-primary
--color-background
--color-surface
--color-text
--color-muted
--color-success
--color-danger

--space-1
--space-2
--space-3
--space-4

--radius-sm
--radius-md
--radius-lg
--radius-full

--shadow-sm
--shadow-md
--shadow-lg

--duration-fast
--duration-normal
--duration-slow
```

---

# 91. No Magic Design Values

Avoid repeated arbitrary values such as:

```text
margin: 13px
border-radius: 17px
font-size: 19px
```

unless the value has a legitimate design-system reason.

Use tokens wherever appropriate.

---

# 92. UI Code Ownership

UI ownership follows:

```text
Global Primitive
    → components/ui

Football Primitive
    → components/football

Feature UI
    → features/<feature>/components

Route Composition
    → app/
```

This should be the default placement rule.

---

# 93. AI UI Rules

AI agents must:

1. Read this document before creating significant UI.
2. Reuse existing components before creating new ones.
3. Use design tokens instead of arbitrary values.
4. Preserve responsive behavior.
5. Preserve accessibility.
6. Avoid unnecessary animation.
7. Avoid duplicating shared components.
8. Keep feature-specific UI inside its feature.
9. Never invent a separate visual language for a game without justification.
10. Prefer composition over giant configurable components.
11. Handle loading, error and empty states.
12. Account for missing football data.
13. Respect dark mode.
14. Respect reduced-motion preferences.
15. Avoid layout shifts caused by images or dynamic content.

---

# 94. UI Review Checklist

Before merging a UI feature:

## Visual

- Does it look like FootballMiniverse?
- Are tokens being used?
- Is hierarchy clear?
- Is spacing consistent?

## Interaction

- Are hover/focus/active states implemented?
- Is loading handled?
- Is error handling present?
- Is success feedback appropriate?

## Responsive

- Does it work on mobile?
- Does it work on desktop?
- Are touch targets usable?
- Does the layout adapt rather than simply shrink?

## Accessibility

- Is semantic HTML used?
- Is keyboard navigation possible?
- Are focus states visible?
- Are images labeled appropriately?
- Is color the only indicator of state?

## Performance

- Are images optimized?
- Are unnecessary animations avoided?
- Is client-side work minimized?

---

# 95. Non-Negotiable UI Rules

- FootballMiniverse must have one coherent visual language.
- Games may have personality but must remain within the system.
- UI components must use design tokens.
- Accessibility is mandatory.
- Mobile is a first-class experience.
- The client must remain fast.
- Animation must communicate purpose.
- No arbitrary design values without justification.
- Feature-specific UI stays inside its feature.
- Shared components require genuine reuse.
- Loading, error and empty states are part of the UI.
- Missing football data must be handled gracefully.
- Dark mode must be considered from the beginning.
- Reduced-motion preferences must be respected.
- The interface must prioritize gameplay and user intent.

---

# 96. North Star

FootballMiniverse should create the feeling of entering a digital football universe.

The user should be able to move from:

```text
Game
  ↓
Player
  ↓
Club
  ↓
Squad
  ↓
Challenge
  ↓
Collection
  ↓
Another Game
```

without feeling like they have left the same product.

Every interaction should reinforce the same identity.

---

# Closing Principle

> **FootballMiniverse is not a collection of pages. It is a football universe with one visual language.**

The goal is not merely to make every screen beautiful.

The goal is to make every screen feel like it belongs.

**Different games.  
Different challenges.  
Different experiences.  
One FootballMiniverse.**