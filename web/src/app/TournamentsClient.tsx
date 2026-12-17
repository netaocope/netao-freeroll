"use client";

import { isPublicTournament, selectAgenda, type DateFilter, type EntryFilter } from "@/lib/agenda";
import { ROOM_BANNERS as roomBanners, getStartDisplay } from "@/lib/agenda-display";
import { AgendaFilters } from "@/app/agenda-filters";
import RoomBanner from "@/components/RoomBanner";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getPasswordAvailabilityInfo,
  getTournamentStatus,
  isFreebuy,
} from "@/lib/tournament-status";
import type { FreerollTournament, PokerRoom } from "@/lib/types";
import { POKER_ROOMS } from "@/lib/types";
import { translate, type Lang } from "@/lib/i18n";
import { BASE_PATH, SITE_URL, TELEGRAM_URL } from "@/lib/site";
import {
  parseTournamentCache,
  parseTournamentList,
  TOURNAMENTS_CACHE_KEY,
} from "@/lib/tournament-cache";

const LANG_LABELS: Record<Lang, string> = {
  pt: "Português",
  en: "English",
  es: "Español",
};
type GridPokerRoom = (typeof POKER_ROOMS)[number];
type GridTournament = Omit<FreerollTournament, "room"> & { room: GridPokerRoom };

type Props = {
  initialTournaments: FreerollTournament[];
  initialPersistenceEnabled: boolean;
};

const GRID_ROOMS = POKER_ROOMS.filter((room) => room !== "TigerGaming");

function formatCacheTimestamp(value: string, lang: Lang) {
  const locale = lang === "pt" ? "pt-BR" : lang === "es" ? "es-ES" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function readCachedTournamentList() {
  try {
    return parseTournamentCache(
      window.localStorage.getItem(TOURNAMENTS_CACHE_KEY),
    );
  } catch (storageError) {
    console.warn("Não foi possível ler o cache local da agenda:", storageError);
    return null;
  }
}

const roomLabels: Record<GridPokerRoom, string> = {
  GGPoker: "GGPoker",
  ACR: "ACR",
  WPT: "WPT Global",
  PokerStars: "PokerStars",
  "888poker": "888poker",
  PartyPoker: "PartyPoker",
  CoinPoker: "CoinPoker",
  RedStar: "RedStar",
  Suprema: "Suprema",
  "7K Poker": "7K Poker",
  ChampionPoker: "ChampionPoker",
  KKPoker: "KKPoker",
  PokerKing: "PokerKing",
  Ignition: "Ignition",
  YaPoker: "YaPoker",
  BetOnline: "BetOnline",
  TigerGaming: "Tiger Poker",
  JackPoker: "JackPoker",
};

function Password({
  tournament,
  now,
  t,
  onCopy,
}: {
  tournament: FreerollTournament;
  now: Date;
  t: (key: string) => string;
  onCopy?: (password: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const password = tournament.password?.trim() ?? "";

  if (password) {
    async function copyPassword() {
      try {
        await navigator.clipboard.writeText(password);
        setCopied(true);
        onCopy?.(password);
        window.setTimeout(() => setCopied(false), 1500);
      } catch (error) {
        console.error("Não foi possível copiar a senha:", error);
        try {
          const textArea = document.createElement("textarea");
          textArea.value = password;
          textArea.style.position = "fixed";
          textArea.style.opacity = "0";
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          document.execCommand("copy");
          document.body.removeChild(textArea);
          setCopied(true);
          onCopy?.(password);
          window.setTimeout(() => setCopied(false), 1500);
        } catch (fallbackError) {
          console.error("Fallback copy also failed:", fallbackError);
        }
      }
    }

    return (
      <div className="password-revealed">
        <button
          type="button"
          className="password-value"
          onClick={copyPassword}
          title={t("copyPassword")}
          aria-label={copied ? t("copied") : t("copyPassword")}
        >
          <code>{password}</code>
          <span className="password-copy-icon" aria-hidden="true">
            {copied ? "✓" : "⧉"}
          </span>
          {copied && <span className="password-copied-feedback">Copiado</span>}
        </button>
      </div>
    );
  }

  const availability = getPasswordAvailabilityInfo(tournament, now);
  return (
    <div className={`password-availability password-${tournament.passwordStatus}`}>
      <strong>{availability.primary}</strong>
    </div>
  );
}

export function TournamentsClient({
  initialTournaments,
  initialPersistenceEnabled,
}: Props) {
  const [tournaments, setTournaments] = useState<FreerollTournament[]>(initialTournaments);
  const [selectedRooms, setSelectedRooms] = useState<PokerRoom[]>([]);
  const [statusFilter, setStatusFilter] = useState<DateFilter>("all");
  const [passwordFilter, setPasswordFilter] = useState<EntryFilter | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [lang, setLang] = useState<Lang>("pt");
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [persistenceEnabled, setPersistenceEnabled] = useState(initialPersistenceEnabled);
  const [cacheFallbackUsed, setCacheFallbackUsed] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; password?: string } | null>(null);
  const [telegramCopied, setTelegramCopied] = useState(false);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "info", password?: string) => {
    setToast({ message, type, password });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadTournaments = useCallback(async (refresh = false) => {
    const cachedBeforeRequest = refresh ? null : readCachedTournamentList();

    if (cachedBeforeRequest) {
      setTournaments(cachedBeforeRequest.tournaments);
      setPersistenceEnabled(cachedBeforeRequest.persistenceEnabled);
      setCacheFallbackUsed(true);
      setCacheUpdatedAt(cachedBeforeRequest.updatedAt);
      setLoading(false);
      setRefreshing(true);
    } else if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);
      const response = await fetch(`${BASE_PATH}/tournaments.json`, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const text = await response.text();
      let result: {
        tournaments?: unknown;
        persistenceEnabled?: boolean;
        updatedAt?: string;
        error?: string;
      };
      try {
        const parsed: unknown = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Resposta JSON não é um objeto.");
        }
        result = parsed as typeof result;
      } catch {
        throw new Error(
          `API retornou resposta inválida (HTTP ${response.status})`,
        );
      }
      if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar os torneios.");

      const currentTournaments = parseTournamentList(result.tournaments);
      if (!currentTournaments) {
        throw new Error("A API retornou uma lista de torneios inválida.");
      }

      const cached = cachedBeforeRequest ?? readCachedTournamentList();

      if (currentTournaments.length === 0 && cached) {
        setTournaments(cached.tournaments);
        setPersistenceEnabled(cached.persistenceEnabled);
        setCacheFallbackUsed(true);
        setCacheUpdatedAt(cached.updatedAt);
        return;
      }

      const persistenceEnabled = result.persistenceEnabled !== false;
      setTournaments(currentTournaments);
      setPersistenceEnabled(persistenceEnabled);
      setCacheFallbackUsed(false);

      if (currentTournaments.length === 0) {
        setCacheUpdatedAt(null);
        return;
      }

      const updatedAt = result.updatedAt ?? new Date().toISOString();
      setCacheUpdatedAt(updatedAt);
      try {
        window.localStorage.setItem(
          TOURNAMENTS_CACHE_KEY,
          JSON.stringify({
            tournaments: currentTournaments,
            updatedAt,
            persistenceEnabled,
          }),
        );
      } catch (storageError) {
        console.warn("Não foi possível salvar o cache local da agenda:", storageError);
      }
      return;
    } catch (loadError) {
      const cached = cachedBeforeRequest ?? readCachedTournamentList();

      if (cached) {
        setTournaments(cached.tournaments);
        setPersistenceEnabled(cached.persistenceEnabled);
        setCacheFallbackUsed(true);
        setCacheUpdatedAt(cached.updatedAt);
        setError("");
        return;
      }

      setCacheFallbackUsed(false);
      setCacheUpdatedAt(null);
      setError(
        loadError instanceof Error ? loadError.message : "Erro ao carregar torneios.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadTournaments();
  }, [loadTournaments]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("freeroll:favorites");
      if (stored) setFavorites(JSON.parse(stored) as string[]);
      const storedLang = window.localStorage.getItem("freeroll:lang");
      if (storedLang === "pt" || storedLang === "en" || storedLang === "es") setLang(storedLang);
    } catch {
      // ignore corrupt storage
    }
  }, []);

  const changeLang = (next: Lang) => {
    setLang(next);
    try {
      window.localStorage.setItem("freeroll:lang", next);
    } catch {
      // ignore
    }
  };
  const t = (key: string) => translate(lang, key);

  useEffect(() => {
    try {
      window.localStorage.setItem("freeroll:favorites", JSON.stringify(favorites));
    } catch {
      // ignore quota errors
    }
  }, [favorites]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(`${BASE_PATH}/sw.js`).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!langOpen) return;
    const onClick = (event: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [langOpen]);

  const toggleFavorite = (id: string) => {
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const roomTournaments = useMemo(
    () =>
      tournaments.filter((tournament): tournament is GridTournament => {
        if (!GRID_ROOMS.some((room) => room === tournament.room)) return false;
        if (!isPublicTournament(tournament, now)) return false;
        return selectedRooms.length === 0 || selectedRooms.includes(tournament.room);
      }),
    [now, selectedRooms, tournaments],
  );
  const roomCounts = useMemo(
    () => Object.fromEntries(GRID_ROOMS.map((room) => [room, tournaments.filter((tournament) => tournament.room === room && isPublicTournament(tournament, now)).length])) as Record<GridPokerRoom, number>,
    [now, tournaments],
  );
  const sortedRooms = useMemo(
    () => [...GRID_ROOMS].sort((a, b) => roomCounts[b] - roomCounts[a]),
    [roomCounts],
  );

  const { visible: visibleTournaments, counts } = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const candidates = roomTournaments.filter((tournament) =>
      (!favoritesOnly || favorites.includes(tournament.id))
      && (!query || `${tournament.name} ${tournament.room}`.toLowerCase().includes(query)));
    return selectAgenda(candidates, now, statusFilter, passwordFilter);
  }, [now, roomTournaments, statusFilter, passwordFilter, searchQuery, favoritesOnly, favorites]);

  return (
    <main className="page-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: visibleTournaments.filter((t) => t.startAt).slice(0, 20).map((t, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "SportsEvent",
                name: t.name,
                startDate: t.startAt,
                eventStatus: "https://schema.org/EventScheduled",
                eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
                location: { "@type": "VirtualLocation", url: SITE_URL },
                organizer: { "@type": "Organization", name: t.room },
                offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
              },
            })),
          }),
        }}
      />
      <header className="topbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
        <a className="brand" href={`${BASE_PATH}/`} aria-label={`${t("brand")} - início`}>
          <img className="brand-mark" src={`${BASE_PATH}/icons/icon-192.png`} alt="" aria-hidden="true" width="30" height="30" />
          <span>{t("brand")}</span>
        </a>
        <div ref={langRef} style={{ position: "relative", marginLeft: "auto" }}>
          <button
            type="button"
            onClick={() => setLangOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={langOpen}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              padding: "0.45rem 0.7rem",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "999px",
              color: "#e5e7eb",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 500,
            }}
          >
            <span aria-hidden="true">🌐</span>
            <span>{LANG_LABELS[lang]}</span>
            <span aria-hidden="true" style={{ fontSize: "0.7rem", opacity: 0.8 }}>▾</span>
          </button>
          {langOpen && (
            <div
              role="listbox"
              aria-label="Idioma"
              style={{
                position: "absolute",
                right: 0,
                marginTop: "0.4rem",
                background: "#111827",
                border: "1px solid #374151",
                borderRadius: "12px",
                padding: "0.25rem",
                minWidth: "170px",
                zIndex: 1100,
                boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
              }}
            >
              {(["pt", "en", "es"] as Lang[]).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      changeLang(code);
                      setLangOpen(false);
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "8px",
                      border: "none",
                      background: active ? "rgba(34,197,94,0.16)" : "transparent",
                      color: active ? "#4ade80" : "#e5e7eb",
                      cursor: "pointer",
                      fontWeight: active ? 600 : 400,
                      fontSize: "0.9rem",
                    }}
                  >
                    {LANG_LABELS[code]}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      <section className="schedule">
        <div className="filters-toolbar">
          <div className="filter-controls">
            <input
              type="search"
              className="filter search-input"
              placeholder={t("search")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={t("search")}
            />
            <button
              className={favoritesOnly ? "status-filter active" : "status-filter"}
              onClick={() => setFavoritesOnly((prev) => !prev)}
              aria-pressed={favoritesOnly}
            >
              ★ {t("favorites")} <span>{favorites.length}</span>
            </button>
            <details className="room-picker">
              <summary className={selectedRooms.length === 0 ? "status-filter active" : "status-filter"}>
                {selectedRooms.length === 0 ? t("roomsLabel") : `${selectedRooms.length} ${t("rooms")}`}
                <span>{tournaments.length}</span>
                <span className="room-picker-chevron" aria-hidden="true">v</span>
              </summary>
              <div className="room-picker-menu" aria-label="Salas de poker">
                <label className="room-option">
                  <input
                    type="checkbox"
                    checked={selectedRooms.length === 0}
                    onChange={() => setSelectedRooms([])}
                  />
                  <span>{t("allRooms")}</span><span className="room-option-count">{tournaments.length}</span>
                </label>
                {sortedRooms.map((room) => (
                  <label className="room-option" key={room}>
                    <input
                      type="checkbox"
                      checked={selectedRooms.includes(room)}
                      onChange={() => setSelectedRooms((current) => {
                        if (current.length === 0) return [room];
                        const next = current.includes(room)
                          ? current.filter((selected) => selected !== room)
                          : [...current, room];
                        return next;
                      })}
                    />
                    <span>{roomLabels[room]}</span><span className="room-option-count">{roomCounts[room]}</span>
                  </label>
                ))}
              </div>
            </details>

            <AgendaFilters
              date={statusFilter}
              entry={passwordFilter}
              counts={counts}
              onDate={setStatusFilter}
              onEntry={setPasswordFilter}
              t={t}
            />
          </div>
        </div>

        {error && (
          <div className="notice error-notice" role="alert">
            <strong>{t("loadError")}</strong>
            <span>{error}</span>
            <span>{t("checkEnv")}</span>
          </div>
        )}
        {cacheFallbackUsed && cacheUpdatedAt && (
          <div className="notice warning-notice" role="status">
            <span>{t("localCacheNotice")}</span>
            <time dateTime={cacheUpdatedAt}>
              {formatCacheTimestamp(cacheUpdatedAt, lang)}
            </time>
          </div>
        )}
        {!persistenceEnabled && !cacheFallbackUsed && (
          <div className="notice warning-notice" role="status">
            {t("fallbackNotice")}
          </div>
        )}

        {loading ? (
          <div className="tournament-grid" aria-busy="true" aria-label={t("loadingSchedule")}>
            {[...Array(6)].map((_, i) => (
              <article key={i} className="tournament-card skeleton-card" aria-hidden="true">
                <div className="card-banner card-banner-skeleton" />
                <div className="card-body">
                  <div className="skeleton skeleton-title" />
                  <div className="skeleton skeleton-prize" />
                  <div className="skeleton skeleton-time" />
                  <div className="skeleton skeleton-password" />
                </div>
              </article>
            ))}
          </div>
        ) : visibleTournaments.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">♠</span>
            <strong>
              {statusFilter === "late_registration"
                ? t("noLateReg")
                : statusFilter === "today"
                ? t("noToday")
                : t("noUpcoming")}
            </strong>
            <span>
              {statusFilter === "late_registration"
                ? t("checkTodayOrUpcoming")
                : t("tryRefreshOrRoom")}
            </span>
          </div>
        ) : (
          <div className="tournament-grid">
            {visibleTournaments.map((tournament, tournamentIndex) => {
              const start = getStartDisplay(tournament);
              const roomClass = tournament.room.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
              const statusInfo = getTournamentStatus(tournament.startAt, now);

              return (
                <Fragment key={tournament.id}>
                <article
                  className={`tournament-card tournament-${roomClass} tournament-status-${statusInfo.status}`}
                  key={tournament.id}
                >
                  <div style={{ position: "relative" }}>
                    <RoomBanner src={roomBanners[tournament.room]} roomName={roomLabels[tournament.room]} />
                    <button
                      type="button"
                      className="card-favorite"
                      onClick={() => toggleFavorite(tournament.id)}
                      aria-pressed={favorites.includes(tournament.id)}
                      aria-label={favorites.includes(tournament.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                    >
                      {favorites.includes(tournament.id) ? "★" : "☆"}
                    </button>
                  </div>

                  <div className="card-body">
                    <div className="card-status-row">
                      {statusInfo.status !== "upcoming" && (
                        <span className={`status-badge status-${statusInfo.status}`}>
                          <span className="live-dot" aria-hidden="true" />
                          {statusInfo.label}
                        </span>
                      )}
                    </div>

                    <h3>{tournament.name}</h3>

                    <div className="prize-panel">
                      <span className="prize-label">{isFreebuy(tournament) ? `Freebuy · ${t("prizeLabel")}` : t("prizeLabel")}</span>
                      <strong>
                        {tournament.guaranteedUsd !== null
                          ? `US$ ${tournament.guaranteedUsd.toLocaleString("pt-BR")}`
                          : t("prizeUnavailable")}
                      </strong>
                    </div>

                    <time
                      className="tournament-time"
                      dateTime={tournament.startAt ?? tournament.scheduleDate ?? undefined}
                      aria-label={start.time
                        ? `${start.weekday}, ${start.date}, às ${start.time}, horário de Brasília`
                        : `${start.weekday}, ${start.date}, horário não divulgado`}
                    >
                      <span className="schedule-icon" aria-hidden="true">◷</span>
                      <span className="schedule-date-group">
                        <span className="schedule-weekday">{start.weekday}</span>
                        <span className="schedule-date">{start.date.replace(".", "")}</span>
                      </span>
                      <span className="schedule-time-group">
                        <span className="schedule-time">{start.time ?? t("unknownTime")}</span>
                        {start.time && <span className="timezone">BRT</span>}
                      </span>
                    </time>

                    <div className="password-row">
                      <div className="password-content">
                        <span className="password-label">{t("passwordLabel")}</span>
                        <Password tournament={tournament} now={now} t={t} onCopy={(pwd) => showToast(t("passwordCopied"), "success", pwd)} />
                      </div>
                    </div>

                  </div>
                </article>
                </Fragment>
              );
            })}
          </div>
        )}
      </section>

      <section className="support-section" aria-labelledby="support-title">
        <div className="support-copy">
          <p className="eyebrow">Contato</p>
          <h2 id="support-title">Telegram</h2>
          <p>Entre em contato pelo Telegram.</p>
        </div>
        <div className="support-actions">
          <a
            className="support-action support-action-primary"
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Entrar em contato pelo Telegram"
          >
            <span>Entre em contato pelo Telegram</span>
            <span aria-hidden="true">↗</span>
          </a>
          <button
            type="button"
            className="support-action"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText("@netocopenhagen");
                setTelegramCopied(true);
                window.setTimeout(() => setTelegramCopied(false), 1500);
              } catch {
                const textArea = document.createElement("textarea");
                textArea.value = "@netocopenhagen";
                textArea.style.position = "fixed";
                textArea.style.opacity = "0";
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand("copy");
                document.body.removeChild(textArea);
                setTelegramCopied(true);
                window.setTimeout(() => setTelegramCopied(false), 1500);
              }
            }}
          >
            <span>@netocopenhagen</span>
            <span aria-hidden="true">{telegramCopied ? "Copiado" : "Copiar"}</span>
          </button>
        </div>
      </section>

      <footer className="page-footer">
        {t("footerDisclaimer")}
        <span className="developer-credit">
          Desenvolvido por <strong>Alfredo Gomes Pereira de Oliveira</strong> —{" "}
          <a href="mailto:alfredogpdo@gmail.com">alfredogpdo@gmail.com</a>
        </span>
      </footer>

      {toast && (
        <div
          className={`toast toast-${toast.type}`}
          role="alert"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 2000,
            maxWidth: 'calc(100vw - 40px)',
            animation: 'slideUp 0.3s ease-out',
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 18px',
            borderRadius: '12px',
            background: toast.type === 'success' ? 'linear-gradient(135deg, #10b77a, #58df54)' : toast.type === 'error' ? 'linear-gradient(135deg, #ef4444, #f87171)' : 'linear-gradient(135deg, #3b82f6, #60a5fa)',
            color: '#fff',
            boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
            fontSize: '14px',
            fontWeight: 600,
          }}
          >
            <span aria-hidden="true">
              {toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : 'ℹ'}
            </span>
            <span style={{flex: 1, minWidth: 0}}>{toast.message}</span>
            {toast.password && (
              <code style={{
                background: 'rgba(0,0,0,0.2)',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '13px',
                fontFamily: 'monospace',
                fontWeight: 700,
                letterSpacing: '0.5px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '180px',
              }}>
                {toast.password}
              </code>
            )}
          </div>
          <style jsx>{`
            @keyframes slideUp {
              from { opacity: 0; transform: translateX(-50%) translateY(20px); }
              to { opacity: 1; transform: translateX(-50%) translateY(0); }
            }
          `}</style>
        </div>
      )}
    </main>
  );
}