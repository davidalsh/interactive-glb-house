'use client'

import { useState } from 'react'
import HouseViewer from './components/HouseViewer'

export default function Home() {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      padding: '0 5%',
      gap: '4rem',
    }}>
      <div style={{
        flex: '1',
        minHeight: '600px',
        height: '80vh',
        maxHeight: '800px',
      }}>
        <HouseViewer />
      </div>
      
      <div style={{
        flex: '1',
        color: 'white',
        maxWidth: '600px',
      }}>

        <h1 style={{
          fontSize: '4rem',
          fontWeight: '900',
          marginBottom: '1.5rem',
          lineHeight: '1.1',
          background: 'linear-gradient(135deg, #ffffff 0%, #93bbff 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          letterSpacing: '-0.02em',
        }}>
          Twój Dom<br/>z Dachem
        </h1>
        
        <p style={{
          fontSize: '1.15rem',
          lineHeight: '1.8',
          marginBottom: '2.5rem',
          color: 'rgba(255, 255, 255, 0.85)',
          fontWeight: '400',
        }}>
          Profesjonalne rozwiązania architektoniczne dla Twojej nieruchomości. 
          <span style={{ 
            color: '#60a5fa',
            fontWeight: '600',
          }}> Interaktywny podgląd 3D</span> pozwala na precyzyjną wizualizację różnych wariantów konstrukcji dachowej. 
          Zapewniamy najwyższą jakość wykonania i doradztwo techniczne.
        </p>
        
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '3rem',
        }}>
          <button 
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
              position: 'relative',
              padding: '1rem 2.5rem',
              fontSize: '0.95rem',
              fontWeight: '600',
              color: 'white',
              background: isHovered ? '#1e40af' : '#1e3a8a',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '4px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: 'none',
              transform: 'translateY(0)',
              overflow: 'hidden',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}
          >
            <span style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              Skontaktuj się z nami
            </span>
          </button>
        </div>
      </div>

      {/* Keyframes for pulse animation */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(0.9);
          }
        }
      `}</style>
    </main>
  )
}

