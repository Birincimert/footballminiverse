# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Game Engine Architecture

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Game Platform & Engine Architecture |
| Owner | Founder |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the architecture and engineering principles of the FootballMiniverse game platform.

FootballMiniverse is not intended to be a website containing unrelated mini-games.

It is intended to become:

> **A football gaming platform capable of hosting many independent but interoperable football minigames.**

The architecture must therefore allow new games to be added without destabilizing existing games.

The system must support both:

```text
Simple Games
```

and eventually:

```text
Complex Multiplayer / Competitive Games
```

without requiring a complete architectural rewrite.

---

# 2. Core Philosophy

The most important principle is:

> **Games own their rules. The platform owns the common infrastructure.**

A game should define:

- its rules,
- its state,
- its objectives,
- its validation,
- its scoring logic,
- its win/loss conditions,
- its game-specific UI.

The platform should provide reusable capabilities such as:

- session management,
- player identity,
- timers,
- score persistence,
- result persistence,
- game metadata,
- difficulty,
- mode selection,
- achievements,
- leaderboards,
- analytics,
- sharing,
- rewards where applicable.

---

# 3. Game Engine Is Not a Monolithic Engine

FootballMiniverse must NOT create one enormous universal game engine responsible for every possible rule.

Avoid:

```text
GameEngine
├── TicTacToeLogic
├── WordleLogic
├── CareerLogic
├── PackOpeningLogic
├── LineupLogic
├── GuessPlayerLogic
└── EverythingElse
```

This creates:

- high coupling,
- difficult testing,
- fragile changes,
- unclear ownership,
- excessive conditionals.

Instead:

```text
Game Platform
      │
      ├── Shared Infrastructure
      │
      └── Independent Game Implementations
```

---

# 4. High-Level Architecture

The conceptual architecture is:

```text
                         FOOTBALLMINIVERSE
                                │
                        ┌───────▼────────┐
                        │  GAME PLATFORM │
                        └───────┬────────┘
                                │
          ┌─────────────────────┼─────────────────────┐
          │                     │                     │
   Shared Services       Game Runtime            Game Registry
          │                     │                     │
    ┌─────┼─────┐       ┌───────┼────────┐            │
    │     │     │       │       │        │            │
 Session Score Timer   State   Rules    Result         │
    │     │     │       │       │        │             │
    └─────┴─────┘       └───────┴────────┘             │
                                │
              ┌─────────────────┼──────────────────┐
              │                 │                  │
         Tic-Tac-Toe      Guess The Player     Career Path
              │                 │                  │
           Wordle           Lineup Guess       Pack Opening
```

---

# 5. Game as a First-Class Domain Concept

Every game must have an explicit identity.

Conceptually:

```text
Game
├── id
├── slug
├── name
├── description
├── status
├── supportedModes
└── configuration
```

A game should not be identified through arbitrary frontend routes.

---

# 6. Game Identity

Every game should have a stable slug.

Examples:

```text
football-tic-tac-toe
guess-the-player
career-path
lineup-guess
football-wordle
pack-opening
```

The slug should be suitable for:

- routing,
- sharing,
- analytics,
- indexing,
- deep linking.

---

# 7. Game Lifecycle

A game may have lifecycle states such as:

```text
DRAFT
BETA
ACTIVE
DISABLED
RETIRED
```

The exact implementation may vary.

A retired game should remain identifiable for historical sessions where necessary.

---

# 8. Game Definition

A Game Definition describes what a game is.

It should answer:

```text
What is this game?
What modes does it support?
What configuration does it require?
What capabilities does it use?
```

It should not contain mutable state belonging to a specific player session.

---

# 9. Game Session

A Game Session represents one actual play instance.

Conceptually:

```text
Game
  ↓
Game Session
  ↓
Player Interaction
  ↓
Game Result
```

A session may contain:

```text
sessionId
gameId
userId
mode
status
startedAt
completedAt
score
result
```

---

# 10. Session Lifecycle

The common session lifecycle is:

```text
CREATED
   ↓
INITIALIZED
   ↓
RUNNING
   ↓
COMPLETED
   │
   ├── WON
   ├── LOST
   ├── DRAW
   └── ABANDONED
```

Not every game must use every state.

---

# 11. Session Ownership

A session may belong to:

```text
Authenticated User
```

or:

```text
Anonymous Player
```

The platform must support games that can be played without authentication.

Authentication should enhance the experience rather than necessarily block casual gameplay.

---

# 12. Game Modes

A Game may support multiple modes.

Examples:

```text
Single Player
Local Multiplayer
Timed
Untimed
Daily
Challenge
Ranked
Practice
```

A game mode represents a meaningful variation of gameplay.

---

# 13. Mode Composition

Modes should be composable where practical.

For example:

```text
Guess The Player
```

may support:

```text
Single Player
+ Timed
```

or:

```text
Single Player
+ Untimed
```

while a future version may support:

```text
Online Multiplayer
+ Ranked
```

Do not create a completely separate game implementation for every combination.

---

# 14. Game Configuration

Configuration should be separated from game logic.

Examples:

```text
timeLimit
maxAttempts
difficulty
roundCount
allowedPositions
countryPool
clubPool
```

Configuration should be validated before the game starts.

---

# 15. Immutable Session Configuration

Once a session starts, its critical configuration should be treated as immutable.

For example:

```text
timeLimit = 60 seconds
```

must not silently become:

```text
timeLimit = 120 seconds
```

during the session.

This is especially important for:

- competitive games,
- score validation,
- anti-cheat,
- reproducibility.

---

# 16. Game State

Every game owns its own state.

Examples:

### Tic-Tac-Toe

```text
board
currentPlayer
selectedCells
winningCondition
```

### Football Wordle

```text
targetPlayer
attempts
feedback
remainingAttempts
```

### Career Path

```text
targetPlayer
currentClub
careerSteps
remainingAttempts
```

### Pack Opening

```text
packId
openingState
generatedReward
```

The platform should not attempt to understand these details unless required for common infrastructure.

---

# 17. Game State Ownership

The game implementation owns game-specific state.

The platform owns platform-specific state.

```text
Game Implementation
    ↓
Game State

Game Platform
    ↓
Session / Identity / Result / Metadata
```

This separation is mandatory.

---

# 18. State Machine Principle

Complex games should model state transitions explicitly.

Example:

```text
WAITING
   ↓
ACTIVE
   ↓
PLAYER_ACTION
   ↓
VALIDATE
   ↓
UPDATE_STATE
   ↓
CHECK_RESULT
   ↓
ACTIVE / COMPLETED
```

Avoid scattered boolean flags such as:

```text
isStarted
isFinished
isWon
isLost
isWaiting
```

when they can produce contradictory states.

---

# 19. State Transition Validation

A game must reject invalid transitions.

For example:

```text
COMPLETED
   ↓
PLAYER_ACTION
```

must not be allowed.

Similarly:

```text
TIME_EXPIRED
   ↓
SUBMIT_ANSWER
```

must be rejected where the rules require it.

---

# 20. Game Rules

Game rules belong to the game.

For example:

```text
Football Tic-Tac-Toe
```

owns:

```text
Is player eligible for this cell?
Has the player already been used?
Does the move produce a win?
Is the board full?
```

The platform does not own these rules.

---

# 21. Rule Validation

Game actions should be validated independently of UI.

Bad:

```text
Button click
    ↓
Assume valid
    ↓
Update state
```

Preferred:

```text
User Action
    ↓
Game Rule Validation
    ↓
State Transition
    ↓
Result
```

The server must not blindly trust client-side validation.

---

# 22. Client vs Server Responsibilities

The client is responsible for:

- presentation,
- interaction,
- animation,
- local responsiveness,
- optimistic UI where safe.

The server is responsible for:

- authoritative validation,
- persistent results,
- important game rules,
- reward generation,
- competitive score validation,
- protected state.

---

# 23. Client Is Never the Authority

The browser must never be trusted to determine:

```text
Final Score
Pack Reward
Competitive Result
Achievement Unlock
Ranked Outcome
```

The client may request an action.

The server determines whether the action is valid.

---

# 24. Game Command Model

For state-changing actions, the conceptual pattern is:

```text
Client
  ↓
Game Command
  ↓
Validation
  ↓
Game Logic
  ↓
State Change
  ↓
Result
```

Examples:

```text
SubmitGuess
PlacePlayer
SelectAnswer
OpenPack
SubmitLineup
```

---

# 25. Game Queries

Read operations should remain separate from state-changing commands where useful.

Examples:

```text
GetGame
GetGameConfiguration
GetSession
GetLeaderboard
GetPublicSquad
```

This creates a clear distinction between:

```text
Read
```

and:

```text
Mutate
```

---

# 26. Game Runtime

The runtime is responsible for coordinating the execution of a game session.

Conceptually:

```text
Game Runtime
├── Start Session
├── Load State
├── Execute Action
├── Validate Action
├── Update State
├── Determine Result
└── Persist Result
```

The runtime should remain generic.

Game-specific rules remain inside the game implementation.

---

# 27. Game Contract

A game may expose a conceptual contract similar to:

```text
GameDefinition
    getMetadata()

GameSession
    initialize()
    getState()

GameAction
    validate()
    execute()

GameResult
    determine()
```

The exact TypeScript interfaces will be defined during implementation.

This document defines the architectural responsibility, not the final code API.

---

# 28. Avoid Universal Interfaces

Do not force every game to implement meaningless methods.

Bad:

```text
interface Game {
    start()
    pause()
    resume()
    attack()
    defend()
    drawCard()
    move()
    submitWord()
    openPack()
}
```

A shared contract should contain only genuinely common behavior.

Game-specific capabilities belong to the individual game.

---

# 29. Capability-Based Architecture

Where appropriate, games may declare capabilities.

Examples:

```text
Timed
Multiplayer
Scored
Ranked
Shareable
Daily
Replayable
Rewarding
```

Conceptually:

```text
Game
├── supportsTimer
├── supportsMultiplayer
├── supportsLeaderboard
└── supportsSharing
```

The implementation should avoid creating unnecessary inheritance hierarchies.

---

# 30. Timer System

Timer functionality should be reusable.

The platform may provide:

```text
Timer Configuration
Timer State
Timer Validation
Timeout Handling
```

The game determines what happens when time expires.

Example:

```text
Timer
   ↓
Timeout
   ↓
Game Rule
   ↓
Lose / Finish Round / Submit Result
```

---

# 31. Timer Authority

For competitive games, the client timer is visual only.

The authoritative time must be determined from server-side timestamps or another trusted mechanism.

This prevents simple client-side timer manipulation.

---

# 32. Score System

Scores should have a common platform representation where possible.

Conceptually:

```text
Game Result
   ↓
Score
   ↓
Leaderboard / Achievement / Profile
```

However, the calculation of the score remains game-specific.

---

# 33. Game-Specific Scoring

Examples:

### Guess The Player

```text
Correctness
+ Speed
+ Difficulty
```

### Football Wordle

```text
Remaining Attempts
+ Difficulty
```

### Tic-Tac-Toe

```text
Win / Draw / Loss
```

The platform stores the resulting score.

The game determines how it is calculated.

---

# 34. Score Integrity

Important scores must be reproducible or verifiable where practical.

The system should retain enough information to investigate suspicious results.

For example:

```text
game
mode
session
score
duration
result
```

may be stored alongside relevant metadata.

---

# 35. Multiplayer Architecture

Multiplayer must be treated as an extension of the game platform.

The architecture should support:

```text
Single Player
       ↓
Local Multiplayer
       ↓
Online Multiplayer
       ↓
Ranked Multiplayer
```

without requiring every game to support all levels.

---

# 36. Local Multiplayer

Local multiplayer should require no server-side real-time infrastructure unless persistence or synchronization requires it.

Example:

```text
Player A
   ↕
Same Browser
   ↕
Player B
```

The game state may remain local while final results are persisted.

---

# 37. Online Multiplayer

Online multiplayer will eventually require authoritative synchronization.

Potential architecture:

```text
Player A
   ↓
Realtime Connection
   ↓
Game Session Server
   ↓
Authoritative State
   ↓
Realtime Connection
   ↓
Player B
```

Do not implement this infrastructure until a real game requires it.

---

# 38. Real-Time Infrastructure

Potential future technologies may include:

```text
WebSockets
WebRTC
Realtime Database
Managed Realtime Service
```

The specific technology will be decided when online multiplayer becomes an active requirement.

The current architecture must not hard-code a specific vendor prematurely.

---

# 39. Multiplayer Authority

For competitive online games:

```text
Server
    ↓
Authoritative Game State
```

Players send actions rather than authoritative state.

Bad:

```text
Client → "My score is 999999"
```

Preferred:

```text
Client → "I performed Action X"
Server → validates Action X
Server → updates state
Server → calculates score
```

---

# 40. Match Lifecycle

Online multiplayer may eventually use:

```text
MATCHMAKING
    ↓
LOBBY
    ↓
READY
    ↓
ACTIVE
    ↓
FINISHED
    ↓
RESULT
```

Not every game requires every stage.

---

# 41. Local and Online Compatibility

Game rules should ideally remain reusable between local and online modes.

Conceptually:

```text
               Game Rules
                  │
        ┌─────────┴─────────┐
        │                   │
   Local Runtime       Online Runtime
        │                   │
        └─────────┬─────────┘
                  │
              Game Result
```

This prevents rewriting game rules for online multiplayer.

---

# 42. Game Registry

The platform should maintain a registry of available games.

Conceptually:

```text
Game Registry
├── football-tic-tac-toe
├── guess-the-player
├── career-path
├── lineup-guess
├── football-wordle
└── pack-opening
```

The registry provides discoverability and metadata.

---

# 43. Game Registration

Adding a new game should follow a predictable process.

Conceptually:

```text
Create Game
    ↓
Define Metadata
    ↓
Implement Rules
    ↓
Implement State
    ↓
Implement UI
    ↓
Register Game
    ↓
Test
    ↓
Enable
```

---

# 44. Feature Flags

A game should be able to exist without being publicly active.

Potential states:

```text
Development
Beta
Enabled
Disabled
```

Feature flags may be used for controlled rollout.

---

# 45. Game Versioning

Games may evolve.

A session started under one ruleset should not silently change because the game was updated.

Where necessary:

```text
Game Version
```

should be associated with the session.

Example:

```text
Football Wordle
Version 1
```

and:

```text
Football Wordle
Version 2
```

may use different scoring or rules.

---

# 46. Deterministic Games

Games requiring reproducibility may use a deterministic seed.

Examples:

```text
Daily Challenge
Wordle
Career Path
Pack Simulation
```

Conceptually:

```text
Seed
  ↓
Deterministic Selection
  ↓
Game State
```

This enables:

- reproducibility,
- daily challenges,
- debugging,
- testing.

---

# 47. Randomness

Randomness must be separated from game rules when possible.

Example:

```text
Random Player Selection
```

should be provided through a controlled mechanism rather than scattered calls throughout the game.

This makes testing easier.

---

# 48. Testable Randomness

Tests must be able to replace randomness with deterministic input.

For example:

```text
Random Player Provider
        ↓
Test Implementation
        ↓
Known Player
```

This allows deterministic tests.

---

# 49. Football Data Access

Games should not directly call external football APIs.

Bad:

```text
Game UI
   ↓
External Football API
```

Preferred:

```text
Game
  ↓
Football Domain Service
  ↓
Football Repository / Provider Adapter
  ↓
External API
```

or:

```text
Game
  ↓
Internal Football Data
```

depending on the requirement.

---

# 50. Game Data Dependency

A game should declare the football data it needs.

Example:

```text
Guess The Player
→ players
→ positions
→ clubs
→ countries
```

while:

```text
Career Path
→ player career history
→ clubs
→ seasons
```

This keeps dependencies explicit.

---

# 51. Game Data Snapshot

For some games, the initial data used during a session should be snapshotted.

Example:

```text
Game starts
    ↓
Target Player selected
    ↓
Target information stored
    ↓
Session continues
```

The game should not unexpectedly change its target halfway through because external data was updated.

---

# 52. Game Data Freshness

The platform should distinguish:

```text
Live Football Data
```

from:

```text
Session Data
```

A game session should use a consistent data snapshot when required.

---

# 53. Game Completion

A game becomes completed when its rules determine that no further meaningful actions are possible.

Examples:

```text
Wordle
→ target found / attempts exhausted

Tic-Tac-Toe
→ win / draw

Timed Guessing
→ timer expired

Lineup Guess
→ all required positions solved
```

The platform should not infer completion from arbitrary UI state.

---

# 54. Result Generation

The conceptual flow is:

```text
Game State
    ↓
Game Rules
    ↓
Game Result
    ↓
Platform Result Processor
    ↓
Persistence
```

The result may contain:

```text
Outcome
Score
Duration
Statistics
Achievements
Rewards
```

---

# 55. Result Processing

After a game finishes:

```text
Game Result
    ↓
Persist Result
    ↓
Update Statistics
    ↓
Evaluate Achievements
    ↓
Update Leaderboards
    ↓
Grant Rewards
```

These operations should be designed carefully for consistency and idempotency.

---

# 56. Achievement Integration

Games should not directly manipulate achievement tables.

Bad:

```text
Game
   ↓
INSERT Achievement
```

Preferred:

```text
Game Result
   ↓
Achievement System
   ↓
Achievement Evaluation
```

The achievement system owns achievement logic.

---

# 57. Leaderboard Integration

Similarly:

```text
Game
   ↓
Leaderboard Database
```

should be avoided.

Preferred:

```text
Game Result
   ↓
Leaderboard System
```

The leaderboard system determines whether and how the result affects rankings.

---

# 58. Reward Integration

Reward-producing games should emit a meaningful result.

The reward system determines:

```text
What reward?
How much?
Is the user eligible?
Has it already been granted?
```

Games should not directly mutate user balances.

---

# 59. Sharing

Games should be designed to support shareable results.

Potential shared content:

```text
Score
Game
Mode
Difficulty
Time
Result
Challenge
```

Sharing should not expose private session information.

---

# 60. Result Privacy

A user should be able to share:

```text
Public Result
```

without automatically exposing:

```text
Private Session State
```

The public representation should be deliberately constructed.

---

# 61. Replayability

Where useful, games may support replaying a session.

Replay functionality should not require storing every UI event unless necessary.

Prefer storing:

```text
Seed
Configuration
Actions
Result
```

when deterministic replay provides value.

---

# 62. Game Events

The game platform may publish domain events such as:

```text
GameStarted
GameActionPerformed
GameCompleted
GameAbandoned
```

Events should be introduced only where consumers actually benefit.

---

# 63. Event Consumers

Potential consumers include:

```text
Analytics
Achievements
Leaderboards
Notifications
Rewards
Statistics
```

The game itself should not need to know every consumer.

---

# 64. Decoupling

The architecture should favor:

```text
Game
  ↓
Game Result / Event
  ↓
Platform Systems
```

instead of:

```text
Game
  ↓
Achievement
  ↓
Leaderboard
  ↓
Analytics
  ↓
Notification
  ↓
Reward
```

This reduces coupling.

---

# 65. Error Handling

Game actions must produce explicit outcomes.

Conceptually:

```text
Success
Invalid Action
Unauthorized
Session Expired
Game Completed
Timeout
Server Error
```

Do not expose internal implementation errors to users.

---

# 66. Session Recovery

If technically feasible, games should support recovery from temporary network failures.

A session should not be permanently lost because of:

```text
Refresh
Network Drop
Temporary Server Error
```

However, recovery behavior must respect the game's fairness requirements.

---

# 67. Abandonment

A session may become abandoned.

Examples:

```text
User closes browser
Session expires
User leaves game
```

The system should distinguish:

```text
Completed
```

from:

```text
Abandoned
```

when analytics or scoring depend on the distinction.

---

# 68. Timeouts

Sessions should have appropriate expiration policies.

Do not keep abandoned sessions indefinitely if they provide no product value.

---

# 69. Anti-Cheat Philosophy

FootballMiniverse should not attempt to build an enormous anti-cheat system before competitive multiplayer exists.

However, the architecture must avoid obvious trust violations.

Never trust the client for:

```text
Score
Time
Rewards
Ranked Results
```

This provides a strong baseline.

---

# 70. Competitive Integrity

When ranked multiplayer is introduced, additional measures may include:

```text
Server-side validation
Rate limiting
Action validation
Replay verification
Suspicious-result detection
Match integrity checks
```

These belong to the future competitive architecture.

---

# 71. Performance

Games should minimize unnecessary server requests.

Bad:

```text
Every UI interaction
   ↓
Network Request
```

Preferred:

```text
Meaningful Game Action
   ↓
Validated Request
```

The exact balance depends on the game.

---

# 72. Optimistic UI

Optimistic updates may be used for low-risk interactions.

They must not be used to bypass authoritative server validation.

Example:

```text
UI updates immediately
        ↓
Server validates
        ↓
Confirmed / Reverted
```

---

# 73. Offline Considerations

Some games may eventually support partial offline play.

Offline-capable games must clearly distinguish:

```text
Locally verified result
```

from:

```text
Server verified result
```

Competitive rankings must not rely on unverifiable client-only state.

---

# 74. Game UI Independence

Game UI should not be embedded into the shared engine.

The engine provides:

```text
Data
State
Actions
Results
Capabilities
```

The game owns:

```text
Visual Layout
Interactions
Animations
Game Board
Player Cards
Game-Specific Components
```

---

# 75. Shared UI Components

Common UI components may exist in the design system.

Examples:

```text
GameShell
Timer
ScoreDisplay
GameHeader
ResultModal
PlayerSearch
PlayerCard
Countdown
Leaderboard
```

These are reusable UI components, not game logic.

---

# 76. GameShell

A common `GameShell` may provide:

```text
Game Header
Game Area
Status
Timer
Score
Exit
Result
```

without dictating the actual game layout.

---

# 77. Game-Specific Components

Examples:

```text
FootballTicTacToeBoard
CareerPathTimeline
WordleKeyboard
LineupPitch
PackReveal
PlayerGuessPanel
```

These remain owned by the corresponding game.

---

# 78. Game Engine Folder Boundary

The implementation should conceptually separate:

```text
Game Platform
```

from:

```text
Games
```

Example:

```text
src/
├── game-platform/
│   ├── runtime/
│   ├── session/
│   ├── scoring/
│   ├── timer/
│   ├── registry/
│   └── capabilities/
│
└── games/
    ├── football-tic-tac-toe/
    ├── guess-the-player/
    ├── career-path/
    ├── lineup-guess/
    ├── football-wordle/
    └── pack-opening/
```

This is conceptual and must remain consistent with the authoritative folder-structure document.

---

# 79. Game Implementation Boundary

Each game should ideally own:

```text
Domain Rules
State
Actions
Validation
Game-Specific Components
Game-Specific Tests
```

Example:

```text
games/
└── football-wordle/
    ├── domain/
    ├── application/
    ├── components/
    ├── state/
    └── tests/
```

The exact physical structure may evolve.

---

# 80. Shared Dependency Rule

A game may depend on:

```text
Game Platform
Football Domain
Shared UI
Shared Utilities
```

but shared systems must not depend on one specific game.

Bad:

```text
Game Platform
   ↓
Football Wordle
```

Preferred:

```text
Game Platform
      ↑
      │
Football Wordle
```

---

# 81. Game-to-Game Dependencies

Games should not depend directly on other games.

Bad:

```text
Career Path
   ↓
Guess The Player
```

unless there is an explicitly justified domain dependency.

Games should remain independently replaceable.

---

# 82. Extensibility

Adding a new game should ideally require:

```text
1. Create game module
2. Define metadata
3. Define rules
4. Define state
5. Define UI
6. Connect required football data
7. Register game
8. Add tests
9. Enable game
```

It should NOT require rewriting:

```text
Authentication
Database Core
Navigation
User System
Achievement System
Leaderboard System
```

---

# 83. Game Development Workflow

Every game should follow approximately:

```text
Idea
 ↓
Game Design
 ↓
Rules Definition
 ↓
State Model
 ↓
Data Requirements
 ↓
Interaction Design
 ↓
Implementation
 ↓
Unit Tests
 ↓
Integration Tests
 ↓
Playtest
 ↓
Performance Review
 ↓
Release
```

---

# 84. Game Design Before Code

Before implementing a new game, document:

```text
Objective
Players
Input
Rules
State
Win Condition
Lose Condition
Draw Condition
Scoring
Time
Difficulty
Data Requirements
Multiplayer Requirements
Replayability
Shareability
```

Do not begin implementation with an undefined ruleset.

---

# 85. Minimum Game Specification

Every game should have a specification containing:

```text
Game Name
Game Slug
Objective
Core Loop
Supported Modes
Game State
Player Actions
Validation Rules
Completion Rules
Scoring Rules
Data Dependencies
Persistence Requirements
```

---

# 86. Core Gameplay Loop

Every game should have a clearly defined core loop.

Example:

### Guess The Player

```text
Receive Clues
    ↓
Search Player
    ↓
Submit Guess
    ↓
Validate
    ↓
Reveal Feedback
    ↓
Correct?
 ┌──┴──┐
Yes    No
 ↓      ↓
Finish  Continue
```

---

# 87. Game Difficulty

Difficulty should be explicit where appropriate.

Possible levels:

```text
Easy
Medium
Hard
Expert
```

Difficulty may affect:

- player pool,
- clues,
- time,
- attempts,
- scoring.

---

# 88. Daily Games

Daily games should use deterministic challenge selection where appropriate.

Conceptually:

```text
Date
 ↓
Challenge Seed
 ↓
Challenge
```

All players should receive the same challenge where the product intends a shared daily experience.

---

# 89. Daily Challenge Integrity

The server should determine the daily challenge.

The client should not generate the authoritative daily target.

---

# 90. Game Analytics

Useful analytics may include:

```text
Game Started
Game Completed
Game Abandoned
Attempt Count
Completion Time
Score
Mode Selected
Difficulty
```

Analytics must respect privacy requirements.

---

# 91. Analytics Independence

Gameplay code should not be filled with dozens of direct analytics calls.

Prefer:

```text
Game Event
   ↓
Analytics Consumer
```

where the event architecture justifies it.

---

# 92. Testing Strategy

Every game should have:

```text
Unit Tests
Integration Tests
Critical Flow Tests
```

where appropriate.

---

# 93. Rule Testing

Game rules must be testable independently of React components.

For example:

```text
canPlacePlayer()
calculateScore()
validateGuess()
determineWinner()
```

should be testable without rendering the UI.

---

# 94. State Testing

State transitions should be tested.

Example:

```text
ACTIVE
   ↓
SUBMIT_GUESS
   ↓
VALID
   ↓
UPDATE_STATE
   ↓
COMPLETED
```

Invalid transitions must also be tested.

---

# 95. Integration Testing

Integration tests should verify:

```text
Game
 ↓
Session
 ↓
Persistence
 ↓
Result
```

for critical flows.

---

# 96. End-to-End Testing

High-value games should eventually have E2E coverage for:

```text
Open Game
Start Session
Play
Complete
See Result
```

The initial MVP does not need exhaustive E2E coverage for every interaction.

---

# 97. Accessibility

Games must respect the global UI accessibility standards.

Important areas include:

```text
Keyboard Navigation
Focus Management
Screen Reader Labels
Color Contrast
Motion Preferences
Touch Targets
```

Game mechanics must remain understandable without relying exclusively on color.

---

# 98. Mobile-First Gameplay

FootballMiniverse games should be designed for:

```text
Mobile
Tablet
Desktop
```

Mobile gameplay must not be an afterthought.

Especially for:

```text
Player Search
Wordle
Tic-Tac-Toe
Lineup Builder
Pack Opening
```

---

# 99. Responsive Game Architecture

The game logic must remain independent from screen size.

The UI adapts:

```text
Same Game Rules
        ↓
Responsive Presentation
```

not:

```text
Mobile Game Logic
Desktop Game Logic
```

---

# 100. Animation

Animations should communicate game state.

They must not become dependencies of the rules.

For example:

```text
Correct Guess
    ↓
Game State Change
    ↓
Animation
```

not:

```text
Animation Finished
    ↓
Maybe Game State Changes
```

---

# 101. Accessibility and Animation

Respect reduced-motion preferences.

Game correctness must never depend on animation timing.

---

# 102. Loading States

Games must handle:

```text
Loading
Ready
Error
Retry
```

states explicitly.

A game should not render an apparently playable interface while required data is still unavailable.

---

# 103. Error Recovery

Recoverable errors should provide:

```text
Retry
Return to Game
Return to Home
```

without exposing technical implementation details.

---

# 104. Game Data Failures

If football data becomes temporarily unavailable:

```text
API Failure
    ↓
Game cannot initialize
    ↓
Clear user-facing message
    ↓
Retry / Return
```

Do not start a partially initialized game with invalid data.

---

# 105. Game Release Strategy

New games should preferably be released through:

```text
Development
 ↓
Internal Testing
 ↓
Beta
 ↓
Public Release
```

Feature flags may be used to control rollout.

---

# 106. Game Retirement

A game may eventually be retired.

Retirement should:

- disable new sessions,
- preserve historical results where required,
- preserve shareable content where possible,
- remove it from normal discovery,
- keep the underlying data consistent.

---

# 107. Future Game Categories

The architecture should be capable of supporting categories such as:

```text
Knowledge
Puzzle
Guessing
Strategy
Collection
Simulation
Squad Building
Multiplayer
Competitive
Daily Challenge
```

The game engine should not assume that all games have the same gameplay structure.

---

# 108. Example Game: Football Tic-Tac-Toe

Conceptual model:

```text
Game
 ↓
Football Tic-Tac-Toe
 ↓
Board Configuration
 ↓
Player Turn
 ↓
Player Search
 ↓
Eligibility Validation
 ↓
Place Player
 ↓
Check Win
 ↓
Result
```

Platform services:

```text
Session
Timer
Score
Result
Leaderboard
Sharing
```

Game-owned logic:

```text
Board
Eligibility
Winning Rules
Turn Logic
```

---

# 109. Example Game: Guess The Player

```text
Game
 ↓
Challenge
 ↓
Clues
 ↓
Player Search
 ↓
Guess
 ↓
Validation
 ↓
Feedback
 ↓
Result
```

The player search system may be shared.

The guessing rules remain game-specific.

---

# 110. Example Game: Career Path

```text
Target Player
      ↓
Career History
      ↓
Hidden Path
      ↓
User Guess
      ↓
Validate Club
      ↓
Reveal Step
      ↓
Complete / Continue
```

The football domain provides:

```text
Player Career
Club
Season
```

The game owns:

```text
Path Generation
Guess Rules
Scoring
```

---

# 111. Example Game: Lineup Guess

```text
Target Lineup
     ↓
Missing Player
     ↓
Player Search
     ↓
Guess
     ↓
Validate
     ↓
Reveal
```

The football data system provides:

```text
Squad
Player
Position
Season
Club
```

The game owns:

```text
Puzzle Generation
Missing Player Logic
Scoring
```

---

# 112. Example Game: Football Wordle

```text
Daily Seed
    ↓
Target Player
    ↓
Guess
    ↓
Compare Attributes
    ↓
Feedback
    ↓
Solved / Attempts Exhausted
```

The shared platform provides:

```text
Session
Timer where applicable
Result
Daily Challenge
Sharing
Statistics
```

The game owns:

```text
Attribute Comparison
Guess Rules
Feedback Rules
```

---

# 113. Example Game: Pack Opening

Pack Opening is architecturally different from knowledge games.

It may involve:

```text
Pack Definition
 ↓
Reward Pool
 ↓
Random Selection
 ↓
Reward
 ↓
Collection
```

The reward generation must be authoritative.

The client only presents the reveal.

---

# 114. Game Engine Anti-Patterns

AI agents must NOT:

- create one giant `GameEngine` class,
- place all game rules in shared utilities,
- couple one game to another,
- let the browser determine competitive results,
- allow clients to generate authoritative rewards,
- make every game implement irrelevant interfaces,
- create duplicate session systems per game,
- duplicate timer logic unnecessarily,
- call external football APIs directly from game components,
- store game state in arbitrary global variables,
- rely on animation completion for game correctness,
- introduce online multiplayer infrastructure before it is needed,
- introduce event sourcing without a real requirement,
- build a complex ECS architecture merely because the project contains games.

---

# 115. AI Implementation Rules

When implementing a new game, an AI agent must first identify:

1. What is the game objective?
2. What are the rules?
3. What is the state?
4. What actions can the player perform?
5. What makes an action valid?
6. What ends the game?
7. How is the score calculated?
8. What football data is required?
9. What shared platform capabilities are required?
10. What data must be persisted?
11. Can the game be deterministic?
12. Does the game require server authority?
13. Does it require multiplayer?
14. Does it produce rewards?
15. Does it affect achievements?
16. Does it affect leaderboards?

Only after answering these questions should implementation begin.

---

# 116. Definition of Done

A game is not complete merely because:

```text
"The UI works."
```

A game is complete when:

```text
Rules
   +
State
   +
Validation
   +
Persistence
   +
Error Handling
   +
Responsive UI
   +
Accessibility
   +
Testing
   +
Analytics where required
   +
Security
```

have been appropriately addressed.

---

# 117. Game Quality Checklist

Before release:

### Gameplay

- Is the objective clear?
- Are the rules deterministic where required?
- Are invalid actions rejected?
- Is the completion condition correct?

### Engineering

- Is game logic independent from UI?
- Is state modeled clearly?
- Are server-authoritative operations protected?
- Are external APIs isolated?

### UX

- Does it work on mobile?
- Does it work on desktop?
- Are loading/error states handled?
- Is feedback immediate and understandable?

### Persistence

- Is the session correctly stored?
- Is the result correctly stored?
- Are retries safe?
- Are duplicate submissions prevented?

### Quality

- Are core rules tested?
- Are important flows tested?
- Are accessibility requirements met?

---

# 118. Architectural Invariant

The following relationship must remain true:

```text
              ┌────────────────────┐
              │   GAME PLATFORM    │
              │                    │
              │ Session            │
              │ Timer              │
              │ Score              │
              │ Result             │
              │ Registry           │
              │ Capabilities       │
              └─────────┬──────────┘
                        │
                        │ provides
                        ▼
              ┌────────────────────┐
              │       GAME         │
              │                    │
              │ Rules              │
              │ State              │
              │ Actions            │
              │ Validation         │
              │ Game UI            │
              └────────────────────┘
```

The platform must not absorb game-specific rules.

The game must not reimplement platform infrastructure unnecessarily.

---

# 119. Architectural North Star

The ultimate goal is:

> **Adding a new FootballMiniverse game should feel like adding a new product module, not modifying the entire platform.**

The ideal workflow is:

```text
New Game Idea
     ↓
Game Specification
     ↓
Game Module
     ↓
Game Rules
     ↓
Game State
     ↓
Game UI
     ↓
Shared Platform Capabilities
     ↓
Registration
     ↓
Tests
     ↓
Release
```

Existing games should remain stable.

---

# 120. Final Principle

> **FootballMiniverse is a platform of games, not a game with a platform around it.**

The architecture must preserve this distinction.

Every game should be:

```text
Independent
Testable
Replaceable
Extensible
Shareable
Responsive
Secure
```

while benefiting from common FootballMiniverse infrastructure.

The long-term vision is:

```text
                    FOOTBALLMINIVERSE
                           │
                    GAME PLATFORM
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   Football Data      Shared Systems      Social Systems
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                     GAME ECOSYSTEM
                           │
     ┌──────────┬──────────┼──────────┬──────────┐
     │          │          │          │          │
   Puzzle    Knowledge   Strategy   Collection  Multiplayer
     │          │          │          │          │
     └──────────┴──────────┴──────────┴──────────┘
                           │
                    FOOTBALL FANS
```

The platform should make it easy to create games, while making it difficult to accidentally create architectural debt.