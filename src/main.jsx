import React, { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

class GlobalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error("Global Error Caught:", error, errorInfo);
    }
  }
  render() {
    if (this.state.hasError) {
      const msg = import.meta.env.DEV && this.state.error?.message
        ? this.state.error.message
        : "Application encountered an unexpected state.";
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B0E14', color: '#F8FAFC', fontFamily: 'sans-serif', padding: '24px' }}>
          <div style={{ maxWidth: '480px', width: '100%', background: '#131823', padding: '24px', borderRadius: '16px', border: '1px solid #232D42', boxShadow: '0 10px 25px rgba(0, 0, 0, 0.35)' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '8px', color: '#FB7185' }}>UrbanFlow Engine Notice</h2>
            <p style={{ fontSize: '13px', color: '#CBD5E1', marginBottom: '16px' }}>{msg}</p>
            <button 
              onClick={() => window.location.reload()} 
              style={{ background: '#0284C7', color: '#FFFFFF', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GlobalErrorBoundary>
      <App />
    </GlobalErrorBoundary>
  </StrictMode>,
)
