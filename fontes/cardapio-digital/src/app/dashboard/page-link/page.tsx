'use client';

import { useState } from 'react';
import { useDashboard } from '../DashboardContext';
import { HiClipboard, HiCheck, HiArrowTopRightOnSquare } from 'react-icons/hi2';

export default function PageLinkPage() {
  const { business } = useDashboard();
  const [copied, setCopied] = useState(false);

  const pageUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/r/${business.slug}`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const input = document.createElement('input');
      input.value = pageUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-8)' }}>
        Minha página
      </h1>

      <div className="card" style={{ maxWidth: 600, width: '100%', overflow: 'hidden' }}>
        <div className="card-header">
          <h2 className="card-title">Link da sua página</h2>
        </div>

        <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-6)' }}>
          Compartilhe este link no seu Instagram, WhatsApp, cartões de visita e qualquer rede social.
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--dash-bg-primary)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--dash-border)',
            marginBottom: 'var(--space-6)',
            flexWrap: 'wrap',
          }}
        >
          <code
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 'var(--font-size-sm)',
              color: 'var(--dash-gold)',
              fontWeight: 600,
              wordBreak: 'break-all',
            }}
          >
            {pageUrl}
          </code>
          <button className="btn btn-primary btn-sm" onClick={copyToClipboard}>
            {copied ? (
              <>
                <HiCheck /> Copiado!
              </>
            ) : (
              <>
                <HiClipboard /> Copiar
              </>
            )}
          </button>
        </div>

        <a
          href={`/r/${business.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
        >
          <HiArrowTopRightOnSquare />
          Abrir página
        </a>
      </div>
    </div>
  );
}
