'use client';

import {
  BackgroundWithNoise,
  Navbar,
  Footer,
  Hero,
  Features,
  HowItWorks,
  CTA
} from '@/components';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white relative overflow-hidden">
      
      {/* Background with noise */}
      <BackgroundWithNoise />
      
      {/* Header */}
      <Navbar />

      {/* Main Content */}
      <main className="relative z-10 pt-20">
        
        {/* Hero Section */}
        <Hero />

        {/* Features Section */}
        <Features />

        {/* How it Works Section */}
        <HowItWorks />

        {/* CTA Section */}
        <CTA />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
