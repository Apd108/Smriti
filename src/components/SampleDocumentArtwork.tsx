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
          <span className="doc-brand-pill">AMLONG-5 · IP 5 mg</span>
          <span className="doc-exp-badge">EXP 11/2027</span>
        </div>
        <div className="doc-strip-title">Amlodipine Tablets 5 mg</div>
        <div className="doc-strip-sub">1 tablet daily after breakfast · Blood pressure</div>
        <svg viewBox="0 0 260 38" className="doc-blister-svg" aria-hidden="true">
          {[22, 66, 110, 154, 198, 238].map((cx) => (
            <g key={cx}>
              <circle
                cx={cx}
                cy="19"
                r="13"
                fill="#F2ECE1"
                stroke="rgba(31,27,23,0.16)"
                strokeWidth="1"
              />
              <ellipse
                cx={cx}
                cy="19"
                rx="8.5"
                ry="6.2"
                fill="#FFFFFF"
                stroke="rgba(31,27,23,0.12)"
                strokeWidth="1"
              />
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
            <div className="doc-rx-meta">Reg No. 18492 · Senior Care Clinic</div>
          </div>
          <div className="doc-rx-symbol" aria-hidden="true">
            ℞
          </div>
        </div>
        <div className="doc-rx-divider" />
        <div className="doc-rx-line">
          <strong>1. Tab. Metformin 500mg</strong>
          <span>1-0-1 · After Meals</span>
        </div>
        <div className="doc-rx-line">
          <strong>2. Tab. Amlodipine 5mg</strong>
          <span>1-0-0 · Morning</span>
        </div>
        <div className="doc-rx-foot">Follow up after 30 days</div>
      </div>
    );
  }

  if (presetId === 'electricity_bill') {
    return (
      <div className="doc-preview-frame doc-bill-card">
        <div className="doc-bill-header">
          <span className="doc-bill-org">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            TPCODL / BESCOM Power
          </span>
          <span className="doc-bill-status">Normal Usage</span>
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
        <div className="doc-bill-footer">Consumer No. 40291833 · No Late Penalty</div>
      </div>
    );
  }

  return null;
};
