import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)

async function boot() {
  try {
    const { default: App } = await import('./App')
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    )
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    root.render(
      <div
        style={{
          minHeight: '100vh',
          background: '#0A0812',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          fontFamily: 'Manrope, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: '600px',
            width: '100%',
            background: '#18142A',
            borderRadius: '16px',
            padding: '2rem',
            border: '1px solid #221C3A',
          }}
        >
          <h1 style={{ color: '#EF4444', fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem', margin: '0 0 1rem 0' }}>
            Configuration Error
          </h1>
          <pre
            style={{
              color: '#A09CB9',
              whiteSpace: 'pre-wrap',
              fontFamily: 'monospace',
              fontSize: '0.8125rem',
              background: '#0A0812',
              padding: '1rem',
              borderRadius: '8px',
              margin: '0 0 1rem 0',
              lineHeight: 1.6,
            }}
          >
            {msg}
          </pre>
          <p style={{ color: '#6A4DFF', fontSize: '0.875rem', margin: 0 }}>
            After creating .env.local, restart the dev server with <code style={{ background: '#0A0812', padding: '2px 6px', borderRadius: '4px' }}>npm run dev</code>.
          </p>
        </div>
      </div>,
    )
  }
}

boot()
