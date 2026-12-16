import { useState, useCallback, useEffect, useRef } from 'react'
import { Chess } from 'chess.js'
import ChessBoard from '../components/Board/ChessBoard'
import { usePuzzles } from '../hooks/usePuzzles'
import { PUZZLES } from '../data/puzzles'
import { useI18n } from '../i18n/I18nContext'
import type { TKey } from '../i18n'

type PuzzleState = 'idle' | 'playing' | 'correct' | 'incorrect' | 'complete' | 'showing-solution'

export default function PuzzlesPage() {
  const { t, dataText } = useI18n()
  const {
    currentPuzzle, currentIndex, dailyIndex, progress,
    markCompleted, goToDaily, goToNext, goToPrev, goToIndex,
  } = usePuzzles()

  const [fen, setFen] = useState(currentPuzzle.fen)
  const [moveIndex, setMoveIndex] = useState(0)
  const [puzzleState, setPuzzleState] = useState<PuzzleState>('idle')
  const [hintUsed, setHintUsed] = useState(false)
  const [hintSquare, setHintSquare] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<TKey | ''>('')
  // Pending opponent replies / solution playback / incorrect-move resets. Cleared
  // on reset so they can't write the previous puzzle's position onto the next one.
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const resetPuzzle = useCallback(() => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
    setFen(currentPuzzle.fen)
    setMoveIndex(0)
    setPuzzleState('idle')
    setHintUsed(false)
    setHintSquare(null)
    setFeedback('')
  }, [currentPuzzle])

  useEffect(() => { resetPuzzle() }, [currentPuzzle])

  const playOpponentMove = useCallback((game: Chess, solutionMoveIndex: number) => {
    const oppMove = currentPuzzle.solution[solutionMoveIndex]
    if (!oppMove) return
    timersRef.current.push(setTimeout(() => {
      const from = oppMove.slice(0, 2)
      const to = oppMove.slice(2, 4)
      const promotion = oppMove.length > 4 ? oppMove[4] : 'q'
      try {
        game.move({ from, to, promotion })
        setFen(game.fen())
        setMoveIndex(solutionMoveIndex + 1)
        setPuzzleState('playing')
      } catch {
        // move may be invalid in seeded data
      }
    }, 400))
  }, [currentPuzzle])

  // Shared by a correctly-played move and by "Show Answer" auto-playing the move for you.
  const advanceAfterCorrectMove = useCallback((game: Chess) => {
    setFen(game.fen())
    setHintSquare(null)
    const nextPlayerMoveIndex = moveIndex + 2
    const solutionDone = nextPlayerMoveIndex >= currentPuzzle.solution.length

    if (solutionDone || moveIndex + 1 >= currentPuzzle.solution.length) {
      setPuzzleState('complete')
      setFeedback('puzzles.complete')
      markCompleted(currentPuzzle.id, hintUsed, false)
    } else {
      setPuzzleState('correct')
      setFeedback('puzzles.correct')
      playOpponentMove(game, moveIndex + 1)
      setMoveIndex(nextPlayerMoveIndex)
    }
  }, [moveIndex, currentPuzzle, hintUsed, markCompleted, playOpponentMove])

  const handleMove = useCallback((from: string, to: string): boolean => {
    if (puzzleState === 'complete' || puzzleState === 'showing-solution') return false
    if (puzzleState === 'idle') setPuzzleState('playing')

    const expectedUCI = currentPuzzle.solution[moveIndex]
    const playedUCI = `${from}${to}`

    const game = new Chess(fen)
    try {
      game.move({ from, to, promotion: 'q' })
    } catch {
      return false
    }

    const isCorrect = playedUCI === expectedUCI || playedUCI === expectedUCI.slice(0, 4)

    if (isCorrect) {
      advanceAfterCorrectMove(game)
    } else {
      setPuzzleState('incorrect')
      setFeedback('puzzles.incorrect')
      timersRef.current.push(setTimeout(() => {
        setFen(fen)
        setPuzzleState('playing')
      }, 800))
      return false
    }

    return isCorrect
  }, [puzzleState, moveIndex, fen, currentPuzzle, advanceAfterCorrectMove])

  // Hint, stage 1: highlight the piece that should move.
  const handleShowHint = useCallback(() => {
    if (puzzleState === 'idle') setPuzzleState('playing')
    setHintUsed(true)
    setHintSquare(currentPuzzle.solution[moveIndex].slice(0, 2))
  }, [puzzleState, currentPuzzle, moveIndex])

  // Hint, stage 2 (only reachable after stage 1): play the move for the user.
  const handleShowAnswer = useCallback(() => {
    const expectedUCI = currentPuzzle.solution[moveIndex]
    const game = new Chess(fen)
    try {
      game.move({
        from: expectedUCI.slice(0, 2),
        to: expectedUCI.slice(2, 4),
        promotion: expectedUCI.length > 4 ? expectedUCI[4] : 'q',
      })
    } catch {
      return
    }
    advanceAfterCorrectMove(game)
  }, [currentPuzzle, moveIndex, fen, advanceAfterCorrectMove])

  const showSolution = useCallback(() => {
    setPuzzleState('showing-solution')
    markCompleted(currentPuzzle.id, hintUsed, true)
    const game = new Chess(fen)
    let i = moveIndex
    const interval = setInterval(() => {
      if (i >= currentPuzzle.solution.length) {
        clearInterval(interval)
        return
      }
      const move = currentPuzzle.solution[i]
      const from = move.slice(0, 2)
      const to = move.slice(2, 4)
      const promotion = move.length > 4 ? move[4] : 'q'
      try {
        game.move({ from, to, promotion })
        setFen(game.fen())
      } catch { clearInterval(interval) }
      i++
    }, 600)
    timersRef.current.push(interval)
  }, [fen, moveIndex, currentPuzzle, hintUsed, markCompleted])

  const stars = '★'.repeat(currentPuzzle.difficulty) + '☆'.repeat(5 - currentPuzzle.difficulty)
  const prog = progress[currentPuzzle.id]
  const isCompleted = prog?.completed
  const isDailyPuzzle = currentIndex === dailyIndex
  // An incorrect-move reset or opponent reply is pending; acting now would race it.
  const transient = puzzleState === 'incorrect' || puzzleState === 'correct'

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-4 lg:p-6 min-h-[calc(100vh-56px)]">
      {/* Board */}
      <div className="flex-1 flex items-center justify-center">
        <ChessBoard
          fen={fen}
          onMove={handleMove}
          orientation={currentPuzzle.playerColor === 'w' ? 'white' : 'black'}
          disabled={puzzleState === 'complete' || puzzleState === 'showing-solution' || puzzleState === 'incorrect' || puzzleState === 'correct'}
          hintSquare={hintSquare}
        />
      </div>

      {/* Panel */}
      <div className="w-full lg:w-72 xl:w-80 space-y-3">
        {/* Header */}
        <div className="bg-[var(--panel-alt)] rounded-xl p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                {isDailyPuzzle && (
                  <span className="text-xs bg-[var(--accent)] text-white px-2 py-0.5 rounded-full">{t('puzzles.daily')}</span>
                )}
                {isCompleted && (
                  <span className="text-xs bg-[var(--success)] text-white px-2 py-0.5 rounded-full">{t('puzzles.done')}</span>
                )}
              </div>
              <h2 className="text-[var(--text-primary)] font-semibold">{dataText(`puzzle.${currentPuzzle.id}.title`, currentPuzzle.title)}</h2>
              <div className="text-[var(--warning)] text-sm mt-0.5">{stars}</div>
            </div>
            <span className="text-xs bg-[var(--panel)] text-[var(--text-secondary)] px-2 py-1 rounded">
              {dataText(`puzzle.theme.${currentPuzzle.theme}`, currentPuzzle.theme.replace(/-/g, ' '))}
            </span>
          </div>
          <p className="text-[var(--text-secondary)] text-xs">
            {currentPuzzle.playerColor === 'w' ? t('puzzles.whiteToMove') : t('puzzles.blackToMove')}
          </p>
        </div>

        {/* Status */}
        {feedback && (
          <div className={`rounded-lg p-3 text-sm text-center font-medium ${
            puzzleState === 'complete' ? 'bg-[var(--success-soft)] text-[var(--success)]' :
            puzzleState === 'correct'  ? 'bg-[var(--success-soft)] text-[var(--success)]' :
            puzzleState === 'incorrect' ? 'bg-[var(--danger-soft)] text-[var(--danger)]' :
            'bg-[var(--panel-alt)] text-[var(--text-secondary)]'
          }`}>
            {t(feedback)}
          </div>
        )}

        {/* Hint */}
        {!hintSquare ? (
          <button
            onClick={handleShowHint}
            disabled={puzzleState === 'complete' || puzzleState === 'showing-solution' || transient}
            className="w-full py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] disabled:opacity-40 text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
          >
            {t('puzzles.showHint')}
          </button>
        ) : (
          <button
            onClick={handleShowAnswer}
            disabled={puzzleState === 'complete' || puzzleState === 'showing-solution' || transient}
            className="w-full py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] disabled:opacity-40 text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
          >
            {t('puzzles.showAnswer')}
          </button>
        )}

        {/* Give up */}
        {puzzleState !== 'complete' && puzzleState !== 'showing-solution' && (
          <button
            onClick={showSolution}
            disabled={transient}
            className="w-full py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] disabled:opacity-40 text-[var(--text-muted)] text-sm rounded-lg transition-colors"
          >
            {t('puzzles.showSolution')}
          </button>
        )}

        {/* Navigation */}
        <div className="flex gap-2">
          <button onClick={goToPrev} className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors">
            {t('puzzles.prev')}
          </button>
          <button onClick={goToDaily} className="px-3 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-xs rounded-lg transition-colors whitespace-nowrap">
            {t('puzzles.today')}
          </button>
          <button onClick={goToNext} className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors">
            {t('puzzles.next')}
          </button>
        </div>

        {/* Puzzle list */}
        <div className="bg-[var(--panel-alt)] rounded-xl p-3">
          <div className="text-[var(--text-muted)] text-xs mb-2">{t('puzzles.all')}</div>
          <div className="grid grid-cols-5 gap-1 max-h-64 overflow-y-auto">
            {PUZZLES.map((p, i) => {
              const pProg = progress[p.id]
              return (
                <button
                  key={p.id}
                  onClick={() => goToIndex(i)}
                  className={`aspect-square rounded text-xs font-medium transition-colors ${
                    i === currentIndex      ? 'bg-[var(--accent)] text-white' :
                    pProg?.completed        ? 'bg-[var(--success-soft)] text-[var(--success)]' :
                    pProg?.gaveUp           ? 'bg-[var(--danger-soft)] text-[var(--danger)]' :
                    'bg-[var(--panel)] text-[var(--text-secondary)] hover:bg-[var(--border)]'
                  }`}
                  title={dataText(`puzzle.${p.id}.title`, p.title)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
