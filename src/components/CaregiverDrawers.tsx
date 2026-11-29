import React from 'react';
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
  activeMessage: InboxMessage;
  onSelectInboxMessage: (msg: InboxMessage) => void;
  onSelectDocPreset: (presetId: DocumentPresetId) => void;
  onUploadDocumentFile: (file: File) => void;
  hydrationSettings: HydrationSettings;
  todayHydration: HydrationSummary;
  onUpdateHydrationSettings: (next: HydrationSettings) => void;
  onSendWaterReminderNow: () => void;
  takePhotoLabel: string;
  showDocTitle: string;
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
  activeMessage,
  onSelectInboxMessage,
  onSelectDocPreset,
  onUploadDocumentFile,
  hydrationSettings,
  todayHydration,
  onUpdateHydrationSettings,
  onSendWaterReminderNow,
  takePhotoLabel,
  showDocTitle
}) => {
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

      {/* 1. PRIYA'S PHONE DRAWER (3 COMPACT SECTIONS) */}
      {showPriyaDrawer && (
        <div className="drawer-panel">
          <div className="drawer-header">
            <h2 className="drawer-heading">Priya's Phone — Family Bridge</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeAllDrawers}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {/* Section 1: Today's Medicine Tracker */}
          <div className="drawer-section">
            <div className="drawer-section-title">Today's Medicine Tracker</div>
            <div className="tracker-list">
              {trackerRows.map((row, idx) => {
                const clipKey = row.log ? `priya_${row.log.id}` : '';
                const isPlaying = Boolean(row.log && playingClipId === clipKey);
                const hasRealAudio = Boolean(
                  row.log?.audioBlob && row.log.audioBlob.size > 0
                );
                return (
                  <div key={idx} className="tracker-row">
                    <span className="tracker-name">{row.label}</span>
                    <div className="tracker-status-group">
                      {row.log ? (
                        <>
                          <span className="tracker-pill tracker-taken">
                            ✓ Taken · {formatShortTime(row.log.takenAt)}
                          </span>
                          <button
                            type="button"
                            className="mini-play-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlayMedAudio(row.log!);
                            }}
                            title={
                              hasRealAudio
                                ? 'Play My Earlier Voice'
                                : 'Read Saved Note Again'
                            }
                            aria-label={
                              hasRealAudio
                                ? 'Play My Earlier Voice'
                                : 'Read Saved Note Again'
                            }
                          >
                            {isPlaying ? '🔊' : hasRealAudio ? '▶' : '🔈'}
                          </button>
                        </>
                      ) : (
                        <span className="tracker-pill tracker-pending">Not yet</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Send Gentle Voice Reminder to Maa */}
          <div className="drawer-section">
            <div className="drawer-section-title">Send Gentle Voice Reminder to Maa</div>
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
          </div>

          {/* Section 2B: Hydration Reminders */}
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
                  Maa's water today: {todayHydration.todayCount} / {todayHydration.targetGlasses}{' '}
                  glasses
                </span>
                <div className="hydration-interval-pills" role="group" aria-label="Reminder interval">
                  {[
                    { label: '1h', mins: 60 },
                    { label: '2h', mins: 120 },
                    { label: '3h', mins: 180 }
                  ].map((opt) => (
                    <button
                      key={opt.mins}
                      type="button"
                      className={`hydration-pill-btn ${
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
          </div>

          {/* Section 3: Live Safety & Activity Feed */}
          <div className="drawer-section">
            <div className="drawer-section-title">Live Safety & Activity Feed</div>
            {familyAlerts.length === 0 ? (
              <p className="drawer-empty-note">
                No alerts yet. Priya receives real-time updates for medicine logs, prevented
                double-doses, fraud SMS detections, and SOS alerts.
              </p>
            ) : (
              <div className="feed-list">
                {familyAlerts.map((alert) => (
                  <div key={alert.id} className={`alert-card ${getSeverityClass(alert.severity)}`}>
                    <div className="alert-top">
                      <span className={`alert-badge ${getSeverityClass(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <span className="alert-time">{alert.timestamp}</span>
                    </div>
                    <div className="alert-note-title">{alert.note}</div>
                    <div className="alert-preview">“{alert.messagePreview}”</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. TEST INBOX DRAWER */}
      {showInboxDrawer && (
        <div className="drawer-panel">
          <div className="drawer-header">
            <h2 className="drawer-heading">Test Inbox</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeAllDrawers}
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <p style={{ fontSize: '14px', color: '#6B7280', margin: '0 0 4px 0' }}>
            Tap any SMS below to select it for "Check Scam" or "Read Message":
          </p>
          {DEMO_INBOX.map((msg) => {
            const isSelected = activeMessage.id === msg.id;
            return (
              <div
                key={msg.id}
                className={`message-card ${isSelected ? 'selected-msg' : ''}`}
                onClick={() => onSelectInboxMessage(msg)}
              >
                <div className="message-card-top">
                  <span className="msg-sender">{msg.sender}</span>
                  <span className="msg-time">{msg.timeLabel}</span>
                </div>
                <span className={`msg-tag-badge tag-${msg.category}`}>
                  {msg.category.replace('_', ' ')}
                </span>
                <p className="msg-text">{msg.text}</p>
                {isSelected && <div className="selected-msg-flag">✓ Selected Active Message</div>}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. DEMO DOCS & CAMERA EXPLAINER DRAWER */}
      {showDocsDrawer && (
        <div className="drawer-panel">
          <div className="drawer-header">
            <h2 className="drawer-heading">{showDocTitle}</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeAllDrawers}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <div className="drawer-section-title">Sample Indian Documents</div>
          <div className="docs-preset-list">
            {DEMO_DOCUMENT_CARDS.map((card) => (
              <button
                key={card.presetId}
                type="button"
                className="doc-preset-btn"
                onClick={() => onSelectDocPreset(card.presetId)}
              >
                <span
                  className="doc-card-icon-box"
                  style={{ backgroundColor: `${card.accentColor}12`, color: card.accentColor }}
                  aria-hidden="true"
                >
                  {card.presetId === 'prescription' ? (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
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
                      strokeWidth="1.9"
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
                      strokeWidth="1.9"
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
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            ))}
          </div>

          <div className="doc-upload-divider">
            <label className="doc-upload-outline-btn">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span>{takePhotoLabel}</span>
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
        </div>
      )}
    </>
  );
};
