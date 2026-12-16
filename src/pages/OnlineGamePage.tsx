import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useOnlineGame } from '../hooks/useOnlineGame'
import { useWallet } from '../context/WalletContext'
import { useI18n } from '../i18n/I18nContext'
import ChessBoard from '../components/Board/ChessBoard'

function StatusBanner({ label, sub }: { label: string; sub?: string }) {
  return (
    <div className="bg-[var(--panel-alt)] rounded-xl p-4 text-center">
      <div className="text-[var(--text-primary)] font-semibold">{label}</div>
      {sub && <div className="text-[var(--text-secondary)] text-sm mt-1">{sub}</div>}
    </div>
  )
}

// A rematch navigates to a new gameId on this same route. Keying by gameId
// remounts the game, so no state (draw/rematch offers, award flag, the old
// game's finished status) carries over from the previous game.
export default function OnlineGamePage() {
  const { gameId } = useParams<{ gameId: string }>()
  return <OnlineGame key={gameId} gameId={gameId} />
}

function OnlineGame({ gameId }: { gameId: string | undefined }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const { user } = useAuth()
  const { awardOnlineWin } = useWallet()
  const [copied, setCopied] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)
  const [confirming, setConfirming] = useState<'draw' | 'resign' | null>(null)
  const [tokensEarned, setTokensEarned] = useState<number | null>(null)
  const awardedRef = useRef(false)

  const {
    fen, moves, status, result, myColor, isMyTurn, lastMove,
    drawOfferPending, incomingDrawOffer, rematchGameId, rematchOfferPending, incomingRematchOffer, rematchCreating, code,
    makeMove, resign, offerDraw, acceptDraw, declineDraw, offerRematch, acceptRematch, declineRematch,
  } = useOnlineGame(gameId ?? '', user!.id)

  useEffect(() => {
    if (rematchGameId) navigate(`/play/online/${rematchGameId}`)
  }, [rematchGameId, navigate])

  useEffect(() => {
    if (status === 'finished' && result === myColor && gameId && !awardedRef.current) {
      awardedRef.current = true
      awardOnlineWin(gameId).then(amount => { if (amount > 0) setTokensEarned(amount) })
    }
  }, [status, result, myColor, gameId, awardOnlineWin])

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyCode = () => {
    if (!code) return
    navigator.clipboard.writeText(code)
    setCodeCopied(true)
    setTimeout(() => setCodeCopied(false), 2000)
  }

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-56px)]">
        <div className="text-[var(--text-muted)] text-sm">{t('online.loading')}</div>
      </div>
    )
  }

  if (status === 'full') {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-56px)]">
        <div className="text-center space-y-2">
          <p className="text-[var(--danger)] font-medium">{t('online.couldNotJoin')}</p>
          <p className="text-[var(--text-secondary)] text-sm">{t('online.full')}</p>
          <button onClick={() => navigate('/play/online')} className="text-[var(--accent)] underline text-sm block mt-3 mx-auto">
            {t('online.backToLobby')}
          </button>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-56px)]">
        <div className="text-center space-y-2">
          <p className="text-[var(--danger)] font-medium">{t('online.couldNotLoad')}</p>
          <p className="text-[var(--text-secondary)] text-sm">{t('online.loadErrorDesc')}</p>
          <button onClick={() => navigate('/play/online')} className="text-[var(--accent)] underline text-sm block mt-3 mx-auto">
            {t('online.backToLobby')}
          </button>
        </div>
      </div>
    )
  }

  const resultLabel = (() => {
    if (status !== 'finished' || !result) return null
    if (result === 'draw') return t('online.draw')
    const winner = result === 'white' ? t('online.whiteWins') : t('online.blackWins')
    const isMe = result === myColor
    return `${winner} — ${isMe ? t('online.youWon') : t('online.youLost')}`
  })()

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-4 lg:p-6 min-h-[calc(100vh-56px)]">
      {/* Board */}
      <div className="flex-1 flex items-center justify-center">
        <ChessBoard
          fen={fen}
          onMove={(from, to) => { makeMove(from, to); return true }}
          orientation={myColor ?? 'white'}
          disabled={!isMyTurn}
          lastMove={lastMove}
          playerColor={myColor === 'white' ? 'w' : myColor === 'black' ? 'b' : undefined}
        />
      </div>

      {/* Panel */}
      <div className="w-full lg:w-72 xl:w-80 flex flex-col gap-4">

        {/* Waiting for opponent */}
        {status === 'waiting' && (
          <div className="bg-[var(--panel-alt)] rounded-xl p-4 space-y-3">
            <div className="text-[var(--text-primary)] font-semibold text-center">{t('online.waitingForOpponent')}</div>
            <p className="text-[var(--text-secondary)] text-sm text-center">{t('online.shareLink')}</p>
            <button
              onClick={handleCopyLink}
              className="w-full py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors"
            >
              {copied ? t('online.copied') : t('online.copyLink')}
            </button>
            {code && (
              <>
                <p className="text-[var(--text-secondary)] text-sm text-center">{t('online.shareCode')}</p>
                <div className="text-center text-3xl font-mono font-bold tracking-widest text-[var(--text-primary)]">{code}</div>
                <button
                  onClick={handleCopyCode}
                  className="w-full py-2 bg-[var(--panel)] hover:bg-[var(--border)] border border-[var(--border)] text-[var(--text-primary)] text-sm font-medium rounded-lg transition-colors"
                >
                  {codeCopied ? t('online.copied') : t('online.copyCode')}
                </button>
              </>
            )}
            <div className="flex items-center justify-center gap-2 text-[var(--text-muted)] text-xs">
              <span className="inline-block w-3 h-3 border-2 border-[var(--text-muted)] border-t-transparent rounded-full animate-spin" />
              {t('online.waiting')}
            </div>
          </div>
        )}

        {/* Active game info */}
        {status === 'active' && (
          <StatusBanner
            label={isMyTurn ? t('online.yourTurn') : t('online.opponentsTurn')}
            sub={myColor ? t(myColor === 'white' ? 'online.youAreWhite' : 'online.youAreBlack') : undefined}
          />
        )}

        {/* Incoming draw offer */}
        {incomingDrawOffer && (
          <div className="bg-[var(--panel-alt)] rounded-xl p-4 space-y-3">
            <p className="text-[var(--text-primary)] text-sm text-center font-medium">{t('online.opponentOffersDraw')}</p>
            <div className="flex gap-2">
              <button
                onClick={acceptDraw}
                className="flex-1 py-2 bg-[var(--success)] hover:opacity-90 text-white text-sm rounded-lg transition-colors"
              >
                {t('online.accept')}
              </button>
              <button
                onClick={declineDraw}
                className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
              >
                {t('online.decline')}
              </button>
            </div>
          </div>
        )}

        {/* Game over */}
        {status === 'finished' && resultLabel && (
          <StatusBanner
            label={resultLabel}
            sub={tokensEarned !== null ? t('play.tokensEarned', { n: tokensEarned }) : undefined}
          />
        )}

        {/* Active game actions */}
        {status === 'active' && (
          confirming ? (
            <div className="bg-[var(--panel-alt)] rounded-xl p-4 space-y-3">
              <p className="text-[var(--text-primary)] text-sm text-center">
                {confirming === 'resign' ? t('online.confirmResign') : t('online.confirmDraw')}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (confirming === 'resign') resign()
                    else offerDraw()
                    setConfirming(null)
                  }}
                  className={`flex-1 py-2 text-white text-sm rounded-lg transition-colors ${
                    confirming === 'resign'
                      ? 'bg-[var(--danger)] hover:opacity-90'
                      : 'bg-[var(--success)] hover:opacity-90'
                  }`}
                >
                  {t('online.yes')}
                </button>
                <button
                  onClick={() => setConfirming(null)}
                  className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
                >
                  {t('online.cancel')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setConfirming('draw')}
                disabled={drawOfferPending || incomingDrawOffer}
                className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {drawOfferPending ? t('online.drawOffered') : t('online.drawButton')}
              </button>
              <button
                onClick={() => setConfirming('resign')}
                className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--danger)] text-sm rounded-lg transition-colors"
              >
                {t('online.resign')}
              </button>
            </div>
          )
        )}

        {/* Incoming rematch offer */}
        {status === 'finished' && incomingRematchOffer && (
          <div className="bg-[var(--panel-alt)] rounded-xl p-4 space-y-3">
            <p className="text-[var(--text-primary)] text-sm text-center font-medium">{t('online.opponentWantsRematch')}</p>
            <div className="flex gap-2">
              <button
                onClick={acceptRematch}
                disabled={rematchCreating}
                className="flex-1 py-2 bg-[var(--success)] hover:opacity-90 text-white text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('online.accept')}
              </button>
              <button
                onClick={declineRematch}
                className="flex-1 py-2 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] text-sm rounded-lg transition-colors"
              >
                {t('online.decline')}
              </button>
            </div>
          </div>
        )}

        {/* Post-game actions */}
        {status === 'finished' && (
          <div className="flex flex-col gap-2">
            <button
              onClick={offerRematch}
              disabled={rematchOfferPending}
              className="w-full py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {rematchOfferPending ? t('online.rematchOffered') : t('online.rematch')}
            </button>
            <button
              onClick={() => navigate('/review', { state: { uciMoves: moves, playerColor: myColor ?? 'white' } })}
              className="w-full py-2.5 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-primary)] font-medium rounded-lg transition-colors"
            >
              {t('online.reviewGame')}
            </button>
            <button
              onClick={() => navigate('/play/online')}
              className="w-full py-2.5 bg-[var(--panel-alt)] hover:bg-[var(--border)] text-[var(--text-secondary)] font-medium rounded-lg transition-colors"
            >
              {t('online.backToLobby')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
