import { describe, expect, it } from "vitest";
import {
  TicTacToeGenerator,
  TicTacToeService,
  TicTacToeValidator,
  evaluateBoardState,
} from "../../features/games/football-tic-tac-toe";
import type { CandidatePlayerDto, GridCell } from "../../features/games/football-tic-tac-toe";

describe("TicTacToeValidator & Domain Rules", () => {
  const generator = new TicTacToeGenerator();
  const validator = new TicTacToeValidator();
  const service = new TicTacToeService(generator, validator);

  const cr7: CandidatePlayerDto = {
    id: "cristiano-ronaldo",
    fullName: "Cristiano Ronaldo dos Santos Aveiro",
    displayName: "Cristiano Ronaldo",
    slug: "cristiano-ronaldo",
    nationality: { id: "portugal", name: "Portugal", code: "PT", flagEmoji: "🇵🇹" },
    positionCategory: "Forward",
    specificPosition: "Left Winger",
    clubsPlayedFor: ["real-madrid", "manchester-united", "juventus-fc", "sporting-cp", "al-nassr"],
  };

  const vini: CandidatePlayerDto = {
    id: "vinicius-jr",
    fullName: "Vinícius José Paixão de Oliveira Júnior",
    displayName: "Vinicius Jr",
    slug: "vinicius-jr",
    nationality: { id: "brazil", name: "Brazil", code: "BR", flagEmoji: "🇧🇷" },
    positionCategory: "Forward",
    specificPosition: "Left Winger",
    clubsPlayedFor: ["real-madrid", "flamengo"],
  };

  const modric: CandidatePlayerDto = {
    id: "luka-modric",
    fullName: "Luka Modrić",
    displayName: "Luka Modric",
    slug: "luka-modric",
    nationality: { id: "croatia", name: "Croatia", code: "HR", flagEmoji: "🇭🇷" },
    positionCategory: "Midfielder",
    specificPosition: "Central Midfield",
    clubsPlayedFor: ["real-madrid", "tottenham-hotspur", "dinamo-zagreb"],
  };

  it("validates player eligibility for club and nationality criteria", async () => {
    const session = await service.createSession({
      difficulty: "easy",
      board: {
        id: "custom-board",
        title: "Test Board",
        description: "Test",
        seed: "seed-123",
        difficulty: "easy",
        rowCriteria: [
          { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" },
          { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" },
          { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" },
        ],
        colCriteria: [
          { id: "c0", type: "NATIONALITY", label: "Brazil", value: "brazil" },
          { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" },
          { id: "c2", type: "POSITION", label: "Midfielder", value: "Midfielder" },
        ],
        grid: [
          [
            { row: 0, col: 0, rowCriterion: { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" }, colCriterion: { id: "c0", type: "NATIONALITY", label: "Brazil", value: "brazil" }, occupiedBy: null, status: "EMPTY" },
            { row: 0, col: 1, rowCriterion: { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" }, colCriterion: { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 0, col: 2, rowCriterion: { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" }, colCriterion: { id: "c2", type: "POSITION", label: "Midfielder", value: "Midfielder" }, occupiedBy: null, status: "EMPTY" },
          ],
          [
            { row: 1, col: 0, rowCriterion: { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" }, colCriterion: { id: "c0", type: "NATIONALITY", label: "Brazil", value: "brazil" }, occupiedBy: null, status: "EMPTY" },
            { row: 1, col: 1, rowCriterion: { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" }, colCriterion: { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 1, col: 2, rowCriterion: { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" }, colCriterion: { id: "c2", type: "POSITION", label: "Midfielder", value: "Midfielder" }, occupiedBy: null, status: "EMPTY" },
          ],
          [
            { row: 2, col: 0, rowCriterion: { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" }, colCriterion: { id: "c0", type: "NATIONALITY", label: "Brazil", value: "brazil" }, occupiedBy: null, status: "EMPTY" },
            { row: 2, col: 1, rowCriterion: { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" }, colCriterion: { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 2, col: 2, rowCriterion: { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" }, colCriterion: { id: "c2", type: "POSITION", label: "Midfielder", value: "Midfielder" }, occupiedBy: null, status: "EMPTY" },
          ],
        ],
      },
    });

    // Valid: Vinicius Jr at (0, 0) -> Real Madrid x Brazil
    const moveVini = await service.submitMove(session, 0, 0, vini);
    expect(moveVini.isSuccess).toBe(true);
    expect(moveVini.session.stats.correctMoves).toBe(1);
    expect(moveVini.session.board.grid[0][0].occupiedBy?.id).toBe("vinicius-jr");

    // Invalid: CR7 (Portugal) at (0, 0) -> Real Madrid x Brazil
    const moveCR7Invalid = await service.submitMove(session, 0, 0, cr7);
    expect(moveCR7Invalid.isSuccess).toBe(false);

    // Valid: CR7 at (0, 1) -> Real Madrid x Portugal
    const moveCR7Valid = await service.submitMove(moveVini.session, 0, 1, cr7);
    expect(moveCR7Valid.isSuccess).toBe(true);
    expect(moveCR7Valid.session.stats.correctMoves).toBe(2);

    // Valid: Modric at (0, 2) -> Real Madrid x Midfielder
    const moveModric = await service.submitMove(moveCR7Valid.session, 0, 2, modric);
    expect(moveModric.isSuccess).toBe(true);
    expect(moveModric.session.stats.correctMoves).toBe(3);
    // Row 0 complete! Completed lines should be 1
    expect(moveModric.session.stats.completedLines).toBe(1);
  });

  it("prevents duplicate player placements across the board", async () => {
    const session = await service.createSession({
      difficulty: "easy",
      board: {
        id: "custom-board",
        title: "Test Board",
        description: "Test",
        seed: "seed-123",
        difficulty: "easy",
        rowCriteria: [
          { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" },
          { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" },
          { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" },
        ],
        colCriteria: [
          { id: "c0", type: "NATIONALITY", label: "Portugal", value: "portugal" },
          { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" },
          { id: "c2", type: "NATIONALITY", label: "Portugal", value: "portugal" },
        ],
        grid: [
          [
            { row: 0, col: 0, rowCriterion: { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" }, colCriterion: { id: "c0", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 0, col: 1, rowCriterion: { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" }, colCriterion: { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 0, col: 2, rowCriterion: { id: "r0", type: "CLUB", label: "Real Madrid", value: "real-madrid" }, colCriterion: { id: "c2", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
          ],
          [
            { row: 1, col: 0, rowCriterion: { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" }, colCriterion: { id: "c0", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 1, col: 1, rowCriterion: { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" }, colCriterion: { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 1, col: 2, rowCriterion: { id: "r1", type: "CLUB", label: "Man United", value: "manchester-united" }, colCriterion: { id: "c2", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
          ],
          [
            { row: 2, col: 0, rowCriterion: { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" }, colCriterion: { id: "c0", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 2, col: 1, rowCriterion: { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" }, colCriterion: { id: "c1", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
            { row: 2, col: 2, rowCriterion: { id: "r2", type: "CLUB", label: "Juventus", value: "juventus-fc" }, colCriterion: { id: "c2", type: "NATIONALITY", label: "Portugal", value: "portugal" }, occupiedBy: null, status: "EMPTY" },
          ],
        ],
      },
    });

    // Place CR7 at (0, 0)
    const move1 = await service.submitMove(session, 0, 0, cr7);
    expect(move1.isSuccess).toBe(true);

    // Try placing CR7 again at (1, 0) (Man United x Portugal)
    const move2 = await service.submitMove(move1.session, 1, 0, cr7);
    expect(move2.isSuccess).toBe(false);
    expect(move2.message).toContain("already placed on the board");
  });

  it("evaluates horizontal, vertical, diagonal lines and full board completion", () => {
    const dummyCell = (occupied: boolean): GridCell => ({
      row: 0,
      col: 0,
      rowCriterion: { id: "r", type: "CLUB", label: "R", value: "r" },
      colCriterion: { id: "c", type: "CLUB", label: "C", value: "c" },
      occupiedBy: occupied ? cr7 : null,
      status: occupied ? "OCCUPIED" : "EMPTY",
    });

    // Empty grid
    const emptyGrid = [
      [dummyCell(false), dummyCell(false), dummyCell(false)],
      [dummyCell(false), dummyCell(false), dummyCell(false)],
      [dummyCell(false), dummyCell(false), dummyCell(false)],
    ];
    expect(evaluateBoardState(emptyGrid).completedLines).toBe(0);
    expect(evaluateBoardState(emptyGrid).isFullyClaimed).toBe(false);

    // Diagonal filled: (0,0), (1,1), (2,2)
    const diagGrid = [
      [dummyCell(true), dummyCell(false), dummyCell(false)],
      [dummyCell(false), dummyCell(true), dummyCell(false)],
      [dummyCell(false), dummyCell(false), dummyCell(true)],
    ];
    expect(evaluateBoardState(diagGrid).completedLines).toBe(1);

    // Fully claimed grid (all 9 cells)
    const fullGrid = [
      [dummyCell(true), dummyCell(true), dummyCell(true)],
      [dummyCell(true), dummyCell(true), dummyCell(true)],
      [dummyCell(true), dummyCell(true), dummyCell(true)],
    ];
    const fullEval = evaluateBoardState(fullGrid);
    expect(fullEval.completedLines).toBe(8); // 3 rows + 3 cols + 2 diagonals
    expect(fullEval.isFullyClaimed).toBe(true);
    expect(fullEval.claimedCount).toBe(9);
  });
});
