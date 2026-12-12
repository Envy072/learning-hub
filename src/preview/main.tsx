import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { PreviewApp } from './PreviewApp';
import { isPreviewView } from './protocol';

// Entry point of /preview.html, the isolated in-memory demo embedded by the Landing Page.
const requested = new URLSearchParams(window.location.search).get('view');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreviewApp initialView={isPreviewView(requested) ? requested : 'dashboard'} />
  </StrictMode>,
);
