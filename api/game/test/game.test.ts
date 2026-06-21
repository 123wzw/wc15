import { GameEngine } from '../GameEngine';
import { SecurityValidator } from '../SecurityValidator';
import { GameInstance } from '../GameInstance';
import { PieceType, GameState } from '../../../shared/types';
import assert from 'assert';

console.log('=== 暗棋游戏核心逻辑测试 ===\n');

function testPieceCreation() {
  console.log('1. 测试棋子创建...');
  const redPieces = GameEngine.createPieces('red');
  const bluePieces = GameEngine.createPieces('blue');
  
  assert.strictEqual(redPieces.length, 12, '红方应该有12个棋子');
  assert.strictEqual(bluePieces.length, 12, '蓝方应该有12个棋子');
  
  const counts: Record<string, number> = {};
  for (const type of Object.values(PieceType)) {
    counts[type] = redPieces.filter(p => p.type === type).length;
  }
  
  assert.strictEqual(counts[PieceType.COMMANDER], 1, '司令应该有1个');
  assert.strictEqual(counts[PieceType.GENERAL], 1, '军长应该有1个');
  assert.strictEqual(counts[PieceType.DIVISION], 1, '师长应该有1个');
  assert.strictEqual(counts[PieceType.ENGINEER], 1, '工兵应该有1个');
  assert.strictEqual(counts[PieceType.BOMB], 1, '炸弹应该有1个');
  assert.strictEqual(counts[PieceType.MINE], 1, '地雷应该有1个');
  assert.strictEqual(counts[PieceType.FLAG], 1, '军旗应该有1个');
  
  console.log('   ✓ 棋子创建测试通过');
}

function testBoardSetup() {
  console.log('\n2. 测试棋盘布阵...');
  const board = GameEngine.setupBoard();
  
  assert.strictEqual(board.length, 5, '棋盘应该有5行');
  assert.strictEqual(board[0].length, 5, '棋盘应该有5列');
  
  let pieceCount = 0;
  const positions = new Set<string>();
  
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const piece = board[row][col].piece;
      if (piece) {
        assert.strictEqual(piece.revealed, false, '棋子初始应该是盖着的');
        pieceCount++;
        positions.add(piece.id);
      }
    }
  }
  
  assert.ok(pieceCount <= 25, '棋盘最多有25个棋子');
  assert.ok(positions.size <= 25, '所有棋子ID应该唯一');
  
  console.log('   ✓ 棋盘布阵测试通过');
}

function testCombatResolution() {
  console.log('\n3. 测试战斗规则...');
  
  const createPiece = (type: PieceType, owner: 'red' | 'blue') => ({
    id: 'test',
    type,
    owner,
    revealed: true,
    rank: type === PieceType.BOMB || type === PieceType.MINE || type === PieceType.FLAG ? 0 : 1,
  });

  const commander = createPiece(PieceType.COMMANDER, 'red');
  const engineer = createPiece(PieceType.ENGINEER, 'red');
  const mine = createPiece(PieceType.MINE, 'blue');
  const bomb = createPiece(PieceType.BOMB, 'blue');
  const flag = createPiece(PieceType.FLAG, 'blue');
  const general = createPiece(PieceType.GENERAL, 'blue');

  commander.rank = 1;
  engineer.rank = 9;
  general.rank = 2;

  let result = GameEngine.resolveCombat(commander, general);
  assert.ok(result.attackerWins, '司令应该能吃军长');
  assert.ok(!result.bothDie, '不应该同归于尽');
  
  result = GameEngine.resolveCombat(engineer, mine);
  assert.ok(result.attackerWins, '工兵应该能吃地雷');
  assert.ok(!result.bothDie, '不应该同归于尽');
  
  result = GameEngine.resolveCombat(commander, mine);
  assert.ok(!result.attackerWins, '司令不应该能吃地雷');
  assert.ok(result.bothDie, '应该同归于尽');
  
  result = GameEngine.resolveCombat(commander, bomb);
  assert.ok(!result.attackerWins, '遇到炸弹攻击方不应该赢');
  assert.ok(result.bothDie, '遇到炸弹应该同归于尽');
  
  result = GameEngine.resolveCombat(engineer, bomb);
  assert.ok(result.bothDie, '工兵遇炸弹应该同归于尽');
  
  result = GameEngine.resolveCombat(commander, flag);
  assert.ok(result.attackerWins, '应该能吃军旗');
  assert.ok(!result.bothDie, '吃军旗不应该同归于尽');
  
  result = GameEngine.resolveCombat(commander, { ...commander, owner: 'blue' });
  assert.ok(result.bothDie, '相同等级应该同归于尽');
  
  console.log('   ✓ 战斗规则测试通过');
}

function testAdjacency() {
  console.log('\n4. 测试相邻判定...');
  
  assert.ok(GameEngine.isAdjacent({row: 0, col: 0}, {row: 0, col: 1}), '水平相邻');
  assert.ok(GameEngine.isAdjacent({row: 2, col: 2}, {row: 1, col: 2}), '垂直相邻');
  assert.ok(!GameEngine.isAdjacent({row: 0, col: 0}, {row: 1, col: 1}), '对角线不相邻');
  assert.ok(!GameEngine.isAdjacent({row: 0, col: 0}, {row: 0, col: 2}), '隔一格不相邻');
  
  console.log('   ✓ 相邻判定测试通过');
}

function testGameOver() {
  console.log('\n5. 测试游戏结束判定...');
  
  const board = GameEngine.setupBoard();
  const state: GameState = {
    roomId: 'TEST',
    players: [],
    board,
    currentTurn: 'red',
    status: 'playing',
    selectedCell: null,
    moveHistory: [],
    capturedPieces: { red: [], blue: [] },
  };

  let blueFlagRow = -1, blueFlagCol = -1;
  let redFlagRow = -1, redFlagCol = -1;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const piece = state.board[row][col].piece;
      if (piece && piece.type === PieceType.FLAG) {
        console.log(`   FLAG at (${row},${col}): owner=${piece.owner}, revealed=${piece.revealed}, type=${piece.type}`);
        if (piece.owner === 'blue') { blueFlagRow = row; blueFlagCol = col; }
        if (piece.owner === 'red') { redFlagRow = row; redFlagCol = col; }
      }
    }
  }

  assert.ok(blueFlagRow >= 0, '棋盘上应该有蓝方军旗');
  assert.ok(redFlagRow >= 0, '棋盘上应该有红方军旗');

  console.log(`   移除蓝方军旗于 (${blueFlagRow},${blueFlagCol})`);
  state.board[blueFlagRow][blueFlagCol].piece = null;

  const result = GameEngine.checkGameOver(state);
  console.log(`   checkGameOver result: isOver=${result.isOver}, winner=${result.winner}, reason=${result.reason}`);
  
  assert.ok(result.isOver, '蓝方军旗被吃应该游戏结束');
  assert.strictEqual(result.winner, 'red', '红方应该获胜');
  assert.strictEqual(result.reason, '军旗被吃', '胜利原因应该是军旗被吃');
  
  console.log('   ✓ 游戏结束判定测试通过');
}

try {
  testPieceCreation();
  testBoardSetup();
  testCombatResolution();
  testAdjacency();
  testGameOver();
  
  console.log('\n=== 所有测试通过！ ===');
} catch (error) {
  console.error('\n测试失败:', error);
  process.exit(1);
}
