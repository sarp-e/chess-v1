import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'
import { useAuth } from '../../context/AuthContext'
import { useProfile } from '../../context/ProfileContext'
import { useWallet } from '../../context/WalletContext'
import { useI18n } from '../../i18n/I18nContext'
import { AVAILABLE_LANGUAGES, LANGUAGES, isAvailable, type LangCode } from '../../i18n'
import { ANIMATED_PIECES_ITEM_ID, isFreeItem, shopItemFor, shopItemsOfType } from '../../data/shop'
import type { BackgroundId, ColorTheme } from '../../types'

const USERNAME_PATTERN = /^[A-Za-z0-9_]+( [A-Za-z0-9_]+)*$/

const THEMES: { id: ColorTheme; light: string; dark: string }[] = [
  { id: 'walnut',              light: '#f0d9b5', dark: '#b58863' },
  { id: 'slate-mono',         light: '#eaeaea', dark: '#9a9a9a' },
  { id: 'championship-green', light: '#eeeed2', dark: '#6f9a4c' },
  { id: 'forest',             light: '#e5dcc3', dark: '#7c8f5a' },
  { id: 'ocean',              light: '#e2eef0', dark: '#4d8a97' },
]

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { settings, updateSettings } = useSettings()
  const { t, shopText } = useI18n()
  const { user, signOut } = useAuth()
  const { username, setUsername } = useProfile()
  const { tokensLabel, isUnlocked } = useWallet()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [usernameOpen, setUsernameOpen] = useState(false)
  const [usernameInput, setUsernameInput] = useState('')
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [savingUsername, setSavingUsername] = useState(false)

  // Settings only *switches between* things you already own. Anything locked
  // sends you to the shop, which is the one place purchases happen.
  const isItemLocked = (type: 'pieceSet' | 'colorTheme' | 'background', value: string) => {
    if (isFreeItem(type, value)) return false
    const item = shopItemFor(type, value)
    return !!item && !isUnlocked(item.id)
  }

  const handleSelectCustomization = (type: 'pieceSet' | 'colorTheme' | 'background', value: string) => {
    if (isItemLocked(type, value)) {
      setSettingsOpen(false)
      navigate('/shop')
      return
    }
    if (type === 'pieceSet') updateSettings({ pieceSet: value as typeof settings.pieceSet, ...(value !== 'cburnett' && { animatedPieces: false }) })
    else if (type === 'colorTheme') updateSettings({ colorTheme: value as ColorTheme })
    else updateSettings({ background: value as BackgroundId })
  }

  const openUsernameEditor = () => {
    setUsernameInput(username ?? '')
    setUsernameError(null)
    setUsernameOpen(true)
  }

  const handleSaveUsername = async () => {
    const trimmed = usernameInput.trim()
    if (trimmed.length < 3 || trimmed.length > 20 || !USERNAME_PATTERN.test(trimmed)) {
      setUsernameError(t('username.invalid'))
      return
    }
    setSavingUsername(true)
    const { error } = await setUsername(trimmed)
    setSavingUsername(false)
    if (error) setUsernameError(error)
    else setUsernameOpen(false)
  }

  const themeLabel = (id: ColorTheme) => {
    const item = shopItemFor('colorTheme', id)
    return item ? shopText(item, 'label') : t('theme.walnut')
  }

  const navLink = (to: string, label: string, exact = false) => {
    const active = exact ? location.pathname === to : location.pathname.startsWith(to)
    return (
      <Link
        to={to}
        className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
          active
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--overlay)]'
        }`}
      >
        {label}
      </Link>
    )
  }

  return (
    <nav className="bg-[var(--panel)] border-b border-[var(--border)] px-4 py-3 flex items-center justify-between relative z-50">
      <div className="flex items-center gap-6">
        <Link to="/play" className="text-[var(--text-primary)] font-bold text-lg tracking-tight">
          ♟ Chess
        </Link>
        <div className="flex items-center gap-1">
          {navLink('/play', t('nav.play'), true)}
          {navLink('/play/online', t('nav.online'))}
          {navLink('/shop', t('nav.shop'))}
          {navLink('/puzzles', t('nav.puzzles'))}
          {navLink('/learn', t('nav.learn'))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <div className="relative flex items-center gap-2">
            <Link
              to="/shop"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors"
              title={t('nav.tokensTitle')}
            >
              🪙 {tokensLabel}
            </Link>
            <button
              onClick={openUsernameEditor}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs hidden sm:inline transition-colors"
            >
              {username ?? t('nav.setUsername')}
            </button>
            <button
              onClick={() => signOut().then(() => navigate('/play'))}
              className="px-3 py-1.5 rounded text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--overlay)] transition-colors"
            >
              {t('nav.signOut')}
            </button>

            {usernameOpen && (
              <>
                <div className="fixed inset-0" onClick={() => setUsernameOpen(false)} />
                <div className="absolute end-0 top-9 bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4 w-64 shadow-xl">
                  <h3 className="text-[var(--text-primary)] font-medium mb-3 text-sm">{t('username.title')}</h3>
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={e => setUsernameInput(e.target.value)}
                    placeholder={t('username.placeholder')}
                    className="w-full px-3 py-2 bg-[var(--panel-alt)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                  {usernameError && <p className="text-[var(--danger)] text-xs mt-2">{usernameError}</p>}
                  <button
                    onClick={handleSaveUsername}
                    disabled={savingUsername}
                    className="w-full mt-3 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                  >
                    {savingUsername ? t('username.saving') : t('username.save')}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          navLink('/login', t('nav.signIn'))
        )}

        <div className="relative">
          <button
            onClick={() => setSettingsOpen(o => !o)}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1.5 rounded hover:bg-[var(--overlay)] transition-colors"
            title={t('settings.title')}
            aria-label={t('settings.title')}
          >
            ⚙️
          </button>

          {settingsOpen && (
            <>
              <div className="fixed inset-0" onClick={() => setSettingsOpen(false)} />
              <div className="absolute end-0 top-9 bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4 w-64 shadow-xl max-h-[calc(100vh-4.5rem)] overflow-y-auto">
                <h3 className="text-[var(--text-primary)] font-medium mb-3 text-sm">{t('settings.title')}</h3>

                <div className="space-y-4">
                  {/* Language: Auto follows the device language */}
                  <div>
                    <label htmlFor="language-select" className="text-[var(--text-muted)] text-xs mb-1.5 block">{t('settings.language')}</label>
                    <select
                      id="language-select"
                      value={isAvailable(settings.language) ? settings.language : 'auto'}
                      onChange={e => updateSettings({ language: e.target.value as 'auto' | LangCode })}
                      className="w-full py-1 px-2 text-xs rounded bg-[var(--panel-alt)] text-[var(--text-secondary)] border border-[var(--border)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="auto">{t('settings.languageAuto')}</option>
                      {AVAILABLE_LANGUAGES.map(code => (
                        <option key={code} value={code}>{LANGUAGES[code].name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Theme swatches */}
                  <div>
                    <label className="text-[var(--text-muted)] text-xs mb-1.5 block">{t('settings.theme')}</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {THEMES.map(t => {
                        const item = shopItemFor('colorTheme', t.id)
                        const locked = item && !isFreeItem('colorTheme', t.id) && !isUnlocked(item.id)
                        const label = themeLabel(t.id)
                        return (
                          <button
                            key={t.id}
                            onClick={() => handleSelectCustomization('colorTheme', t.id)}
                            title={locked ? `${label} — ${item!.price} 🪙` : label}
                            className={`relative aspect-square rounded-md border-2 transition-colors ${
                              settings.colorTheme === t.id
                                ? 'border-[var(--accent)]'
                                : 'border-transparent hover:border-[var(--border)]'
                            }`}
                            style={{ background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)` }}
                          >
                            {locked && (
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] bg-black/40 rounded text-white">
                                🔒
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                    <div className="text-[var(--text-muted)] text-xs mt-1 text-center">
                      {themeLabel(settings.colorTheme)}
                    </div>
                  </div>

                  {/* Appearance: system / light / dark */}
                  <div>
                    <label className="text-[var(--text-muted)] text-xs mb-1.5 block">{t('settings.appearance')}</label>
                    <div className="flex gap-1">
                      {(['system', 'light', 'dark'] as const).map(mode => (
                        <button
                          key={mode}
                          onClick={() => updateSettings({ colorMode: mode })}
                          className={`flex-1 py-1 text-xs rounded transition-colors ${
                            settings.colorMode === mode
                              ? 'bg-[var(--accent)] text-white'
                              : 'bg-[var(--panel-alt)] text-[var(--text-secondary)] hover:bg-[var(--border)]'
                          }`}
                        >
                          {t(`settings.mode.${mode}`)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Piece set */}
                  <div>
                    <label className="text-[var(--text-muted)] text-xs mb-1.5 block">{t('settings.pieceSet')}</label>
                    <div className="grid grid-cols-2 gap-1">
                      {(['cburnett', 'modern', 'outlined', 'sculpted', 'glass', 'bauhaus', 'line'] as const).map(set => {
                        const item = shopItemFor('pieceSet', set)
                        const locked = item && !isFreeItem('pieceSet', set) && !isUnlocked(item.id)
                        return (
                          <button
                            key={set}
                            onClick={() => handleSelectCustomization('pieceSet', set)}
                            title={locked ? `${shopText(item!, 'label')} — ${item!.price} 🪙` : undefined}
                            className={`py-1 text-xs rounded capitalize truncate transition-colors ${
                              settings.pieceSet === set
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-[var(--panel-alt)] text-[var(--text-secondary)] hover:bg-[var(--border)]'
                            }`}
                          >
                            {item ? shopText(item, 'label') : set}{locked ? ` 🔒${item!.price}` : ''}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Background — switch between owned backgrounds; buy in the Shop */}
                  <div>
                    <label className="text-[var(--text-muted)] text-xs mb-1.5 block">{t('settings.background')}</label>
                    <select
                      value={settings.background.startsWith('custom:') ? '__custom' : settings.background}
                      onChange={e => {
                        if (e.target.value === '__shop') { setSettingsOpen(false); navigate('/shop'); return }
                        if (e.target.value === '__custom') return
                        handleSelectCustomization('background', e.target.value)
                      }}
                      className="w-full py-1 px-2 text-xs rounded bg-[var(--panel-alt)] text-[var(--text-secondary)] border border-[var(--border)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="none">{t('settings.backgroundNone')}</option>
                      {shopItemsOfType('background')
                        .filter(item => isUnlocked(item.id))
                        .map(item => (
                          <option key={item.id} value={item.value}>{shopText(item, 'label')}</option>
                        ))}
                      {settings.background.startsWith('custom:') && <option value="__custom">{t('settings.backgroundCustom')}</option>}
                      <option value="__shop">{t('settings.backgroundGetMore')}</option>
                    </select>
                  </div>

                  {/* Show legal moves */}
                  <div className="flex items-center justify-between">
                    <label className="text-[var(--text-muted)] text-xs">{t('settings.showLegalMoves')}</label>
                    <button
                      onClick={() => updateSettings({ showLegalMoves: !settings.showLegalMoves })}
                      className={`w-10 h-5 shrink-0 rounded-full transition-colors relative ${
                        settings.showLegalMoves ? 'bg-[var(--accent)]' : 'bg-[var(--panel-alt)]'
                      }`}
                    >
                      <span
                        className={`absolute left-0 top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                          settings.showLegalMoves ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Animated Pieces bundle — toggle once owned (or if already equipped, e.g. after sign-out); locked sends you to the Shop */}
                  <div className="flex items-center justify-between">
                    <label className="text-[var(--text-muted)] text-xs">{t('settings.animatedPieces')}</label>
                    {isUnlocked(ANIMATED_PIECES_ITEM_ID) || settings.animatedPieces ? (
                      <button
                        onClick={() => updateSettings(settings.animatedPieces ? { animatedPieces: false } : { animatedPieces: true, pieceSet: 'cburnett' })}
                        className={`w-10 h-5 shrink-0 rounded-full transition-colors relative ${
                          settings.animatedPieces ? 'bg-[var(--accent)]' : 'bg-[var(--panel-alt)]'
                        }`}
                      >
                        <span
                          className={`absolute left-0 top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                            settings.animatedPieces ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    ) : (
                      <button
                        onClick={() => { setSettingsOpen(false); navigate('/shop') }}
                        title={`${t('settings.animatedPieces')} — ${shopItemFor('animation', 'pieces')?.price} 🪙`}
                        className="px-2 py-0.5 text-xs rounded bg-[var(--panel-alt)] text-[var(--text-secondary)] hover:bg-[var(--border)] transition-colors"
                      >
                        🔒{shopItemFor('animation', 'pieces')?.price}
                      </button>
                    )}
                  </div>

                  {/* Allow premoves */}
                  <div className="flex items-center justify-between">
                    <label className="text-[var(--text-muted)] text-xs">{t('settings.allowPremoves')}</label>
                    <button
                      onClick={() => updateSettings({ allowPremove: !settings.allowPremove })}
                      className={`w-10 h-5 shrink-0 rounded-full transition-colors relative ${
                        settings.allowPremove ? 'bg-[var(--accent)]' : 'bg-[var(--panel-alt)]'
                      }`}
                    >
                      <span
                        className={`absolute left-0 top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                          settings.allowPremove ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
