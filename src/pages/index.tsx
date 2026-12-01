import React from 'react';
import Home from '../components/Home';
import SEO from '../components/SEO';
import { ChatbotProvider } from '../contexts/ChatbotContext';

export default function IndexPage() {
  return (
    <ChatbotProvider>
      <Home />
    </ChatbotProvider>
  );
}

export function Head() {
  return (
    <SEO
      title=""
      description="Klea Merkuri is a product engineer in Los Angeles who keeps building the thing that was bugging her: web and mobile products, design systems and AI tooling. Ask Eve to reorder the work for your role."
    />
  );
}
