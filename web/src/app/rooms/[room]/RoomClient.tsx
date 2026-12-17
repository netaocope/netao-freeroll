"use client";

import { isPublicTournament, selectAgenda, type DateFilter, type EntryFilter } from "@/lib/agenda";
import { ROOM_BANNERS as roomBanners, getStartDisplay } from "@/lib/agenda-display";
import { AgendaFilters } from "@/app/agenda-filters";
import RoomBanner from "@/components/RoomBanner";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  getPasswordAvailabilityInfo,
  getTournamentStatus,
  isFreebuy,
} from "@/lib/tournament-status";
import type { FreerollTournament, PokerRoom } from "@/lib/types";
import { translate, type Lang } from "@/lib/i18n";
import { BASE_PATH, TELEGRAM_URL } from "@/lib/site";

const LANG_LABELS: Record<Lang, string> = {
  pt: "Português",
  en: "English",
  es: "Español",
};

const roomLabels: Record<PokerRoom, string> = {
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
  PPPoker: "PPPoker",
};

function Password({
  tournament,
  now,
  t,
}: {
  tournament: FreerollTournament;
  now: Date;
  t: (key: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const password = tournament.password?.trim();

  if (password) {
    async function copyPassword() {
      try {
        await navigator.clipboard.writeText(password!);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      } catch (error) {
        console.error("Não foi possível copiar a senha:", error);
      }
    }

    if (!revealed) {
      return (
        <button
          type="button"
          className="password-value password-value--hidden"
          onClick={() => setRevealed(true)}
          aria-expanded={false}
        >
          <span className="password-button-label">{t("passwordLabel")}</span>
        </button>
      );
    }

    return (
      <div className="password-revealed">
        <button type="button" className="password-value" onClick={() => setRevealed(false)} aria-expanded={true}>
          <code>{password}</code>
          <span>{t("hidePassword")}</span>
        </button>
        <button type="button" className="password-copy-button" onClick={copyPassword} title={t("copyPassword")}>
          {copied ? t("copied") : t("copy")}
        </button>
      </div>
    );
  }

  const availability = getPasswordAvailabilityInfo(tournament, now);
  return (
    <div className={`password-availability password-${tournament.passwordStatus}`}>
      <strong>{availability.primary}</strong>
      <span>{availability.detail}</span>
    </div>
  );
}

type Props = {
  room: PokerRoom;
  initialTournaments: FreerollTournament[];
  initialLoaded: boolean;
};

export default function RoomClient({ room, initialTournaments, initialLoaded }: Props) {
  const [tournaments, setTournaments] = useState<FreerollTournament[]>(initialTournaments);
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(!initialLoaded);
  const [error, setError] = useState("");
  const [lang, setLang] = useState<Lang>("pt");
  const [langOpen, setLangOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<DateFilter>("all");
  const [passwordFilter, setPasswordFilter] = useState<EntryFilter | null>(null);
  const [telegramCopied, setTelegramCopied] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const t = (key: string) => translate(lang, key);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const storedLang = window.localStorage.getItem("freeroll:lang");
      if (storedLang === "pt" || storedLang === "en" || storedLang === "es") setLang(storedLang);
    } catch {
      // ignore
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

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`${BASE_PATH}/tournaments.json`, {
          cache: "no-store",
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? t("loadError"));
        setTournaments(
          (result.tournaments ?? []).filter(
            (tournament: FreerollTournament) => tournament.room === room,
          ),
        );
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t("loadError"));
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [room, lang]);

  const roomTournaments = useMemo(
    () => tournaments.filter((tournament) => tournament.room === room && isPublicTournament(tournament, now)),
    [now, tournaments, room],
  );
  const { visible: visibleTournaments, counts } = useMemo(
    () => selectAgenda(roomTournaments, now, statusFilter, passwordFilter),
    [now, roomTournaments, statusFilter, passwordFilter],
  );

  return (
    <main className="page-shell">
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
            <details className="room-picker">
              <summary className="filter">
                {t("allRooms")} <span>{roomTournaments.length}</span>
                <span className="room-picker-chevron" aria-hidden="true">v</span>
              </summary>
              <div className="room-picker-menu" aria-label="Salas de poker">
                <label className="room-option">
                  <input type="checkbox" checked={true} onChange={() => {}} disabled />
                  <span>{roomLabels[room]}</span><span className="room-option-count">{roomTournaments.length}</span>
                </label>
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

        {loading ? (
          <div className="empty-state"><span className="loader" />{t("loadingSchedule")}</div>
        ) : visibleTournaments.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">♠</span>
            <strong>{t("noToday")}</strong>
            <span>{t("tryRefreshOrRoom")}</span>
          </div>
        ) : (
          <div className="tournament-grid">
            {visibleTournaments.map((tournament) => {
              const start = getStartDisplay(tournament);
              const roomClass = tournament.room.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
              const statusInfo = getTournamentStatus(tournament.startAt, now);

              return (
                <Fragment key={tournament.id}>
                <article
                  className={`tournament-card tournament-${roomClass} tournament-status-${statusInfo.status}`}
                  key={tournament.id}
                >
                  <RoomBanner src={roomBanners[tournament.room]} roomName={roomLabels[tournament.room]} />

                  <div className="card-body">
                    {statusInfo.status !== "upcoming" && (
                      <div className="card-status-row">
                        <span className={`status-badge status-${statusInfo.status}`}>
                          <span className="live-dot" aria-hidden="true" />
                          {statusInfo.label}
                        </span>
                        {statusInfo.detail && (
                          <span className="status-detail">{statusInfo.detail}</span>
                        )}
                      </div>
                    )}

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
                      aria-label={`${start.weekday}, ${start.date}, às ${start.time}, horário de Brasília`}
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
                        <Password tournament={tournament} now={now} t={t} />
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
    </main>
  );
}
