import React, { useEffect, useState } from 'react';
import Studio from './Studio.jsx';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { loadCollection, resolveStudioSite } from './siteStore.js';

function normalizePath(pathname) {
  const trimmed = String(pathname || '/').replace(/\/+$/, '');
  return trimmed || '/';
}

function readRoute() {
  const path = normalizePath(window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  if (path === '/studio' || path.startsWith('/studio/')) {
    return { name: 'studio', path, siteId: params.get('site') };
  }
  if (path === '/about') return { name: 'about', path };
  if (path === '/profile') return { name: 'profile', path };
  if (path === '/') return { name: 'home', path };
  return { name: 'notfound', path };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [collection, setCollection] = useState(() => loadCollection());

  useEffect(() => {
    const onPopState = () => {
      setRoute(readRoute());
      setCollection(loadCollection());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // After leaving the studio (including browser back/forward), reload the collection so the
  // page reflects the draft that the studio flushes during unmount.
  useEffect(() => {
    if (route.name !== 'studio') setCollection(loadCollection());
  }, [route.name, route.path, route.siteId]);

  function navigate(to, options = {}) {
    if (typeof to !== 'string' || !to.startsWith('/')) return;
    const target = new URL(to, window.location.origin);
    const next = `${target.pathname}${target.search}${target.hash}`;
    if (options.replace) window.history.replaceState({}, '', next);
    else window.history.pushState({}, '', next);
    setRoute(readRoute());
    setCollection(loadCollection());
    requestAnimationFrame(() => {
      const scroller = document.querySelector('.public-page');
      if (scroller) scroller.scrollTo({ top: 0, left: 0 });
      else if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, left: 0 });
    });
  }

  useEffect(() => {
    if (route.name === 'home') document.title = 'Whiteboard — A calmer way to build a website';
    else if (route.name === 'about') document.title = 'About · Whiteboard';
    else if (route.name === 'profile') document.title = `${collection.profile.name} · Profile · Whiteboard`;
    else if (route.name === 'notfound') document.title = 'Page not found · Whiteboard';
  }, [route.name, collection.profile.name]);

  if (route.name === 'studio') {
    const resolvedSite = resolveStudioSite(collection, route.siteId);
    if (resolvedSite) {
      return <Studio key={resolvedSite.id} siteId={resolvedSite.id} onNavigate={navigate} />;
    }
    return <ProfilePage collection={collection} onCollectionChange={setCollection} onNavigate={navigate} />;
  }

  if (route.name === 'about') return <AboutPage collection={collection} onNavigate={navigate} />;
  if (route.name === 'profile') {
    return <ProfilePage collection={collection} onCollectionChange={setCollection} onNavigate={navigate} />;
  }
  if (route.name === 'home') return <HomePage collection={collection} onNavigate={navigate} />;
  return <NotFoundPage collection={collection} onNavigate={navigate} />;
}
