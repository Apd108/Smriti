import React from 'react';
import { DocumentPresetId } from '../types';

interface Props {
  presetId?: DocumentPresetId;
  imageDataUrl?: string | null;
}

export const SampleDocumentArtwork: React.FC<Props> = ({ presetId, imageDataUrl }) => {
  if (imageDataUrl) {
    return (
      <div className="doc-preview-frame">
        <img src={imageDataUrl} alt="Uploaded document preview" className="doc-uploaded-img" />
      </div>
    );
  }

  if (presetId === 'medicine_strip') {
    return (
      <div className="doc-preview-frame doc-strip-card">
        <div className="doc-strip-header">
          <span className="doc-brand-pill">AMLONG-5 • IP 5 mg</span>
          <span className="doc-exp-badge">EXP 11/2027</span>
        </div>
        <div className="doc-strip-title">Amlodipine Tablets 5 mg</div>
        <div className="doc-strip-sub">1 Tablet daily after breakfast (BP Medicine)</div>
        <svg viewBox="0 0 260 44" className="doc-blister-svg" aria-hidden="true">
          {[22, 66, 110, 154, 198, 238].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="22" r="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
              <ellipse cx={cx} cy="22" rx="9" ry="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (presetId === 'prescription') {
    return (
      <div className="doc-preview-frame doc-rx-card">
        <div className="doc-rx-top">
          <div>
            <div className="doc-rx-doctor">Dr. R. Mohanty, MD</div>
            <div className="doc-rx-meta">Reg No. 18492 • Senior Care Clinic</div>
          </div>
          <div className="doc-rx-symbol">℞</div>
        </div>
        <div className="doc-rx-line">
          <strong>1. Tab. Metformin 500mg</strong> — <span>1-0-1 (After Meals)</span>
        </div>
        <div className="doc-rx-line">
          <strong>2. Tab. Amlodipine 5mg</strong> — <span>1-0-0 (Morning)</span>
        </div>
        <div className="doc-rx-foot">Follow up after 30 days</div>
      </div>
    );
  }

  if (presetId === 'electricity_bill') {
    return (
      <div className="doc-preview-frame doc-bill-card">
        <div className="doc-bill-header">
          <span className="doc-bill-org">⚡ TPCODL / BESCOM POWER</span>
          <span className="doc-bill-status">NORMAL USAGE</span>
        </div>
        <div className="doc-bill-amount-row">
          <div>
            <div className="doc-bill-label">Amount Payable</div>
            <div className="doc-bill-amount">₹1,420</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="doc-bill-label">Due Date</div>
            <div className="doc-bill-date">5 Dec 2026</div>
          </div>
        </div>
        <div className="doc-bill-footer">Consumer No: 40291833 • No Late Penalty</div>
      </div>
    );
  }

  return null;
};
