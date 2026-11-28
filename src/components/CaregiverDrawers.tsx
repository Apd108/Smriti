import React from 'react';
import {
  DocumentPresetId,
  FamilyAlert,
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
import { SampleDocumentArtwork } from './SampleDocumentArtwork';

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
                  className="reminder-chip-btn"
                  onClick={() => onSendPriyaReminder(preset)}
                >
                  {preset.chipLabel}
                </button>
              ))}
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
            <h2 className="drawer-heading">Test Inbox (5 Messages)</h2>
            <button className="drawer-close-btn" onClick={closeAllDrawers} aria-label="Close">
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
            <button className="drawer-close-btn" onClick={closeAllDrawers} aria-label="Close">
              ✕
            </button>
          </div>

          <label className="giant-button btn-playback upload-doc-label">
            📷 {takePhotoLabel}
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

          <div className="drawer-section-title" style={{ marginTop: '4px' }}>
            Sample Indian Documents (Works Offline & Online)
          </div>
          <div className="docs-preset-list">
            {DEMO_DOCUMENT_CARDS.map((card) => (
              <button
                key={card.presetId}
                className="doc-preset-btn"
                onClick={() => onSelectDocPreset(card.presetId)}
              >
                <div className="doc-preset-top">
                  <span
                    className="doc-preset-badge"
                    style={{ backgroundColor: `${card.accentColor}15`, color: card.accentColor }}
                  >
                    {card.badge}
                  </span>
                  <span className="doc-preset-cta">Read Aloud →</span>
                </div>
                <SampleDocumentArtwork presetId={card.presetId} />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
