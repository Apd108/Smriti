import React, { useState } from 'react';
import {
  DocumentPresetId,
  FamilyAlert,
  HydrationSettings,
  HydrationSummary,
  InboxMessage,
  LanguageCode,
  MedicineDoseLog,
  MedicineKey
} from '../types';
import {
  CAREGIVER_REMINDERS,
  CaregiverReminderPreset,
  DEMO_DOCUMENT_CARDS,
  DEMO_INBOX
} from '../data/demoData';
import { getMedicineDisplayName } from '../lib/memoryDb';

interface Props {
  language: LanguageCode;
  showPriyaDrawer: boolean;
  showInboxDrawer: boolean;
  showDocsDrawer: boolean;
  closeAllDrawers: () => void;
  familyAlerts: FamilyAlert[];
  todayMedLogs: MedicineDoseLog[];
  playingClipId?: string | null;
  onPlayMedAudio: (dose: MedicineDoseLog) => void;
  onSendPriyaReminder: (preset: CaregiverReminderPreset) => void;
  onSendCustomReminder?: (customText: string) => void;
  activeMessage: InboxMessage;
  onSelectInboxMessage: (msg: InboxMessage) => void;
  onSelectDocPreset: (presetId: DocumentPresetId) => void;
  onUploadDocumentFile: (file: File) => void;
  hydrationSettings: HydrationSettings;
  todayHydration: HydrationSummary;
  onUpdateHydrationSettings: (next: HydrationSettings) => void;
  onSendWaterReminderNow: () => void;
  onTriggerProactiveCheckIn?: (
    kind: 'medicine' | 'hydration_hello' | 'custom',
    customText?: string
  ) => void;
  onSignOut?: () => void;
  takePhotoLabel: string;
  showDocTitle: string;
}

function getSenderInitials(sender: string): string {
  const letters = sender.replace(/[^A-Za-z0-9\s-]/g, '').trim();
  const parts = letters.split(/[\s-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (letters.slice(0, 2) || 'SM').toUpperCase();
}

export const CaregiverDrawers: React.FC<Props> = ({
  language,
  showPriyaDrawer,
  showInboxDrawer,
  showDocsDrawer,
  closeAllDrawers,
  familyAlerts,
  todayMedLogs,
  playingClipId,
  onPlayMedAudio,
  onSendPriyaReminder,
  onSendCustomReminder,
  activeMessage,
  onSelectInboxMessage,
  onSelectDocPreset,
  onUploadDocumentFile,
  hydrationSettings,
  todayHydration,
  onUpdateHydrationSettings,
  onSendWaterReminderNow,
  onTriggerProactiveCheckIn,
  onSignOut,
  takePhotoLabel,
  showDocTitle
}) => {
  const [customReminderText, setCustomReminderText] = useState<string>('');
  const [customNudgeText, setCustomNudgeText] = useState<string>('');

  const formatShortTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const findLatestForSlot = (keys: MedicineKey[]) =>
    todayMedLogs.find((log) => keys.includes(log.medicineKey)) || null;

  const trackerRows: Array<{ label: string; log: MedicineDoseLog | null }> = [
    {
      label: getMedicineDisplayName('bp_tablet', language),
      log: findLatestForSlot(['bp_tablet'])
    },
    {
      label: getMedicineDisplayName('sugar_tablet', language),
      log: findLatestForSlot(['sugar_tablet'])
    },
    {
      label: getMedicineDisplayName('general_medicine', language),
      log: findLatestForSlot(['general_medicine', 'thyroid_tablet', 'heart_tablet'])
    }
  ];

  const getSeverityClass = (sev: FamilyAlert['severity']) => {
    switch (sev) {
      case 'SOS':
        return 'sev-sos';
      case 'SCAM':
        return 'sev-scam';
      case 'DOUBLE_DOSE':
        return 'sev-double';
      case 'SUSPICIOUS':
        return 'sev-suspicious';
      case 'MED_TAKEN':
      default:
        return 'sev-med';
    }
  };

  if (!showPriyaDrawer && !showInboxDrawer && !showDocsDrawer) {
    return null;
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={closeAllDrawers} />

      {/* 1. PRIYA'S PHONE BOTTOM SHEET (Caregiver Bridge) */}
      {showPriyaDrawer && (
        <div className="drawer-panel" role="dialog" aria-label="Priya's Phone">
          <div className="sheet-drag-handle" aria-hidden="true" />
          <div className="drawer-header">
            <h2 className="drawer-heading">Priya's Phone</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeAllDrawers}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {/* Zero-Recall Proactive Caregiver Nudge Card */}
          {onTriggerProactiveCheckIn && (
            <div className="zero-recall-nudge-card">
              <div className="zero-recall-nudge-title">Zero-Recall Caregiver Nudge</div>
              <p className="zero-recall-nudge-desc">
                Elders with memory loss don&apos;t need to remember to open Tarang—send a gentle voice check-in right to Maa&apos;s screen.
              </p>
              <div className="zero-recall-nudge-actions">
                <button
                  type="button"
                  className="zero-recall-nudge-btn is-primary"
                  onClick={() => {
                    closeAllDrawers();
                    setTimeout(() => onTriggerProactiveCheckIn('medicine'), 250);
                  }}
                >
                  Send Evening Medicine Check-In
                </button>
                <button
                  type="button"
                  className="zero-recall-nudge-btn"
                  onClick={() => {
                    closeAllDrawers();
                    setTimeout(() => onTriggerProactiveCheckIn('hydration_hello'), 250);
                  }}
                >
                  Send Gentle Hydration / Hello Nudge
                </button>
              </div>
              <form
                className="custom-reminder-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = customNudgeText.trim();
                  if (!clean) return;
                  setCustomNudgeText('');
                  closeAllDrawers();
                  setTimeout(() => onTriggerProactiveCheckIn('custom', clean), 250);
                }}
              >
                <input
                  type="text"
                  className="custom-reminder-input"
                  placeholder="Custom 1-line check-in note..."
                  value={customNudgeText}
                  onChange={(e) => setCustomNudgeText(e.target.value)}
                  maxLength={140}
                />
                <button type="submit" className="custom-reminder-send">
                  Send
                </button>
              </form>
            </div>
          )}

          {/* Section 1: Live Care Feed + Today's Medicines */}
          <div className="drawer-section">
            <div className="drawer-section-title">Live Care Feed</div>
            {familyAlerts.length === 0 ? (
              <p className="drawer-empty-note">
                All calm right now. Medicine confirmations, prevented double-doses, scam blocks, and SOS alerts appear here in real time.
              </p>
            ) : (
              <div className="care-feed-timeline">
                {familyAlerts.map((alert) => (
                  <div key={alert.id} className="care-feed-item">
                    <span className={`care-feed-dot ${getSeverityClass(alert.severity)}`} aria-hidden="true" />
                    <div className="care-feed-content">
                      <div className="care-feed-top">
                        <span className="care-feed-title">{alert.note}</span>
                        <span className="care-feed-time">{alert.timestamp}</span>
                      </div>
                      <div className="care-feed-detail">“{alert.messagePreview}”</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="tracker-list">
              {trackerRows.map((row, idx) => {
                const clipKey = row.log ? `priya_${row.log.id}` : '';
                const isPlaying = Boolean(row.log && playingClipId === clipKey);
                const hasRealAudio = Boolean(row.log?.audioBlob && row.log.audioBlob.size > 0);
                return (
                  <div key={idx} className="tracker-row">
                    <span className="tracker-name">{row.label}</span>
                    <div className="tracker-status-group">
                      {row.log ? (
                        <>
                          <span className="tracker-pill tracker-taken">
                            Taken · {formatShortTime(row.log.takenAt)}
                          </span>
                          <button
                            type="button"
                            className="mini-play-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlayMedAudio(row.log!);
                            }}
                            title={hasRealAudio ? 'Play My Earlier Voice' : 'Read Saved Note Again'}
                            aria-label={hasRealAudio ? 'Play My Earlier Voice' : 'Read Saved Note Again'}
                          >
                            {isPlaying ? (
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <rect x="6" y="5" width="4" height="14" rx="1" />
                                <rect x="14" y="5" width="4" height="14" rx="1" />
                              </svg>
                            ) : (
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <polygon points="6 4 20 12 6 20 6 4" />
                              </svg>
                            )}
                          </button>
                        </>
                      ) : (
                        <span className="tracker-pill tracker-pending">Pending</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Quick Voice Reminder to Maa */}
          <div className="drawer-section">
            <div className="drawer-section-title">Quick Voice Reminder to Maa</div>
            <div className="reminder-chips-grid">
              {CAREGIVER_REMINDERS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="reminder-chip-btn"
                  onClick={() => onSendPriyaReminder(preset)}
                >
                  {preset.chipLabel}
                </button>
              ))}
            </div>
            {onSendCustomReminder && (
              <form
                className="custom-reminder-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!customReminderText.trim()) return;
                  onSendCustomReminder(customReminderText.trim());
                  setCustomReminderText('');
                }}
              >
                <input
                  type="text"
                  className="custom-reminder-input"
                  value={customReminderText}
                  onChange={(e) => setCustomReminderText(e.target.value)}
                  placeholder="Type a short voice note to Maa..."
                  aria-label="Custom reminder to Maa"
                />
                <button type="submit" className="custom-reminder-send">
                  Send
                </button>
              </form>
            )}
          </div>

          {/* Section 3: Hydration Reminders */}
          <div className="drawer-section">
            <div className="drawer-section-title">Hydration Reminders</div>
            <div className="hydration-control-box">
              <div className="hydration-toggle-row">
                <span>Enable Water Reminders</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hydrationSettings.enabled}
                  aria-label="Enable Water Reminders"
                  className={`hydration-switch-btn ${hydrationSettings.enabled ? 'is-on' : ''}`}
                  onClick={() =>
                    onUpdateHydrationSettings({
                      ...hydrationSettings,
                      enabled: !hydrationSettings.enabled
                    })
                  }
                >
                  <span className="hydration-switch-thumb" />
                </button>
              </div>

              <div className="hydration-interval-row">
                <span className="hydration-summary-text">
                  {todayHydration.lastDrankAt
                    ? `Last water: ${formatShortTime(todayHydration.lastDrankAt)}`
                    : 'Gentle reminders active'}
                </span>
                <div className="hydration-segmented" role="group" aria-label="Reminder interval">
                  {[
                    { label: '1h', mins: 60 },
                    { label: '2h', mins: 120 },
                    { label: '3h', mins: 180 }
                  ].map((opt) => (
                    <button
                      key={opt.mins}
                      type="button"
                      className={`hydration-seg-btn ${
                        hydrationSettings.intervalMinutes === opt.mins ? 'active' : ''
                      }`}
                      onClick={() =>
                        onUpdateHydrationSettings({
                          ...hydrationSettings,
                          intervalMinutes: opt.mins
                        })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="hydration-now-btn"
                onClick={onSendWaterReminderNow}
              >
                Send Water Reminder Now
              </button>
            </div>

            {onSignOut && (
              <div className="drawer-section" style={{ paddingTop: '6px' }}>
                <button
                  type="button"
                  className="sign-out-link-btn"
                  onClick={onSignOut}
                >
                  Sign Out &amp; Replay Onboarding
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. TEST INBOX BOTTOM SHEET */}
      {showInboxDrawer && (
        <div className="drawer-panel" role="dialog" aria-label="Test Inbox">
          <div className="sheet-drag-handle" aria-hidden="true" />
          <div className="drawer-header">
            <h2 className="drawer-heading">Test Inbox</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeAllDrawers}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <p className="drawer-helper-text">
            Tap any SMS sample, then ask Tarang to read it aloud or check if it is safe.
          </p>
          <div className="inbox-list">
            {DEMO_INBOX.map((msg) => {
              const isSelected = activeMessage.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  className={`message-card ${isSelected ? 'selected-msg' : ''}`}
                  onClick={() => onSelectInboxMessage(msg)}
                >
                  <span className="msg-avatar" aria-hidden="true">
                    {getSenderInitials(msg.sender)}
                  </span>
                  <div className="message-card-main">
                    <div className="message-card-top">
                      <span className="msg-sender">{msg.sender}</span>
                      <span className="msg-time">{msg.timeLabel}</span>
                    </div>
                    <p className="msg-text">{msg.text}</p>
                    {isSelected && <span className="selected-msg-flag">Selected for voice check</span>}
                  </div>
                  <svg
                    className="doc-card-chevron"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. DEMO DOCS BOTTOM SHEET */}
      {showDocsDrawer && (
        <div className="drawer-panel" role="dialog" aria-label={showDocTitle}>
          <div className="sheet-drag-handle" aria-hidden="true" />
          <div className="drawer-header">
            <h2 className="drawer-heading">{showDocTitle}</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeAllDrawers}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <div className="drawer-section-title">Sample Documents</div>
          <div className="docs-preset-list">
            {DEMO_DOCUMENT_CARDS.map((card) => {
              const toneClass =
                card.presetId === 'medicine_strip'
                  ? 'tone-safe'
                  : card.presetId === 'electricity_bill'
                  ? 'tone-warn'
                  : 'tone-accent';
              return (
                <button
                  key={card.presetId}
                  type="button"
                  className="doc-preset-btn"
                  onClick={() => onSelectDocPreset(card.presetId)}
                >
                  <span className={`doc-card-icon-box ${toneClass}`} aria-hidden="true">
                    {card.presetId === 'prescription' ? (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                        <rect x="9" y="3" width="6" height="4" rx="1" />
                        <path d="M9 12h6" />
                        <path d="M9 16h4" />
                      </svg>
                    ) : card.presetId === 'medicine_strip' ? (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                        <path d="m8.5 8.5 7 7" />
                      </svg>
                    ) : (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                      </svg>
                    )}
                  </span>

                  <span className="doc-card-body">
                    <span className="doc-card-title">{card.title}</span>
                    <span className="doc-card-subtitle">{card.subtitle}</span>
                  </span>

                  <svg
                    className="doc-card-chevron"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              );
            })}
          </div>

          <label className="doc-upload-outline-btn">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
              <circle cx="12" cy="13" r="3" />
            </svg>
            <span>{takePhotoLabel || 'Upload or Scan Your Own Photo'}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadDocumentFile(file);
                }
                e.target.value = '';
              }}
            />
          </label>
        </div>
      )}
    </>
  );
};
