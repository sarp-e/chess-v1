import { useRef, useEffect, useState } from 'react'
import type { GameStatus, CapturedPieces } from '../../hooks/useChessGame'
import type { Bot, AssistLevel } from '../../types'
import { useI18n } from '../../i18n/I18nContext'
import { formatMoveHistory, getMaterialScore, pieceSymbol } from '../../utils/chess'

type HintState = 'none' | 'loading' | 'ready'

interface GamePanelProps {
  status: GameStatus
  moveHistory: string[]
  capturedPieces: CapturedPieces
  selectedBot: Bot
  isGameOver: boolean
  onNewGame: () => void
  onUndo: () => void
  onFlip: () => void
  onResign: () => void
  canUndo: boolean
  assistLevel: AssistLevel
  hintState: HintState
  onShowHint: () => void
  onShowAnswer: () => void
  canHint: boolean
}

export default function GamePanel({
  status, moveHistory, capturedPieces, selectedBot, isGameOver,
  onNewGame, onUndo, onFlip, onResign, canUndo,
  assistLevel, hintState, onShowHint, onShowAnswer, canHint,
}: GamePanelProps) {
  const { t } = useI18n()
  const assisted = assistLevel === 'assisted'
  const moveListRef = useRef<HTMLDivElement>(null)
  const [resignConfirming, setResignConfirming] = useState(false)
  const pairs = formatMoveHistory(moveHistory)
  const score = getMaterialScore(capturedPieces.w, capturedPieces.b)

  useEffect(() => {
    if (moveListRef.current) {
      moveListRef.current.scrollTop = moveListRef.current.scrollHeight
    }
  }, [moveHistory])

  return (
    <div className="flex flex-col gap-4">
      {/* Bot info */}
      <div className="bg-[var(--panel-alt)] rounded-lg p-3 flex items-center gap-3">
        <span className="text-3xl">{selectedBot.avatar}</span>
        <div>
          <div className="text-[var(--text-primary)] font-medium">{selectedBot.name}</div>
          <div className="text-[var(--text-muted)] text-xs">{t('bot.elo', { n: selectedBot.elo })}</div>
        </div>
      </div>

      {/* Status */}
      <div className={`rounded-lg p-3 text-center font-medium text-sm ${
        status === 'thinking' ? 'bg-[var(--warning-soft)] text-[var(--warning)]' :
        status === 'checkmate' || status === 'stalemate' || status === 'draw' || status === 'resigned'
          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
          : 'bg-[var(--panel-alt)] text-[var(--text-secondary)]'
      }`}>
        {t(`game.status.${status}`)}
        {status === 'thinking' && (
          <span className="ml-2 inline-flex gap-0.5">
            <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
            <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
            <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onNewGame}
          className="flex-1 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors"
        >
          {t('game.newGame')}
        </button>
        {assisted && (
          <button
            onClick={onUndo}
            disabled={!canUndo || isGameOver}
            className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] text-sm font-medium rounded-lg transition-colors"
          >
            {t('game.undo')}
          </button>
        )}
        <button
          onClick={onFlip}
          className="px-3 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-primary)] text-sm rounded-lg transition-colors"
          title={t('game.flipBoard')}
          aria-label={t('game.flipBoard')}
        >
          ⇅
        </button>
      </div>

      {/* Hint (assisted play only) */}
      {assisted && (
        hintState === 'ready' ? (
          <button
            onClick={onShowAnswer}
            className="w-full py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
          >
            {t('game.showAnswer')}
          </button>
        ) : (
          <button
            onClick={onShowHint}
            disabled={!canHint || hintState === 'loading'}
            className="w-full py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
          >
            {hintState === 'loading' ? t('game.status.thinking') : t('game.showHint')}
          </button>
        )
      )}

      {/* Resign */}
      {status === 'playing' && (
        resignConfirming ? (
          <div className="bg-[var(--panel-alt)] rounded-lg p-3 space-y-2">
            <p className="text-[var(--text-primary)] text-sm text-center">{t('game.resignConfirm')}</p>
            <div className="flex gap-2">
              <button
                onClick={() => { onResign(); setResignConfirming(false) }}
                className="flex-1 py-1.5 bg-[var(--danger)] hover:opacity-90 text-white text-sm rounded-lg transition-colors"
              >
                {t('game.resignYes')}
              </button>
              <button
                onClick={() => setResignConfirming(false)}
                className="flex-1 py-1.5 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
              >
                {t('game.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setResignConfirming(true)}
            className="w-full py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--danger)] text-sm font-medium rounded-lg transition-colors"
          >
            {t('game.resign')}
          </button>
        )
      )}

      {/* Captured pieces */}
      {(capturedPieces.w.length > 0 || capturedPieces.b.length > 0) && (
        <div className="bg-[var(--panel-alt)] rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[var(--text-muted)] text-xs w-24 shrink-0">{t('game.youTook')}</span>
            <span className="text-[var(--text-primary)] text-sm">
              {capturedPieces.w.map(p => pieceSymbol(p)).join(' ')}
            </span>
            {score > 0 && <span className="text-[var(--success)] text-xs ml-auto">+{score}</span>}
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[var(--text-muted)] text-xs w-24 shrink-0">{t('game.botTook')}</span>
            <span className="text-[var(--text-primary)] text-sm">
              {capturedPieces.b.map(p => pieceSymbol(p)).join(' ')}
            </span>
            {score < 0 && <span className="text-[var(--danger)] text-xs ml-auto">{score}</span>}
          </div>
        </div>
      )}

      {/* Move history */}
      {moveHistory.length > 0 && (
        <div className="bg-[var(--panel-alt)] rounded-lg p-3">
          <div className="text-[var(--text-muted)] text-xs mb-2">{t('game.moveHistory')}</div>
          <div ref={moveListRef} dir="ltr" className="max-h-40 overflow-y-auto space-y-0.5">
            {pairs.map(({ moveNumber, white, black }) => (
              <div key={moveNumber} className="flex gap-2 text-sm">
                <span className="text-[var(--text-muted)] w-6 text-right">{moveNumber}.</span>
                <span className="text-[var(--text-primary)] w-14">{white}</span>
                {black && <span className="text-[var(--text-secondary)]">{black}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
