import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const spaceGrotesk = Space_Grotesk({ 
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({ 
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Swapzy - P2P USDT Exchange',
  description: 'Seamlessly exchange USDT for Nigerian Naira through our secure P2P platform with verified vendors and instant settlements.',
  keywords: ['USDT', 'StarkNet', 'Naira', 'P2P', 'Exchange', 'Cryptocurrency', 'Nigeria', 'DeFi'],
  authors: [{ name: 'Swapzy Team' }],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <AuthProvider>
          <ToastProvider>
            <div className="min-h-screen">
              {children}
            </div>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
